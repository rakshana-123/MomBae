from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Date, Text, DateTime, ForeignKey
from app.core.database import Base


class WellnessCheckin(Base):
    """Daily mother wellness check-in: mood, hydration, yoga, breathing, and reflection."""

    __tablename__ = "wellness_checkins"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    checkin_date = Column(Date, nullable=False, index=True)
    mood = Column(String(30), nullable=False, default="calm")  # calm | happy | tired | anxious | grateful
    energy_level = Column(Integer, nullable=False, default=3)  # 1-5
    water_glasses = Column(Integer, nullable=False, default=0)
    yoga_completed = Column(Boolean, nullable=False, default=False)
    breathing_completed = Column(Boolean, nullable=False, default=False)
    reflection_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class SymptomLog(Base):
    """Personal symptom note logged by the mother for doctor visits."""

    __tablename__ = "symptom_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    symptom_key = Column(String(80), nullable=False)
    symptom_title = Column(String(120), nullable=False)
    severity = Column(String(20), nullable=False, default="mild")  # mild | moderate | urgent
    notes = Column(Text, nullable=True)
    logged_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
