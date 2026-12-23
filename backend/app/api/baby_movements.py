from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.baby_movement import BabyMovementEntry
from app.models.pregnancy import PregnancyProfile
from app.models.user import User
from app.schemas.baby_movement import (
    BabyMovementCreate,
    BabyMovementOverviewResponse,
    BabyMovementResponse,
    BabyMovementUpdate,
    DailyMovementSummary,
    MovementStatsResponse,
)
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

router = APIRouter(prefix="/api/baby-movements", tags=["Baby Movements"])


def _get_pregnancy_context(db: Session, user: User):
    preg = db.query(PregnancyProfile).filter(PregnancyProfile.user_id == user.id).first()
    current_week = 20
    baby_nickname = "Little One"
    if preg:
        calc = calculate_pregnancy_timeline(
            last_menstrual_period=preg.last_menstrual_period,
            pregnancy_start_date=preg.pregnancy_start_date,
            estimated_due_date=preg.estimated_due_date,
        )
        current_week = max(1, min(40, calc.current_week))
        if preg.baby_nickname:
            baby_nickname = preg.baby_nickname
    return current_week, baby_nickname


def _time_period_label(hhmm: str) -> str:
    try:
        hour = int(hhmm.split(":")[0])
    except (ValueError, IndexError):
        return "Evening"
    if 5 <= hour < 12:
        return "Morning"
    if 12 <= hour < 17:
        return "Afternoon"
    if 17 <= hour < 21:
        return "Evening"
    return "Night"


def _build_daily_summaries(entries: List[BabyMovementEntry]) -> Dict[date, DailyMovementSummary]:
    grouped: Dict[date, List[BabyMovementEntry]] = defaultdict(list)
    for e in entries:
        grouped[e.movement_date].append(e)

    summaries: Dict[date, DailyMovementSummary] = {}
    for d, day_entries in grouped.items():
        types_counter: Dict[str, int] = defaultdict(int)
        total_kicks = 0
        for item in day_entries:
            total_kicks += item.kick_count
            types_counter[item.movement_type] += item.kick_count
        summaries[d] = DailyMovementSummary(
            date=d,
            total_kicks=total_kicks,
            entry_count=len(day_entries),
            types_breakdown=dict(types_counter),
        )
    return summaries


@router.get("", response_model=BabyMovementOverviewResponse)
def get_baby_movements_overview(
    selected_date: Optional[date] = Query(default=None, alias="date"),
    month: Optional[str] = Query(default=None, pattern="^\\d{4}-\\d{2}$"),
    movement_type: Optional[str] = Query(default=None),
    days: int = Query(default=14, ge=7, le=30),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return baby movement stats, 14-day chart series, monthly calendar summaries, and journal entries."""
    current_week, baby_nickname = _get_pregnancy_context(db, current_user)
    today = datetime.now(timezone.utc).date()

    all_entries = (
        db.query(BabyMovementEntry)
        .filter(BabyMovementEntry.user_id == current_user.id)
        .order_by(
            BabyMovementEntry.movement_date.desc(),
            BabyMovementEntry.movement_time.desc(),
            BabyMovementEntry.id.desc(),
        )
        .all()
    )

    daily_map = _build_daily_summaries(all_entries)

    # 14-day (or N-day) continuous chart series ending today
    daily_series: List[DailyMovementSummary] = []
    for offset in range(days - 1, -1, -1):
        d = today - timedelta(days=offset)
        daily_series.append(
            daily_map.get(
                d,
                DailyMovementSummary(date=d, total_kicks=0, entry_count=0, types_breakdown={}),
            )
        )

    # Monthly calendar summaries (defaults to current month)
    if month:
        year_int, month_int = int(month.split("-")[0]), int(month.split("-")[1])
    else:
        year_int, month_int = today.year, today.month

    calendar_days = [
        summary
        for d, summary in sorted(daily_map.items(), key=lambda kv: kv[0])
        if d.year == year_int and d.month == month_int
    ]

    # Stats computation
    total_entries = len(all_entries)
    total_kicks = sum(e.kick_count for e in all_entries)
    today_kicks = daily_map[today].total_kicks if today in daily_map else 0
    active_days = len(daily_map)
    recent_kicks = sum(s.total_kicks for s in daily_series)
    average_daily_kicks = round(recent_kicks / days, 1) if days > 0 else 0.0

    type_counts = Counter()
    period_counts = Counter()
    for e in all_entries:
        type_counts[e.movement_type] += e.kick_count
        period_counts[_time_period_label(e.movement_time)] += e.kick_count

    most_common_type = type_counts.most_common(1)[0][0] if type_counts else None
    most_active_period = period_counts.most_common(1)[0][0] if period_counts else None

    # Filter entries list for display
    filtered_entries = all_entries
    if selected_date is not None:
        filtered_entries = [e for e in filtered_entries if e.movement_date == selected_date]
    if movement_type:
        filtered_entries = [e for e in filtered_entries if e.movement_type == movement_type]

    educational_note = (
        "Every baby develops their own unique rhythm of kicks, rolls, and quiet rest periods. "
        "Getting to know your baby's usual pattern is comforting—if you ever notice a sudden or "
        "significant decrease in movements (especially in the third trimester), contact your doctor or midwife promptly."
    )

    return BabyMovementOverviewResponse(
        current_week=current_week,
        baby_nickname=baby_nickname,
        stats=MovementStatsResponse(
            total_entries=total_entries,
            total_kicks=total_kicks,
            today_kicks=today_kicks,
            average_daily_kicks=average_daily_kicks,
            active_days=active_days,
            most_common_type=most_common_type,
            most_active_period=most_active_period,
        ),
        daily_series=daily_series,
        calendar_days=calendar_days,
        entries=filtered_entries[:100],
        educational_note=educational_note,
    )


@router.post("", response_model=BabyMovementResponse, status_code=status.HTTP_201_CREATED)
def create_baby_movement(
    payload: BabyMovementCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Log a new baby movement entry."""
    current_week, _ = _get_pregnancy_context(db, current_user)
    now_dt = datetime.now(timezone.utc)

    entry = BabyMovementEntry(
        user_id=current_user.id,
        pregnancy_week=current_week,
        movement_date=payload.movement_date or now_dt.date(),
        movement_time=payload.movement_time or now_dt.strftime("%H:%M"),
        movement_type=payload.movement_type,
        intensity=payload.intensity,
        kick_count=payload.kick_count,
        duration_minutes=payload.duration_minutes,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.patch("/{entry_id}", response_model=BabyMovementResponse)
def update_baby_movement(
    entry_id: int,
    payload: BabyMovementUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing baby movement entry."""
    entry = (
        db.query(BabyMovementEntry)
        .filter(
            BabyMovementEntry.id == entry_id,
            BabyMovementEntry.user_id == current_user.id,
        )
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Movement entry not found.")

    if payload.movement_date is not None:
        entry.movement_date = payload.movement_date
    if payload.movement_time is not None:
        entry.movement_time = payload.movement_time
    if payload.movement_type is not None:
        entry.movement_type = payload.movement_type
    if payload.intensity is not None:
        entry.intensity = payload.intensity
    if payload.kick_count is not None:
        entry.kick_count = payload.kick_count
    if payload.duration_minutes is not None:
        entry.duration_minutes = payload.duration_minutes
    if payload.notes is not None:
        entry.notes = payload.notes.strip() or None

    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}")
def delete_baby_movement(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a baby movement entry."""
    entry = (
        db.query(BabyMovementEntry)
        .filter(
            BabyMovementEntry.id == entry_id,
            BabyMovementEntry.user_id == current_user.id,
        )
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Movement entry not found.")

    db.delete(entry)
    db.commit()
    return {"message": "Movement entry deleted"}
