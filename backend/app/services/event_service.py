from datetime import datetime, timezone

from fastapi import HTTPException, status

from ..db import Connection, Row, utc_now_iso
from ..schemas import EventRequest


def parse_iso(value: str) -> datetime:
    """Parse the ISO timestamps stored in SQLite and return aware UTC datetimes."""
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def to_utc_iso(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def serialize_event(row: Row) -> dict:
    start = parse_iso(row["starts_at"])
    return {
        "id": row["id"],
        "code": row["code"],
        "name": row["name"],
        "venue": row["venue"],
        "category": row["category"],
        "starts_at": row["starts_at"],
        "price": row["price"],
        "seats_available": row["seats_available"],
        "description": row["description"],
        "image_url": row["image_url"],
        "created_at": row["created_at"],
        "is_past": start <= datetime.now(timezone.utc),
        "is_sold_out": row["seats_available"] <= 0,
    }


def list_events(
    connection: Connection, include_past: bool = False
) -> list[dict]:
    query = "SELECT * FROM events"
    params: tuple = ()
    if not include_past:
        query += " WHERE starts_at > ?"
        params = (utc_now_iso(),)
    query += " ORDER BY starts_at ASC"
    rows = connection.execute(query, params).fetchall()
    return [serialize_event(row) for row in rows]


def search_events(
    connection: Connection,
    q: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    include_past: bool = False,
) -> list[dict]:
    query = "SELECT * FROM events WHERE 1 = 1"
    params: list = []

    if not include_past:
        query += " AND starts_at > ?"
        params.append(utc_now_iso())
    if q:
        like = f"%{q.strip()}%"
        query += (
            " AND (lower(name) LIKE lower(?) OR lower(venue) LIKE lower(?)"
            " OR lower(category) LIKE lower(?) OR lower(description) LIKE lower(?))"
        )
        params.extend([like, like, like, like])
    if venue:
        query += " AND lower(venue) LIKE lower(?)"
        params.append(f"%{venue.strip()}%")
    if category:
        query += " AND lower(category) = lower(?)"
        params.append(category.strip().lower())
    if date_from:
        query += " AND starts_at >= ?"
        params.append(to_utc_iso(date_from))
    if date_to:
        query += " AND starts_at <= ?"
        params.append(to_utc_iso(date_to))
    if min_price is not None:
        query += " AND price >= ?"
        params.append(min_price)
    if max_price is not None:
        query += " AND price <= ?"
        params.append(max_price)

    query += " ORDER BY starts_at ASC"
    rows = connection.execute(query, params).fetchall()
    return [serialize_event(row) for row in rows]


def get_event_or_404(connection: Connection, event_id: int) -> Row:
    row = connection.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Event not found."
        )
    return row


def _ensure_unique_code(
    connection: Connection, code: str, ignore_id: int | None = None
) -> None:
    query = "SELECT id FROM events WHERE lower(code) = lower(?)"
    params: list = [code]
    if ignore_id is not None:
        query += " AND id != ?"
        params.append(ignore_id)
    if connection.execute(query, params).fetchone():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event code '{code}' is already in use. Event codes must be unique.",
        )


def create_event(connection: Connection, data: EventRequest) -> dict:
    _ensure_unique_code(connection, data.code)
    cursor = connection.execute(
        """INSERT INTO events
           (code, name, venue, category, starts_at, price, seats_available, description, image_url, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            data.code,
            data.name,
            data.venue,
            data.category.lower(),
            to_utc_iso(data.starts_at),
            data.price,
            data.seats_available,
            data.description,
            data.image_url,
            utc_now_iso(),
        ),
    )
    connection.commit()
    return serialize_event(get_event_or_404(connection, cursor.lastrowid))


def update_event(
    connection: Connection, event_id: int, data: EventRequest
) -> dict:
    get_event_or_404(connection, event_id)
    _ensure_unique_code(connection, data.code, ignore_id=event_id)
    connection.execute(
        """UPDATE events SET code = ?, name = ?, venue = ?, category = ?, starts_at = ?,
           price = ?, seats_available = ?, description = ?, image_url = ? WHERE id = ?""",
        (
            data.code,
            data.name,
            data.venue,
            data.category.lower(),
            to_utc_iso(data.starts_at),
            data.price,
            data.seats_available,
            data.description,
            data.image_url,
            event_id,
        ),
    )
    connection.commit()
    return serialize_event(get_event_or_404(connection, event_id))


def delete_event(connection: Connection, event_id: int) -> None:
    get_event_or_404(connection, event_id)
    bookings = connection.execute(
        "SELECT COUNT(*) AS count FROM bookings WHERE event_id = ? AND status = 'confirmed'",
        (event_id,),
    ).fetchone()
    if bookings["count"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This event has active bookings and cannot be deleted.",
        )
    connection.execute("DELETE FROM bookings WHERE event_id = ?", (event_id,))
    connection.execute("DELETE FROM events WHERE id = ?", (event_id,))
    connection.commit()


def add_seats(connection: Connection, event_id: int, seats: int) -> dict:
    get_event_or_404(connection, event_id)
    connection.execute(
        "UPDATE events SET seats_available = seats_available + ? WHERE id = ?",
        (seats, event_id),
    )
    connection.commit()
    return serialize_event(get_event_or_404(connection, event_id))
