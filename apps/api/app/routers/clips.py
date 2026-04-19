import uuid

from fastapi import APIRouter, Depends, UploadFile

from app.auth import get_current_user
from app.services.clip_storage import save_clip

router = APIRouter()


@router.post("/{session_id}/clips")
async def upload_clip(
    session_id: str, file: UploadFile, user_id: str = Depends(get_current_user)
) -> dict:
    clip_id = str(uuid.uuid4())
    storage_key = await save_clip(session_id, clip_id, file)
    return {"data": {"clipId": clip_id, "storageKey": storage_key}}
