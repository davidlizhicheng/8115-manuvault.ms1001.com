import shutil
import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings


def storage_root() -> Path:
    root = settings.local_storage_root.resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def artifact_path(key: str) -> Path:
    return storage_root() / key


def write_artifact(suffix: str, data: bytes) -> tuple[str, int]:
    key = f"artifacts/{uuid.uuid4()}{suffix}"
    path = artifact_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return key, len(data)


def save_upload(upload: UploadFile) -> Path:
    suffix = Path(upload.filename or "upload.bin").suffix
    key = f"uploads/{uuid.uuid4()}{suffix}"
    path = artifact_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as handle:
        shutil.copyfileobj(upload.file, handle)
    return path

