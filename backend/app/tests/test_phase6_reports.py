import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase6.db"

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
    if os.path.exists("./test_phase6.db"):
        os.remove("./test_phase6.db")


client = TestClient(app)


def _create_authenticated_user():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "nisha@example.com",
            "full_name": "Nisha Verma",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_upload_report_extraction_verification_and_escalation():
    headers = _create_authenticated_user()

    sample_text = (
        "Hemoglobin: 10.2 g/dL\n"
        "Fasting Blood Glucose: 88 mg/dL\n"
        "Blood Pressure: 145/95 mmHg\n"
    )
    res = client.post(
        "/api/reports/upload",
        headers=headers,
        data={
            "title": "24-Week Routine Blood & BP Check",
            "report_type": "blood_test",
            "pasted_text": sample_text,
        },
    )
    assert res.status_code == 201
    report = res.json()
    assert report["safety_level"] == "urgent_consult"
    assert report["is_verified"] is False
    assert len(report["extracted_metrics"]) == 3
    assert len(report["doctor_questions"]) >= 1

    report_id = report["id"]

    # Verify and correct Blood Pressure to normal 116/76
    updated_metrics = [
        {
            "key": "hemoglobin",
            "label": "Hemoglobin (Hb)",
            "value": "11.8",
            "unit": "g/dL",
        },
        {
            "key": "blood_pressure",
            "label": "Blood Pressure",
            "value": "116/76",
            "unit": "mmHg",
        },
    ]
    verify_res = client.patch(
        f"/api/reports/{report_id}/verify",
        headers=headers,
        json={"is_verified": True, "extracted_metrics": updated_metrics},
    )
    assert verify_res.status_code == 200
    verified = verify_res.json()
    assert verified["is_verified"] is True
    assert verified["safety_level"] == "normal"

    # List & Delete
    list_res = client.get("/api/reports", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    del_res = client.delete(f"/api/reports/{report_id}", headers=headers)
    assert del_res.status_code == 200


def test_upload_txt_file():
    headers = _create_authenticated_user()
    res = client.post(
        "/api/reports/upload",
        headers=headers,
        data={"title": "Thyroid Panel", "report_type": "blood_test"},
        files={"file": ("thyroid.txt", b"TSH: 2.1 mIU/L\nHemoglobin: 12.0 g/dL", "text/plain")},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["file_name"] == "thyroid.txt"
    assert data["safety_level"] == "normal"
    assert len(data["extracted_metrics"]) == 2
