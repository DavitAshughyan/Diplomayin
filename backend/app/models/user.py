import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(50), nullable=False, default="user")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    preferences: Mapped["UserPreferences | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class UserPreferences(Base):
    __tablename__ = "user_preferences"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    display_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    interface_lang: Mapped[str] = mapped_column(String(10), nullable=False, default="en")
    current_level: Mapped[str] = mapped_column(String(10), nullable=False, default="A0")
    target_level: Mapped[str] = mapped_column(String(10), nullable=False, default="B2")
    interests: Mapped[list] = mapped_column(JSONB, nullable=False, server_default="'[]'::jsonb")
    card_layout_order: Mapped[list] = mapped_column(JSONB, nullable=False, server_default="'[]'::jsonb")

    user: Mapped["User"] = relationship(back_populates="preferences")
