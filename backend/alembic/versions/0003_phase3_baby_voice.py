"""Phase 3 tables: baby_voice_messages, reminder_schedules, baby_voice_history

Revision ID: 0003_phase3_baby_voice
Revises: 0002_phase2_baby_dashboard
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0003_phase3_baby_voice"
down_revision: Union[str, None] = "0002_phase2_baby_dashboard"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "baby_voice_messages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("message_text", sa.Text(), nullable=False),
        sa.Column("voice_mood", sa.String(length=40), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
    )
    op.create_index("ix_baby_voice_messages_id", "baby_voice_messages", ["id"])
    op.create_index("ix_baby_voice_messages_category", "baby_voice_messages", ["category"])

    op.create_table(
        "reminder_schedules",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("label", sa.String(length=120), nullable=False),
        sa.Column("scheduled_time", sa.String(length=10), nullable=False),
        sa.Column("frequency", sa.String(length=30), nullable=False),
        sa.Column("is_enabled", sa.Boolean(), nullable=False),
        sa.Column("snoozed_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_reminder_schedules_id", "reminder_schedules", ["id"])
    op.create_index("ix_reminder_schedules_user_id", "reminder_schedules", ["user_id"])

    op.create_table(
        "baby_voice_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("message_id", sa.Integer(), sa.ForeignKey("baby_voice_messages.id", ondelete="SET NULL"), nullable=True),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("message_text", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("played_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_baby_voice_history_id", "baby_voice_history", ["id"])
    op.create_index("ix_baby_voice_history_user_id", "baby_voice_history", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_baby_voice_history_user_id", table_name="baby_voice_history")
    op.drop_index("ix_baby_voice_history_id", table_name="baby_voice_history")
    op.drop_table("baby_voice_history")

    op.drop_index("ix_reminder_schedules_user_id", table_name="reminder_schedules")
    op.drop_index("ix_reminder_schedules_id", table_name="reminder_schedules")
    op.drop_table("reminder_schedules")

    op.drop_index("ix_baby_voice_messages_category", table_name="baby_voice_messages")
    op.drop_index("ix_baby_voice_messages_id", table_name="baby_voice_messages")
    op.drop_table("baby_voice_messages")
