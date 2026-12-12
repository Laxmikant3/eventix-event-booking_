import sqlite3

from fastapi import APIRouter, Depends, status

from ..auth_deps import get_current_user, serialize_user
from ..dependencies import get_db
from ..schemas import LoginRequest, RegisterRequest
from ..services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, connection: sqlite3.Connection = Depends(get_db)):
    return auth_service.register(connection, data)


@router.post("/login")
def login(data: LoginRequest, connection: sqlite3.Connection = Depends(get_db)):
    return auth_service.login(connection, data)


@router.get("/me")
def me(user=Depends(get_current_user)):
    return {"user": serialize_user(user)}
