import uuid
from datetime import datetime

from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.schemas.dog_profile import DogProfileCreate, DogProfileResponse, DogProfileUpdate

router = APIRouter()

# In-memory store for MVP stub
_profiles: dict[str, dict] = {}


@router.get("/")
async def list_dog_profiles(user_id: str = Depends(get_current_user)) -> dict:
    profiles = [p for p in _profiles.values() if str(p.get("owner_id")) == user_id]
    return {"data": profiles}


@router.post("/")
async def create_dog_profile(
    body: DogProfileCreate, user_id: str = Depends(get_current_user)
) -> dict:
    now = datetime.utcnow()
    profile = DogProfileResponse(
        id=uuid.uuid4(),
        owner_id=user_id,
        name=body.name,
        breed=body.breed,
        approximate_age_months=body.approximate_age_months,
        weight_kg=body.weight_kg,
        known_conditions=body.known_conditions,
        notes=body.notes,
        created_at=now,
        updated_at=now,
    )
    _profiles[str(profile.id)] = profile.model_dump()
    return {"data": profile.model_dump()}


@router.patch("/{profile_id}")
async def update_dog_profile(
    profile_id: str, body: DogProfileUpdate, user_id: str = Depends(get_current_user)
) -> dict:
    if profile_id not in _profiles:
        return {"error": {"code": "NOT_FOUND", "message": "Profile not found"}}

    stored = _profiles[profile_id]
    updates = body.model_dump(exclude_unset=True)
    stored.update(updates)
    stored["updated_at"] = datetime.utcnow()
    _profiles[profile_id] = stored
    return {"data": stored}
