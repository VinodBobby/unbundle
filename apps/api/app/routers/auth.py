import uuid

from fastapi import APIRouter
from pydantic import BaseModel, EmailStr

router = APIRouter()


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    token: str
    user_id: str


@router.post("/register")
async def register(body: RegisterRequest) -> dict:
    # TODO: Real registration with password hashing and DB storage
    user_id = str(uuid.uuid4())
    return {"data": AuthResponse(token=f"stub-token-{user_id}", user_id=user_id)}


@router.post("/login")
async def login(body: RegisterRequest) -> dict:
    # TODO: Real login with password verification
    user_id = str(uuid.uuid4())
    return {"data": AuthResponse(token=f"stub-token-{user_id}", user_id=user_id)}
