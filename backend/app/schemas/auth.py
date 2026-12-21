from datetime import datetime
from typing import Any, Literal
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    role: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ForgotPasswordResponse(BaseModel):
    message: str
    reset_token: str | None = None


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class MessageResponse(BaseModel):
    message: str


CefrLevel = Literal["A0", "A1", "A2", "B1", "B2"]


class GuestTestScoreItem(BaseModel):
    test_id: str = Field(min_length=1, max_length=255)
    score: float = Field(ge=0.0, le=100.0)
    answers: dict[str, Any] = Field(default_factory=dict)


class GuestMigrationRequest(BaseModel):
    version: int = 1
    placement_level: CefrLevel | None = None
    card_order: list[str] = Field(default_factory=list)
    completed_lessons: list[str] = Field(default_factory=list)
    test_scores: list[GuestTestScoreItem] = Field(default_factory=list)
    bookmarked_words: list[str] = Field(default_factory=list)


class GuestMigrationResponse(BaseModel):
    migrated: bool = True
    preferences_updated: bool
    lessons_merged: int
    tests_merged: int
    bookmarks_merged: int
    current_level: str
    card_layout_order: list[str]
