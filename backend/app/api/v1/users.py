from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User, UserPreferences
from app.schemas.auth import CefrLevel
from app.schemas.preferences import (
    InterfaceLang,
    SuggestionTrack,
    TopicSuggestionsResponse,
    UserPreferencesResponse,
    UserPreferencesUpdate,
)
from app.services.guest_migration import VALID_CARD_SLUGS, _dedupe_preserve_order
from app.services.topic_suggestions import build_topic_suggestions

router = APIRouter(prefix="/users", tags=["Users & Preferences"])

VALID_LEVELS: set[str] = {"A0", "A1", "A2", "B1", "B2"}
VALID_LANGS: set[str] = {"en", "hy", "ru"}


async def _get_or_create_preferences(db: AsyncSession, user: User) -> UserPreferences:
    result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == user.id)
    )
    prefs = result.scalar_one_or_none()
    if prefs is None:
        prefs = UserPreferences(
            user_id=user.id,
            display_name=None,
            interface_lang="en",
            current_level="A0",
            target_level="B2",
            interests=[],
            card_layout_order=[],
        )
        db.add(prefs)
        await db.commit()
    return prefs


def _serialize_preferences(user: User, prefs: UserPreferences) -> UserPreferencesResponse:
    lang: InterfaceLang = (
        prefs.interface_lang if prefs.interface_lang in VALID_LANGS else "en"  # type: ignore[assignment]
    )
    curr_lvl: CefrLevel = (
        prefs.current_level if prefs.current_level in VALID_LEVELS else "A0"  # type: ignore[assignment]
    )
    targ_lvl: CefrLevel = (
        prefs.target_level if prefs.target_level in VALID_LEVELS else "B2"  # type: ignore[assignment]
    )
    return UserPreferencesResponse(
        user_id=user.id,
        email=user.email,
        display_name=prefs.display_name,
        interface_lang=lang,
        current_level=curr_lvl,
        target_level=targ_lvl,
        interests=list(prefs.interests or []),
        card_layout_order=list(prefs.card_layout_order or []),
    )


@router.get("/me/preferences", response_model=UserPreferencesResponse)
async def get_my_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve the authenticated user's profile and learning preferences."""
    prefs = await _get_or_create_preferences(db, current_user)
    return _serialize_preferences(current_user, prefs)


@router.patch("/me/preferences", response_model=UserPreferencesResponse)
async def update_my_preferences(
    payload: UserPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Partially update the authenticated user's profile and learning preferences."""
    prefs = await _get_or_create_preferences(db, current_user)
    provided_fields = payload.model_fields_set

    if "display_name" in provided_fields:
        prefs.display_name = payload.display_name

    if "interface_lang" in provided_fields and payload.interface_lang is not None:
        prefs.interface_lang = payload.interface_lang

    if "current_level" in provided_fields and payload.current_level is not None:
        prefs.current_level = payload.current_level

    if "target_level" in provided_fields and payload.target_level is not None:
        prefs.target_level = payload.target_level

    if "interests" in provided_fields and payload.interests is not None:
        prefs.interests = payload.interests

    if "card_layout_order" in provided_fields and payload.card_layout_order is not None:
        cleaned_order = [
            slug
            for slug in _dedupe_preserve_order(
                [s.strip().lower() for s in payload.card_layout_order]
            )
            if slug in VALID_CARD_SLUGS
        ]
        prefs.card_layout_order = cleaned_order

    await db.commit()
    return _serialize_preferences(current_user, prefs)


@router.get("/me/topic-suggestions", response_model=TopicSuggestionsResponse)
async def get_my_topic_suggestions(
    track: SuggestionTrack = Query(default="writing"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate AI Writing or Speaking topic suggestions tailored immediately to the user's
    persisted user_preferences (target_level, interests, display_name).
    """
    prefs = await _get_or_create_preferences(db, current_user)
    effective_level: CefrLevel = (
        prefs.target_level if prefs.target_level in VALID_LEVELS else "B2"  # type: ignore[assignment]
    )
    return build_topic_suggestions(
        track=track,
        target_level=effective_level,
        interests=list(prefs.interests or []),
        display_name=prefs.display_name,
    )
