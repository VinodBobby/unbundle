from pathlib import Path

from fastapi import UploadFile

from app.config import get_settings


async def save_clip(session_id: str, clip_id: str, file: UploadFile) -> str:
    settings = get_settings()
    base = Path(settings.clip_storage_path)
    session_dir = base / session_id
    session_dir.mkdir(parents=True, exist_ok=True)

    ext = Path(file.filename or "clip.bin").suffix
    dest = session_dir / f"{clip_id}{ext}"

    content = await file.read()
    dest.write_bytes(content)

    return f"{session_id}/{clip_id}{ext}"
