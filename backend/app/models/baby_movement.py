from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Date, Text, DateTime, ForeignKey
from app.core.database import Base


class BabyMovementEntry(Base):
    """Personal baby movement journal entry (kicks, flutters, rolls, stretches, hiccups)."""

    __tablename__ = "baby_movement_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    pregnancy_week = Column(Integer, nullable=False, default=20)
    movement_date = Column(Date, nullable=False, index=True)
    movement_time = Column(String(10), nullable=False)  # HH:MM
    movement_type = Column(String(30), nullable=False)  # kick | flutter | roll | stretch | hiccup
    intensity = Column(String(20), nullable=False, default="moderate")  # gentle | moderate | strong
    kick_count = Column(Integer, nullable=False, default=1)
    duration_minutes = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
