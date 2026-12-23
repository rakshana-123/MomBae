import os
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app
from app.services.baby_voice_service import is_within_quiet_hours

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase3.db"

engine = create_engine(
    SQLALCHEMY_TEST_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_database():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    app.dependency_overrides.pop(get_db, None)
    if os.path.exists("./test_phase3.db"):
        os.remove("./test_phase3.db")


client = TestClient(app)


def _create_authenticated_user():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "meera@example.com",
            "full_name": "Meera Nair",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    lmp = (date.today() - timedelta(days=140)).isoformat()
    client.put(
        "/api/profile/pregnancy",
        headers=headers,
        json={"last_menstrual_period": lmp, "baby_nickname": "Munna"},
    )
    return headers


def test_quiet_hours_helper():
    late_night = datetime(2026, 12, 23, 23, 30, tzinfo=timezone.utc)
    early_morning = datetime(2026, 12, 23, 5, 15, tzinfo=timezone.utc)
    afternoon = datetime(2026, 12, 23, 14, 0, tzinfo=timezone.utc)

    assert is_within_quiet_hours(late_night, "22:00", "07:00") is True
    assert is_within_quiet_hours(early_morning, "22:00", "07:00") is True
    assert is_within_quiet_hours(afternoon, "22:00", "07:00") is False


def test_baby_voice_overview_and_personalization():
    headers = _create_authenticated_user()

    res = client.get("/api/baby-voice", headers=headers)
    assert res.status_code == 200
    data = res.json()

    assert data["mother_name"] == "Meera Nair"
    assert data["baby_nickname"] == "Munna"
    assert data["current_week"] == 21
    assert len(data["messages"]) >= 8
    assert len(data["reminders"]) == 4

    # Check personalization replaced placeholders and always uses "Mommy" (never user's personal name)
    featured = data["featured_message"]
    assert "{mother_name}" not in featured["personalized_text"]
    assert "{baby_name}" not in featured["personalized_text"]
    assert "{week}" not in featured["personalized_text"]
    assert featured["personalized_text"].startswith("Mommy")
    for msg in data["messages"]:
        assert msg["personalized_text"].startswith("Mommy")
        assert "Meera" not in msg["personalized_text"]
        assert "Nair" not in msg["personalized_text"]

    # Filter by category
    filtered = client.get("/api/baby-voice/messages?category=hydration", headers=headers)
    assert filtered.status_code == 200
    assert all(m["category"] == "hydration" for m in filtered.json())


def test_baby_voice_playback_history():
    headers = _create_authenticated_user()

    overview = client.get("/api/baby-voice", headers=headers).json()
    msg_id = overview["messages"][0]["id"]

    play_res = client.post(
        "/api/baby-voice/play",
        headers=headers,
        json={"message_id": msg_id, "status": "played"},
    )
    assert play_res.status_code == 201
    played = play_res.json()
    assert played["message_id"] == msg_id
    assert played["status"] == "played"

    history_res = client.get("/api/baby-voice/history", headers=headers)
    assert history_res.status_code == 200
    assert len(history_res.json()) == 1


def test_reminder_crud_and_actions():
    headers = _create_authenticated_user()

    # Create custom reminder
    create_res = client.post(
        "/api/baby-voice/reminders",
        headers=headers,
        json={
            "category": "hydration",
            "label": "Afternoon Coconut Water",
            "scheduled_time": "16:00",
            "frequency": "daily",
            "is_enabled": True,
        },
    )
    assert create_res.status_code == 201
    rem_id = create_res.json()["id"]

    # Update reminder
    patch_res = client.patch(
        f"/api/baby-voice/reminders/{rem_id}",
        headers=headers,
        json={"label": "Afternoon Fresh Water", "scheduled_time": "16:30"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["label"] == "Afternoon Fresh Water"
    assert patch_res.json()["scheduled_time"] == "16:30"

    # Snooze reminder
    snooze_res = client.post(
        f"/api/baby-voice/reminders/{rem_id}/action",
        headers=headers,
        json={"action": "snooze", "snooze_minutes": 30},
    )
    assert snooze_res.status_code == 200
    assert snooze_res.json()["snoozed_until"] is not None
    assert snooze_res.json()["is_due_now"] is False

    # Complete reminder
    complete_res = client.post(
        f"/api/baby-voice/reminders/{rem_id}/action",
        headers=headers,
        json={"action": "complete"},
    )
    assert complete_res.status_code == 200
    assert complete_res.json()["last_completed_at"] is not None
    assert complete_res.json()["snoozed_until"] is None
    assert complete_res.json()["is_due_now"] is False

    # Delete reminder
    del_res = client.delete(f"/api/baby-voice/reminders/{rem_id}", headers=headers)
    assert del_res.status_code == 200
