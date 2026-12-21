from typing import Literal
import uuid

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.auth import CefrLevel

InterfaceLang = Literal["en", "hy", "ru"]
SuggestionTrack = Literal["writing", "speaking"]


class UserPreferencesResponse(BaseModel):
    user_id: uuid.UUID
    email: EmailStr
    display_name: str | None = None
    interface_lang: InterfaceLang = "en"
    current_level: CefrLevel = "A0"
    target_level: CefrLevel = "B2"
    interests: list[str] = Field(default_factory=list)
    card_layout_order: list[str] = Field(default_factory=list)


class UserPreferencesUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=100)
    interface_lang: InterfaceLang | None = None
    current_level: CefrLevel | None = None
    target_level: CefrLevel | None = None
    interests: list[str] | None = Field(default=None, max_length=20)
    card_layout_order: list[str] | None = Field(default=None, max_length=20)

    @field_validator("display_name")
    @classmethod
    def normalize_display_name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        stripped = v.strip()
        return stripped if stripped else None

    @field_validator("interests")
    @classmethod
    def normalize_interests(cls, v: list[str] | None) -> list[str] | None:
        if v is None:
            return None
        seen: set[str] = set()
        cleaned: list[str] = []
        for raw in v:
            item = raw.strip()
            if not item:
                continue
            item = item[:60]
            key = item.lower()
            if key not in seen:
                seen.add(key)
                cleaned.append(item)
        return cleaned


class TopicSuggestionItem(BaseModel):
    id: str
    interest: str
    level: CefrLevel
    title: str
    prompt: str


class TopicSuggestionsResponse(BaseModel):
    track: SuggestionTrack
    effective_level: CefrLevel
    display_name: str | None = None
    interests: list[str]
    personalized: bool
    suggestions: list[TopicSuggestionItem]
