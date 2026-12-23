from datetime import date, datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, model_validator


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=30)


class PregnancySetupRequest(BaseModel):
    last_menstrual_period: Optional[date] = None
    pregnancy_start_date: Optional[date] = None
    estimated_due_date: Optional[date] = None
    baby_nickname: Optional[str] = Field(None, max_length=100)
    first_pregnancy: Optional[Literal["yes", "no", "prefer_not_to_say"]] = None
    healthcare_provider: Optional[str] = Field(None, max_length=200)
    notes: Optional[str] = Field(None, max_length=2000)

    @model_validator(mode="after")
    def validate_at_least_one_date(self) -> "PregnancySetupRequest":
        if not (self.last_menstrual_period or self.pregnancy_start_date or self.estimated_due_date):
            raise ValueError(
                "Please provide either last_menstrual_period, pregnancy_start_date, or estimated_due_date."
            )
        return self


class PregnancyTimelineResponse(BaseModel):
    lmp_date: Optional[date] = None
    estimated_due_date: Optional[date] = None
    current_week: int
    current_day_in_week: int
    trimester: int
    days_elapsed: int
    days_remaining: int
    progress_percent: float


class PregnancyProfileResponse(BaseModel):
    id: int
    user_id: int
    last_menstrual_period: Optional[date] = None
    pregnancy_start_date: Optional[date] = None
    estimated_due_date: Optional[date] = None
    baby_nickname: Optional[str] = None
    first_pregnancy: Optional[str] = None
    healthcare_provider: Optional[str] = None
    notes: Optional[str] = None
    timeline: PregnancyTimelineResponse
    updated_at: datetime


class UserPreferencesUpdate(BaseModel):
    language: Optional[str] = Field(None, max_length=20)
    dietary_preference: Optional[Literal["vegetarian", "non_vegetarian", "vegan", "eggetarian"]] = None
    food_allergies: Optional[List[str]] = None
    food_dislikes: Optional[List[str]] = None
    regional_preference: Optional[str] = Field(None, max_length=100)
    voice_style: Optional[str] = Field(None, max_length=50)
    voice_speed: Optional[Literal["slow", "normal", "gentle_fast"]] = None
    quiet_hours_start: Optional[str] = Field(None, max_length=10)
    quiet_hours_end: Optional[str] = Field(None, max_length=10)
    in_app_notifications: Optional[bool] = None
    browser_notifications: Optional[bool] = None


class UserPreferencesResponse(BaseModel):
    id: int
    user_id: int
    language: str
    dietary_preference: str
    food_allergies: List[str]
    food_dislikes: List[str]
    regional_preference: Optional[str] = None
    voice_style: str
    voice_speed: str
    quiet_hours_start: str
    quiet_hours_end: str
    in_app_notifications: bool
    browser_notifications: bool
    updated_at: datetime

    model_config = {"from_attributes": True}


class FullProfileResponse(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    onboarding_completed: bool
    pregnancy_profile: Optional[PregnancyProfileResponse] = None
    preferences: UserPreferencesResponse
