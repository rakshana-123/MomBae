from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, ForeignKey
from app.core.database import Base


class BabyVoiceMessage(Base):
    """Predefined, medically reviewed affectionate Baby Voice message templates."""

    __tablename__ = "baby_voice_messages"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(50), nullable=False, index=True)
    title = Column(String(120), nullable=False)
    message_text = Column(Text, nullable=False)
    voice_mood = Column(String(40), default="happy", nullable=False)  # happy | calm | excited
    is_active = Column(Boolean, default=True, nullable=False)


class ReminderSchedule(Base):
    """Personalized reminder schedules for Baby Voice categories."""

    __tablename__ = "reminder_schedules"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(50), nullable=False)
    label = Column(String(120), nullable=False)
    scheduled_time = Column(String(10), nullable=False)  # HH:MM
    frequency = Column(String(30), default="daily", nullable=False)  # daily | weekdays | twice_daily
    is_enabled = Column(Boolean, default=True, nullable=False)
    snoozed_until = Column(DateTime(timezone=True), nullable=True)
    last_completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class BabyVoiceHistory(Base):
    """Log of played/replayed Baby Voice messages for the authenticated mother."""

    __tablename__ = "baby_voice_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    message_id = Column(Integer, ForeignKey("baby_voice_messages.id", ondelete="SET NULL"), nullable=True)
    category = Column(String(50), nullable=False)
    message_text = Column(Text, nullable=False)
    status = Column(String(30), default="played", nullable=False)  # played | completed | snoozed
    played_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
