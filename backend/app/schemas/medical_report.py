from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class ExtractedMetricItem(BaseModel):
    key: str = Field(..., min_length=1, max_length=60)
    label: str = Field(..., min_length=1, max_length=120)
    value: str = Field(..., min_length=1, max_length=40)
    unit: str = Field(default="", max_length=40)
    reference_range: str = Field(default="", max_length=80)
    status: str = Field(default="normal")
    explanation: str = Field(default="")


class ReportVerifyRequest(BaseModel):
    is_verified: bool = True
    extracted_metrics: List[ExtractedMetricItem]


class MedicalReportResponse(BaseModel):
    id: int
    title: str
    report_type: str
    report_date: Optional[date]
    file_name: str
    file_mime: str
    file_size_bytes: int
    raw_extracted_text: str
    extracted_metrics: List[ExtractedMetricItem]
    is_verified: bool
    safety_level: str
    plain_language_summary: str
    doctor_questions: List[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
