import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class DeviceInfo(BaseModel):
    platform: Literal["ios", "android"]
    os_version: str
    device_model: str


class SessionCreate(BaseModel):
    dog_profile_id: uuid.UUID
    capture_mode: Literal["audio-only", "audio-video"]
    device_info: DeviceInfo


class SessionUpdate(BaseModel):
    status: Literal["active", "processing", "complete", "failed", "cancelled"] | None = None
    ended_at: datetime | None = None


class SessionResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    dog_profile_id: uuid.UUID
    status: str
    capture_mode: str
    started_at: datetime
    ended_at: datetime | None
    duration_ms: int | None
    clip_storage_key: str | None
    device_info: dict
    created_at: datetime

    model_config = {"from_attributes": True}


class FeedbackCreate(BaseModel):
    accurate: bool
    notes: str | None = Field(None, max_length=2000)
