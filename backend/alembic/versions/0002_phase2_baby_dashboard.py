"""Phase 2 tables: baby_development_content, baby_favorite_weeks, baby_milestone_journal

Revision ID: 0002_phase2_baby_dashboard
Revises: 0001_initial_phase1
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_phase2_baby_dashboard"
down_revision: Union[str, None] = "0001_initial_phase1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "baby_development_content",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("week", sa.Integer(), nullable=False, unique=True),
        sa.Column("trimester", sa.Integer(), nullable=False),
        sa.Column("size_comparison", sa.String(length=120), nullable=False),
        sa.Column("length_cm", sa.Float(), nullable=True),
        sa.Column("weight_g", sa.Float(), nullable=True),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("brain_development", sa.Text(), nullable=False),
        sa.Column("heart_development", sa.Text(), nullable=False),
        sa.Column("lung_development", sa.Text(), nullable=False),
        sa.Column("limb_development", sa.Text(), nullable=False),
        sa.Column("organ_development", sa.Text(), nullable=False),
        sa.Column("milestones", sa.JSON(), nullable=False),
        sa.Column("mother_changes", sa.Text(), nullable=False),
        sa.Column("mother_care_tips", sa.Text(), nullable=False),
        sa.Column("daily_baby_note", sa.Text(), nullable=False),
    )
    op.create_index("ix_baby_development_content_id", "baby_development_content", ["id"])
    op.create_index("ix_baby_development_content_week", "baby_development_content", ["week"], unique=True)

    op.create_table(
        "baby_favorite_weeks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("week", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "week", name="uq_user_favorite_week"),
    )
    op.create_index("ix_baby_favorite_weeks_id", "baby_favorite_weeks", ["id"])
    op.create_index("ix_baby_favorite_weeks_user_id", "baby_favorite_weeks", ["user_id"])

    op.create_table(
        "baby_milestone_journal",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("week", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("note", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_baby_milestone_journal_id", "baby_milestone_journal", ["id"])
    op.create_index("ix_baby_milestone_journal_user_id", "baby_milestone_journal", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_baby_milestone_journal_user_id", table_name="baby_milestone_journal")
    op.drop_index("ix_baby_milestone_journal_id", table_name="baby_milestone_journal")
    op.drop_table("baby_milestone_journal")

    op.drop_index("ix_baby_favorite_weeks_user_id", table_name="baby_favorite_weeks")
    op.drop_index("ix_baby_favorite_weeks_id", table_name="baby_favorite_weeks")
    op.drop_table("baby_favorite_weeks")

    op.drop_index("ix_baby_development_content_week", table_name="baby_development_content")
    op.drop_index("ix_baby_development_content_id", table_name="baby_development_content")
    op.drop_table("baby_development_content")
