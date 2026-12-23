from datetime import datetime, time, timezone
from typing import Optional
from sqlalchemy.orm import Session

from app.models.baby_voice import BabyVoiceMessage, ReminderSchedule


BABY_VOICE_TEMPLATES = [
    {
        "category": "morning_greeting",
        "title": "Good Morning, Mama",
        "message_text": (
            "Good morning, {mother_name}! It's me, {baby_name}, growing strong in week {week}. "
            "Thank you for taking such loving care of us today. Let's start with a deep breath and a smile."
        ),
        "voice_mood": "happy",
    },
    {
        "category": "morning_greeting",
        "title": "Sunshine & Stretches",
        "message_text": (
            "Rise and shine, {mother_name}! I'm cozy and safe inside. "
            "A gentle stretch and a warm glass of water will make both of us feel wonderful this morning."
        ),
        "voice_mood": "excited",
    },
    {
        "category": "hydration",
        "title": "Water Break for Two",
        "message_text": (
            "Hi {mother_name}, {baby_name} here! Little reminder to take a few slow sips of water. "
            "Staying hydrated helps my cozy amniotic home stay healthy and fresh."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "hydration",
        "title": "Refresh & Glow",
        "message_text": (
            "Mama, let's toast with a glass of clean water or fresh coconut water! "
            "Every sip nourishes both your energy and my growing body in week {week}."
        ),
        "voice_mood": "happy",
    },
    {
        "category": "nutrition",
        "title": "Nourishing Bite & Vitamins",
        "message_text": (
            "Yum, time to fuel up, {mother_name}! Whether it's dal, greens, fruit, or your prenatal vitamins, "
            "every nourishing bite helps {baby_name} grow stronger each day."
        ),
        "voice_mood": "happy",
    },
    {
        "category": "nutrition",
        "title": "Iron & Folate Boost",
        "message_text": (
            "Hello {mother_name}! Don't forget your balanced meal and prescribed supplements today. "
            "Your healthy choices give me the building blocks I need in week {week}."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "movement_check",
        "title": "Hello From Inside",
        "message_text": (
            "Hey {mother_name}, it's {baby_name}! Take a quiet moment to rest your hand on your belly and say hello. "
            "If you feel any gentle flutters or kicks today, you can log them in our journal."
        ),
        "voice_mood": "excited",
    },
    {
        "category": "rest_relaxation",
        "title": "Pause & Breathe",
        "message_text": (
            "{mother_name}, you've been doing so much. Please sit comfortably, drop your shoulders, "
            "and take three slow breaths with me. When you feel calm, I feel calm too."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "bedtime",
        "title": "Sweet Dreams, Mama",
        "message_text": (
            "Goodnight, {mother_name}. Thank you for another day of warmth, nourishment, and love. "
            "Rest peacefully on your side—{baby_name} will be right here dreaming beside you."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "encouragement",
        "title": "You Are Doing Amazing",
        "message_text": (
            "Just a little whisper from {baby_name} in week {week}: you don't have to be perfect, {mother_name}. "
            "Your love and care are already everything I need."
        ),
        "voice_mood": "happy",
    },
]

DEFAULT_REMINDER_TEMPLATES = [
    {
        "category": "hydration",
        "label": "Morning Hydration Sip",
        "scheduled_time": "08:30",
        "frequency": "daily",
    },
    {
        "category": "nutrition",
        "label": "Midday Meal & Prenatal Vitamin",
        "scheduled_time": "13:00",
        "frequency": "daily",
    },
    {
        "category": "movement_check",
        "label": "Evening Baby Movement Check-In",
        "scheduled_time": "19:30",
        "frequency": "daily",
    },
    {
        "category": "bedtime",
        "label": "Bedtime Rest & Relaxation",
        "scheduled_time": "21:30",
        "frequency": "daily",
    },
]


def ensure_baby_voice_seeded(db: Session) -> None:
    """Seed medically reviewed Baby Voice templates if the table is empty."""
    existing = db.query(BabyVoiceMessage.id).first()
    if existing:
        return
    for item in BABY_VOICE_TEMPLATES:
        db.add(BabyVoiceMessage(**item, is_active=True))
    db.commit()


def ensure_user_reminders_seeded(db: Session, user_id: int) -> None:
    """Create default gentle reminders for a mother on her first visit to Baby Voice."""
    existing = db.query(ReminderSchedule.id).filter(ReminderSchedule.user_id == user_id).first()
    if existing:
        return
    for item in DEFAULT_REMINDER_TEMPLATES:
        db.add(
            ReminderSchedule(
                user_id=user_id,
                category=item["category"],
                label=item["label"],
                scheduled_time=item["scheduled_time"],
                frequency=item["frequency"],
                is_enabled=True,
            )
        )
    db.commit()


def personalize_message(
    template_text: str,
    mother_name: str,
    baby_nickname: Optional[str],
    current_week: int,
) -> str:
    """Format a Baby Voice template with the mother's first name, baby nickname, and week."""
    first_name = (mother_name or "Mama").strip().split()[0]
    baby_name = (baby_nickname or "Little One").strip()
    return template_text.format(
        mother_name=first_name,
        baby_name=baby_name,
        week=current_week,
    )


def _parse_hhmm(value: str) -> time:
    parts = value.split(":")
    return time(hour=int(parts[0]), minute=int(parts[1]))


def is_within_quiet_hours(now_dt: datetime, start_str: str, end_str: str) -> bool:
    """Return True if now_dt's time falls inside [start_str, end_str), supporting overnight spans."""
    try:
        start_t = _parse_hhmm(start_str)
        end_t = _parse_hhmm(end_str)
    except (ValueError, IndexError):
        return False

    current_t = now_dt.time().replace(second=0, microsecond=0)
    if start_t == end_t:
        return False
    if start_t < end_t:
        return start_t <= current_t < end_t
    return current_t >= start_t or current_t < end_t


def is_reminder_due(reminder: ReminderSchedule, now_dt: datetime, is_quiet: bool) -> bool:
    """Evaluate whether a reminder should surface right now."""
    if not reminder.is_enabled or is_quiet:
        return False

    if reminder.frequency == "weekdays" and now_dt.weekday() >= 5:
        return False

    if reminder.snoozed_until is not None:
        snoozed = reminder.snoozed_until
        if snoozed.tzinfo is None:
            snoozed = snoozed.replace(tzinfo=timezone.utc)
        if snoozed > now_dt:
            return False

    if reminder.last_completed_at is not None:
        completed = reminder.last_completed_at
        if completed.tzinfo is None:
            completed = completed.replace(tzinfo=timezone.utc)
        if completed.date() == now_dt.date():
            return False

    try:
        sched_t = _parse_hhmm(reminder.scheduled_time)
    except (ValueError, IndexError):
        return False

    return now_dt.time().replace(second=0, microsecond=0) >= sched_t
