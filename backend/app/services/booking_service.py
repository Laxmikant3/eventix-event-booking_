import sqlite3
from datetime import datetime, timezone

from fastapi import HTTPException, status

from ..db import utc_now_iso
from .event_service import get_event_or_404, parse_iso, serialize_event

BOOKING_SELECT = """
SELECT b.*,
       e.code AS event_code,
       e.name AS event_name,
       e.venue AS event_venue,
       e.category AS event_category,
       e.starts_at AS event_starts_at,
       e.price AS event_price,
       e.image_url AS event_image_url
FROM bookings b
JOIN events e ON e.id = b.event_id
"""


def serialize_booking(row: sqlite3.Row) -> dict:
    event_start = parse_iso(row["event_starts_at"])
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "event_id": row["event_id"],
        "tickets": row["tickets"],
        "total_price": row["total_price"],
        "status": row["status"],
        "booked_at": row["booked_at"],
        "cancelled_at": row["cancelled_at"],
        "can_cancel": row["status"] == "confirmed"
        and event_start > datetime.now(timezone.utc),
        "event": {
            "id": row["event_id"],
            "code": row["event_code"],
            "name": row["event_name"],
            "venue": row["event_venue"],
            "category": row["event_category"],
            "starts_at": row["event_starts_at"],
            "price": row["event_price"],
            "image_url": row["event_image_url"],
            "is_past": event_start <= datetime.now(timezone.utc),
        },
    }


def _get_booking_or_404(connection: sqlite3.Connection, booking_id: int) -> sqlite3.Row:
    row = connection.execute(
        BOOKING_SELECT + " WHERE b.id = ?", (booking_id,)
    ).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found."
        )
    return row


def book_tickets(
    connection: sqlite3.Connection, user_id: int, event_id: int, tickets: int
) -> dict:
    event = get_event_or_404(connection, event_id)

    if parse_iso(event["starts_at"]) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This event has already started and can no longer be booked.",
        )

    if tickets < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ticket count must be at least 1.",
        )

    if tickets > event["seats_available"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {event['seats_available']} seat(s) remain for this event.",
        )

    total_price = round(event["price"] * tickets, 2)
    cursor = connection.execute(
        "UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?",
        (tickets, event_id, tickets),
    )
    if cursor.rowcount == 0:
        connection.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Those seats were just taken. Please try again.",
        )

    booking = connection.execute(
        """INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
           VALUES (?, ?, ?, ?, 'confirmed', ?)""",
        (user_id, event_id, tickets, total_price, utc_now_iso()),
    )
    connection.commit()
    return serialize_booking(_get_booking_or_404(connection, booking.lastrowid))


def list_user_bookings(connection: sqlite3.Connection, user_id: int) -> list[dict]:
    rows = connection.execute(
        BOOKING_SELECT + " WHERE b.user_id = ? ORDER BY b.booked_at DESC", (user_id,)
    ).fetchall()
    return [serialize_booking(row) for row in rows]


def cancel_booking(
    connection: sqlite3.Connection, user_id: int, booking_id: int
) -> dict:
    booking = _get_booking_or_404(connection, booking_id)

    if booking["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own bookings.",
        )
    if booking["status"] == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This booking has already been cancelled.",
        )
    if parse_iso(booking["event_starts_at"]) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This event has already started; the booking can no longer be cancelled.",
        )

    connection.execute(
        "UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?",
        (utc_now_iso(), booking_id),
    )
    connection.execute(
        "UPDATE events SET seats_available = seats_available + ? WHERE id = ?",
        (booking["tickets"], booking["event_id"]),
    )
    connection.commit()
    return serialize_booking(_get_booking_or_404(connection, booking_id))


def get_event_public(connection: sqlite3.Connection, event_id: int) -> dict:
    return serialize_event(get_event_or_404(connection, event_id))
