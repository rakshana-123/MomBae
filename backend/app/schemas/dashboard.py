from datetime import date
from typing import List, Optional
from pydantic import BaseModel


class DashboardPregnancyOverview(BaseModel):
    current_week: int
    current_day_in_week: int
    trimester: int
    estimated_due_date: Optional[date] = None
    days_remaining: int
    progress_percent: float
    baby_nickname: Optional[str] = None
    onboarding_completed: bool


class DashboardBabyOverview(BaseModel):
    week: int
    size_comparison: str
    length_cm: Optional[float] = None
    weight_g: Optional[float] = None
    summary: str
    milestones: List[str]
    educational_notice: str


class DashboardDailyCompanion(BaseModel):
    daily_baby_message: str
    daily_tip: str
    voice_disclaimer: str


class DashboardQuickInfo(BaseModel):
    upcoming_appointments_count: int
    todays_reminders_count: int
    recent_movements_count: int
    recent_reports_count: int
    nutrition_tip: str


class DashboardResponse(BaseModel):
    mother_name: str
    pregnancy_overview: DashboardPregnancyOverview
    baby_overview: DashboardBabyOverview
    daily_companion: DashboardDailyCompanion
    quick_info: DashboardQuickInfo
