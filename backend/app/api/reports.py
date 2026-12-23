from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.medical_report import MedicalReport
from app.models.user import User
from app.schemas.medical_report import MedicalReportResponse, ReportVerifyRequest
from app.services.report_analyzer import (
    evaluate_metrics_and_safety,
    extract_text_from_upload,
    parse_metrics_from_text,
)

router = APIRouter(prefix="/api/reports", tags=["Medical Reports"])

MAX_REPORT_BYTES = 5 * 1024 * 1024  # 5 MB


@router.get("", response_model=List[MedicalReportResponse])
def list_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List private medical reports belonging to the authenticated mother."""
    return (
        db.query(MedicalReport)
        .filter(MedicalReport.user_id == current_user.id)
        .order_by(MedicalReport.created_at.desc(), MedicalReport.id.desc())
        .all()
    )


@router.post("/upload", response_model=MedicalReportResponse, status_code=status.HTTP_201_CREATED)
async def upload_report(
    title: str = Form(...),
    report_type: str = Form(default="blood_test"),
    report_date: Optional[date] = Form(default=None),
    pasted_text: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a medical report file and/or pasted lab text, extract metrics, and generate explanations."""
    file_name = "pasted-report.txt"
    file_mime = "text/plain"
    file_size = 0
    extracted_from_file = ""

    if file is not None:
        raw_bytes = await file.read()
        if len(raw_bytes) > MAX_REPORT_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Report file must be 5 MB or smaller.",
            )
        file_name = file.filename or "uploaded-report"
        file_mime = file.content_type or "application/octet-stream"
        file_size = len(raw_bytes)
        extracted_from_file = extract_text_from_upload(raw_bytes, file_name)

    combined_text = "\n".join(
        part.strip() for part in [extracted_from_file, pasted_text or ""] if part and part.strip()
    )

    if not combined_text and file is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a report file or paste your lab report text.",
        )

    parsed = parse_metrics_from_text(combined_text)
    evaluated, safety_level, summary, questions = evaluate_metrics_and_safety(parsed)

    report = MedicalReport(
        user_id=current_user.id,
        title=title.strip(),
        report_type=report_type.strip(),
        report_date=report_date,
        file_name=file_name,
        file_mime=file_mime,
        file_size_bytes=file_size,
        raw_extracted_text=combined_text,
        extracted_metrics=evaluated,
        is_verified=False,
        safety_level=safety_level,
        plain_language_summary=summary,
        doctor_questions=questions,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("/{report_id}", response_model=MedicalReportResponse)
def get_report_detail(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch a single private medical report."""
    report = (
        db.query(MedicalReport)
        .filter(MedicalReport.id == report_id, MedicalReport.user_id == current_user.id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medical report not found.")
    return report


@router.patch("/{report_id}/verify", response_model=MedicalReportResponse)
def verify_report_metrics(
    report_id: int,
    payload: ReportVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Confirm or edit extracted metrics and re-compute plain-language explanations and safety escalation."""
    report = (
        db.query(MedicalReport)
        .filter(MedicalReport.id == report_id, MedicalReport.user_id == current_user.id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medical report not found.")

    raw_metrics = [m.model_dump() for m in payload.extracted_metrics]
    evaluated, safety_level, summary, questions = evaluate_metrics_and_safety(raw_metrics)

    report.extracted_metrics = evaluated
    report.is_verified = payload.is_verified
    report.safety_level = safety_level
    report.plain_language_summary = summary
    report.doctor_questions = questions

    db.commit()
    db.refresh(report)
    return report


@router.delete("/{report_id}")
def delete_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a medical report."""
    report = (
        db.query(MedicalReport)
        .filter(MedicalReport.id == report_id, MedicalReport.user_id == current_user.id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medical report not found.")

    db.delete(report)
    db.commit()
    return {"message": "Medical report deleted"}
