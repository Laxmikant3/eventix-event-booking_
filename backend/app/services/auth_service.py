from datetime import datetime, timezone

from fastapi import HTTPException, status

from ..auth_deps import serialize_user
from ..db import Connection, Row, utc_now_iso
from ..schemas import LoginRequest, RegisterRequest
from ..security import create_access_token, hash_password, verify_password


def _issue_token(user: Row) -> dict:
    return {
        "access_token": create_access_token(user["id"], user["role"]),
        "token_type": "bearer",
        "user": serialize_user(user),
    }


def register(connection: Connection, data: RegisterRequest) -> dict:
    existing = connection.execute(
        "SELECT id FROM users WHERE lower(email) = lower(?)", (data.email,)
    ).fetchone()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    cursor = connection.execute(
        "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'user', ?)",
        (data.name, data.email, hash_password(data.password), utc_now_iso()),
    )
    connection.commit()
    user = connection.execute(
        "SELECT * FROM users WHERE id = ?", (cursor.lastrowid,)
    ).fetchone()
    return _issue_token(user)


def login(connection: Connection, data: LoginRequest) -> dict:
    user = connection.execute(
        "SELECT * FROM users WHERE lower(email) = lower(?)", (data.email,)
    ).fetchone()
    if user is None or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )
    return _issue_token(user)
