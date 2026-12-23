from dataclasses import dataclass
from datetime import date, timedelta
from typing import Optional

GESTATION_DAYS = 280  # Standard 40 weeks from LMP


@dataclass(frozen=True)
class PregnancyCalculation:
    """Calculated pregnancy timeline metrics."""

    lmp_date: Optional[date]
    estimated_due_date: Optional[date]
    current_week: int
    current_day_in_week: int
    trimester: int
    days_elapsed: int
    days_remaining: int
    progress_percent: float


def calculate_pregnancy_timeline(
    last_menstrual_period: Optional[date] = None,
    pregnancy_start_date: Optional[date] = None,
    estimated_due_date: Optional[date] = None,
    reference_date: Optional[date] = None,
) -> PregnancyCalculation:
    """
    Calculate pregnancy week, trimester, due date, and progress.
    Supports LMP, pregnancy_start_date, or estimated_due_date as the anchor.
    """
    today = reference_date or date.today()
    anchor_lmp = last_menstrual_period or pregnancy_start_date

    if anchor_lmp and not estimated_due_date:
        edd = anchor_lmp + timedelta(days=GESTATION_DAYS)
    elif estimated_due_date and not anchor_lmp:
        edd = estimated_due_date
        anchor_lmp = edd - timedelta(days=GESTATION_DAYS)
    elif anchor_lmp and estimated_due_date:
        edd = estimated_due_date
    else:
        return PregnancyCalculation(
            lmp_date=None,
            estimated_due_date=None,
            current_week=1,
            current_day_in_week=0,
            trimester=1,
            days_elapsed=0,
            days_remaining=GESTATION_DAYS,
            progress_percent=0.0,
        )

    days_elapsed = max(0, (today - anchor_lmp).days)
    # Clamp week between 1 and 42 for display safety
    raw_week = (days_elapsed // 7) + 1
    current_week = max(1, min(42, raw_week))
    current_day_in_week = days_elapsed % 7

    if current_week <= 12:
        trimester = 1
    elif current_week <= 27:
        trimester = 2
    else:
        trimester = 3

    days_remaining = max(0, (edd - today).days)
    progress_percent = round(min(100.0, max(0.0, (days_elapsed / GESTATION_DAYS) * 100)), 1)

    return PregnancyCalculation(
        lmp_date=anchor_lmp,
        estimated_due_date=edd,
        current_week=current_week,
        current_day_in_week=current_day_in_week,
        trimester=trimester,
        days_elapsed=days_elapsed,
        days_remaining=days_remaining,
        progress_percent=progress_percent,
    )
