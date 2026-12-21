import json

from fastapi import APIRouter, HTTPException, Query

from app.core.config import settings
from app.services.r2 import build_r2_public_url, get_r2_client

router = APIRouter(prefix="/a1", tags=["A1 Content"])


@router.get("")
async def get_a1_content(
    track: str = Query(default="Vocabulary", description="Track folder in R2 under a1/, e.g. Vocabulary, Grammar, Reading"),
):
    """Fetch structured A1 lessons directly from Cloudflare R2."""
    prefix = f"a1/{track.strip('/')}/"
    try:
        client = get_r2_client()
        paginator = client.get_paginator("list_objects_v2")
        keys = sorted(
            obj["Key"]
            for page in paginator.paginate(Bucket=settings.R2_BUCKET_NAME, Prefix=prefix)
            for obj in page.get("Contents", [])
            if obj["Key"].endswith(".json")
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Failed to connect to R2: {exc}") from exc

    lessons = []
    for key in keys:
        obj = client.get_object(Bucket=settings.R2_BUCKET_NAME, Key=key)
        lesson = json.loads(obj["Body"].read().decode("utf-8"))

        if "audio" in lesson and isinstance(lesson["audio"], list):
            lesson["audio"] = [
                {
                    **a,
                    "url": build_r2_public_url(a["r2_key"]) if "r2_key" in a else a.get("url", ""),
                }
                for a in lesson["audio"]
            ]
        if "words" in lesson and isinstance(lesson["words"], list):
            for w in lesson["words"]:
                if isinstance(w, dict) and isinstance(w.get("audio"), dict) and "r2_key" in w["audio"]:
                    w["audio"]["url"] = build_r2_public_url(w["audio"]["r2_key"])
        lessons.append(lesson)

    lessons.sort(key=lambda x: x.get("number", 0))

    return {
        "level": "A1",
        "track": track.lower(),
        "total_lessons": len(lessons),
        "lessons": lessons,
    }
