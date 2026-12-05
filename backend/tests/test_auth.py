from datetime import datetime, timedelta, timezone
import uuid

import httpx
import pytest
import pytest_asyncio

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
)
from app.main import app
from app.models.user import User, UserPreferences


class FakeScalarResult:
    def __init__(self, value):
        self._value = value

    def scalar_one_or_none(self):
        return self._value


class FakeAsyncSession:
    """Minimal in-memory async SQLAlchemy session double for auth tests."""

    def __init__(self, store: dict[uuid.UUID, User]):
        self.store = store
        self._pending: list[object] = []

    async def execute(self, statement):
        # Inspect compiled criteria parameters to match either User.email or User.id
        params = statement.compile().params
        for key, value in params.items():
            if "email" in key:
                for user in self.store.values():
                    if user.email == value:
                        return FakeScalarResult(user)
                return FakeScalarResult(None)
            if "id" in key:
                target_id = value if isinstance(value, uuid.UUID) else uuid.UUID(str(value))
                return FakeScalarResult(self.store.get(target_id))
        return FakeScalarResult(None)

    def add(self, obj: object) -> None:
        self._pending.append(obj)

    async def flush(self) -> None:
        for obj in self._pending:
            if isinstance(obj, User):
                if obj.id is None:
                    obj.id = uuid.uuid4()
                if obj.created_at is None:
                    obj.created_at = datetime.now(timezone.utc)
                self.store[obj.id] = obj
            elif isinstance(obj, UserPreferences):
                pass

    async def commit(self) -> None:
        await self.flush()
        self._pending.clear()

    async def refresh(self, obj: object) -> None:
        return None


@pytest_asyncio.fixture
async def client():
    user_store: dict[uuid.UUID, User] = {}

    async def override_get_db():
        yield FakeAsyncSession(user_store)

    app.dependency_overrides[get_db] = override_get_db
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac, user_store
    app.dependency_overrides.clear()


def test_argon2_password_hashing():
    hashed = hash_password("SuperSecret123!")
    assert hashed.startswith("$argon2")
    assert verify_password("SuperSecret123!", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


@pytest.mark.asyncio
async def test_register_login_refresh_logout_flow(client):
    ac, _ = client

    # Register
    reg_res = await ac.post(
        "/api/v1/auth/register",
        json={"email": "Alice@Example.com", "password": "Password123!"},
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["access_token"]
    assert reg_data["token_type"] == "bearer"
    assert reg_data["user"]["email"] == "alice@example.com"
    assert "refresh_token" in reg_res.cookies

    # Duplicate registration fails with 409
    dup_res = await ac.post(
        "/api/v1/auth/register",
        json={"email": "alice@example.com", "password": "Password123!"},
    )
    assert dup_res.status_code == 409

    # Login with wrong password fails with 401
    bad_login = await ac.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Login with valid credentials succeeds
    login_res = await ac.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "Password123!"},
    )
    assert login_res.status_code == 200
    login_data = login_res.json()
    access_token = login_data["access_token"]
    assert access_token
    assert "refresh_token" in login_res.cookies

    # Protected route succeeds with valid access token
    me_res = await ac.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "alice@example.com"

    # Refresh token seamlessly issues new access token
    refresh_res = await ac.post("/api/v1/auth/refresh")
    assert refresh_res.status_code == 200
    assert refresh_res.json()["access_token"]
    assert "refresh_token" in refresh_res.cookies

    # Logout clears refresh cookie
    logout_res = await ac.post("/api/v1/auth/logout")
    assert logout_res.status_code == 200

    # Refresh after logout fails with 401
    after_logout_refresh = await ac.post("/api/v1/auth/refresh")
    assert after_logout_refresh.status_code == 401


@pytest.mark.asyncio
async def test_protected_route_rejects_invalid_and_expired_jwts(client):
    ac, user_store = client

    # Seed a user
    reg_res = await ac.post(
        "/api/v1/auth/register",
        json={"email": "bob@example.com", "password": "Password123!"},
    )
    user_id = reg_res.json()["user"]["id"]
    assert uuid.UUID(user_id) in user_store

    # Missing Authorization header -> 401
    res_missing = await ac.get("/api/v1/auth/me")
    assert res_missing.status_code == 401

    # Invalid JWT -> 401
    res_invalid = await ac.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not.a.valid.jwt"},
    )
    assert res_invalid.status_code == 401

    # Expired JWT -> 401
    expired_token = create_access_token(
        subject=user_id,
        role="user",
        expires_delta=timedelta(seconds=-10),
    )
    res_expired = await ac.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert res_expired.status_code == 401

    # Refresh token used as Bearer access token -> 401
    refresh_as_access = create_refresh_token(subject=user_id)
    res_wrong_type = await ac.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {refresh_as_access}"},
    )
    assert res_wrong_type.status_code == 401


@pytest.mark.asyncio
async def test_forgot_and_reset_password_flow(client):
    ac, _ = client

    await ac.post(
        "/api/v1/auth/register",
        json={"email": "carol@example.com", "password": "OldPassword123!"},
    )

    # Non-existent email still returns 200 without leaking token
    missing_res = await ac.post(
        "/api/v1/auth/forgot-password",
        json={"email": "nobody@example.com"},
    )
    assert missing_res.status_code == 200
    assert missing_res.json()["reset_token"] is None

    # Existing email returns reset_token in DEBUG mode
    forgot_res = await ac.post(
        "/api/v1/auth/forgot-password",
        json={"email": "carol@example.com"},
    )
    assert forgot_res.status_code == 200
    reset_token = forgot_res.json()["reset_token"]
    assert reset_token

    # Reset password
    reset_res = await ac.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": "NewPassword456!"},
    )
    assert reset_res.status_code == 200

    # Old password fails
    old_login = await ac.post(
        "/api/v1/auth/login",
        json={"email": "carol@example.com", "password": "OldPassword123!"},
    )
    assert old_login.status_code == 401

    # New password succeeds
    new_login = await ac.post(
        "/api/v1/auth/login",
        json={"email": "carol@example.com", "password": "NewPassword456!"},
    )
    assert new_login.status_code == 200
