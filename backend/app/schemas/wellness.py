from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class NutritionCard(BaseModel):
    id: str
    title: str
    region: str
    key_nutrients: List[str]
    dietary_tags: List[str]
    allergens: List[str]
    trimesters: List[int]
    benefit: str
    tip: str


class YogaPoseCard(BaseModel):
    id: str
    name: str
    trimesters: List[int]
    duration: str
    benefit: str
    steps: List[str]
    caution: str


class BreathingExerciseCard(BaseModel):
    id: str
    title: str
    pattern: str
    inhale_sec: int
    hold_sec: int
    exhale_sec: int
    description: str


class WellnessCheckinUpsert(BaseModel):
    mood: str = Field(default="calm", pattern="^(calm|happy|tired|anxious|grateful)$")
    energy_level: int = Field(default=3, ge=1, le=5)
    water_glasses: int = Field(default=0, ge=0, le=20)
    yoga_completed: bool = False
    breathing_completed: bool = False
    reflection_note: Optional[str] = Field(default=None, max_length=1000)


class WellnessCheckinResponse(BaseModel):
    id: int
    checkin_date: date
    mood: str
    energy_level: int
    water_glasses: int
    yoga_completed: bool
    breathing_completed: bool
    reflection_note: Optional[str]
    updated_at: datetime

    model_config = {"from_attributes": True}


class CareWellnessOverviewResponse(BaseModel):
    trimester: int
    current_week: int
    dietary_preference: str
    food_allergies: List[str]
    nutrition_cards: List[NutritionCard]
    yoga_poses: List[YogaPoseCard]
    breathing_exercises: List[BreathingExerciseCard]
    affirmations: List[str]
    today_checkin: Optional[WellnessCheckinResponse]
    recent_checkins: List[WellnessCheckinResponse]


class SymptomGuideCard(BaseModel):
    key: str
    title: str
    urgency: str  # self_care | call_doctor | urgent_emergency
    trimesters: List[int]
    summary: str
    what_helps: List[str]
    when_to_call_doctor: str


class SymptomLogCreate(BaseModel):
    symptom_key: str = Field(..., min_length=2, max_length=80)
    symptom_title: str = Field(..., min_length=2, max_length=120)
    severity: str = Field(default="mild", pattern="^(mild|moderate|urgent)$")
    notes: Optional[str] = Field(default=None, max_length=1000)


class SymptomLogResponse(BaseModel):
    id: int
    symptom_key: str
    symptom_title: str
    severity: str
    notes: Optional[str]
    logged_at: datetime

    model_config = {"from_attributes": True}


class WhatShouldIDoResponse(BaseModel):
    trimester: int
    current_week: int
    disclaimer: str
    symptoms: List[SymptomGuideCard]
    recent_logs: List[SymptomLogResponse]
