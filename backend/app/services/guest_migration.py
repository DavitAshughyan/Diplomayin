import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.content import Lesson, VocabBookmark, VocabularyItem
from app.models.learning import TestAttempt, UserProgress
from app.models.user import User, UserPreferences
from app.schemas.auth import GuestMigrationRequest, GuestMigrationResponse

VALID_CARD_SLUGS = {
    "grammar",
    "vocabulary",
    "listening",
    "reading",
    "writing",
    "speaking",
    "songs",
    "exams",
}


def _dedupe_preserve_order(items: list) -> list:
    seen: set = set()
    output: list = []
    for item in items:
        if item not in seen:
            seen.add(item)
            output.append(item)
    return output


def _try_parse_uuid(raw: str | uuid.UUID) -> uuid.UUID | None:
    if isinstance(raw, uuid.UUID):
        return raw
    try:
        return uuid.UUID(str(raw).strip())
    except (ValueError, TypeError):
        return None


async def migrate_guest_state(
    db: AsyncSession,
    user: User,
    payload: GuestMigrationRequest,
) -> GuestMigrationResponse:
    """
    Idempotently merge guest Local Storage state (lewa_guest_state_v1) into PostgreSQL.

    - Updates UserPreferences (placement_level, card_order) without overwriting existing custom choices.
    - Inserts/upgrades UserProgress for valid Lesson IDs without creating duplicates.
    - Inserts non-duplicate TestAttempt rows for valid Lesson IDs.
    - Inserts non-duplicate VocabBookmark rows for valid VocabularyItem IDs.
    """
    prefs_result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == user.id)
    )
    prefs = prefs_result.scalar_one_or_none()
    is_new_prefs = False
    if prefs is None:
        prefs = UserPreferences(
            user_id=user.id,
            interface_lang="en",
            current_level="A0",
            target_level="B2",
            interests=[],
            card_layout_order=[],
        )
        db.add(prefs)
        is_new_prefs = True

    preferences_updated = False

    if payload.placement_level:
        current = prefs.current_level or "A0"
        if (is_new_prefs or current == "A0") and current != payload.placement_level:
            prefs.current_level = payload.placement_level
            preferences_updated = True

    cleaned_card_order = [
        slug
        for slug in _dedupe_preserve_order([s.strip().lower() for s in payload.card_order])
        if slug in VALID_CARD_SLUGS
    ]
    if cleaned_card_order and not prefs.card_layout_order:
        prefs.card_layout_order = cleaned_card_order
        preferences_updated = True

    lessons_merged = 0
    tests_merged = 0
    bookmarks_merged = 0

    # Validate candidate lesson IDs against lessons table to prevent FK violations
    parsed_completed = [
        uid for raw in payload.completed_lessons if (uid := _try_parse_uuid(raw)) is not None
    ]
    deduped_completed: list[uuid.UUID] = _dedupe_preserve_order(parsed_completed)

    parsed_test_scores: list[tuple[uuid.UUID, float, dict]] = []
    for item in payload.test_scores:
        tid = _try_parse_uuid(item.test_id)
        if tid is not None:
            parsed_test_scores.append((tid, float(item.score), item.answers or {}))

    candidate_lesson_ids: set[uuid.UUID] = set(deduped_completed) | {
        tid for tid, _, _ in parsed_test_scores
    }

    if candidate_lesson_ids:
        valid_lessons_res = await db.execute(
            select(Lesson.id).where(Lesson.id.in_(candidate_lesson_ids))
        )
        valid_lesson_ids: set[uuid.UUID] = set(valid_lessons_res.scalars().all())

        if valid_lesson_ids:
            existing_progress_res = await db.execute(
                select(UserProgress).where(
                    UserProgress.user_id == user.id,
                    UserProgress.lesson_id.in_(valid_lesson_ids),
                )
            )
            progress_by_lesson: dict[uuid.UUID, UserProgress] = {
                row.lesson_id: row for row in existing_progress_res.scalars().all()
            }

            for lesson_id in deduped_completed:
                if lesson_id not in valid_lesson_ids:
                    continue
                existing_row = progress_by_lesson.get(lesson_id)
                if existing_row is None:
                    new_progress = UserProgress(
                        user_id=user.id,
                        lesson_id=lesson_id,
                        status="completed",
                    )
                    db.add(new_progress)
                    progress_by_lesson[lesson_id] = new_progress
                    lessons_merged += 1
                elif existing_row.status != "completed":
                    existing_row.status = "completed"
                    lessons_merged += 1

            valid_test_items = [
                (tid, score_val, answers)
                for tid, score_val, answers in parsed_test_scores
                if tid in valid_lesson_ids
            ]
            if valid_test_items:
                test_lesson_ids = {tid for tid, _, _ in valid_test_items}
                existing_attempts_res = await db.execute(
                    select(TestAttempt).where(
                        TestAttempt.user_id == user.id,
                        TestAttempt.lesson_id.in_(test_lesson_ids),
                    )
                )
                existing_attempt_keys: set[tuple[uuid.UUID, float]] = {
                    (att.lesson_id, round(float(att.score_percent), 4))
                    for att in existing_attempts_res.scalars().all()
                }

                for tid, score_val, answers in valid_test_items:
                    attempt_key = (tid, round(score_val, 4))
                    if attempt_key not in existing_attempt_keys:
                        db.add(
                            TestAttempt(
                                user_id=user.id,
                                lesson_id=tid,
                                answers=answers,
                                score_percent=score_val,
                            )
                        )
                        existing_attempt_keys.add(attempt_key)
                        tests_merged += 1

                    existing_row = progress_by_lesson.get(tid)
                    if existing_row is None:
                        new_progress = UserProgress(
                            user_id=user.id,
                            lesson_id=tid,
                            status="completed",
                            score_percent=score_val,
                        )
                        db.add(new_progress)
                        progress_by_lesson[tid] = new_progress
                    else:
                        if (
                            existing_row.score_percent is None
                            or score_val > existing_row.score_percent
                        ):
                            existing_row.score_percent = score_val
                        if existing_row.status != "completed":
                            existing_row.status = "completed"

    # Bookmarked vocabulary items
    parsed_words = [
        uid for raw in payload.bookmarked_words if (uid := _try_parse_uuid(raw)) is not None
    ]
    deduped_words: list[uuid.UUID] = _dedupe_preserve_order(parsed_words)
    if deduped_words:
        valid_words_res = await db.execute(
            select(VocabularyItem.id).where(VocabularyItem.id.in_(set(deduped_words)))
        )
        valid_word_ids: set[uuid.UUID] = set(valid_words_res.scalars().all())

        if valid_word_ids:
            existing_bookmarks_res = await db.execute(
                select(VocabBookmark.vocab_item_id).where(
                    VocabBookmark.user_id == user.id,
                    VocabBookmark.vocab_item_id.in_(valid_word_ids),
                )
            )
            existing_bookmarks: set[uuid.UUID] = set(existing_bookmarks_res.scalars().all())

            for word_id in deduped_words:
                if word_id in valid_word_ids and word_id not in existing_bookmarks:
                    db.add(VocabBookmark(user_id=user.id, vocab_item_id=word_id))
                    existing_bookmarks.add(word_id)
                    bookmarks_merged += 1

    await db.commit()

    return GuestMigrationResponse(
        migrated=True,
        preferences_updated=preferences_updated,
        lessons_merged=lessons_merged,
        tests_merged=tests_merged,
        bookmarks_merged=bookmarks_merged,
        current_level=prefs.current_level or "A0",
        card_layout_order=list(prefs.card_layout_order or []),
    )
