from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class UserPreferences(Base):
    """Dietary, language, voice, and notification preferences for the mother."""

    __tablename__ = "user_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    language = Column(String(20), default="en", nullable=False)
    dietary_preference = Column(String(30), default="vegetarian", nullable=False)  # vegetarian | non_vegetarian | vegan | eggetarian
    food_allergies = Column(JSON, default=list, nullable=False)
    food_dislikes = Column(JSON, default=list, nullable=False)
    regional_preference = Column(String(100), nullable=True)

    # Baby Voice & Notification preferences (configured in Phase 1, expanded in Phase 3/7)
    voice_style = Column(String(50), default="warm_gentle", nullable=False)
    voice_speed = Column(String(20), default="normal", nullable=False)
    quiet_hours_start = Column(String(10), default="22:00", nullable=False)
    quiet_hours_end = Column(String(10), default="07:00", nullable=False)
    in_app_notifications = Column(Boolean, default=True, nullable=False)
    browser_notifications = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = relationship("User", back_populates="preferences")
