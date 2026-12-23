from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class BabyVoiceMessageResponse(BaseModel):
    id: int
    category: str
    title: str
    message_text: str
    personalized_text: str
    voice_mood: str


class BabyVoicePlayRequest(BaseModel):
    message_id: Optional[int] = None
    category: Optional[str] = None
    custom_text: Optional[str] = Field(default=None, max_length=500)
    status: str = Field(default="played", pattern="^(played|completed|snoozed)$")


class BabyVoiceHistoryItem(BaseModel):
    id: int
    message_id: Optional[int]
    category: str
    message_text: str
    status: str
    played_at: datetime

    model_config = {"from_attributes": True}


class ReminderScheduleCreate(BaseModel):
    category: str = Field(..., min_length=2, max_length=50)
    label: str = Field(..., min_length=2, max_length=120)
    scheduled_time: str = Field(..., pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    frequency: str = Field(default="daily", pattern="^(daily|weekdays|twice_daily)$")
    is_enabled: bool = True


class ReminderScheduleUpdate(BaseModel):
    label: Optional[str] = Field(default=None, min_length=2, max_length=120)
    scheduled_time: Optional[str] = Field(default=None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    frequency: Optional[str] = Field(default=None, pattern="^(daily|weekdays|twice_daily)$")
    is_enabled: Optional[bool] = None


class ReminderActionRequest(BaseModel):
    action: str = Field(..., pattern="^(complete|snooze)$")
    snooze_minutes: int = Field(default=30, ge=5, le=240)


class ReminderScheduleResponse(BaseModel):
    id: int
    category: str
    label: str
    scheduled_time: str
    frequency: str
    is_enabled: bool
    snoozed_until: Optional[datetime]
    last_completed_at: Optional[datetime]
    is_due_now: bool
    created_at: datetime
    updated_at: datetime


class BabyVoiceOverviewResponse(BaseModel):
    mother_name: str
    baby_nickname: str
    current_week: int
    voice_style: str
    voice_speed: str
    quiet_hours_start: str
    quiet_hours_end: str
    is_quiet_hours: bool
    featured_message: BabyVoiceMessageResponse
    messages: List[BabyVoiceMessageResponse]
    reminders: List[ReminderScheduleResponse]
    due_reminders: List[ReminderScheduleResponse]
    history: List[BabyVoiceHistoryItem]
