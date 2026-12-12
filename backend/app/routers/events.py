import sqlite3
from datetime import datetime

from fastapi import APIRouter, Depends, Query, status

from ..auth_deps import get_current_user, require_admin
from ..dependencies import get_db
from ..schemas import EventRequest, SeatsRequest, TicketsRequest
from ..services import booking_service, event_service

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("")
def list_events(
    include_past: bool = Query(False),
    connection: sqlite3.Connection = Depends(get_db),
):
    return {"events": event_service.list_events(connection, include_past)}


@router.get("/search")
def search_events(
    q: str | None = Query(None),
    venue: str | None = Query(None),
    category: str | None = Query(None),
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
    min_price: float | None = Query(None, ge=0),
    max_price: float | None = Query(None, ge=0),
    include_past: bool = Query(False),
    connection: sqlite3.Connection = Depends(get_db),
):
    events = event_service.search_events(
        connection,
        q=q,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )
    return {"events": events}


@router.get("/{event_id}")
def get_event(event_id: int, connection: sqlite3.Connection = Depends(get_db)):
    return {"event": event_service.serialize_event(event_service.get_event_or_404(connection, event_id))}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_event(
    data: EventRequest,
    connection: sqlite3.Connection = Depends(get_db),
    _admin=Depends(require_admin),
):
    return {"event": event_service.create_event(connection, data)}


@router.put("/{event_id}")
def update_event(
    event_id: int,
    data: EventRequest,
    connection: sqlite3.Connection = Depends(get_db),
    _admin=Depends(require_admin),
):
    return {"event": event_service.update_event(connection, event_id, data)}


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    connection: sqlite3.Connection = Depends(get_db),
    _admin=Depends(require_admin),
):
    event_service.delete_event(connection, event_id)


@router.post("/{event_id}/add-seats")
def add_seats(
    event_id: int,
    data: SeatsRequest,
    connection: sqlite3.Connection = Depends(get_db),
    _admin=Depends(require_admin),
):
    return {"event": event_service.add_seats(connection, event_id, data.seats)}


@router.post("/{event_id}/book", status_code=status.HTTP_201_CREATED)
def book_event(
    event_id: int,
    data: TicketsRequest,
    connection: sqlite3.Connection = Depends(get_db),
    user=Depends(get_current_user),
):
    return {"booking": booking_service.book_tickets(connection, user["id"], event_id, data.tickets)}
