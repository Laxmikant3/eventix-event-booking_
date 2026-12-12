from datetime import datetime, timedelta, timezone

from conftest import create_event


def test_booking_requires_authentication(client, event):
    response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1})
    assert response.status_code == 401


def test_booking_reduces_seats_and_stores_total_price(
    client, user_headers, admin_headers, event
):
    response = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user_headers
    )
    assert response.status_code == 201
    booking = response.json()["booking"]
    assert booking["tickets"] == 3
    assert booking["total_price"] == 300.0
    assert booking["status"] == "confirmed"
    assert booking["can_cancel"] is True
    assert booking["event"]["name"] == "Neon Horizon World Tour"

    updated = client.get(f"/api/events/{event['id']}").json()["event"]
    assert updated["seats_available"] == 47


def test_booking_rejects_fractional_tickets(client, user_headers, event):
    response = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 2.5}, headers=user_headers
    )
    assert response.status_code == 422
    seats = client.get(f"/api/events/{event['id']}").json()["event"]["seats_available"]
    assert seats == 50


def test_booking_rejects_zero_negative_and_too_many_tickets(
    client, user_headers, event
):
    for tickets in (0, -2):
        response = client.post(
            f"/api/events/{event['id']}/book",
            json={"tickets": tickets},
            headers=user_headers,
        )
        assert response.status_code == 422

    response = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 51}, headers=user_headers
    )
    assert response.status_code == 400
    assert "only 50" in response.json()["detail"].lower()

    seats = client.get(f"/api/events/{event['id']}").json()["event"]["seats_available"]
    assert seats == 50


def test_booking_sold_out_event_is_rejected(client, user_headers, admin_headers):
    sold_out = create_event(client, admin_headers, seats_available=0)
    response = client.post(
        f"/api/events/{sold_out['id']}/book", json={"tickets": 1}, headers=user_headers
    )
    assert response.status_code == 400


def test_past_event_cannot_be_booked(client, user_headers, admin_headers):
    past = create_event(
        client,
        admin_headers,
        starts_at=(datetime.now(timezone.utc) - timedelta(hours=2)).isoformat(),
    )
    response = client.post(
        f"/api/events/{past['id']}/book", json={"tickets": 1}, headers=user_headers
    )
    assert response.status_code == 400
    assert "already started" in response.json()["detail"]


def test_my_bookings_lists_only_own_bookings(client, user_headers, second_user_headers, event):
    client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers
    )
    mine = client.get("/api/bookings/me", headers=user_headers)
    assert mine.status_code == 200
    assert len(mine.json()["bookings"]) == 1

    theirs = client.get("/api/bookings/me", headers=second_user_headers)
    assert theirs.json()["bookings"] == []


def test_cancel_returns_seats_and_is_idempotent_guarded(
    client, user_headers, admin_headers, event
):
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers
    ).json()["booking"]

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert response.status_code == 200
    assert response.json()["booking"]["status"] == "cancelled"

    seats = client.get(f"/api/events/{event['id']}").json()["event"]["seats_available"]
    assert seats == 50

    again = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert again.status_code == 400
    assert "already been cancelled" in again.json()["detail"]

    seats = client.get(f"/api/events/{event['id']}").json()["event"]["seats_available"]
    assert seats == 50


def test_only_owner_can_cancel(client, user_headers, second_user_headers, event):
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers
    ).json()["booking"]

    response = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=second_user_headers
    )
    assert response.status_code == 403

    booking_after = client.get("/api/bookings/me", headers=user_headers).json()["bookings"][0]
    assert booking_after["status"] == "confirmed"


def test_booking_cannot_be_cancelled_after_event_start(client, user_headers, admin_headers):
    event = create_event(
        client,
        admin_headers,
        starts_at=(datetime.now(timezone.utc) + timedelta(seconds=2)).isoformat(),
    )
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers
    ).json()["booking"]

    # Simulate the event starting by moving the clock forward is awkward in an
    # integration test, so move the event start into the past directly.
    from app import db

    connection = db.connect()
    connection.execute(
        "UPDATE events SET starts_at = ? WHERE id = ?",
        (
            (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat(),
            event["id"],
        ),
    )
    connection.commit()
    connection.close()

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert response.status_code == 400
    assert "already started" in response.json()["detail"]
