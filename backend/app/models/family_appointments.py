import secrets
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Date, Text, DateTime, ForeignKey
from app.core.database import Base


class FamilyShareMember(Base):
    """Permission-based family member sharing configuration (never exposes medical reports)."""

    __tablename__ = "family_share_members"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    member_name = Column(String(120), nullable=False)
    relationship = Column(String(60), nullable=False)
    email = Column(String(255), nullable=True)
    share_token = Column(
        String(64),
        unique=True,
        nullable=False,
        index=True,
        default=lambda: secrets.token_urlsafe(24),
    )

    can_view_week_progress = Column(Boolean, default=True, nullable=False)
    can_view_milestones = Column(Boolean, default=True, nullable=False)
    can_view_movement_summary = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class FamilySupportNote(Base):
    """Supportive encouragement notes shared on the Family Journey wall."""

    __tablename__ = "family_support_notes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    author_name = Column(String(120), nullable=False)
    relationship = Column(String(60), nullable=False, default="Family")
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class PrenatalAppointment(Base):
    """Prenatal doctor appointments, visit questions, and post-visit summaries."""

    __tablename__ = "prenatal_appointments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    doctor_name = Column(String(120), nullable=True)
    clinic_location = Column(String(200), nullable=True)
    appointment_date = Column(Date, nullable=False, index=True)
    appointment_time = Column(String(10), nullable=False)
    appointment_type = Column(String(40), nullable=False, default="routine_checkup")
    status = Column(String(20), nullable=False, default="upcoming")  # upcoming | completed | cancelled
    questions_to_ask = Column(Text, nullable=True)
    visit_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
