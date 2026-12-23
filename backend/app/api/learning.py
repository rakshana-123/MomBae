from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.pregnancy import PregnancyProfile
from app.models.user import User
from app.schemas.learning import LearningCentreResponse
from app.services.learning_data import (
    FAQS,
    GLOSSARY,
    LEARNING_ARTICLES,
    PREP_CHECKLIST,
)
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

router = APIRouter(prefix="/api/learning-centre", tags=["Learning Centre"])


@router.get("", response_model=LearningCentreResponse)
def get_learning_centre(
    category: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return educational articles, FAQs, medical glossary, and labour/postpartum prep checklist."""
    preg = db.query(PregnancyProfile).filter(PregnancyProfile.user_id == current_user.id).first()
    current_week = 12
    trimester = 1
    if preg:
        calc = calculate_pregnancy_timeline(
            last_menstrual_period=preg.last_menstrual_period,
            pregnancy_start_date=preg.pregnancy_start_date,
            estimated_due_date=preg.estimated_due_date,
        )
        current_week = max(1, min(40, calc.current_week))
        trimester = calc.trimester

    articles = LEARNING_ARTICLES
    if category:
        articles = [a for a in articles if a["category"] == category]

    faqs = FAQS
    glossary = GLOSSARY

    if q:
        needle = q.strip().lower()
        articles = [
            a
            for a in articles
            if needle in a["title"].lower()
            or needle in a["summary"].lower()
            or needle in a["body"].lower()
        ]
        faqs = [
            f
            for f in faqs
            if needle in f["question"].lower() or needle in f["answer"].lower()
        ]
        glossary = [
            g
            for g in glossary
            if needle in g["term"].lower() or needle in g["definition"].lower()
        ]

    return LearningCentreResponse(
        trimester=trimester,
        current_week=current_week,
        articles=articles,
        faqs=faqs,
        glossary=glossary,
        prep_checklist=PREP_CHECKLIST,
    )
