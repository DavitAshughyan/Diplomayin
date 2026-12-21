"""
Link user-provided MP3s from D:\Angleren A1\Reading\lessons for lessons 1..18, 20, 21, 23..26,
and keep/generate British English (en-GB-SoniaNeural) audio only for lessons 19 and 22.

Usage (from backend/):
    .\venv\Scripts\python.exe -m seeds.upload_a1_reading
"""

import asyncio
import json
import re
import tempfile
from pathlib import Path

import edge_tts

from app.core.config import settings
from app.services.r2 import get_r2_client

SOURCE_DIR = Path(r"D:\Angleren A1\Reading\lessons")
R2_PREFIX = "a1/Reading/"
VOICE = "en-GB-SoniaNeural"
GENERATED_ONLY_LESSONS = {19, 22}


def extract_reading_text(lesson: dict) -> str:
    parts: list[str] = []
    for block in lesson.get("blocks", []):
        if block.get("type") == "paragraph":
            text = block.get("text", "").strip()
            if text and re.search(r"[A-Za-z]{3,}", text) and not re.search(r"[\u0531-\u0587]{5,}", text):
                parts.append(text)
    return " ".join(parts)


async def main() -> None:
    if not SOURCE_DIR.exists():
        raise FileNotFoundError(f"Source directory not found: {SOURCE_DIR}")

    client = get_r2_client()

    # Map lowercase filename -> actual Path in SOURCE_DIR
    local_mp3s = {
        p.name.lower(): p
        for p in SOURCE_DIR.iterdir()
        if p.is_file() and p.suffix.lower() == ".mp3"
    }

    # Upload all local MP3s to R2 under a1/Reading/
    for p in sorted(local_mp3s.values()):
        key = f"{R2_PREFIX}{p.name}"
        client.upload_file(
            Filename=str(p),
            Bucket=settings.R2_BUCKET_NAME,
            Key=key,
            ExtraArgs={"ContentType": "audio/mpeg"},
        )
    print(f"Uploaded {len(local_mp3s)} local MP3 files to r2://{settings.R2_BUCKET_NAME}/{R2_PREFIX}")

    json_files = sorted(p for p in SOURCE_DIR.glob("lesson_*.json") if p.is_file())

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        for json_path in json_files:
            lesson = json.loads(json_path.read_text(encoding="utf-8"))
            num = int(lesson.get("number") or json_path.stem.split("_")[-1])
            key = f"{R2_PREFIX}{json_path.name}"

            if num in GENERATED_ONLY_LESSONS:
                text = extract_reading_text(lesson)
                audio_key = f"{R2_PREFIX}audio/lesson_{num:02d}.mp3"
                local_mp3 = tmp_path / f"lesson_{num:02d}.mp3"
                await edge_tts.Communicate(text, VOICE).save(str(local_mp3))
                client.upload_file(
                    Filename=str(local_mp3),
                    Bucket=settings.R2_BUCKET_NAME,
                    Key=audio_key,
                    ExtraArgs={"ContentType": "audio/mpeg"},
                )
                lesson["audio"] = [
                    {
                        "id": f"lesson_{num:02d}",
                        "label": lesson.get("title", f"Lesson {num}"),
                        "r2_key": audio_key,
                    }
                ]
                print(f"Lesson {num:02d}: linked generated audio -> {audio_key}")
            else:
                expected_name = f"lesson_{num:02d}.mp3"
                mp3_path = local_mp3s.get(expected_name)
                if mp3_path:
                    audio_key = f"{R2_PREFIX}{mp3_path.name}"
                    lesson["audio"] = [
                        {
                            "id": f"lesson_{num:02d}",
                            "label": lesson.get("title", f"Lesson {num}"),
                            "r2_key": audio_key,
                        }
                    ]
                    print(f"Lesson {num:02d}: linked user MP3 -> {audio_key}")
                else:
                    lesson["audio"] = []
                    print(f"Lesson {num:02d}: no local MP3 found")

            client.put_object(
                Bucket=settings.R2_BUCKET_NAME,
                Key=key,
                Body=json.dumps(lesson, ensure_ascii=False, indent=2).encode("utf-8"),
                ContentType="application/json; charset=utf-8",
            )


if __name__ == "__main__":
    asyncio.run(main())
