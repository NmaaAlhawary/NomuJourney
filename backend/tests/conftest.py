import os

# point at the throwaway test database before the app is imported
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", "postgresql+psycopg://localhost:5432/nomu_test")

import pytest
from fastapi.testclient import TestClient

from app.db import Base, engine
from app.main import app


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def staff(client):
    r = client.post("/api/auth/staff", json={"email": "selection@htux.org", "password": "nomu2026"})
    return {"Authorization": f"Bearer {r.json()['token']}"}
