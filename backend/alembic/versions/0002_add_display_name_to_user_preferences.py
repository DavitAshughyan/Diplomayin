"""add_display_name_to_user_preferences

Revision ID: 0002_user_prefs_display_name
Revises: 0001_initial_schema
Create Date: 2026-12-21

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0002_user_prefs_display_name"
down_revision: Union[str, Sequence[str], None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add display_name column to user_preferences."""
    op.add_column(
        "user_preferences",
        sa.Column("display_name", sa.String(length=100), nullable=True),
    )


def downgrade() -> None:
    """Drop display_name column from user_preferences."""
    op.drop_column("user_preferences", "display_name")
