def test_register_returns_token_and_user(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Ada Lovelace", "email": "ada@example.com", "password": "secret123"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "ada@example.com"
    assert body["user"]["role"] == "user"
    assert "password" not in body["user"]
    assert "password_hash" not in body["user"]


def test_register_rejects_duplicate_email_case_insensitively(client):
    payload = {"name": "Ada", "email": "ada@example.com", "password": "secret123"}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    response = client.post(
        "/api/auth/register",
        json={**payload, "email": "ADA@example.com"},
    )
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_register_rejects_short_password(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Ada", "email": "ada@example.com", "password": "123"},
    )
    assert response.status_code == 422


def test_login_success_and_failure(client, user_headers):
    response = client.post(
        "/api/auth/login",
        json={"email": "ada@test.dev", "password": "secret123"},
    )
    assert response.status_code == 200
    assert response.json()["user"]["name"] == "Ada Lovelace"

    wrong = client.post(
        "/api/auth/login",
        json={"email": "ada@test.dev", "password": "wrong-password"},
    )
    assert wrong.status_code == 401
    assert wrong.json()["detail"] == "Incorrect email or password."


def test_me_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get(
        "/api/auth/me", headers={"Authorization": "Bearer not-a-real-token"}
    ).status_code == 401


def test_me_returns_current_user(client, user_headers):
    response = client.get("/api/auth/me", headers=user_headers)
    assert response.status_code == 200
    assert response.json()["user"]["email"] == "ada@test.dev"
