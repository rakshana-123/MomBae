from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.baby import BabyDevelopmentContent, BabyFavoriteWeek, BabyMilestoneJournal
from app.models.user import User
from app.schemas.baby import (
    BabyWeekDetailResponse,
    BabyWeekSummary,
    MilestoneJournalCreate,
    MilestoneJournalResponse,
)
from app.services.baby_data import ensure_baby_development_seeded

router = APIRouter(prefix="/api/baby", tags=["My Baby"])


@router.get("/weeks", response_model=List[BabyWeekSummary])
def list_weeks(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return week 1-40 summaries with the mother's favourite flags."""
    ensure_baby_development_seeded(db)
    weeks = (
        db.query(BabyDevelopmentContent)
        .order_by(BabyDevelopmentContent.week.asc())
        .all()
    )
    fav_set = {
        row[0]
        for row in db.query(BabyFavoriteWeek.week)
        .filter(BabyFavoriteWeek.user_id == current_user.id)
        .all()
    }
    return [
        BabyWeekSummary(
            week=w.week,
            trimester=w.trimester,
            size_comparison=w.size_comparison,
            length_cm=w.length_cm,
            weight_g=w.weight_g,
            is_favorite=w.week in fav_set,
        )
        for w in weeks
    ]


@router.get("/weeks/{week}", response_model=BabyWeekDetailResponse)
def get_week_detail(
    week: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return detailed educational development info for a specific week (1-40)."""
    if week < 1 or week > 40:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pregnancy week must be between 1 and 40.",
        )

    ensure_baby_development_seeded(db)
    item = (
        db.query(BabyDevelopmentContent)
        .filter(BabyDevelopmentContent.week == week)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Week data not found.")

    is_fav = (
        db.query(BabyFavoriteWeek)
        .filter(
            BabyFavoriteWeek.user_id == current_user.id,
            BabyFavoriteWeek.week == week,
        )
        .first()
        is not None
    )

    return BabyWeekDetailResponse(
        week=item.week,
        trimester=item.trimester,
        size_comparison=item.size_comparison,
        length_cm=item.length_cm,
        weight_g=item.weight_g,
        summary=item.summary,
        brain_development=item.brain_development,
        heart_development=item.heart_development,
        lung_development=item.lung_development,
        limb_development=item.limb_development,
        organ_development=item.organ_development,
        milestones=item.milestones or [],
        mother_changes=item.mother_changes,
        mother_care_tips=item.mother_care_tips,
        daily_baby_note=item.daily_baby_note,
        is_favorite=is_fav,
    )


@router.post("/favorites/{week}", status_code=status.HTTP_201_CREATED)
def add_favorite_week(
    week: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Bookmark a pregnancy week as a favourite."""
    if week < 1 or week > 40:
        raise HTTPException(status_code=400, detail="Week must be between 1 and 40.")

    existing = (
        db.query(BabyFavoriteWeek)
        .filter(
            BabyFavoriteWeek.user_id == current_user.id,
            BabyFavoriteWeek.week == week,
        )
        .first()
    )
    if not existing:
        db.add(BabyFavoriteWeek(user_id=current_user.id, week=week))
        db.commit()
    return {"week": week, "is_favorite": True}


@router.delete("/favorites/{week}")
def remove_favorite_week(
    week: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a pregnancy week from favourites."""
    existing = (
        db.query(BabyFavoriteWeek)
        .filter(
            BabyFavoriteWeek.user_id == current_user.id,
            BabyFavoriteWeek.week == week,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
    return {"week": week, "is_favorite": False}


@router.get("/journal", response_model=List[MilestoneJournalResponse])
def list_milestone_journal(
    week: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List the mother's personal weekly milestone journal entries."""
    query = db.query(BabyMilestoneJournal).filter(
        BabyMilestoneJournal.user_id == current_user.id
    )
    if week is not None:
        query = query.filter(BabyMilestoneJournal.week == week)
    entries = query.order_by(BabyMilestoneJournal.created_at.desc()).all()
    return [MilestoneJournalResponse.model_validate(e) for e in entries]


@router.post("/journal", response_model=MilestoneJournalResponse, status_code=status.HTTP_201_CREATED)
def create_milestone_journal(
    payload: MilestoneJournalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a personal weekly milestone journal entry."""
    entry = BabyMilestoneJournal(
        user_id=current_user.id,
        week=payload.week,
        title=payload.title.strip(),
        note=payload.note.strip(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return MilestoneJournalResponse.model_validate(entry)


@router.delete("/journal/{entry_id}")
def delete_milestone_journal(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a journal entry owned by the authenticated mother."""
    entry = (
        db.query(BabyMilestoneJournal)
        .filter(
            BabyMilestoneJournal.id == entry_id,
            BabyMilestoneJournal.user_id == current_user.id,
        )
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    db.delete(entry)
    db.commit()
    return {"message": "Journal entry deleted."}
