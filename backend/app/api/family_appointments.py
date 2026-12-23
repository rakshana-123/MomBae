from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.baby import BabyDevelopmentContent, BabyMilestoneJournal
from app.models.baby_movement import BabyMovementEntry
from app.models.baby_voice import ReminderSchedule
from app.models.family_appointments import (
    FamilyShareMember,
    FamilySupportNote,
    PrenatalAppointment,
)
from app.models.preferences import UserPreferences
from app.models.pregnancy import PregnancyProfile
from app.models.user import User
from app.schemas.family_appointments import (
    AppointmentCreate,
    AppointmentResponse,
    AppointmentsOverviewResponse,
    AppointmentUpdate,
    FamilyJourneyOverviewResponse,
    FamilyMemberCreate,
    FamilyMemberResponse,
    FamilyMemberUpdate,
    FamilySupportNoteCreate,
    FamilySupportNoteResponse,
    SharedFamilyViewResponse,
    SharedMilestoneItem,
)
from app.services.baby_data import ensure_baby_development_seeded
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

router = APIRouter(tags=["Family & Appointments"])


def _get_mother_week_and_nickname(db: Session, user: User):
    preg = db.query(PregnancyProfile).filter(PregnancyProfile.user_id == user.id).first()
    current_week = 12
    trimester = 1
    baby_nickname = "Little One"
    if preg:
        calc = calculate_pregnancy_timeline(
            last_menstrual_period=preg.last_menstrual_period,
            pregnancy_start_date=preg.pregnancy_start_date,
            estimated_due_date=preg.estimated_due_date,
        )
        current_week = max(1, min(40, calc.current_week))
        trimester = calc.trimester
        if preg.baby_nickname:
            baby_nickname = preg.baby_nickname
    return current_week, trimester, baby_nickname


# ---------------------------------------------------------------------------
# Family Journey (Permission-based sharing; Medical Reports NEVER included)
# ---------------------------------------------------------------------------


@router.get("/api/family", response_model=FamilyJourneyOverviewResponse)
def get_family_journey(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return family sharing members, supportive notes, and privacy assurance."""
    current_week, _, baby_nickname = _get_mother_week_and_nickname(db, current_user)
    members = (
        db.query(FamilyShareMember)
        .filter(FamilyShareMember.user_id == current_user.id)
        .order_by(FamilyShareMember.created_at.desc(), FamilyShareMember.id.desc())
        .all()
    )
    notes = (
        db.query(FamilySupportNote)
        .filter(FamilySupportNote.user_id == current_user.id)
        .order_by(FamilySupportNote.created_at.desc(), FamilySupportNote.id.desc())
        .all()
    )
    return FamilyJourneyOverviewResponse(
        baby_nickname=baby_nickname,
        current_week=current_week,
        members=members,
        support_notes=notes,
        privacy_assurance=(
            "Your medical reports, lab readings, and private symptom logs are strictly private and "
            "are never shared with family members."
        ),
    )


@router.post("/api/family/members", response_model=FamilyMemberResponse, status_code=status.HTTP_201_CREATED)
def add_family_member(
    payload: FamilyMemberCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a family member with granular sharing permissions."""
    member = FamilyShareMember(
        user_id=current_user.id,
        member_name=payload.member_name.strip(),
        relationship=payload.relationship.strip(),
        email=payload.email.strip() if payload.email else None,
        can_view_week_progress=payload.can_view_week_progress,
        can_view_milestones=payload.can_view_milestones,
        can_view_movement_summary=payload.can_view_movement_summary,
        is_active=True,
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.patch("/api/family/members/{member_id}", response_model=FamilyMemberResponse)
def update_family_member(
    member_id: int,
    payload: FamilyMemberUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update sharing permissions or active status for a family member."""
    member = (
        db.query(FamilyShareMember)
        .filter(FamilyShareMember.id == member_id, FamilyShareMember.user_id == current_user.id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Family member not found.")

    if payload.can_view_week_progress is not None:
        member.can_view_week_progress = payload.can_view_week_progress
    if payload.can_view_milestones is not None:
        member.can_view_milestones = payload.can_view_milestones
    if payload.can_view_movement_summary is not None:
        member.can_view_movement_summary = payload.can_view_movement_summary
    if payload.is_active is not None:
        member.is_active = payload.is_active

    db.commit()
    db.refresh(member)
    return member


@router.delete("/api/family/members/{member_id}")
def remove_family_member(
    member_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Revoke access and remove a family member."""
    member = (
        db.query(FamilyShareMember)
        .filter(FamilyShareMember.id == member_id, FamilyShareMember.user_id == current_user.id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Family member not found.")
    db.delete(member)
    db.commit()
    return {"message": "Family member access revoked"}


@router.post("/api/family/notes", response_model=FamilySupportNoteResponse, status_code=status.HTTP_201_CREATED)
def add_family_support_note(
    payload: FamilySupportNoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add an encouraging note to the Family Journey wall."""
    note = FamilySupportNote(
        user_id=current_user.id,
        author_name=payload.author_name.strip(),
        relationship=payload.relationship.strip(),
        message=payload.message.strip(),
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.delete("/api/family/notes/{note_id}")
def delete_family_support_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a note from the Family Journey wall."""
    note = (
        db.query(FamilySupportNote)
        .filter(FamilySupportNote.id == note_id, FamilySupportNote.user_id == current_user.id)
        .first()
    )
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    db.delete(note)
    db.commit()
    return {"message": "Note deleted"}


@router.get("/api/family/shared/{share_token}", response_model=SharedFamilyViewResponse)
def view_shared_family_journey(
    share_token: str,
    db: Session = Depends(get_db),
):
    """Read-only permission-filtered view for an invited family member."""
    member = (
        db.query(FamilyShareMember)
        .filter(
            FamilyShareMember.share_token == share_token,
            FamilyShareMember.is_active.is_(True),
        )
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shared journey link is invalid or has been revoked.",
        )

    user = db.query(User).filter(User.id == member.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    current_week, trimester, baby_nickname = _get_mother_week_and_nickname(db, user)
    first_name = (user.full_name or "Mama").strip().split()[0]

    size_comparison = None
    if member.can_view_week_progress:
        ensure_baby_development_seeded(db)
        week_content = (
            db.query(BabyDevelopmentContent)
            .filter(BabyDevelopmentContent.week == current_week)
            .first()
        )
        size_comparison = week_content.size_comparison if week_content else None

    milestones = []
    if member.can_view_milestones:
        rows = (
            db.query(BabyMilestoneJournal)
            .filter(BabyMilestoneJournal.user_id == user.id)
            .order_by(BabyMilestoneJournal.created_at.desc())
            .limit(10)
            .all()
        )
        milestones = [
            SharedMilestoneItem(
                week=r.week, title=r.title, note=r.note, created_at=r.created_at
            )
            for r in rows
        ]

    movement_count = None
    if member.can_view_movement_summary:
        entries = (
            db.query(BabyMovementEntry)
            .filter(BabyMovementEntry.user_id == user.id)
            .all()
        )
        movement_count = sum(e.kick_count for e in entries)

    support_notes = (
        db.query(FamilySupportNote)
        .filter(FamilySupportNote.user_id == user.id)
        .order_by(FamilySupportNote.created_at.desc())
        .limit(15)
        .all()
    )

    return SharedFamilyViewResponse(
        mother_first_name=first_name,
        baby_nickname=baby_nickname,
        current_week=current_week if member.can_view_week_progress else None,
        trimester=trimester if member.can_view_week_progress else None,
        size_comparison=size_comparison,
        milestones=milestones,
        recent_movement_count=movement_count,
        support_notes=support_notes,
        privacy_note="Medical reports and personal health logs are kept private by the mother.",
    )


# ---------------------------------------------------------------------------
# Appointments & Reminders
# ---------------------------------------------------------------------------


@router.get("/api/appointments", response_model=AppointmentsOverviewResponse)
def get_appointments_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return upcoming and past prenatal appointments plus quiet-hours & reminder summary."""
    today = datetime.now(timezone.utc).date()
    all_appts = (
        db.query(PrenatalAppointment)
        .filter(PrenatalAppointment.user_id == current_user.id)
        .order_by(PrenatalAppointment.appointment_date.asc(), PrenatalAppointment.appointment_time.asc())
        .all()
    )

    upcoming = [
        a
        for a in all_appts
        if a.status == "upcoming" and a.appointment_date >= today
    ]
    history = [
        a
        for a in reversed(all_appts)
        if a.status != "upcoming" or a.appointment_date < today
    ]

    prefs = db.query(UserPreferences).filter(UserPreferences.user_id == current_user.id).first()
    active_reminders = (
        db.query(ReminderSchedule)
        .filter(
            ReminderSchedule.user_id == current_user.id,
            ReminderSchedule.is_enabled.is_(True),
        )
        .count()
    )

    return AppointmentsOverviewResponse(
        upcoming=upcoming,
        history=history,
        quiet_hours_start=prefs.quiet_hours_start if prefs else "22:00",
        quiet_hours_end=prefs.quiet_hours_end if prefs else "07:00",
        active_reminder_count=active_reminders,
    )


@router.post("/api/appointments", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def create_appointment(
    payload: AppointmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new prenatal appointment."""
    appt = PrenatalAppointment(
        user_id=current_user.id,
        title=payload.title.strip(),
        doctor_name=payload.doctor_name.strip() if payload.doctor_name else None,
        clinic_location=payload.clinic_location.strip() if payload.clinic_location else None,
        appointment_date=payload.appointment_date,
        appointment_time=payload.appointment_time,
        appointment_type=payload.appointment_type,
        status="upcoming",
        questions_to_ask=payload.questions_to_ask.strip() if payload.questions_to_ask else None,
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return appt


@router.patch("/api/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: int,
    payload: AppointmentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update appointment details, status, or post-visit summary."""
    appt = (
        db.query(PrenatalAppointment)
        .filter(
            PrenatalAppointment.id == appointment_id,
            PrenatalAppointment.user_id == current_user.id,
        )
        .first()
    )
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    if payload.title is not None:
        appt.title = payload.title.strip()
    if payload.doctor_name is not None:
        appt.doctor_name = payload.doctor_name.strip() or None
    if payload.clinic_location is not None:
        appt.clinic_location = payload.clinic_location.strip() or None
    if payload.appointment_date is not None:
        appt.appointment_date = payload.appointment_date
    if payload.appointment_time is not None:
        appt.appointment_time = payload.appointment_time
    if payload.appointment_type is not None:
        appt.appointment_type = payload.appointment_type
    if payload.status is not None:
        appt.status = payload.status
    if payload.questions_to_ask is not None:
        appt.questions_to_ask = payload.questions_to_ask.strip() or None
    if payload.visit_summary is not None:
        appt.visit_summary = payload.visit_summary.strip() or None

    db.commit()
    db.refresh(appt)
    return appt


@router.delete("/api/appointments/{appointment_id}")
def delete_appointment(
    appointment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete an appointment."""
    appt = (
        db.query(PrenatalAppointment)
        .filter(
            PrenatalAppointment.id == appointment_id,
            PrenatalAppointment.user_id == current_user.id,
        )
        .first()
    )
    if not appt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")
    db.delete(appt)
    db.commit()
    return {"message": "Appointment deleted"}
