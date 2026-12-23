import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SQLALCHEMY_TEST_DATABASE_URL = "sqlite:///./test_phase8.db"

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
    if os.path.exists("./test_phase8.db"):
        os.remove("./test_phase8.db")


client = TestClient(app)


def test_learning_centre_and_search():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "sara@example.com",
            "full_name": "Sara Khan",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    res = client.get("/api/learning-centre", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data["articles"]) >= 5
    assert len(data["faqs"]) >= 3
    assert len(data["glossary"]) >= 5
    assert len(data["prep_checklist"]) >= 4

    # Filter by category
    cat_res = client.get("/api/learning-centre?category=labour_prep", headers=headers)
    assert cat_res.status_code == 200
    assert all(a["category"] == "labour_prep" for a in cat_res.json()["articles"])

    # Search
    search_res = client.get("/api/learning-centre?q=placenta", headers=headers)
    assert search_res.status_code == 200
    assert len(search_res.json()["glossary"]) >= 1
