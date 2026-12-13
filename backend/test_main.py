# Unit tests for the FastAPI backend (run with pytest in the CI build agent)
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_submit_success():
    payload = {"name": "pytest", "email": "pytest@test.com", "age": 30, "message": "unit test"}
    resp = client.post("/submit", json=payload)
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"
    assert body["data"]["name"] == "pytest"


def test_submit_rejects_invalid_email():
    payload = {"name": "pytest", "email": "not-an-email", "age": 30, "message": "bad input"}
    resp = client.post("/submit", json=payload)
    assert resp.status_code == 422
