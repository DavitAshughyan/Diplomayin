"""
Sync R2 `a1/Vocabulary/` with `D:\Angleren A1\Vocabulary`:
- Upload new JSONs from D:\Angleren A1\Vocabulary
- Extract ONLY vocabulary words (from word/transcription/translation tables, NOT sentences)
- Keep existing generated MP3s in `a1/Vocabulary/audio/` for words in the new JSONs
- Generate British English (en-GB-SoniaNeural) MP3s for any missing words
- Delete obsolete MP3s in `a1/Vocabulary/audio/` that are no longer in the new JSONs
- Link `audio` entries in each lesson JSON in R2

Usage (from backend/):
    .\venv\Scripts\python.exe -m seeds.sync_a1_vocab
"""

import asyncio
import json
import re
import tempfile
from pathlib import Path

import edge_tts

from app.core.config import settings
from app.services.r2 import get_r2_client

SOURCE_DIR = Path(r"D:\Angleren A1\Vocabulary")
R2_VOCAB_PREFIX = "a1/Vocabulary/"
R2_AUDIO_PREFIX = "a1/Vocabulary/audio/"
VOICE = "en-GB-SoniaNeural"


def is_vocab_word_table(headers: list[str]) -> bool:
    h = " ".join(str(x).lower() for x in headers)
    has_word = "բառ" in h or "word" in h or "number" in h
    has_trans = "տառադարձ" in h or "transcription" in h or "թարգման" in h or "translation" in h
    is_sentence = "նախադասություն" in h or "sentence" in h or "օրինակ" in h or "example" in h
    return has_word and has_trans and not is_sentence


def extract_vocab_words(lesson: dict) -> list[str]:
    words: list[str] = []
    seen: set[str] = set()

    for block in lesson.get("blocks", []):
        if block.get("type") != "table":
            continue
        headers = [str(h) for h in block.get("headers", [])]
        if not is_vocab_word_table(headers):
            continue

        word_col = 1 if headers and ("number" in headers[0].lower() or "#" in headers[0].lower()) else 0

        for row in block.get("rows", []):
            if not row or len(row) <= word_col:
                continue
            cell = row[word_col]
            raw = cell.get("text", "") if isinstance(cell, dict) else str(cell)
            clean = re.sub(r"/[^/]+/", "", raw)
            clean = re.sub(r"\([^)]*\)", "", clean)
            clean = re.sub(r"\s+", " ", clean).strip()
            if not clean or clean in ("—", "-"):
                continue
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


async def main() -> None:
    if not SOURCE_DIR.exists():
        raise FileNotFoundError(f"Source directory not found: {SOURCE_DIR}")

    client = get_r2_client()
    paginator = client.get_paginator("list_objects_v2")

    # 1. List existing audio files in R2 under a1/Vocabulary/audio/
    existing_r2_keys = [
        obj["Key"]
        for page in paginator.paginate(Bucket=settings.R2_BUCKET_NAME, Prefix=R2_VOCAB_PREFIX)
        for obj in page.get("Contents", [])
    ]
    existing_audio_set = {k for k in existing_r2_keys if k.startswith(R2_AUDIO_PREFIX) and k.endswith(".mp3")}
    print(f"Existing audio files in R2: {len(existing_audio_set)}")

    # 2. Delete old JSONs under a1/Vocabulary/ (keep audio/ for now)
    old_jsons = [k for k in existing_r2_keys if k.endswith(".json")]
    if old_jsons:
        for i in range(0, len(old_jsons), 1000):
            client.delete_objects(
                Bucket=settings.R2_BUCKET_NAME,
                Delete={"Objects": [{"Key": k} for k in old_jsons[i : i + 1000]]},
            )
        print(f"Deleted {len(old_jsons)} old JSONs from R2.")

    # 3. Process local JSONs, keep/generate word audio, upload JSONs
    local_jsons = sorted(p for p in SOURCE_DIR.rglob("*.json") if p.is_file())
    needed_audio_keys: set[str] = set()
    generated_count = 0

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp_path = Path(tmpdir)
        for json_path in local_jsons:
            rel = json_path.relative_to(SOURCE_DIR).as_posix()
            r2_json_key = f"{R2_VOCAB_PREFIX}{rel}"
            lesson = json.loads(json_path.read_text(encoding="utf-8"))

            words_list = lesson.get("words", [])
            if isinstance(words_list, list) and words_list:
                for w in words_list:
                    word = str(w.get("word", "")).strip()
                    if not word or not re.search(r"[A-Za-z]", word):
                        continue
                    slug = slugify(word)
                    audio_key = f"{R2_AUDIO_PREFIX}{slug}.mp3"
                    needed_audio_keys.add(audio_key)

                    if audio_key not in existing_audio_set:
                        local_mp3 = tmp_path / f"{slug}.mp3"
                        await edge_tts.Communicate(word, VOICE).save(str(local_mp3))
                        client.upload_file(
                            Filename=str(local_mp3),
                            Bucket=settings.R2_BUCKET_NAME,
                            Key=audio_key,
                            ExtraArgs={"ContentType": "audio/mpeg"},
                        )
                        existing_audio_set.add(audio_key)
                        generated_count += 1

                    w["audio"] = {"label": word, "r2_key": audio_key}
                audio_count = len(words_list)
            else:
                words = extract_vocab_words(lesson)
                audio_entries = []
                for word in words:
                    slug = slugify(word)
                    audio_key = f"{R2_AUDIO_PREFIX}{slug}.mp3"
                    needed_audio_keys.add(audio_key)

                    if audio_key not in existing_audio_set:
                        local_mp3 = tmp_path / f"{slug}.mp3"
                        await edge_tts.Communicate(word, VOICE).save(str(local_mp3))
                        client.upload_file(
                            Filename=str(local_mp3),
                            Bucket=settings.R2_BUCKET_NAME,
                            Key=audio_key,
                            ExtraArgs={"ContentType": "audio/mpeg"},
                        )
                        existing_audio_set.add(audio_key)
                        generated_count += 1

                    audio_entries.append({
                        "id": slug,
                        "label": word,
                        "r2_key": audio_key,
                    })
                lesson["audio"] = audio_entries
                audio_count = len(audio_entries)

            client.put_object(
                Bucket=settings.R2_BUCKET_NAME,
                Key=r2_json_key,
                Body=json.dumps(lesson, ensure_ascii=False, indent=2).encode("utf-8"),
                ContentType="application/json; charset=utf-8",
            )
            print(f"Uploaded {r2_json_key}: {audio_count} words")

    # 4. Delete obsolete audio files not in needed_audio_keys
    obsolete_audio = sorted(existing_audio_set - needed_audio_keys)
    if obsolete_audio:
        for i in range(0, len(obsolete_audio), 1000):
            client.delete_objects(
                Bucket=settings.R2_BUCKET_NAME,
                Delete={"Objects": [{"Key": k} for k in obsolete_audio[i : i + 1000]]},
            )
    print(
        f"\nDone! Kept {len(needed_audio_keys) - generated_count} existing MP3s, "
        f"generated {generated_count} new MP3s, deleted {len(obsolete_audio)} obsolete MP3s."
    )


if __name__ == "__main__":
    asyncio.run(main())
