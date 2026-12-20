"""
Delete old A1 Vocabulary audio files in R2, generate British English (en-GB-SoniaNeural)
pronunciation MP3s for all vocabulary words in A1 Vocabulary lessons, upload them to R2,
and update the lesson JSONs in R2 with the new audio references.

Usage (from backend/):
    .\venv\Scripts\python.exe -m seeds.generate_a1_vocab_audio
"""

import asyncio
import json
import re
import tempfile
from pathlib import Path

import edge_tts

from app.core.config import settings
from app.services.r2 import get_r2_client

VOICE = "en-GB-SoniaNeural"
R2_VOCAB_PREFIX = "a1/Vocabulary/"
R2_AUDIO_PREFIX = "a1/Vocabulary/audio"


def extract_words_from_lesson(lesson: dict) -> list[str]:
    """Extract unique English words/phrases from table blocks in a vocabulary lesson."""
    words: list[str] = []
    seen: set[str] = set()

    for block in lesson.get("blocks", []):
        if block.get("type") != "table":
            continue
        headers = [str(h).lower() for h in block.get("headers", [])]
        # Determine which column holds the English word (usually column 0, or column 1 if col 0 is Number)
        word_col = 1 if headers and ("number" in headers[0] or "#" in headers[0]) else 0

        for row in block.get("rows", []):
            if not row or len(row) <= word_col:
                continue
            cell = row[word_col]
            raw = cell.get("text", "") if isinstance(cell, dict) else str(cell)
            # Strip transcription /.../ and parenthetical notes (...)
            clean = re.sub(r"/[^/]+/", "", raw)
            clean = re.sub(r"\([^)]*\)", "", clean)
            clean = re.sub(r"\s+", " ", clean).strip()
            if not clean or clean in ("—", "-"):
                continue
            # Only keep entries that contain Latin letters
            if not re.search(r"[A-Za-z]", clean):
                continue
            key = clean.lower()
            if key not in seen:
                seen.add(key)
                words.append(clean)

    return words


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    return s or "word"


async def synthesize_word(text: str, out_path: Path) -> None:
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(str(out_path))


async def main() -> None:
    client = get_r2_client()
    paginator = client.get_paginator("list_objects_v2")

    all_keys = [
        obj["Key"]
        for page in paginator.paginate(Bucket=settings.R2_BUCKET_NAME, Prefix=R2_VOCAB_PREFIX)
        for obj in page.get("Contents", [])
    ]

    # 1. Delete existing audio files under a1/Vocabulary/
    old_audio = [k for k in all_keys if k.endswith((".mp3", ".m4a", ".wav"))]
    if old_audio:
        for i in range(0, len(old_audio), 1000):
            client.delete_objects(
                Bucket=settings.R2_BUCKET_NAME,
                Delete={"Objects": [{"Key": k} for k in old_audio[i : i + 1000]]},
            )
        print(f"Deleted {len(old_audio)} old audio files from R2.")

    # 2. Load lesson JSONs from R2
    lesson_keys = sorted(k for k in all_keys if k.endswith(".json") and "lesson_" in k)
    print(f"Found {len(lesson_keys)} A1 Vocabulary lesson JSONs in R2.")

    generated_cache: dict[str, str] = {}

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)

        for key in lesson_keys:
            obj = client.get_object(Bucket=settings.R2_BUCKET_NAME, Key=key)
            lesson = json.loads(obj["Body"].read().decode("utf-8"))
            words = extract_words_from_lesson(lesson)

            audio_entries = []
            for word in words:
                slug = slugify(word)
                r2_key = f"{R2_AUDIO_PREFIX}/{slug}.mp3"

                if slug not in generated_cache:
                    local_mp3 = tmp_path / f"{slug}.mp3"
                    await synthesize_word(word, local_mp3)
                    client.upload_file(
                        Filename=str(local_mp3),
                        Bucket=settings.R2_BUCKET_NAME,
                        Key=r2_key,
                        ExtraArgs={"ContentType": "audio/mpeg"},
                    )
                    generated_cache[slug] = r2_key

                audio_entries.append({
                    "id": slug,
                    "label": word,
                    "r2_key": generated_cache[slug],
                })

            lesson["audio"] = audio_entries
            client.put_object(
                Bucket=settings.R2_BUCKET_NAME,
                Key=key,
                Body=json.dumps(lesson, ensure_ascii=False, indent=2).encode("utf-8"),
                ContentType="application/json; charset=utf-8",
            )
            print(f"Updated {key}: {len(audio_entries)} words")

    print(f"\nDone! Generated and uploaded {len(generated_cache)} British English MP3s.")


if __name__ == "__main__":
    asyncio.run(main())
