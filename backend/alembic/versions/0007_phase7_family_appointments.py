"""Phase 7 tables: family_share_members, family_support_notes, prenatal_appointments

Revision ID: 0007_phase7_family_appointments
Revises: 0006_phase6_medical_reports
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0007_phase7_family_appointments"
down_revision: Union[str, None] = "0006_phase6_medical_reports"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "family_share_members",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("member_name", sa.String(length=120), nullable=False),
        sa.Column("relationship", sa.String(length=60), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("share_token", sa.String(length=64), nullable=False, unique=True),
        sa.Column("can_view_week_progress", sa.Boolean(), nullable=False),
        sa.Column("can_view_milestones", sa.Boolean(), nullable=False),
        sa.Column("can_view_movement_summary", sa.Boolean(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_family_share_members_id", "family_share_members", ["id"])
    op.create_index("ix_family_share_members_user_id", "family_share_members", ["user_id"])
    op.create_index("ix_family_share_members_share_token", "family_share_members", ["share_token"], unique=True)

    op.create_table(
        "family_support_notes",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("author_name", sa.String(length=120), nullable=False),
        sa.Column("relationship", sa.String(length=60), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_family_support_notes_id", "family_support_notes", ["id"])
    op.create_index("ix_family_support_notes_user_id", "family_support_notes", ["user_id"])

    op.create_table(
        "prenatal_appointments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("doctor_name", sa.String(length=120), nullable=True),
        sa.Column("clinic_location", sa.String(length=200), nullable=True),
        sa.Column("appointment_date", sa.Date(), nullable=False),
        sa.Column("appointment_time", sa.String(length=10), nullable=False),
        sa.Column("appointment_type", sa.String(length=40), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("questions_to_ask", sa.Text(), nullable=True),
        sa.Column("visit_summary", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_prenatal_appointments_id", "prenatal_appointments", ["id"])
    op.create_index("ix_prenatal_appointments_user_id", "prenatal_appointments", ["user_id"])
    op.create_index("ix_prenatal_appointments_appointment_date", "prenatal_appointments", ["appointment_date"])


def downgrade() -> None:
    op.drop_index("ix_prenatal_appointments_appointment_date", table_name="prenatal_appointments")
    op.drop_index("ix_prenatal_appointments_user_id", table_name="prenatal_appointments")
    op.drop_index("ix_prenatal_appointments_id", table_name="prenatal_appointments")
    op.drop_table("prenatal_appointments")

    op.drop_index("ix_family_support_notes_user_id", table_name="family_support_notes")
    op.drop_index("ix_family_support_notes_id", table_name="family_support_notes")
    op.drop_table("family_support_notes")

    op.drop_index("ix_family_share_members_share_token", table_name="family_share_members")
    op.drop_index("ix_family_share_members_user_id", table_name="family_share_members")
    op.drop_index("ix_family_share_members_id", table_name="family_share_members")
    op.drop_table("family_share_members")
