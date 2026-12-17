"""
Upload A0 structured JSON lessons and audio files to Cloudflare R2 Storage.

Usage (from backend/):
    .\venv\Scripts\python.exe -m seeds.upload_a0_to_r2
"""

import mimetypes
from pathlib import Path

from app.core.config import settings
from app.services.r2 import build_r2_public_url, get_r2_client

SOURCE_AUDIO_DIR = Path(r"D:\Angleren A0\Qerakanutyun")
LESSONS_JSON_DIR = Path(__file__).resolve().parent / "a0_lessons"


def upload_all() -> list[dict[str, str]]:
    client = get_r2_client()
    uploaded: list[dict[str, str]] = []

    # 1. Upload structured lesson JSON files
    for json_path in sorted(LESSONS_JSON_DIR.glob("*.json")):
        object_key = f"a0/Qerakanutyun/lessons/{json_path.name}"
        print(f"Uploading {json_path.name} -> r2://{settings.R2_BUCKET_NAME}/{object_key}")
        client.upload_file(
            Filename=str(json_path),
            Bucket=settings.R2_BUCKET_NAME,
            Key=object_key,
            ExtraArgs={"ContentType": "application/json; charset=utf-8"},
        )
        uploaded.append({"key": object_key, "url": build_r2_public_url(object_key)})

    # 2. Upload audio files (.mp3, .m4a)
    if SOURCE_AUDIO_DIR.exists():
        for file_path in sorted(SOURCE_AUDIO_DIR.rglob("*")):
            if not file_path.is_file() or file_path.suffix.lower() not in (".mp3", ".m4a"):
                continue
            rel_path = file_path.relative_to(SOURCE_AUDIO_DIR).as_posix()
            object_key = f"a0/Qerakanutyun/{rel_path}"
            content_type, _ = mimetypes.guess_type(str(file_path))
            extra_args = {"ContentType": content_type} if content_type else {}

            print(f"Uploading {file_path.name} -> r2://{settings.R2_BUCKET_NAME}/{object_key}")
            client.upload_file(
                Filename=str(file_path),
                Bucket=settings.R2_BUCKET_NAME,
                Key=object_key,
                ExtraArgs=extra_args,
            )
            uploaded.append({"key": object_key, "url": build_r2_public_url(object_key)})

    print(f"\nUploaded {len(uploaded)} files to R2 bucket '{settings.R2_BUCKET_NAME}'.")
    return uploaded


if __name__ == "__main__":
    upload_all()
