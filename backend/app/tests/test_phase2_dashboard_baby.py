import os
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase2.db"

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
    if os.path.exists("./test_phase2.db"):
        os.remove("./test_phase2.db")


client = TestClient(app)


def _create_authenticated_user():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "kavya@example.com",
            "full_name": "Kavya Rao",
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
        json={"last_menstrual_period": lmp, "baby_nickname": "Laddoo"},
    )
    return headers


def test_dashboard_returns_personalized_overview():
    headers = _create_authenticated_user()
    resp = client.get("/api/dashboard", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["mother_name"] == "Kavya Rao"
    assert data["pregnancy_overview"]["current_week"] == 21
    assert data["pregnancy_overview"]["baby_nickname"] == "Laddoo"
    assert data["baby_overview"]["week"] == 21
    assert "educational" in data["baby_overview"]["educational_notice"].lower()
    assert "imaginative" in data["daily_companion"]["voice_disclaimer"].lower()


def test_baby_weeks_list_and_detail():
    headers = _create_authenticated_user()
    weeks_resp = client.get("/api/baby/weeks", headers=headers)
    assert weeks_resp.status_code == 200
    weeks = weeks_resp.json()
    assert len(weeks) == 40
    assert weeks[0]["week"] == 1
    assert weeks[-1]["week"] == 40

    detail = client.get("/api/baby/weeks/20", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["size_comparison"] == "Banana"

    invalid = client.get("/api/baby/weeks/45", headers=headers)
    assert invalid.status_code == 400


def test_favorites_and_milestone_journal():
    headers = _create_authenticated_user()

    # Favorite week 20
    fav = client.post("/api/baby/favorites/20", headers=headers)
    assert fav.status_code == 201
    assert fav.json()["is_favorite"] is True

    detail = client.get("/api/baby/weeks/20", headers=headers)
    assert detail.json()["is_favorite"] is True

    unfav = client.delete("/api/baby/favorites/20", headers=headers)
    assert unfav.status_code == 200
    assert unfav.json()["is_favorite"] is False

    # Journal CRUD
    create_j = client.post(
        "/api/baby/journal",
        headers=headers,
        json={
            "week": 20,
            "title": "Felt first gentle flutter",
            "note": "Right after breakfast today, I felt a soft flutter!",
        },
    )
    assert create_j.status_code == 201
    entry_id = create_j.json()["id"]

    list_j = client.get("/api/baby/journal?week=20", headers=headers)
    assert list_j.status_code == 200
    assert len(list_j.json()) == 1

    del_j = client.delete(f"/api/baby/journal/{entry_id}", headers=headers)
    assert del_j.status_code == 200
