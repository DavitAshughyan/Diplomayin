"""
Generate British English (en-GB-SoniaNeural) MP3s for any words in A0 lesson_04.json
that do not yet have an audio entry, upload them to R2, and update a0/lessons/lesson_04.json.

Usage (from backend/):
    .\venv\Scripts\python.exe -m seeds.fill_a0_lesson4_audio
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
LESSON_KEY = "a0/lessons/lesson_04.json"


def extract_candidate_words(lesson: dict) -> list[str]:
    words: list[str] = []
    seen: set[str] = set()

    for block in lesson.get("blocks", []):
        if block.get("type") != "table":
            continue
        for row in block.get("rows", []):
            for cell in row:
                raw = cell.get("text", "") if isinstance(cell, dict) else str(cell)
                for part in raw.split(","):
                    clean = re.sub(r"/[^/]+/", "", part)
                    clean = re.sub(r"\([^)]*\)", "", clean)
                    clean = re.sub(r"\s+", " ", clean).strip()
                    if not clean or not re.fullmatch(r"[A-Za-z][A-Za-z\s'-]*", clean):
                        continue
                    # Skip single-letter or digraph labels like sh, ch, ck, ng, ph, th, wh, qu
                    if len(clean) <= 2 and clean.lower() in {"sh", "ch", "ck", "ng", "ph", "th", "wh", "qu", "kn", "wr"}:
                        continue
                    key = clean.lower()
                    if key not in seen:
                        seen.add(key)
                        words.append(clean)
    return words


async def main() -> None:
    client = get_r2_client()
    obj = client.get_object(Bucket=settings.R2_BUCKET_NAME, Key=LESSON_KEY)
    lesson = json.loads(obj["Body"].read().decode("utf-8"))

    audio_list = lesson.get("audio", [])
    existing_labels = {a.get("label", "").strip().lower() for a in audio_list}

    candidates = extract_candidate_words(lesson)
    missing = [w for w in candidates if w.lower() not in existing_labels]
    print(f"Found {len(missing)} missing words in lesson_04: {missing}")

    if not missing:
        return

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        for word in missing:
            slug = re.sub(r"[^a-z0-9]+", "_", word.lower()).strip("_")
            r2_key = f"a0/4/generated/{slug}.mp3"
            local_mp3 = tmp_path / f"{slug}.mp3"

            communicate = edge_tts.Communicate(word, VOICE)
            await communicate.save(str(local_mp3))

            client.upload_file(
                Filename=str(local_mp3),
                Bucket=settings.R2_BUCKET_NAME,
                Key=r2_key,
                ExtraArgs={"ContentType": "audio/mpeg"},
            )
            audio_list.append({"id": slug, "label": word, "r2_key": r2_key})
            print(f"Added audio: {word} -> {r2_key}")

    lesson["audio"] = audio_list
    client.put_object(
        Bucket=settings.R2_BUCKET_NAME,
        Key=LESSON_KEY,
        Body=json.dumps(lesson, ensure_ascii=False, indent=2).encode("utf-8"),
        ContentType="application/json; charset=utf-8",
    )
    print(f"Updated {LESSON_KEY} in R2 (total audio: {len(audio_list)}).")


if __name__ == "__main__":
    asyncio.run(main())
