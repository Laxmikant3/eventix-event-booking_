import sqlite3

from fastapi import APIRouter, Depends

from ..auth_deps import get_current_user
from ..dependencies import get_db
from ..services import booking_service

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/me")
def my_bookings(
    connection: sqlite3.Connection = Depends(get_db),
    user=Depends(get_current_user),
):
    return {"bookings": booking_service.list_user_bookings(connection, user["id"])}


@router.post("/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    connection: sqlite3.Connection = Depends(get_db),
    user=Depends(get_current_user),
):
    return {"booking": booking_service.cancel_booking(connection, user["id"], booking_id)}
