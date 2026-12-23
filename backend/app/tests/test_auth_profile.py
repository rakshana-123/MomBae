import os
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app
from app.services.pregnancy_calculator import calculate_pregnancy_timeline

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_mombae.db"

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
    if os.path.exists("./test_mombae.db"):
        os.remove("./test_mombae.db")


client = TestClient(app)


def test_health_check():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"


def test_pregnancy_calculator_lmp():
    lmp = date(2026, 6, 1)
    ref = date(2026, 9, 14)  # 105 days = 15 weeks, 0 days
    calc = calculate_pregnancy_timeline(last_menstrual_period=lmp, reference_date=ref)
    assert calc.estimated_due_date == lmp + timedelta(days=280)
    assert calc.current_week == 16
    assert calc.trimester == 2
    assert calc.days_elapsed == 105
    assert calc.days_remaining == 175


def test_register_login_and_me_flow():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "ananya@example.com",
            "full_name": "Ananya Sharma",
            "password": "StrongPassword123!",
            "phone": "+919876543210",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.json()
    assert "access_token" in reg_data
    assert reg_data["user"]["email"] == "ananya@example.com"
    assert reg_data["user"]["onboarding_completed"] is False

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={
            "email": "ananya@example.com",
            "full_name": "Ananya Sharma",
            "password": "StrongPassword123!",
        },
    )
    assert dup.status_code == 409

    # Login
    login = client.post(
        "/api/auth/login",
        json={"email": "ananya@example.com", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    # Me
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Ananya Sharma"


def test_onboarding_pregnancy_setup_and_preferences():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "priya@example.com",
            "full_name": "Priya Patel",
            "password": "StrongPassword123!",
        },
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    lmp_date = (date.today() - timedelta(days=140)).isoformat()
    preg = client.put(
        "/api/profile/pregnancy",
        headers=headers,
        json={
            "last_menstrual_period": lmp_date,
            "baby_nickname": "Little Peanut",
            "first_pregnancy": "yes",
        },
    )
    assert preg.status_code == 200
    preg_data = preg.json()
    assert preg_data["baby_nickname"] == "Little Peanut"
    assert preg_data["timeline"]["current_week"] == 21
    assert preg_data["timeline"]["trimester"] == 2

    prefs = client.patch(
        "/api/profile/preferences",
        headers=headers,
        json={
            "dietary_preference": "vegetarian",
            "food_allergies": ["peanuts", "shellfish"],
            "language": "en",
        },
    )
    assert prefs.status_code == 200
    assert prefs.json()["food_allergies"] == ["peanuts", "shellfish"]

    full = client.get("/api/profile", headers=headers)
    assert full.status_code == 200
    assert full.json()["onboarding_completed"] is True
    assert full.json()["pregnancy_profile"]["baby_nickname"] == "Little Peanut"


def test_forgot_and_reset_password():
    client.post(
        "/api/auth/register",
        json={
            "email": "meera@example.com",
            "full_name": "Meera Nair",
            "password": "OldPassword123!",
        },
    )
    forgot = client.post("/api/auth/forgot-password", json={"email": "meera@example.com"})
    assert forgot.status_code == 200
    reset_token = forgot.json()["reset_token"]
    assert reset_token is not None

    reset = client.post(
        "/api/auth/reset-password",
        json={"token": reset_token, "new_password": "NewPassword456!"},
    )
    assert reset.status_code == 200

    login_new = client.post(
        "/api/auth/login",
        json={"email": "meera@example.com", "password": "NewPassword456!"},
    )
    assert login_new.status_code == 200
