import uuid

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr

from app.auth import create_access_token, hash_password, verify_password

router = APIRouter()

# In-memory user store: email -> {id, email, hashed_password}
_users: dict[str, dict] = {}


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    token: str
    user_id: str


@router.post("/register")
async def register(body: RegisterRequest) -> dict:
    if body.email in _users:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user_id = str(uuid.uuid4())
    _users[body.email] = {
        "id": user_id,
        "email": body.email,
        "hashed_password": hash_password(body.password),
    }

    token = create_access_token({"sub": user_id})
    return {"data": AuthResponse(token=token, user_id=user_id)}


@router.post("/login")
async def login(body: RegisterRequest) -> dict:
    user = _users.get(body.email)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unknown email",
        )

    if not verify_password(body.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password",
        )

    token = create_access_token({"sub": user["id"]})
    return {"data": AuthResponse(token=token, user_id=user["id"])}
