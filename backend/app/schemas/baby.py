from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class BabyWeekDetailResponse(BaseModel):
    week: int
    trimester: int
    size_comparison: str
    length_cm: Optional[float] = None
    weight_g: Optional[float] = None
    summary: str
    brain_development: str
    heart_development: str
    lung_development: str
    limb_development: str
    organ_development: str
    milestones: List[str]
    mother_changes: str
    mother_care_tips: str
    daily_baby_note: str
    is_favorite: bool = False
    educational_notice: str = (
        "Illustrations and measurements are educational representations and population averages, "
        "not exact images or measurements of an individual unborn baby."
    )


class BabyWeekSummary(BaseModel):
    week: int
    trimester: int
    size_comparison: str
    length_cm: Optional[float] = None
    weight_g: Optional[float] = None
    is_favorite: bool = False


class MilestoneJournalCreate(BaseModel):
    week: int = Field(..., ge=1, le=40)
    title: str = Field(..., min_length=2, max_length=160)
    note: str = Field(..., min_length=2, max_length=3000)


class MilestoneJournalResponse(BaseModel):
    id: int
    week: int
    title: str
    note: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
