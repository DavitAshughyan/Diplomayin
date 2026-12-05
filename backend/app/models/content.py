import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    track: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    level: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content_body: Mapped[dict] = mapped_column(JSONB, nullable=False, server_default="'{}'::jsonb")
    audio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    timestamps: Mapped[list | None] = mapped_column(JSONB, nullable=True)


class VocabularyItem(Base):
    __tablename__ = "vocabulary_items"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    word: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    part_of_speech: Mapped[str] = mapped_column(String(50), nullable=False)
    level: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    theme: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    translation_hy: Mapped[str] = mapped_column(String(255), nullable=False)
    translation_ru: Mapped[str] = mapped_column(String(255), nullable=False)
    audio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    examples: Mapped[list] = mapped_column(JSONB, nullable=False, server_default="'[]'::jsonb")


class VocabBookmark(Base):
    __tablename__ = "vocab_bookmarks"
    __table_args__ = (
        UniqueConstraint("user_id", "vocab_item_id", name="uq_vocab_bookmarks_user_item"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    vocab_item_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("vocabulary_items.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
