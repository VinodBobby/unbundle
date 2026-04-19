import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class DogProfileCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    breed: str | None = Field(None, max_length=100)
    approximate_age_months: int | None = Field(None, gt=0)
    weight_kg: float | None = Field(None, gt=0)
    known_conditions: list[str] = Field(default_factory=list)
    notes: str | None = Field(None, max_length=2000)


class DogProfileUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    breed: str | None = Field(None, max_length=100)
    approximate_age_months: int | None = Field(None, gt=0)
    weight_kg: float | None = Field(None, gt=0)
    known_conditions: list[str] | None = None
    notes: str | None = Field(None, max_length=2000)


class DogProfileResponse(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    name: str
    breed: str | None
    approximate_age_months: int | None
    weight_kg: float | None
    known_conditions: list[str]
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
