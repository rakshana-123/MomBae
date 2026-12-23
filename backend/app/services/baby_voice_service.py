from datetime import datetime, time, timezone
from typing import Optional
from sqlalchemy.orm import Session

from app.models.baby_voice import BabyVoiceMessage, ReminderSchedule


BABY_VOICE_TEMPLATES = [
    {
        "category": "morning_greeting",
        "title": "Hiii Mommy!",
        "message_text": (
            "Mommyyy! Hiii Mommy! I'm so happy you're here! "
            "Shall we spend some lovely time together?"
        ),
        "voice_mood": "excited",
    },
    {
        "category": "morning_greeting",
        "title": "Good Morning, Mommy!",
        "message_text": (
            "Mommy! Good morning! Did you sleep well? "
            "It's me, {baby_name}, growing strong in week {week}!"
        ),
        "voice_mood": "happy",
    },
    {
        "category": "morning_greeting",
        "title": "Little Adventure Today",
        "message_text": (
            "Mommy! Are you ready for our little adventure? "
            "I'm cozy and safe inside... let's make today a beautiful day!"
        ),
        "voice_mood": "excited",
    },
    {
        "category": "hydration",
        "title": "Water Break Together",
        "message_text": (
            "Mommy, don't forget to drink some water! "
            "Little slow sips help keep my cozy home so fresh and happy."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "hydration",
        "title": "Sip & Glow",
        "message_text": (
            "Mommy, let's toast with a glass of clean water or fresh coconut water! "
            "Every sip nourishes both of us in week {week}."
        ),
        "voice_mood": "happy",
    },
    {
        "category": "nutrition",
        "title": "Yummy Time & Vitamins",
        "message_text": (
            "Mommy, it's yummy time! Whether it's dal, greens, fruit, or your prenatal vitamins, "
            "every nourishing bite helps me grow stronger each day."
        ),
        "voice_mood": "happy",
    },
    {
        "category": "nutrition",
        "title": "Growing Big & Strong",
        "message_text": (
            "Mommy, shall we check how big I'm growing today? "
            "Don't forget your balanced meal and prescribed supplements for week {week}."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "movement_check",
        "title": "I Love Your Voice",
        "message_text": (
            "Mommy, I love hearing your voice! "
            "Rest your hand on your belly and say hello... I might even wiggle back!"
        ),
        "voice_mood": "excited",
    },
    {
        "category": "rest_relaxation",
        "title": "Cozy Breath Together",
        "message_text": (
            "Mommy, you've been doing so much. Please sit comfortably, drop your shoulders, "
            "and take three slow breaths with me. When you feel calm, I feel calm too."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "bedtime",
        "title": "Sweet Dreams, Mommy",
        "message_text": (
            "Mommy, goodnight... Thank you for another day of warmth, nourishment, and love. "
            "Rest peacefully on your side—I'll be right here dreaming beside you."
        ),
        "voice_mood": "calm",
    },
    {
        "category": "encouragement",
        "title": "I Missed Talking to You",
        "message_text": (
            "Mommy, I missed talking to you! Just a little whisper in week {week}: "
            "you don't have to be perfect... your love is already everything I need."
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
    """Seed or refresh Baby Voice templates so every message addresses the user as Mommy."""
    existing_rows = db.query(BabyVoiceMessage).order_by(BabyVoiceMessage.id.asc()).all()
    if not existing_rows:
        for item in BABY_VOICE_TEMPLATES:
            db.add(BabyVoiceMessage(**item, is_active=True))
        db.commit()
        return

    # Refresh legacy templates that used {mother_name}, Mama, or didn't start with Mommy
    needs_refresh = any(
        "{mother_name}" in row.message_text
        or not row.message_text.lstrip().startswith("Mommy")
        for row in existing_rows
    )
    if needs_refresh:
        for idx, item in enumerate(BABY_VOICE_TEMPLATES):
            if idx < len(existing_rows):
                existing_rows[idx].category = item["category"]
                existing_rows[idx].title = item["title"]
                existing_rows[idx].message_text = item["message_text"]
                existing_rows[idx].voice_mood = item["voice_mood"]
                existing_rows[idx].is_active = True
            else:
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
    mother_name: str = "Mommy",
    baby_nickname: Optional[str] = None,
    current_week: int = 12,
) -> str:
    """Format a Baby Voice template; always addresses the mother as 'Mommy' (never by personal name)."""
    _ = mother_name  # Intentionally unused: the baby always calls the user "Mommy"
    baby_name = (baby_nickname or "Little One").strip()
    formatted = template_text.format(
        mother_name="Mommy",
        baby_name=baby_name,
        week=current_week,
    ).strip()
    if not formatted.startswith("Mommy"):
        formatted = f"Mommy, {formatted}"
    return formatted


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
