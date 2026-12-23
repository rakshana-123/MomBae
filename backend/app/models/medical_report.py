from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Date, Text, DateTime, ForeignKey, JSON
from app.core.database import Base


class MedicalReport(Base):
    """Private medical report uploaded by the mother with extracted & verified metrics."""

    __tablename__ = "medical_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    report_type = Column(String(40), nullable=False, default="blood_test")
    report_date = Column(Date, nullable=True)
    file_name = Column(String(255), nullable=False)
    file_mime = Column(String(100), nullable=False, default="text/plain")
    file_size_bytes = Column(Integer, nullable=False, default=0)

    raw_extracted_text = Column(Text, nullable=False, default="")
    extracted_metrics = Column(JSON, nullable=False, default=list)
    is_verified = Column(Boolean, nullable=False, default=False)
    safety_level = Column(String(30), nullable=False, default="normal")  # normal | review_soon | urgent_consult
    plain_language_summary = Column(Text, nullable=False, default="")
    doctor_questions = Column(JSON, nullable=False, default=list)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
