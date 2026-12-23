from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.pregnancy import PregnancyProfile
from app.models.preferences import UserPreferences
from app.models.user import User
from app.schemas.profile import (
    FullProfileResponse,
    PregnancyProfileResponse,
    PregnancySetupRequest,
    PregnancyTimelineResponse,
    UserPreferencesResponse,
    UserPreferencesUpdate,
    UserProfileUpdate,
)
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

router = APIRouter(prefix="/api/profile", tags=["Profile & Preferences"])


def _ensure_preferences(user: User, db: Session) -> UserPreferences:
    if user.preferences is None:
        prefs = UserPreferences(user_id=user.id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
        return prefs
    return user.preferences


def _build_pregnancy_response(profile: PregnancyProfile) -> PregnancyProfileResponse:
    calc = calculate_pregnancy_timeline(
        last_menstrual_period=profile.last_menstrual_period,
        pregnancy_start_date=profile.pregnancy_start_date,
        estimated_due_date=profile.estimated_due_date,
    )
    return PregnancyProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        last_menstrual_period=profile.last_menstrual_period,
        pregnancy_start_date=profile.pregnancy_start_date,
        estimated_due_date=profile.estimated_due_date,
        baby_nickname=profile.baby_nickname,
        first_pregnancy=profile.first_pregnancy,
        healthcare_provider=profile.healthcare_provider,
        notes=profile.notes,
        timeline=PregnancyTimelineResponse(
            lmp_date=calc.lmp_date,
            estimated_due_date=calc.estimated_due_date,
            current_week=calc.current_week,
            current_day_in_week=calc.current_day_in_week,
            trimester=calc.trimester,
            days_elapsed=calc.days_elapsed,
            days_remaining=calc.days_remaining,
            progress_percent=calc.progress_percent,
        ),
        updated_at=profile.updated_at,
    )


@router.get("", response_model=FullProfileResponse)
def get_full_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the authenticated mother's profile, pregnancy details, and preferences."""
    prefs = _ensure_preferences(current_user, db)
    preg_resp = (
        _build_pregnancy_response(current_user.pregnancy_profile)
        if current_user.pregnancy_profile
        else None
    )
    return FullProfileResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        phone=current_user.phone,
        onboarding_completed=current_user.onboarding_completed,
        pregnancy_profile=preg_resp,
        preferences=UserPreferencesResponse.model_validate(prefs),
    )


@router.patch("", response_model=FullProfileResponse)
def update_user_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update basic personal profile details."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None

    db.commit()
    db.refresh(current_user)
    return get_full_profile(current_user=current_user, db=db)


@router.put("/pregnancy", response_model=PregnancyProfileResponse)
def upsert_pregnancy_profile(
    payload: PregnancySetupRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create or update pregnancy information and mark onboarding as completed."""
    calc = calculate_pregnancy_timeline(
        last_menstrual_period=payload.last_menstrual_period,
        pregnancy_start_date=payload.pregnancy_start_date,
        estimated_due_date=payload.estimated_due_date,
    )

    profile = current_user.pregnancy_profile
    if profile is None:
        profile = PregnancyProfile(user_id=current_user.id)
        db.add(profile)

    profile.last_menstrual_period = payload.last_menstrual_period or calc.lmp_date
    profile.pregnancy_start_date = payload.pregnancy_start_date or calc.lmp_date
    profile.estimated_due_date = payload.estimated_due_date or calc.estimated_due_date
    profile.baby_nickname = payload.baby_nickname.strip() if payload.baby_nickname else None
    profile.first_pregnancy = payload.first_pregnancy
    profile.healthcare_provider = (
        payload.healthcare_provider.strip() if payload.healthcare_provider else None
    )
    profile.notes = payload.notes.strip() if payload.notes else None

    current_user.onboarding_completed = True
    db.commit()
    db.refresh(profile)
    return _build_pregnancy_response(profile)


@router.patch("/preferences", response_model=UserPreferencesResponse)
def update_preferences(
    payload: UserPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update dietary, language, voice, and notification preferences."""
    prefs = _ensure_preferences(current_user, db)

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ("food_allergies", "food_dislikes") and value is not None:
            cleaned = [item.strip() for item in value if item and item.strip()]
            setattr(prefs, field, cleaned)
        else:
            setattr(prefs, field, value)

    db.commit()
    db.refresh(prefs)
    return UserPreferencesResponse.model_validate(prefs)


@router.delete("", status_code=status.HTTP_200_OK)
def delete_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the authenticated user's account and associated data."""
    db.delete(current_user)
    db.commit()
    return {"message": "Account and associated personal data deleted permanently."}
