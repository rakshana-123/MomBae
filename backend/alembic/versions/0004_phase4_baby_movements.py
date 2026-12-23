"""Phase 4 tables: baby_movement_entries

Revision ID: 0004_phase4_baby_movements
Revises: 0003_phase3_baby_voice
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0004_phase4_baby_movements"
down_revision: Union[str, None] = "0003_phase3_baby_voice"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "baby_movement_entries",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("pregnancy_week", sa.Integer(), nullable=False),
        sa.Column("movement_date", sa.Date(), nullable=False),
        sa.Column("movement_time", sa.String(length=10), nullable=False),
        sa.Column("movement_type", sa.String(length=30), nullable=False),
        sa.Column("intensity", sa.String(length=20), nullable=False),
        sa.Column("kick_count", sa.Integer(), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_baby_movement_entries_id", "baby_movement_entries", ["id"])
    op.create_index("ix_baby_movement_entries_user_id", "baby_movement_entries", ["user_id"])
    op.create_index("ix_baby_movement_entries_movement_date", "baby_movement_entries", ["movement_date"])


def downgrade() -> None:
    op.drop_index("ix_baby_movement_entries_movement_date", table_name="baby_movement_entries")
    op.drop_index("ix_baby_movement_entries_user_id", table_name="baby_movement_entries")
    op.drop_index("ix_baby_movement_entries_id", table_name="baby_movement_entries")
    op.drop_table("baby_movement_entries")
