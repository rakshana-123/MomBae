import os
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase4.db"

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
    if os.path.exists("./test_phase4.db"):
        os.remove("./test_phase4.db")


client = TestClient(app)


def _create_authenticated_user():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "ananya@example.com",
            "full_name": "Ananya Iyer",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    lmp = (date.today() - timedelta(days=175)).isoformat()
    client.put(
        "/api/profile/pregnancy",
        headers=headers,
        json={"last_menstrual_period": lmp, "baby_nickname": "Chinnu"},
    )
    return headers


def test_create_list_filter_and_stats():
    headers = _create_authenticated_user()
    today = date.today()
    yesterday = today - timedelta(days=1)

    res1 = client.post(
        "/api/baby-movements",
        headers=headers,
        json={
            "movement_date": today.isoformat(),
            "movement_time": "19:30",
            "movement_type": "kick",
            "intensity": "strong",
            "kick_count": 6,
            "duration_minutes": 15,
            "notes": "Active right after dinner!",
        },
    )
    assert res1.status_code == 201
    assert res1.json()["pregnancy_week"] == 26

    res2 = client.post(
        "/api/baby-movements",
        headers=headers,
        json={
            "movement_date": yesterday.isoformat(),
            "movement_time": "09:15",
            "movement_type": "flutter",
            "intensity": "gentle",
            "kick_count": 3,
        },
    )
    assert res2.status_code == 201

    overview = client.get("/api/baby-movements", headers=headers)
    assert overview.status_code == 200
    data = overview.json()

    assert data["baby_nickname"] == "Chinnu"
    assert data["stats"]["total_entries"] == 2
    assert data["stats"]["total_kicks"] == 9
    assert data["stats"]["today_kicks"] == 6
    assert data["stats"]["active_days"] == 2
    assert data["stats"]["most_common_type"] == "kick"
    assert data["stats"]["most_active_period"] == "Evening"
    assert len(data["daily_series"]) == 14

    # Filter by date
    by_date = client.get(
        f"/api/baby-movements?date={yesterday.isoformat()}",
        headers=headers,
    )
    assert by_date.status_code == 200
    assert len(by_date.json()["entries"]) == 1
    assert by_date.json()["entries"][0]["movement_type"] == "flutter"

    # Filter by movement_type
    by_type = client.get("/api/baby-movements?movement_type=kick", headers=headers)
    assert by_type.status_code == 200
    assert len(by_type.json()["entries"]) == 1


def test_update_and_delete_movement_entry():
    headers = _create_authenticated_user()

    created = client.post(
        "/api/baby-movements",
        headers=headers,
        json={
            "movement_type": "roll",
            "intensity": "moderate",
            "kick_count": 2,
            "notes": "Gentle roll",
        },
    )
    assert created.status_code == 201
    entry_id = created.json()["id"]

    updated = client.patch(
        f"/api/baby-movements/{entry_id}",
        headers=headers,
        json={"kick_count": 4, "intensity": "strong", "notes": "Updated count"},
    )
    assert updated.status_code == 200
    assert updated.json()["kick_count"] == 4
    assert updated.json()["intensity"] == "strong"

    deleted = client.delete(f"/api/baby-movements/{entry_id}", headers=headers)
    assert deleted.status_code == 200

    overview = client.get("/api/baby-movements", headers=headers).json()
    assert overview["stats"]["total_entries"] == 0
