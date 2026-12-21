import httpx
import pytest
import pytest_asyncio

from app.core.database import get_db
from app.main import app
from tests.test_guest_migration import InMemoryStore, MigrationFakeSession


@pytest_asyncio.fixture
async def prefs_client():
    store = InMemoryStore()

    async def override_get_db():
        yield MigrationFakeSession(store)

    app.dependency_overrides[get_db] = override_get_db
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac, store
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_preferences_require_authentication(prefs_client):
    ac, _ = prefs_client
    get_res = await ac.get("/api/v1/users/me/preferences")
    assert get_res.status_code == 401

    patch_res = await ac.patch(
        "/api/v1/users/me/preferences",
        json={"display_name": "Unauthorized"},
    )
    assert patch_res.status_code == 401


@pytest.mark.asyncio
async def test_get_patch_preferences_and_immediate_topic_suggestions(prefs_client):
    ac, store = prefs_client

    reg = await ac.post(
        "/api/v1/auth/register",
        json={"email": "learner@example.com", "password": "Password123!"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Default preferences
    initial_res = await ac.get("/api/v1/users/me/preferences", headers=headers)
    assert initial_res.status_code == 200
    initial = initial_res.json()
    assert initial["email"] == "learner@example.com"
    assert initial["display_name"] is None
    assert initial["interface_lang"] == "en"
    assert initial["target_level"] == "B2"
    assert initial["interests"] == []

    # Default topic suggestions before setting interests
    default_writing = await ac.get(
        "/api/v1/users/me/topic-suggestions?track=writing", headers=headers
    )
    assert default_writing.status_code == 200
    assert default_writing.json()["personalized"] is False
    assert default_writing.json()["effective_level"] == "B2"

    # 2. PATCH preferences (with case-insensitive duplicate interest cleanup)
    patch_res = await ac.patch(
        "/api/v1/users/me/preferences",
        headers=headers,
        json={
            "display_name": "  Vahram  ",
            "interface_lang": "hy",
            "current_level": "A2",
            "target_level": "B1",
            "interests": ["Technology", "travel", "technology", "Space Exploration"],
            "card_layout_order": ["writing", "speaking", "grammar", "writing"],
        },
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["display_name"] == "Vahram"
    assert updated["interface_lang"] == "hy"
    assert updated["current_level"] == "A2"
    assert updated["target_level"] == "B1"
    assert updated["interests"] == ["Technology", "travel", "Space Exploration"]
    assert updated["card_layout_order"] == ["writing", "speaking", "grammar"]

    # Confirm persistence on subsequent GET and in store
    persisted_res = await ac.get("/api/v1/users/me/preferences", headers=headers)
    assert persisted_res.status_code == 200
    persisted = persisted_res.json()
    assert persisted == updated
    assert len(store.preferences) == 1

    # 3. Verify immediate effect on AI Writing & Speaking topic suggestions
    writing_res = await ac.get(
        "/api/v1/users/me/topic-suggestions?track=writing", headers=headers
    )
    assert writing_res.status_code == 200
    writing_data = writing_res.json()
    assert writing_data["personalized"] is True
    assert writing_data["effective_level"] == "B1"
    assert writing_data["display_name"] == "Vahram"
    assert [s["interest"] for s in writing_data["suggestions"]] == [
        "Technology",
        "travel",
        "Space Exploration",
    ]
    assert all(s["level"] == "B1" for s in writing_data["suggestions"])
    assert "Vahram," in writing_data["suggestions"][0]["prompt"]

    speaking_res = await ac.get(
        "/api/v1/users/me/topic-suggestions?track=speaking", headers=headers
    )
    assert speaking_res.status_code == 200
    speaking_data = speaking_res.json()
    assert speaking_data["personalized"] is True
    assert speaking_data["effective_level"] == "B1"
    assert [s["interest"] for s in speaking_data["suggestions"]] == [
        "Technology",
        "travel",
        "Space Exploration",
    ]
