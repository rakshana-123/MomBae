from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.baby_voice import BabyVoiceHistory, BabyVoiceMessage, ReminderSchedule
from app.models.preferences import UserPreferences
from app.models.pregnancy import PregnancyProfile
from app.models.user import User
from app.schemas.baby_voice import (
    BabyVoiceHistoryItem,
    BabyVoiceMessageResponse,
    BabyVoiceOverviewResponse,
    BabyVoicePlayRequest,
    ReminderActionRequest,
    ReminderScheduleCreate,
    ReminderScheduleResponse,
    ReminderScheduleUpdate,
)
from app.services.baby_voice_service import (
    ensure_baby_voice_seeded,
    ensure_user_reminders_seeded,
    is_reminder_due,
    is_within_quiet_hours,
    personalize_message,
)
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

router = APIRouter(prefix="/api/baby-voice", tags=["Baby Voice"])


def _get_mother_context(db: Session, user: User):
    preg = db.query(PregnancyProfile).filter(PregnancyProfile.user_id == user.id).first()
    prefs = db.query(UserPreferences).filter(UserPreferences.user_id == user.id).first()

    current_week = 12
    baby_nickname = "Little One"
    if preg:
        timeline = calculate_pregnancy_timeline(
            last_menstrual_period=preg.last_menstrual_period,
            pregnancy_start_date=preg.pregnancy_start_date,
            estimated_due_date=preg.estimated_due_date,
        )
        current_week = max(1, min(40, timeline.current_week))
        if preg.baby_nickname:
            baby_nickname = preg.baby_nickname

    return {
        "mother_name": user.full_name,
        "baby_nickname": baby_nickname,
        "current_week": current_week,
        "voice_style": prefs.voice_style if prefs else "warm_gentle",
        "voice_speed": prefs.voice_speed if prefs else "normal",
        "quiet_hours_start": prefs.quiet_hours_start if prefs else "22:00",
        "quiet_hours_end": prefs.quiet_hours_end if prefs else "07:00",
    }


def _to_message_response(msg: BabyVoiceMessage, ctx: dict) -> BabyVoiceMessageResponse:
    return BabyVoiceMessageResponse(
        id=msg.id,
        category=msg.category,
        title=msg.title,
        message_text=msg.message_text,
        personalized_text=personalize_message(
            msg.message_text,
            mother_name=ctx["mother_name"],
            baby_nickname=ctx["baby_nickname"],
            current_week=ctx["current_week"],
        ),
        voice_mood=msg.voice_mood,
    )


def _to_reminder_response(
    rem: ReminderSchedule, now_dt: datetime, is_quiet: bool
) -> ReminderScheduleResponse:
    return ReminderScheduleResponse(
        id=rem.id,
        category=rem.category,
        label=rem.label,
        scheduled_time=rem.scheduled_time,
        frequency=rem.frequency,
        is_enabled=rem.is_enabled,
        snoozed_until=rem.snoozed_until,
        last_completed_at=rem.last_completed_at,
        is_due_now=is_reminder_due(rem, now_dt, is_quiet),
        created_at=rem.created_at,
        updated_at=rem.updated_at,
    )


def _pick_featured_category(now_dt: datetime) -> str:
    hour = now_dt.hour
    if 5 <= hour < 11:
        return "morning_greeting"
    if 11 <= hour < 15:
        return "nutrition"
    if 15 <= hour < 18:
        return "hydration"
    if 18 <= hour < 21:
        return "movement_check"
    return "bedtime"


@router.get("", response_model=BabyVoiceOverviewResponse)
def get_baby_voice_overview(
    category: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return personalized Baby Voice messages, reminders, due alerts, and recent playback history."""
    ensure_baby_voice_seeded(db)
    ensure_user_reminders_seeded(db, current_user.id)

    ctx = _get_mother_context(db, current_user)
    now_dt = datetime.now(timezone.utc)
    is_quiet = is_within_quiet_hours(now_dt, ctx["quiet_hours_start"], ctx["quiet_hours_end"])

    msg_query = db.query(BabyVoiceMessage).filter(BabyVoiceMessage.is_active.is_(True))
    all_messages = msg_query.order_by(BabyVoiceMessage.id.asc()).all()

    filtered_messages = [
        m for m in all_messages if not category or m.category == category
    ]
    message_responses = [_to_message_response(m, ctx) for m in filtered_messages]

    featured_cat = _pick_featured_category(now_dt)
    featured_raw = next((m for m in all_messages if m.category == featured_cat), all_messages[0])
    featured_message = _to_message_response(featured_raw, ctx)

    reminders = (
        db.query(ReminderSchedule)
        .filter(ReminderSchedule.user_id == current_user.id)
        .order_by(ReminderSchedule.scheduled_time.asc(), ReminderSchedule.id.asc())
        .all()
    )
    reminder_responses = [_to_reminder_response(r, now_dt, is_quiet) for r in reminders]
    due_reminders = [r for r in reminder_responses if r.is_due_now]

    history = (
        db.query(BabyVoiceHistory)
        .filter(BabyVoiceHistory.user_id == current_user.id)
        .order_by(BabyVoiceHistory.played_at.desc(), BabyVoiceHistory.id.desc())
        .limit(15)
        .all()
    )

    return BabyVoiceOverviewResponse(
        mother_name=ctx["mother_name"],
        baby_nickname=ctx["baby_nickname"],
        current_week=ctx["current_week"],
        voice_style=ctx["voice_style"],
        voice_speed=ctx["voice_speed"],
        quiet_hours_start=ctx["quiet_hours_start"],
        quiet_hours_end=ctx["quiet_hours_end"],
        is_quiet_hours=is_quiet,
        featured_message=featured_message,
        messages=message_responses,
        reminders=reminder_responses,
        due_reminders=due_reminders,
        history=history,
    )


@router.get("/messages", response_model=List[BabyVoiceMessageResponse])
def list_baby_voice_messages(
    category: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List predefined affectionate Baby Voice messages personalized for the mother."""
    ensure_baby_voice_seeded(db)
    ctx = _get_mother_context(db, current_user)
    query = db.query(BabyVoiceMessage).filter(BabyVoiceMessage.is_active.is_(True))
    if category:
        query = query.filter(BabyVoiceMessage.category == category)
    rows = query.order_by(BabyVoiceMessage.id.asc()).all()
    return [_to_message_response(m, ctx) for m in rows]


@router.post("/play", response_model=BabyVoiceHistoryItem, status_code=status.HTTP_201_CREATED)
def log_baby_voice_play(
    payload: BabyVoicePlayRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Record a played, completed, or snoozed Baby Voice message in history."""
    ensure_baby_voice_seeded(db)
    ctx = _get_mother_context(db, current_user)

    msg: Optional[BabyVoiceMessage] = None
    if payload.message_id is not None:
        msg = db.query(BabyVoiceMessage).filter(BabyVoiceMessage.id == payload.message_id).first()
        if not msg:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Baby Voice message not found.")

    category = payload.category or (msg.category if msg else "encouragement")
    if payload.custom_text:
        text = payload.custom_text.strip()
    elif msg:
        text = personalize_message(
            msg.message_text,
            mother_name=ctx["mother_name"],
            baby_nickname=ctx["baby_nickname"],
            current_week=ctx["current_week"],
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either message_id or custom_text.",
        )

    entry = BabyVoiceHistory(
        user_id=current_user.id,
        message_id=msg.id if msg else None,
        category=category,
        message_text=text,
        status=payload.status,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/history", response_model=List[BabyVoiceHistoryItem])
def get_baby_voice_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return recent Baby Voice playback history for the authenticated mother."""
    return (
        db.query(BabyVoiceHistory)
        .filter(BabyVoiceHistory.user_id == current_user.id)
        .order_by(BabyVoiceHistory.played_at.desc(), BabyVoiceHistory.id.desc())
        .limit(30)
        .all()
    )


@router.get("/reminders", response_model=List[ReminderScheduleResponse])
def list_reminders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List the mother's Baby Voice reminder schedules."""
    ensure_user_reminders_seeded(db, current_user.id)
    ctx = _get_mother_context(db, current_user)
    now_dt = datetime.now(timezone.utc)
    is_quiet = is_within_quiet_hours(now_dt, ctx["quiet_hours_start"], ctx["quiet_hours_end"])

    rows = (
        db.query(ReminderSchedule)
        .filter(ReminderSchedule.user_id == current_user.id)
        .order_by(ReminderSchedule.scheduled_time.asc(), ReminderSchedule.id.asc())
        .all()
    )
    return [_to_reminder_response(r, now_dt, is_quiet) for r in rows]


@router.post("/reminders", response_model=ReminderScheduleResponse, status_code=status.HTTP_201_CREATED)
def create_reminder(
    payload: ReminderScheduleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a custom Baby Voice reminder schedule."""
    ctx = _get_mother_context(db, current_user)
    now_dt = datetime.now(timezone.utc)
    is_quiet = is_within_quiet_hours(now_dt, ctx["quiet_hours_start"], ctx["quiet_hours_end"])

    reminder = ReminderSchedule(
        user_id=current_user.id,
        category=payload.category.strip(),
        label=payload.label.strip(),
        scheduled_time=payload.scheduled_time,
        frequency=payload.frequency,
        is_enabled=payload.is_enabled,
    )
    db.add(reminder)
    db.commit()
    db.refresh(reminder)
    return _to_reminder_response(reminder, now_dt, is_quiet)


@router.patch("/reminders/{reminder_id}", response_model=ReminderScheduleResponse)
def update_reminder(
    reminder_id: int,
    payload: ReminderScheduleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing Baby Voice reminder schedule."""
    reminder = (
        db.query(ReminderSchedule)
        .filter(
            ReminderSchedule.id == reminder_id,
            ReminderSchedule.user_id == current_user.id,
        )
        .first()
    )
    if not reminder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")

    if payload.label is not None:
        reminder.label = payload.label.strip()
    if payload.scheduled_time is not None:
        reminder.scheduled_time = payload.scheduled_time
    if payload.frequency is not None:
        reminder.frequency = payload.frequency
    if payload.is_enabled is not None:
        reminder.is_enabled = payload.is_enabled

    db.commit()
    db.refresh(reminder)

    ctx = _get_mother_context(db, current_user)
    now_dt = datetime.now(timezone.utc)
    is_quiet = is_within_quiet_hours(now_dt, ctx["quiet_hours_start"], ctx["quiet_hours_end"])
    return _to_reminder_response(reminder, now_dt, is_quiet)


@router.post("/reminders/{reminder_id}/action", response_model=ReminderScheduleResponse)
def act_on_reminder(
    reminder_id: int,
    payload: ReminderActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark a reminder completed for today or snooze it for N minutes."""
    reminder = (
        db.query(ReminderSchedule)
        .filter(
            ReminderSchedule.id == reminder_id,
            ReminderSchedule.user_id == current_user.id,
        )
        .first()
    )
    if not reminder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")

    now_dt = datetime.now(timezone.utc)
    if payload.action == "complete":
        reminder.last_completed_at = now_dt
        reminder.snoozed_until = None
    elif payload.action == "snooze":
        reminder.snoozed_until = now_dt + timedelta(minutes=payload.snooze_minutes)

    db.commit()
    db.refresh(reminder)

    ctx = _get_mother_context(db, current_user)
    is_quiet = is_within_quiet_hours(now_dt, ctx["quiet_hours_start"], ctx["quiet_hours_end"])
    return _to_reminder_response(reminder, now_dt, is_quiet)


@router.delete("/reminders/{reminder_id}")
def delete_reminder(
    reminder_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a Baby Voice reminder schedule."""
    reminder = (
        db.query(ReminderSchedule)
        .filter(
            ReminderSchedule.id == reminder_id,
            ReminderSchedule.user_id == current_user.id,
        )
        .first()
    )
    if not reminder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reminder not found.")

    db.delete(reminder)
    db.commit()
    return {"message": "Reminder deleted"}
