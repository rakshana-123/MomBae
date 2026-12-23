from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.baby import BabyDevelopmentContent
from app.models.baby_movement import BabyMovementEntry
from app.models.baby_voice import ReminderSchedule
from app.models.family_appointments import PrenatalAppointment
from app.models.medical_report import MedicalReport
from app.models.user import User
from app.schemas.dashboard import (
    DashboardBabyOverview,
    DashboardDailyCompanion,
    DashboardPregnancyOverview,
    DashboardQuickInfo,
    DashboardResponse,
)
from app.services.baby_data import ensure_baby_development_seeded
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return personalized pregnancy, baby, and daily companion overview for the dashboard."""
    ensure_baby_development_seeded(db)
    profile = current_user.pregnancy_profile

    if profile:
        calc = calculate_pregnancy_timeline(
            last_menstrual_period=profile.last_menstrual_period,
            pregnancy_start_date=profile.pregnancy_start_date,
            estimated_due_date=profile.estimated_due_date,
        )
        week_num = max(1, min(40, calc.current_week))
        overview = DashboardPregnancyOverview(
            current_week=calc.current_week,
            current_day_in_week=calc.current_day_in_week,
            trimester=calc.trimester,
            estimated_due_date=calc.estimated_due_date,
            days_remaining=calc.days_remaining,
            progress_percent=calc.progress_percent,
            baby_nickname=profile.baby_nickname,
            onboarding_completed=current_user.onboarding_completed,
        )
    else:
        week_num = 1
        overview = DashboardPregnancyOverview(
            current_week=1,
            current_day_in_week=0,
            trimester=1,
            estimated_due_date=None,
            days_remaining=280,
            progress_percent=0.0,
            baby_nickname=None,
            onboarding_completed=current_user.onboarding_completed,
        )

    week_content = (
        db.query(BabyDevelopmentContent)
        .filter(BabyDevelopmentContent.week == week_num)
        .first()
    )

    baby_overview = DashboardBabyOverview(
        week=week_content.week,
        size_comparison=week_content.size_comparison,
        length_cm=week_content.length_cm,
        weight_g=week_content.weight_g,
        summary=week_content.summary,
        milestones=week_content.milestones or [],
        educational_notice=(
            "Illustrations and measurements are educational representations, "
            "not exact images of your individual baby."
        ),
    )

    diet_pref = (
        current_user.preferences.dietary_preference
        if current_user.preferences
        else "vegetarian"
    )
    nutrition_tip = (
        "Include iron- and folate-rich vegetarian foods such as spinach, lentils (dal), chickpeas, and vitamin C fruits."
        if diet_pref in ("vegetarian", "vegan")
        else "Include balanced protein, iron, and folate sources such as lentils, eggs, well-cooked lean meats, and leafy greens."
    )

    daily_companion = DashboardDailyCompanion(
        daily_baby_message=week_content.daily_baby_note,
        daily_tip=week_content.mother_care_tips,
        voice_disclaimer=(
            "Baby Voice is an affectionate, imaginative bonding feature and does not represent "
            "actual communication from your unborn baby."
        ),
    )

    upcoming_appointments_count = (
        db.query(PrenatalAppointment)
        .filter(
            PrenatalAppointment.user_id == current_user.id,
            PrenatalAppointment.status == "upcoming",
            PrenatalAppointment.appointment_date >= date.today(),
        )
        .count()
    )
    todays_reminders_count = (
        db.query(ReminderSchedule)
        .filter(
            ReminderSchedule.user_id == current_user.id,
            ReminderSchedule.is_enabled.is_(True),
        )
        .count()
    )
    recent_movements_count = (
        db.query(BabyMovementEntry)
        .filter(BabyMovementEntry.user_id == current_user.id)
        .count()
    )
    recent_reports_count = (
        db.query(MedicalReport)
        .filter(MedicalReport.user_id == current_user.id)
        .count()
    )

    quick_info = DashboardQuickInfo(
        upcoming_appointments_count=upcoming_appointments_count,
        todays_reminders_count=todays_reminders_count,
        recent_movements_count=recent_movements_count,
        recent_reports_count=recent_reports_count,
        nutrition_tip=nutrition_tip,
    )

    return DashboardResponse(
        mother_name=current_user.full_name,
        pregnancy_overview=overview,
        baby_overview=baby_overview,
        daily_companion=daily_companion,
        quick_info=quick_info,
    )
