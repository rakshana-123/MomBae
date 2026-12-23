from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class FamilyMemberCreate(BaseModel):
    member_name: str = Field(..., min_length=2, max_length=120)
    relationship: str = Field(..., min_length=2, max_length=60)
    email: Optional[str] = Field(default=None, max_length=255)
    can_view_week_progress: bool = True
    can_view_milestones: bool = True
    can_view_movement_summary: bool = False


class FamilyMemberUpdate(BaseModel):
    can_view_week_progress: Optional[bool] = None
    can_view_milestones: Optional[bool] = None
    can_view_movement_summary: Optional[bool] = None
    is_active: Optional[bool] = None


class FamilyMemberResponse(BaseModel):
    id: int
    member_name: str
    relationship: str
    email: Optional[str]
    share_token: str
    can_view_week_progress: bool
    can_view_milestones: bool
    can_view_movement_summary: bool
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class FamilySupportNoteCreate(BaseModel):
    author_name: str = Field(..., min_length=1, max_length=120)
    relationship: str = Field(default="Family", min_length=1, max_length=60)
    message: str = Field(..., min_length=2, max_length=1000)


class FamilySupportNoteResponse(BaseModel):
    id: int
    author_name: str
    relationship: str
    message: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SharedMilestoneItem(BaseModel):
    week: int
    title: str
    note: str
    created_at: datetime


class SharedFamilyViewResponse(BaseModel):
    mother_first_name: str
    baby_nickname: str
    current_week: Optional[int]
    trimester: Optional[int]
    size_comparison: Optional[str]
    milestones: List[SharedMilestoneItem]
    recent_movement_count: Optional[int]
    support_notes: List[FamilySupportNoteResponse]
    privacy_note: str


class FamilyJourneyOverviewResponse(BaseModel):
    baby_nickname: str
    current_week: int
    members: List[FamilyMemberResponse]
    support_notes: List[FamilySupportNoteResponse]
    privacy_assurance: str


class AppointmentCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    doctor_name: Optional[str] = Field(default=None, max_length=120)
    clinic_location: Optional[str] = Field(default=None, max_length=200)
    appointment_date: date
    appointment_time: str = Field(..., pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    appointment_type: str = Field(
        default="routine_checkup",
        pattern="^(routine_checkup|ultrasound|lab_work|specialist|other)$",
    )
    questions_to_ask: Optional[str] = Field(default=None, max_length=1000)


class AppointmentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=160)
    doctor_name: Optional[str] = Field(default=None, max_length=120)
    clinic_location: Optional[str] = Field(default=None, max_length=200)
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, pattern="^([01]\\d|2[0-3]):[0-5]\\d$")
    appointment_type: Optional[str] = Field(
        default=None,
        pattern="^(routine_checkup|ultrasound|lab_work|specialist|other)$",
    )
    status: Optional[str] = Field(default=None, pattern="^(upcoming|completed|cancelled)$")
    questions_to_ask: Optional[str] = Field(default=None, max_length=1000)
    visit_summary: Optional[str] = Field(default=None, max_length=2000)


class AppointmentResponse(BaseModel):
    id: int
    title: str
    doctor_name: Optional[str]
    clinic_location: Optional[str]
    appointment_date: date
    appointment_time: str
    appointment_type: str
    status: str
    questions_to_ask: Optional[str]
    visit_summary: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AppointmentsOverviewResponse(BaseModel):
    upcoming: List[AppointmentResponse]
    history: List[AppointmentResponse]
    quiet_hours_start: str
    quiet_hours_end: str
    active_reminder_count: int
