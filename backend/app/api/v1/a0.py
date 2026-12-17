import json
from pathlib import Path

from fastapi import APIRouter

from app.services.r2 import build_r2_public_url

router = APIRouter(prefix="/a0", tags=["A0 Content"])

LESSONS_DIR = Path(__file__).resolve().parents[3] / "seeds" / "a0_lessons"


@router.get("")
async def get_a0_content():
    """Return structured A0 Grammar lessons (from JSON) with R2 audio URLs."""
    grammar = []

    for json_file in sorted(LESSONS_DIR.glob("lesson_*.json")):
        lesson = json.loads(json_file.read_text(encoding="utf-8"))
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
