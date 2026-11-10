from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import engine
from app.routers import auth, clips, dog_profiles, sessions


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    yield
    await engine.dispose()


app = FastAPI(title="Unbundle API", version="0.1.0", lifespan=lifespan)

settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/v1/auth", tags=["auth"])
app.include_router(dog_profiles.router, prefix="/v1/dog-profiles", tags=["dog-profiles"])
app.include_router(sessions.router, prefix="/v1/sessions", tags=["sessions"])
app.include_router(clips.router, prefix="/v1/sessions", tags=["clips"])


@app.get("/v1/health")
async def health_check():
    return {"data": {"status": "ok", "version": "0.1.0"}}
