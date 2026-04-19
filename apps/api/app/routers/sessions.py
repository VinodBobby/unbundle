import uuid
from datetime import datetime

from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.schemas.session import FeedbackCreate, SessionCreate, SessionResponse, SessionUpdate
from app.services.analysis import create_mock_analysis

router = APIRouter()

# In-memory stores for MVP stub
_sessions: dict[str, dict] = {}
_analyses: dict[str, dict] = {}
_feedback: list[dict] = []


@router.get("/")
async def list_sessions(
    user_id: str = Depends(get_current_user),
    dog_profile_id: str | None = None,
    limit: int = 20,
    offset: int = 0,
) -> dict:
    sessions = [s for s in _sessions.values() if str(s.get("user_id")) == user_id]
    if dog_profile_id:
        sessions = [s for s in sessions if s["dog_profile_id"] == dog_profile_id]
    return {"data": sessions[offset : offset + limit], "meta": {"total": len(sessions)}}


@router.get("/{session_id}")
async def get_session(session_id: str, user_id: str = Depends(get_current_user)) -> dict:
    if session_id not in _sessions:
        return {"error": {"code": "NOT_FOUND", "message": "Session not found"}}
    return {"data": _sessions[session_id]}


@router.post("/")
async def create_session(body: SessionCreate, user_id: str = Depends(get_current_user)) -> dict:
    now = datetime.utcnow()
    session = SessionResponse(
        id=uuid.uuid4(),
        user_id=user_id,
        dog_profile_id=body.dog_profile_id,
        status="active",
        capture_mode=body.capture_mode,
        started_at=now,
        ended_at=None,
        duration_ms=None,
        clip_storage_key=None,
        device_info=body.device_info.model_dump(),
        created_at=now,
    )
    _sessions[str(session.id)] = session.model_dump()
    return {"data": session.model_dump()}


@router.patch("/{session_id}")
async def update_session(
    session_id: str, body: SessionUpdate, user_id: str = Depends(get_current_user)
) -> dict:
    if session_id not in _sessions:
        return {"error": {"code": "NOT_FOUND", "message": "Session not found"}}

    stored = _sessions[session_id]
    updates = body.model_dump(exclude_unset=True)
    stored.update(updates)
    if body.ended_at and stored.get("started_at"):
        started = stored["started_at"]
        if isinstance(started, str):
            started = datetime.fromisoformat(started)
        ended = body.ended_at
        stored["duration_ms"] = int((ended - started).total_seconds() * 1000)
    _sessions[session_id] = stored
    return {"data": stored}


@router.post("/{session_id}/analyze")
async def analyze_session(session_id: str, user_id: str = Depends(get_current_user)) -> dict:
    if session_id not in _sessions:
        return {"error": {"code": "NOT_FOUND", "message": "Session not found"}}
    result = create_mock_analysis(session_id)
    _analyses[session_id] = result
    return {"data": result}


@router.get("/{session_id}/analysis")
async def get_analysis(session_id: str, user_id: str = Depends(get_current_user)) -> dict:
    if session_id not in _analyses:
        return {"error": {"code": "NOT_FOUND", "message": "Analysis not found"}}
    return {"data": _analyses[session_id]}


@router.post("/{session_id}/feedback")
async def submit_feedback(
    session_id: str, body: FeedbackCreate, user_id: str = Depends(get_current_user)
) -> dict:
    _feedback.append({"session_id": session_id, **body.model_dump()})
    return {"data": {"ok": True}}
