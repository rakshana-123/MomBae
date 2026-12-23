from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey, UniqueConstraint, JSON
from app.core.database import Base


class BabyDevelopmentContent(Base):
    """Educational week-by-week (1-40) baby and mother development reference."""

    __tablename__ = "baby_development_content"

    id = Column(Integer, primary_key=True, index=True)
    week = Column(Integer, unique=True, index=True, nullable=False)
    trimester = Column(Integer, nullable=False)
    size_comparison = Column(String(120), nullable=False)
    length_cm = Column(Float, nullable=True)
    weight_g = Column(Float, nullable=True)

    summary = Column(Text, nullable=False)
    brain_development = Column(Text, nullable=False)
    heart_development = Column(Text, nullable=False)
    lung_development = Column(Text, nullable=False)
    limb_development = Column(Text, nullable=False)
    organ_development = Column(Text, nullable=False)
    milestones = Column(JSON, default=list, nullable=False)

    mother_changes = Column(Text, nullable=False)
    mother_care_tips = Column(Text, nullable=False)
    daily_baby_note = Column(Text, nullable=False)


class BabyFavoriteWeek(Base):
    """Mother's saved favourite pregnancy weeks."""

    __tablename__ = "baby_favorite_weeks"
    __table_args__ = (UniqueConstraint("user_id", "week", name="uq_user_favorite_week"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    week = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class BabyMilestoneJournal(Base):
    """Mother's personal weekly milestone journal entries."""

    __tablename__ = "baby_milestone_journal"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    week = Column(Integer, nullable=False)
    title = Column(String(160), nullable=False)
    note = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
