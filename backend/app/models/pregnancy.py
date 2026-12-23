from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class PregnancyProfile(Base):
    """Mother's pregnancy details and calculated timeline metadata."""

    __tablename__ = "pregnancy_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    last_menstrual_period = Column(Date, nullable=True)
    pregnancy_start_date = Column(Date, nullable=True)
    estimated_due_date = Column(Date, nullable=True)

    baby_nickname = Column(String(100), nullable=True)
    first_pregnancy = Column(String(20), nullable=True)  # "yes", "no", "prefer_not_to_say"
    healthcare_provider = Column(String(200), nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = relationship("User", back_populates="pregnancy_profile")
