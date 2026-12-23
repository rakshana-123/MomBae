"""Phase 6 tables: medical_reports

Revision ID: 0006_phase6_medical_reports
Revises: 0005_phase5_care_wellness
Create Date: 2026-12-23
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0006_phase6_medical_reports"
down_revision: Union[str, None] = "0005_phase5_care_wellness"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "medical_reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("report_type", sa.String(length=40), nullable=False),
        sa.Column("report_date", sa.Date(), nullable=True),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("file_mime", sa.String(length=100), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("raw_extracted_text", sa.Text(), nullable=False),
        sa.Column("extracted_metrics", sa.JSON(), nullable=False),
        sa.Column("is_verified", sa.Boolean(), nullable=False),
        sa.Column("safety_level", sa.String(length=30), nullable=False),
        sa.Column("plain_language_summary", sa.Text(), nullable=False),
        sa.Column("doctor_questions", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_medical_reports_id", "medical_reports", ["id"])
    op.create_index("ix_medical_reports_user_id", "medical_reports", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_medical_reports_user_id", table_name="medical_reports")
    op.drop_index("ix_medical_reports_id", table_name="medical_reports")
    op.drop_table("medical_reports")
