import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("EVENTIX_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("EVENTIX_AUTO_SEED", "0")
    monkeypatch.delenv("EVENTIX_DATABASE_URL", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("POSTGRES_URL", raising=False)
    monkeypatch.setenv("EVENTIX_JWT_SECRET", "test-secret")
    monkeypatch.setenv("EVENTIX_ADMIN_EMAIL", "admin@test.dev")
    monkeypatch.setenv("EVENTIX_ADMIN_PASSWORD", "Admin@123")

    from app.main import create_app

    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.fixture()
def admin_headers(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@test.dev", "password": "Admin@123"},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture()
def user_headers(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Ada Lovelace", "email": "ada@test.dev", "password": "secret123"},
    )
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture()
def second_user_headers(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Grace Hopper", "email": "grace@test.dev", "password": "secret123"},
    )
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def future_iso(days: int = 10) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def event_payload(**overrides) -> dict:
    payload = {
        "code": "EVT-1001",
        "name": "Neon Horizon World Tour",
        "venue": "Madison Square Garden",
        "category": "concert",
        "starts_at": future_iso(10),
        "price": 100.0,
        "seats_available": 50,
        "description": "A cinematic arena show.",
        "image_url": "https://example.com/poster.jpg",
    }
    payload.update(overrides)
    return payload


def create_event(client, headers, **overrides):
    response = client.post("/api/events", json=event_payload(**overrides), headers=headers)
    assert response.status_code == 201, response.text
    return response.json()["event"]


@pytest.fixture()
def event(client, admin_headers):
    return create_event(client, admin_headers)
