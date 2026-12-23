"""Phase 5 tables: wellness_checkins, symptom_logs

Revision ID: 0005_phase5_care_wellness
Revises: 0004_phase4_baby_movements
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0005_phase5_care_wellness"
down_revision: Union[str, None] = "0004_phase4_baby_movements"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "wellness_checkins",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("checkin_date", sa.Date(), nullable=False),
        sa.Column("mood", sa.String(length=30), nullable=False),
        sa.Column("energy_level", sa.Integer(), nullable=False),
        sa.Column("water_glasses", sa.Integer(), nullable=False),
        sa.Column("yoga_completed", sa.Boolean(), nullable=False),
        sa.Column("breathing_completed", sa.Boolean(), nullable=False),
        sa.Column("reflection_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_wellness_checkins_id", "wellness_checkins", ["id"])
    op.create_index("ix_wellness_checkins_user_id", "wellness_checkins", ["user_id"])
    op.create_index("ix_wellness_checkins_checkin_date", "wellness_checkins", ["checkin_date"])

    op.create_table(
        "symptom_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("symptom_key", sa.String(length=80), nullable=False),
        sa.Column("symptom_title", sa.String(length=120), nullable=False),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("logged_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_symptom_logs_id", "symptom_logs", ["id"])
    op.create_index("ix_symptom_logs_user_id", "symptom_logs", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_symptom_logs_user_id", table_name="symptom_logs")
    op.drop_index("ix_symptom_logs_id", table_name="symptom_logs")
    op.drop_table("symptom_logs")

    op.drop_index("ix_wellness_checkins_checkin_date", table_name="wellness_checkins")
    op.drop_index("ix_wellness_checkins_user_id", table_name="wellness_checkins")
    op.drop_index("ix_wellness_checkins_id", table_name="wellness_checkins")
    op.drop_table("wellness_checkins")
