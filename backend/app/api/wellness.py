from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.preferences import UserPreferences
from app.models.pregnancy import PregnancyProfile
from app.models.user import User
from app.models.wellness import SymptomLog, WellnessCheckin
from app.schemas.wellness import (
    CareWellnessOverviewResponse,
    SymptomLogCreate,
    SymptomLogResponse,
    WellnessCheckinResponse,
    WellnessCheckinUpsert,
    WhatShouldIDoResponse,
)
from app.services.pregnancy_calculator import calculate_pregnancy_timeline
from app.services.wellness_data import (
    AFFIRMATIONS,
    BREATHING_EXERCISES,
    NUTRITION_CARDS,
    PRENATAL_YOGA_POSES,
    SYMPTOM_GUIDE,
)

router = APIRouter(tags=["Care & Wellness"])


def _get_trimester_and_prefs(db: Session, user: User):
    preg = db.query(PregnancyProfile).filter(PregnancyProfile.user_id == user.id).first()
    prefs = db.query(UserPreferences).filter(UserPreferences.user_id == user.id).first()

    current_week = 12
    trimester = 1
    if preg:
        calc = calculate_pregnancy_timeline(
            last_menstrual_period=preg.last_menstrual_period,
            pregnancy_start_date=preg.pregnancy_start_date,
            estimated_due_date=preg.estimated_due_date,
        )
        current_week = max(1, min(40, calc.current_week))
        trimester = calc.trimester

    diet = prefs.dietary_preference if prefs else "vegetarian"
    allergies = [a.lower() for a in (prefs.food_allergies or [])] if prefs else []
    return current_week, trimester, diet, allergies


@router.get("/api/care-wellness", response_model=CareWellnessOverviewResponse)
def get_care_wellness_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return personalized nutrition cards, trimester-safe yoga poses, breathing exercises, and daily check-in."""
    current_week, trimester, diet, allergies = _get_trimester_and_prefs(db, current_user)
    today = datetime.now(timezone.utc).date()

    # Filter nutrition by dietary preference and exclude known allergens
    nutrition = [
        card
        for card in NUTRITION_CARDS
        if diet in card["dietary_tags"]
        and not any(allergen in allergies for allergen in card["allergens"])
    ]
    if not nutrition:
        nutrition = [c for c in NUTRITION_CARDS if diet in c["dietary_tags"]] or NUTRITION_CARDS

    # Filter yoga poses safe for current trimester
    yoga = [pose for pose in PRENATAL_YOGA_POSES if trimester in pose["trimesters"]]

    today_checkin = (
        db.query(WellnessCheckin)
        .filter(
            WellnessCheckin.user_id == current_user.id,
            WellnessCheckin.checkin_date == today,
        )
        .first()
    )
    recent_checkins = (
        db.query(WellnessCheckin)
        .filter(WellnessCheckin.user_id == current_user.id)
        .order_by(WellnessCheckin.checkin_date.desc())
        .limit(7)
        .all()
    )

    return CareWellnessOverviewResponse(
        trimester=trimester,
        current_week=current_week,
        dietary_preference=diet,
        food_allergies=allergies,
        nutrition_cards=nutrition,
        yoga_poses=yoga,
        breathing_exercises=BREATHING_EXERCISES,
        affirmations=AFFIRMATIONS,
        today_checkin=today_checkin,
        recent_checkins=recent_checkins,
    )


@router.put("/api/care-wellness/checkin", response_model=WellnessCheckinResponse)
def upsert_today_checkin(
    payload: WellnessCheckinUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create or update today's wellness check-in (mood, water, yoga, breathing, reflection)."""
    today = datetime.now(timezone.utc).date()
    checkin = (
        db.query(WellnessCheckin)
        .filter(
            WellnessCheckin.user_id == current_user.id,
            WellnessCheckin.checkin_date == today,
        )
        .first()
    )

    if checkin is None:
        checkin = WellnessCheckin(
            user_id=current_user.id,
            checkin_date=today,
        )
        db.add(checkin)

    checkin.mood = payload.mood
    checkin.energy_level = payload.energy_level
    checkin.water_glasses = payload.water_glasses
    checkin.yoga_completed = payload.yoga_completed
    checkin.breathing_completed = payload.breathing_completed
    checkin.reflection_note = payload.reflection_note.strip() if payload.reflection_note else None

    db.commit()
    db.refresh(checkin)
    return checkin


@router.get("/api/what-should-i-do", response_model=WhatShouldIDoResponse)
def get_what_should_i_do(
    urgency: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return educational symptom guidance, warning signs, and the mother's recent symptom logs."""
    current_week, trimester, _, _ = _get_trimester_and_prefs(db, current_user)

    items = SYMPTOM_GUIDE
    if urgency:
        items = [s for s in items if s["urgency"] == urgency]
    if q:
        needle = q.strip().lower()
        items = [
            s
            for s in items
            if needle in s["title"].lower() or needle in s["summary"].lower()
        ]

    logs = (
        db.query(SymptomLog)
        .filter(SymptomLog.user_id == current_user.id)
        .order_by(SymptomLog.logged_at.desc(), SymptomLog.id.desc())
        .limit(20)
        .all()
    )

    return WhatShouldIDoResponse(
        trimester=trimester,
        current_week=current_week,
        disclaimer=(
            "This guide is for educational support only and does not replace personalized medical advice. "
            "If you feel unsure or worried at any time, always reach out to your obstetrician, midwife, or maternity hospital."
        ),
        symptoms=items,
        recent_logs=logs,
    )


@router.post("/api/what-should-i-do/logs", response_model=SymptomLogResponse, status_code=status.HTTP_201_CREATED)
def create_symptom_log(
    payload: SymptomLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Log a symptom note to share at your next prenatal visit."""
    log = SymptomLog(
        user_id=current_user.id,
        symptom_key=payload.symptom_key.strip(),
        symptom_title=payload.symptom_title.strip(),
        severity=payload.severity,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.delete("/api/what-should-i-do/logs/{log_id}")
def delete_symptom_log(
    log_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a logged symptom note."""
    log = (
        db.query(SymptomLog)
        .filter(SymptomLog.id == log_id, SymptomLog.user_id == current_user.id)
        .first()
    )
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Symptom log not found.")

    db.delete(log)
    db.commit()
    return {"message": "Symptom log deleted"}
