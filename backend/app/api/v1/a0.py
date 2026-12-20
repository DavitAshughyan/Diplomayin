import json

from fastapi import APIRouter, HTTPException

from app.core.config import settings
from app.services.r2 import build_r2_public_url, get_r2_client

router = APIRouter(prefix="/a0", tags=["A0 Content"])

R2_LESSONS_PREFIX = "a0/lessons/lesson_"


@router.get("")
async def get_a0_content():
    """Fetch structured A0 Grammar lessons directly from Cloudflare R2."""
    try:
        client = get_r2_client()
        paginator = client.get_paginator("list_objects_v2")
        all_keys = [
            obj["Key"]
            for page in paginator.paginate(Bucket=settings.R2_BUCKET_NAME, Prefix="a0/")
            for obj in page.get("Contents", [])
        ]
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Failed to connect to R2: {exc}") from exc

    keys = sorted(k for k in all_keys if k.startswith(R2_LESSONS_PREFIX) and k.endswith(".json"))
    audio_keys_set = {k for k in all_keys if k.endswith((".mp3", ".m4a"))}
    audio_by_name = {k.rsplit("/", 1)[-1].lower(): k for k in audio_keys_set}

    def resolve_audio_url(raw_key: str, label: str = "") -> str:
        normalized = raw_key.replace("Angleren A0/Grammar/", "a0/")
        if normalized in audio_keys_set:
            return build_r2_public_url(normalized)
        filename = normalized.rsplit("/", 1)[-1].lower()
        if filename in audio_by_name:
            return build_r2_public_url(audio_by_name[filename])
        prefixed = f"pronunciation_en_{filename}"
        if prefixed in audio_by_name:
            return build_r2_public_url(audio_by_name[prefixed])
        return build_r2_public_url(normalized)

    grammar = []
    for key in keys:
        obj = client.get_object(Bucket=settings.R2_BUCKET_NAME, Key=key)
        lesson = json.loads(obj["Body"].read().decode("utf-8"))

        if "audio" in lesson:
            lesson["audio"] = [
                {
                    "label": a["label"],
                    "url": resolve_audio_url(a["r2_key"], a.get("label", "")),
                }
                for a in lesson["audio"]
            ]
        if "alphabet_audio" in lesson:
            lesson["alphabet_audio"] = [
                {
                    "letter": a["letter"],
                    "url": resolve_audio_url(a["r2_key"], a.get("letter", "")),
                }
                for a in lesson["alphabet_audio"]
            ]
        grammar.append(lesson)

    grammar.sort(key=lambda x: x["number"])

    return {
        "level": "A0",
        "track": "grammar",
        "total_lessons": len(grammar),
        "grammar": grammar,
    }
