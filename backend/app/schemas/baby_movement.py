from datetime import date, datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class BabyMovementCreate(BaseModel):
    movement_date: Optional[date] = None
    movement_time: Optional[str] = Field(default=None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    movement_type: str = Field(..., pattern="^(kick|flutter|roll|stretch|hiccup)$")
    intensity: str = Field(default="moderate", pattern="^(gentle|moderate|strong)$")
    kick_count: int = Field(default=1, ge=1, le=200)
    duration_minutes: Optional[int] = Field(default=None, ge=1, le=300)
    notes: Optional[str] = Field(default=None, max_length=1000)


class BabyMovementUpdate(BaseModel):
    movement_date: Optional[date] = None
    movement_time: Optional[str] = Field(default=None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    movement_type: Optional[str] = Field(default=None, pattern="^(kick|flutter|roll|stretch|hiccup)$")
    intensity: Optional[str] = Field(default=None, pattern="^(gentle|moderate|strong)$")
    kick_count: Optional[int] = Field(default=None, ge=1, le=200)
    duration_minutes: Optional[int] = Field(default=None, ge=1, le=300)
    notes: Optional[str] = Field(default=None, max_length=1000)


class BabyMovementResponse(BaseModel):
    id: int
    pregnancy_week: int
    movement_date: date
    movement_time: str
    movement_type: str
    intensity: str
    kick_count: int
    duration_minutes: Optional[int]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DailyMovementSummary(BaseModel):
    date: date
    total_kicks: int
    entry_count: int
    types_breakdown: Dict[str, int]


class MovementStatsResponse(BaseModel):
    total_entries: int
    total_kicks: int
    today_kicks: int
    average_daily_kicks: float
    active_days: int
    most_common_type: Optional[str]
    most_active_period: Optional[str]


class BabyMovementOverviewResponse(BaseModel):
    current_week: int
    baby_nickname: str
    stats: MovementStatsResponse
    daily_series: List[DailyMovementSummary]
    calendar_days: List[DailyMovementSummary]
    entries: List[BabyMovementResponse]
    educational_note: str
