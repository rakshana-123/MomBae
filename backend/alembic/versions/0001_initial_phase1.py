"""Initial Phase 1 tables: users, pregnancy_profiles, user_preferences

Revision ID: 0001_initial_phase1
Revises: 
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_phase1"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=150), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=30), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("onboarding_completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "pregnancy_profiles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("last_menstrual_period", sa.Date(), nullable=True),
        sa.Column("pregnancy_start_date", sa.Date(), nullable=True),
        sa.Column("estimated_due_date", sa.Date(), nullable=True),
        sa.Column("baby_nickname", sa.String(length=100), nullable=True),
        sa.Column("first_pregnancy", sa.String(length=20), nullable=True),
        sa.Column("healthcare_provider", sa.String(length=200), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_pregnancy_profiles_id", "pregnancy_profiles", ["id"])

    op.create_table(
        "user_preferences",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("language", sa.String(length=20), nullable=False, server_default="en"),
        sa.Column("dietary_preference", sa.String(length=30), nullable=False, server_default="vegetarian"),
        sa.Column("food_allergies", sa.JSON(), nullable=False),
        sa.Column("food_dislikes", sa.JSON(), nullable=False),
        sa.Column("regional_preference", sa.String(length=100), nullable=True),
        sa.Column("voice_style", sa.String(length=50), nullable=False, server_default="warm_gentle"),
        sa.Column("voice_speed", sa.String(length=20), nullable=False, server_default="normal"),
        sa.Column("quiet_hours_start", sa.String(length=10), nullable=False, server_default="22:00"),
        sa.Column("quiet_hours_end", sa.String(length=10), nullable=False, server_default="07:00"),
        sa.Column("in_app_notifications", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("browser_notifications", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_user_preferences_id", "user_preferences", ["id"])


def downgrade() -> None:
    op.drop_index("ix_user_preferences_id", table_name="user_preferences")
    op.drop_table("user_preferences")
    op.drop_index("ix_pregnancy_profiles_id", table_name="pregnancy_profiles")
    op.drop_table("pregnancy_profiles")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_index("ix_users_id", table_name="users")
    op.drop_table("users")
