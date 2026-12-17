import json

from fastapi import APIRouter, HTTPException

from app.core.config import settings
from app.services.r2 import build_r2_public_url, get_r2_client

router = APIRouter(prefix="/a0", tags=["A0 Content"])

R2_LESSONS_PREFIX = "a0/Qerakanutyun/lessons/lesson_"


@router.get("")
async def get_a0_content():
    """Fetch structured A0 Grammar lessons directly from Cloudflare R2."""
    try:
        client = get_r2_client()
        response = client.list_objects_v2(
            Bucket=settings.R2_BUCKET_NAME,
            Prefix=R2_LESSONS_PREFIX,
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Failed to connect to R2: {exc}") from exc

    keys = sorted(
        obj["Key"]
        for obj in response.get("Contents", [])
        if obj["Key"].endswith(".json")
    )

    grammar = []
    for key in keys:
        obj = client.get_object(Bucket=settings.R2_BUCKET_NAME, Key=key)
        lesson = json.loads(obj["Body"].read().decode("utf-8"))

        if "audio" in lesson:
            lesson["audio"] = [
                {"label": a["label"], "url": build_r2_public_url(a["r2_key"])}
                for a in lesson["audio"]
            ]
        if "alphabet_audio" in lesson:
            lesson["alphabet_audio"] = [
                {"letter": a["letter"], "url": build_r2_public_url(a["r2_key"])}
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
