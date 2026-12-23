import os
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase7.db"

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
    if os.path.exists("./test_phase7.db"):
        os.remove("./test_phase7.db")


client = TestClient(app)


def _create_authenticated_user():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "divya@example.com",
            "full_name": "Divya Menon",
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
        json={"last_menstrual_period": lmp, "baby_nickname": "Kanna"},
    )
    return headers


def test_family_permission_sharing_and_privacy():
    headers = _create_authenticated_user()

    # Upload a private medical report to verify it NEVER leaks in shared view
    client.post(
        "/api/reports/upload",
        headers=headers,
        data={"title": "Private Blood Test", "pasted_text": "Hemoglobin: 11.5 g/dL"},
    )

    # Add a family member with week progress enabled, movement summary disabled
    add_res = client.post(
        "/api/family/members",
        headers=headers,
        json={
            "member_name": "Arjun Menon",
            "relationship": "Partner",
            "can_view_week_progress": True,
            "can_view_milestones": True,
            "can_view_movement_summary": False,
        },
    )
    assert add_res.status_code == 201
    member = add_res.json()
    token = member["share_token"]

    # Add supportive note
    note_res = client.post(
        "/api/family/notes",
        headers=headers,
        json={
            "author_name": "Arjun",
            "relationship": "Partner",
            "message": "Proud of you every single day!",
        },
    )
    assert note_res.status_code == 201

    # Shared view respects permissions & excludes reports
    shared = client.get(f"/api/family/shared/{token}")
    assert shared.status_code == 200
    sdata = shared.json()
    assert sdata["mother_first_name"] == "Divya"
    assert sdata["baby_nickname"] == "Kanna"
    assert sdata["current_week"] == 21
    assert sdata["recent_movement_count"] is None
    assert len(sdata["support_notes"]) == 1
    assert "reports" not in sdata

    # Disable member -> shared link returns 404
    patch_res = client.patch(
        f"/api/family/members/{member['id']}",
        headers=headers,
        json={"is_active": False},
    )
    assert patch_res.status_code == 200
    revoked = client.get(f"/api/family/shared/{token}")
    assert revoked.status_code == 404


def test_appointments_crud_and_visit_completion():
    headers = _create_authenticated_user()
    future_date = (date.today() + timedelta(days=7)).isoformat()

    create_res = client.post(
        "/api/appointments",
        headers=headers,
        json={
            "title": "22-Week Anomaly Scan",
            "doctor_name": "Dr. Kavita Rao",
            "clinic_location": "Cloudnine Maternity",
            "appointment_date": future_date,
            "appointment_time": "10:30",
            "appointment_type": "ultrasound",
            "questions_to_ask": "Ask about placenta position and baby's growth.",
        },
    )
    assert create_res.status_code == 201
    appt_id = create_res.json()["id"]

    overview = client.get("/api/appointments", headers=headers)
    assert overview.status_code == 200
    assert len(overview.json()["upcoming"]) == 1

    # Mark completed with visit summary
    patch_res = client.patch(
        f"/api/appointments/{appt_id}",
        headers=headers,
        json={
            "status": "completed",
            "visit_summary": "Everything looked great and baby was waving!",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "completed"

    after = client.get("/api/appointments", headers=headers).json()
    assert len(after["upcoming"]) == 0
    assert len(after["history"]) == 1

    del_res = client.delete(f"/api/appointments/{appt_id}", headers=headers)
    assert del_res.status_code == 200
