from datetime import datetime, timedelta, timezone

from conftest import create_event, event_payload, future_iso


def test_create_event_requires_admin(client, user_headers):
    response = client.post("/api/events", json=event_payload(), headers=user_headers)
    assert response.status_code == 403

    anonymous = client.post("/api/events", json=event_payload())
    assert anonymous.status_code == 401


def test_create_event_success(client, admin_headers):
    response = client.post("/api/events", json=event_payload(), headers=admin_headers)
    assert response.status_code == 201
    event = response.json()["event"]
    assert event["code"] == "EVT-1001"
    assert event["seats_available"] == 50
    assert event["is_past"] is False
    assert event["is_sold_out"] is False


def test_event_code_must_be_unique_case_insensitively(client, admin_headers):
    create_event(client, admin_headers)
    response = client.post(
        "/api/events",
        json=event_payload(name="Another event", code="evt-1001"),
        headers=admin_headers,
    )
    assert response.status_code == 409
    assert "unique" in response.json()["detail"].lower()


def test_update_event_and_reject_other_events_code(client, admin_headers):
    first = create_event(client, admin_headers)
    second = create_event(client, admin_headers, code="EVT-1002", name="Second")

    response = client.put(
        f"/api/events/{first['id']}",
        json=event_payload(code="EVT-1002"),
        headers=admin_headers,
    )
    assert response.status_code == 409

    response = client.put(
        f"/api/events/{first['id']}",
        json=event_payload(code="EVT-1001", name="Renamed", price=150),
        headers=admin_headers,
    )
    assert response.status_code == 200
    assert response.json()["event"]["name"] == "Renamed"
    assert response.json()["event"]["price"] == 150
    assert second["id"] != first["id"]


def test_public_list_only_returns_upcoming_events(client, admin_headers):
    create_event(client, admin_headers, code="EVT-FUTURE")
    create_event(
        client,
        admin_headers,
        code="EVT-PAST",
        starts_at=(datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
    )

    response = client.get("/api/events")
    assert response.status_code == 200
    codes = [event["code"] for event in response.json()["events"]]
    assert codes == ["EVT-FUTURE"]

    everything = client.get("/api/events?include_past=true")
    assert len(everything.json()["events"]) == 2


def test_search_by_query_venue_category_date_and_price(client, admin_headers):
    create_event(client, admin_headers, code="EVT-A", name="Jazz Night", venue="Blue Note", category="concert", price=60)
    create_event(
        client,
        admin_headers,
        code="EVT-B",
        name="AI Summit",
        venue="Moscone Center",
        category="conference",
        price=300,
        starts_at=future_iso(40),
    )

    def codes(params):
        response = client.get("/api/events/search", params=params)
        assert response.status_code == 200
        return [event["code"] for event in response.json()["events"]]

    assert codes({"q": "jazz"}) == ["EVT-A"]
    assert codes({"venue": "moscone"}) == ["EVT-B"]
    assert codes({"category": "concert"}) == ["EVT-A"]
    assert codes({"min_price": 100}) == ["EVT-B"]
    assert codes({"max_price": 100}) == ["EVT-A"]

    soon = (datetime.now(timezone.utc) + timedelta(days=20)).date().isoformat()
    later = (datetime.now(timezone.utc) + timedelta(days=50)).date().isoformat()
    assert codes({"date_from": soon}) == ["EVT-B"]
    assert codes({"date_to": later + "T23:59:59"}) == ["EVT-A", "EVT-B"]


def test_add_seats_is_admin_only(client, admin_headers, user_headers, event):
    denied = client.post(
        f"/api/events/{event['id']}/add-seats", json={"seats": 25}, headers=user_headers
    )
    assert denied.status_code == 403

    response = client.post(
        f"/api/events/{event['id']}/add-seats", json={"seats": 25}, headers=admin_headers
    )
    assert response.status_code == 200
    assert response.json()["event"]["seats_available"] == 75


def test_delete_event(client, admin_headers, user_headers):
    event = create_event(client, admin_headers)
    denied = client.delete(f"/api/events/{event['id']}", headers=user_headers)
    assert denied.status_code == 403

    response = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert response.status_code == 204
    assert client.get(f"/api/events/{event['id']}").status_code == 404


def test_deleting_event_with_active_booking_is_rejected(
    client, admin_headers, user_headers, event
):
    client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers
    )
    response = client.delete(f"/api/events/{event['id']}", headers=admin_headers)
    assert response.status_code == 409
    assert "active bookings" in response.json()["detail"]
