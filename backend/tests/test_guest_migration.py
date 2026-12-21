from dataclasses import dataclass, field
from datetime import datetime, timezone
import uuid

import httpx
import pytest
import pytest_asyncio

from app.core.database import get_db
from app.main import app
from app.models.content import Lesson, VocabBookmark, VocabularyItem
from app.models.learning import TestAttempt as DbTestAttempt, UserProgress
from app.models.user import User, UserPreferences


class FakeScalars:
    def __init__(self, items: list):
        self._items = items

    def all(self) -> list:
        return list(self._items)


class FakeResult:
    def __init__(self, items: list):
        self._items = items

    def scalar_one_or_none(self):
        return self._items[0] if self._items else None

    def scalars(self) -> FakeScalars:
        return FakeScalars(self._items)


@dataclass
class InMemoryStore:
    users: dict[uuid.UUID, User] = field(default_factory=dict)
    preferences: dict[uuid.UUID, UserPreferences] = field(default_factory=dict)
    lessons: dict[uuid.UUID, Lesson] = field(default_factory=dict)
    vocab_items: dict[uuid.UUID, VocabularyItem] = field(default_factory=dict)
    progress: list[UserProgress] = field(default_factory=list)
    test_attempts: list[DbTestAttempt] = field(default_factory=list)
    bookmarks: list[VocabBookmark] = field(default_factory=list)


class MigrationFakeSession:
    """In-memory AsyncSession double enforcing FKs and unique constraints for migration tests."""

    def __init__(self, store: InMemoryStore):
        self.store = store
        self._pending: list[object] = []

    async def execute(self, statement):
        await self.flush()
        sql = str(statement)
        params = statement.compile().params

        def extract_uuids(prefix: str) -> set[uuid.UUID]:
            out: set[uuid.UUID] = set()
            for k, v in params.items():
                if prefix in k:
                    if isinstance(v, (list, tuple, set)):
                        out.update(x if isinstance(x, uuid.UUID) else uuid.UUID(str(x)) for x in v)
                    elif v is not None:
                        out.add(v if isinstance(v, uuid.UUID) else uuid.UUID(str(v)))
            return out

        if "FROM users" in sql:
            for k, v in params.items():
                if "email" in k:
                    matches = [u for u in self.store.users.values() if u.email == v]
                    return FakeResult(matches)
                if "id" in k:
                    uid = v if isinstance(v, uuid.UUID) else uuid.UUID(str(v))
                    u = self.store.users.get(uid)
                    return FakeResult([u] if u else [])
            return FakeResult([])

        if "FROM user_preferences" in sql:
            uids = extract_uuids("user_id")
            matches = [p for uid, p in self.store.preferences.items() if uid in uids]
            return FakeResult(matches)

        if "FROM lessons" in sql:
            lids = extract_uuids("id")
            matches = [lid for lid in self.store.lessons if lid in lids]
            return FakeResult(matches)

        if "FROM user_progress" in sql:
            uids = extract_uuids("user_id")
            lids = extract_uuids("lesson_id")
            matches = [
                row
                for row in self.store.progress
                if row.user_id in uids and row.lesson_id in lids
            ]
            return FakeResult(matches)

        if "FROM test_attempts" in sql:
            uids = extract_uuids("user_id")
            lids = extract_uuids("lesson_id")
            matches = [
                row
                for row in self.store.test_attempts
                if row.user_id in uids and row.lesson_id in lids
            ]
            return FakeResult(matches)

        if "FROM vocabulary_items" in sql:
            wids = extract_uuids("id")
            matches = [wid for wid in self.store.vocab_items if wid in wids]
            return FakeResult(matches)

        if "FROM vocab_bookmarks" in sql:
            uids = extract_uuids("user_id")
            wids = extract_uuids("vocab_item_id")
            matches = [
                row.vocab_item_id
                for row in self.store.bookmarks
                if row.user_id in uids and row.vocab_item_id in wids
            ]
            return FakeResult(matches)

        raise AssertionError(f"Unhandled SQL in test double: {sql}")

    def add(self, obj: object) -> None:
        self._pending.append(obj)

    async def flush(self) -> None:
        pending = list(self._pending)
        self._pending.clear()
        for obj in pending:
            if isinstance(obj, User):
                if obj.id is None:
                    obj.id = uuid.uuid4()
                if obj.created_at is None:
                    obj.created_at = datetime.now(timezone.utc)
                self.store.users[obj.id] = obj
            elif isinstance(obj, UserPreferences):
                self.store.preferences[obj.user_id] = obj
            elif isinstance(obj, UserProgress):
                assert obj.lesson_id in self.store.lessons, "FK violation: unknown lesson_id"
                for existing in self.store.progress:
                    assert not (
                        existing.user_id == obj.user_id and existing.lesson_id == obj.lesson_id
                    ), "UniqueConstraint violation on user_progress"
                if obj.id is None:
                    obj.id = uuid.uuid4()
                self.store.progress.append(obj)
            elif isinstance(obj, DbTestAttempt):
                assert obj.lesson_id in self.store.lessons, "FK violation: unknown lesson_id"
                if obj.id is None:
                    obj.id = uuid.uuid4()
                self.store.test_attempts.append(obj)
            elif isinstance(obj, VocabBookmark):
                assert obj.vocab_item_id in self.store.vocab_items, "FK violation: unknown vocab_item_id"
                for existing in self.store.bookmarks:
                    assert not (
                        existing.user_id == obj.user_id
                        and existing.vocab_item_id == obj.vocab_item_id
                    ), "UniqueConstraint violation on vocab_bookmarks"
                if obj.id is None:
                    obj.id = uuid.uuid4()
                self.store.bookmarks.append(obj)

    async def commit(self) -> None:
        await self.flush()

    async def refresh(self, obj: object) -> None:
        return None


@pytest_asyncio.fixture
async def migration_env():
    store = InMemoryStore()
    lesson_1 = uuid.uuid4()
    lesson_2 = uuid.uuid4()
    word_1 = uuid.uuid4()
    word_2 = uuid.uuid4()

    store.lessons[lesson_1] = Lesson(id=lesson_1, track="grammar", level="A1", title="Present Simple")
    store.lessons[lesson_2] = Lesson(id=lesson_2, track="exams", level="A2", title="A2 Grammar Exam")
    store.vocab_items[word_1] = VocabularyItem(
        id=word_1,
        word="resilient",
        part_of_speech="adjective",
        level="B2",
        translation_hy="դիմացկուն",
        translation_ru="устойчивый",
    )
    store.vocab_items[word_2] = VocabularyItem(
        id=word_2,
        word="journey",
        part_of_speech="noun",
        level="A2",
        translation_hy="ճանապարհորդություն",
        translation_ru="путешествие",
    )

    async def override_get_db():
        yield MigrationFakeSession(store)

    app.dependency_overrides[get_db] = override_get_db
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac, store, (lesson_1, lesson_2), (word_1, word_2)
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_migrate_guest_requires_authentication(migration_env):
    ac, _, _, _ = migration_env
    res = await ac.post("/api/v1/auth/migrate-guest", json={"version": 1})
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_migrate_guest_idempotent_merge_and_fk_safety(migration_env):
    ac, store, (lesson_1, lesson_2), (word_1, word_2) = migration_env

    reg = await ac.post(
        "/api/v1/auth/register",
        json={"email": "guest-migrator@example.com", "password": "Password123!"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    user_id = uuid.UUID(reg.json()["user"]["id"])

    stale_lesson = uuid.uuid4()
    stale_word = uuid.uuid4()

    payload = {
        "version": 1,
        "placement_level": "A2",
        "card_order": ["songs", "grammar", "vocabulary", "songs", "invalid-track"],
        "completed_lessons": [str(lesson_1), str(lesson_1), str(stale_lesson), "uuid-1"],
        "test_scores": [
            {"test_id": str(lesson_2), "score": 85},
            {"test_id": str(lesson_2), "score": 85},
            {"test_id": str(stale_lesson), "score": 95},
            {"test_id": "a1-reading-1", "score": 100},
        ],
        "bookmarked_words": [str(word_1), str(word_2), str(word_1), str(stale_word), "uuid-word-1"],
    }

    first_res = await ac.post(
        "/api/v1/auth/migrate-guest",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert first_res.status_code == 200
    first_data = first_res.json()
    assert first_data["migrated"] is True
    assert first_data["preferences_updated"] is True
    assert first_data["lessons_merged"] == 1
    assert first_data["tests_merged"] == 1
    assert first_data["bookmarks_merged"] == 2
    assert first_data["current_level"] == "A2"
    assert first_data["card_layout_order"] == ["songs", "grammar", "vocabulary"]

    assert store.preferences[user_id].current_level == "A2"
    assert store.preferences[user_id].card_layout_order == ["songs", "grammar", "vocabulary"]
    assert len(store.progress) == 2
    assert len(store.test_attempts) == 1
    assert len(store.bookmarks) == 2

    # Second identical call must be completely idempotent (0 new rows, no duplicates)
    second_res = await ac.post(
        "/api/v1/auth/migrate-guest",
        json=payload,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert second_res.status_code == 200
    second_data = second_res.json()
    assert second_data["preferences_updated"] is False
    assert second_data["lessons_merged"] == 0
    assert second_data["tests_merged"] == 0
    assert second_data["bookmarks_merged"] == 0

    assert len(store.progress) == 2
    assert len(store.test_attempts) == 1
    assert len(store.bookmarks) == 2


@pytest.mark.asyncio
async def test_migrate_guest_preserves_existing_custom_preferences(migration_env):
    ac, store, (lesson_1, _), (word_1, _) = migration_env

    reg = await ac.post(
        "/api/v1/auth/register",
        json={"email": "veteran@example.com", "password": "Password123!"},
    )
    token = reg.json()["access_token"]
    user_id = uuid.UUID(reg.json()["user"]["id"])

    # Simulate an existing account that already customized level and card layout
    store.preferences[user_id].current_level = "B1"
    store.preferences[user_id].card_layout_order = ["exams", "reading"]

    res = await ac.post(
        "/api/v1/auth/migrate-guest",
        json={
            "version": 1,
            "placement_level": "A1",
            "card_order": ["grammar", "songs"],
            "completed_lessons": [str(lesson_1)],
            "test_scores": [],
            "bookmarked_words": [str(word_1)],
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["preferences_updated"] is False
    assert data["current_level"] == "B1"
    assert data["card_layout_order"] == ["exams", "reading"]
    assert data["lessons_merged"] == 1
    assert data["bookmarks_merged"] == 1
