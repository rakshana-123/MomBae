import os
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase5.db"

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
    if os.path.exists("./test_phase5.db"):
        os.remove("./test_phase5.db")


client = TestClient(app)


def _create_authenticated_user():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "priya@example.com",
            "full_name": "Priya Sharma",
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
        json={"last_menstrual_period": lmp, "baby_nickname": "Golu"},
    )
    client.patch(
        "/api/profile/preferences",
        headers=headers,
        json={"dietary_preference": "vegetarian", "food_allergies": ["nuts"]},
    )
    return headers


def test_care_wellness_diet_allergy_and_checkin():
    headers = _create_authenticated_user()

    res = client.get("/api/care-wellness", headers=headers)
    assert res.status_code == 200
    data = res.json()

    assert data["trimester"] == 2
    assert data["dietary_preference"] == "vegetarian"
    assert "nuts" in data["food_allergies"]

    # Ensure non-vegetarian items and nut allergens are excluded
    for card in data["nutrition_cards"]:
        assert "vegetarian" in card["dietary_tags"]
        assert "nuts" not in card["allergens"]

    assert len(data["yoga_poses"]) >= 4
    assert len(data["breathing_exercises"]) >= 2

    # Upsert today's check-in
    checkin = client.put(
        "/api/care-wellness/checkin",
        headers=headers,
        json={
            "mood": "grateful",
            "energy_level": 4,
            "water_glasses": 7,
            "yoga_completed": True,
            "breathing_completed": True,
            "reflection_note": "Feeling peaceful after Cat-Cow stretches.",
        },
    )
    assert checkin.status_code == 200
    assert checkin.json()["water_glasses"] == 7
    assert checkin.json()["yoga_completed"] is True


def test_what_should_i_do_and_symptom_logs():
    headers = _create_authenticated_user()

    guide = client.get("/api/what-should-i-do?urgency=urgent_emergency", headers=headers)
    assert guide.status_code == 200
    gdata = guide.json()
    assert len(gdata["symptoms"]) >= 2
    assert all(s["urgency"] == "urgent_emergency" for s in gdata["symptoms"])

    search = client.get("/api/what-should-i-do?q=heartburn", headers=headers)
    assert search.status_code == 200
    assert len(search.json()["symptoms"]) == 1

    log_res = client.post(
        "/api/what-should-i-do/logs",
        headers=headers,
        json={
            "symptom_key": "heartburn",
            "symptom_title": "Heartburn & Acidity",
            "severity": "mild",
            "notes": "Mild acidity after dinner.",
        },
    )
    assert log_res.status_code == 201
    log_id = log_res.json()["id"]

    del_res = client.delete(f"/api/what-should-i-do/logs/{log_id}", headers=headers)
    assert del_res.status_code == 200
