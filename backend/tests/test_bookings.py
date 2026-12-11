"""TDD (RED phase) tests for booking, seat management, and cancellation rules."""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient


def _auth_headers(
    client: TestClient,
    *,
    name: str,
    email: str,
    password: str = "StrongPassword123!",
    role: str = "user",
) -> dict[str, str]:
    """Register a user and return Authorization headers with their bearer token."""
    reg_res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password, "role": role},
    )
    assert reg_res.status_code == 201

    login_res = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "BK-001",
    name: str = "Concert Night",
    ticket_price: float = 50.0,
    seats_available: int = 10,
    days_offset: int = 5,
) -> dict[str, object]:
    """Create an event as admin and return its JSON payload."""
    date_time = (datetime.now(UTC) + timedelta(days=days_offset)).isoformat()
    res = client.post(
        "/api/events",
        json={
            "event_code": event_code,
            "name": name,
            "venue": "Main Arena",
            "category": "Music",
            "date_time": date_time,
            "ticket_price": ticket_price,
            "seats_available": seats_available,
        },
        headers=admin_headers,
    )
    assert res.status_code == 201
    return res.json()


def test_valid_booking_creates_confirmed_booking_and_decrements_seats(
    client: TestClient,
) -> None:
    """POST /api/events/{id}/book creates a confirmed booking, snapshots total_price, and decrements seats."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    event = _create_event(
        client, admin_headers, ticket_price=75.0, seats_available=10
    )
    event_id = event["id"]

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=user_headers,
    )

    assert response.status_code == 201
    booking = response.json()
    assert booking["id"] is not None
    assert booking["user_id"] is not None
    assert booking["event_id"] == event_id
    assert booking["tickets"] == 2
    assert booking["total_price"] == 150.0
    assert booking["booked_at"] is not None
    assert booking["status"] == "confirmed"

    # Verify seats_available decreased by 2
    event_res = client.get(f"/api/events/{event_id}", headers=user_headers)
    assert event_res.status_code == 200
    assert event_res.json()["seats_available"] == 8

    # Verify total_price is a snapshot even if event ticket_price changes later
    update_res = client.put(
        f"/api/events/{event_id}",
        json={"ticket_price": 200.0},
        headers=admin_headers,
    )
    assert update_res.status_code == 200

    my_bookings = client.get("/api/bookings/me", headers=user_headers)
    assert my_bookings.status_code == 200
    assert my_bookings.json()[0]["total_price"] == 150.0


def test_booking_rejects_invalid_ticket_counts_without_changing_seats(
    client: TestClient,
) -> None:
    """POST /api/events/{id}/book rejects <= 0, non-integer (1.5), or > seats_available with 400."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    event = _create_event(client, admin_headers, seats_available=5)
    event_id = event["id"]

    for invalid_tickets in [0, -2, 1.5, 6]:
        res = client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": invalid_tickets},
            headers=user_headers,
        )
        assert res.status_code == 400

    event_res = client.get(f"/api/events/{event_id}", headers=user_headers)
    assert event_res.status_code == 200
    assert event_res.json()["seats_available"] == 5


def test_booking_past_event_returns_400(client: TestClient) -> None:
    """POST /api/events/{id}/book rejects events whose date_time has already passed."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    past_event = _create_event(
        client, admin_headers, event_code="PAST-BK", days_offset=-2
    )

    res = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 1},
        headers=user_headers,
    )

    assert res.status_code == 400


def test_add_seats_admin_200_non_admin_403_invalid_400(
    client: TestClient,
) -> None:
    """POST /api/events/{id}/add-seats increments seats for admin, 403 for non-admin, 400 for <= 0."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    event = _create_event(client, admin_headers, seats_available=10)
    event_id = event["id"]

    # Non-admin forbidden
    forbidden = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    # Invalid seat count <= 0
    for bad_seats in [0, -10]:
        bad_res = client.post(
            f"/api/events/{event_id}/add-seats",
            json={"seats": bad_seats},
            headers=admin_headers,
        )
        assert bad_res.status_code == 400

    # Valid admin add-seats
    ok_res = client.post(
        f"/api/events/{event_id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["seats_available"] == 60


def test_get_my_bookings_returns_only_current_users_bookings_with_event_details(
    client: TestClient,
) -> None:
    """GET /api/bookings/me returns only the logged-in user's bookings with nested event details."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    alice_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    bob_headers = _auth_headers(
        client, name="Bob", email="bob@example.com", role="user"
    )
    event = _create_event(
        client, admin_headers, event_code="ME-1", name="Jazz Gala", seats_available=20
    )
    event_id = event["id"]

    assert (
        client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 2},
            headers=alice_headers,
        ).status_code
        == 201
    )
    assert (
        client.post(
            f"/api/events/{event_id}/book",
            json={"tickets": 3},
            headers=bob_headers,
        ).status_code
        == 201
    )

    alice_res = client.get("/api/bookings/me", headers=alice_headers)
    assert alice_res.status_code == 200
    alice_bookings = alice_res.json()
    assert len(alice_bookings) == 1
    assert alice_bookings[0]["tickets"] == 2
    assert alice_bookings[0]["event"]["id"] == event_id
    assert alice_bookings[0]["event"]["event_code"] == "ME-1"
    assert alice_bookings[0]["event"]["name"] == "Jazz Gala"


def test_cancel_booking_by_owner_restores_seats_and_rejects_double_cancel(
    client: TestClient,
) -> None:
    """POST /api/bookings/{id}/cancel marks cancelled, restores seats, and rejects second cancel."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    alice_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    event = _create_event(client, admin_headers, seats_available=10)
    event_id = event["id"]

    book_res = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 4},
        headers=alice_headers,
    )
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    # Cancel once -> 200, status == "cancelled", seats restored to 10
    cancel_res = client.post(
        f"/api/bookings/{booking_id}/cancel", headers=alice_headers
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    event_after = client.get(f"/api/events/{event_id}", headers=alice_headers)
    assert event_after.json()["seats_available"] == 10

    # Cancel again -> 400 Bad Request, seats remain 10 (not double-restored)
    second_cancel = client.post(
        f"/api/bookings/{booking_id}/cancel", headers=alice_headers
    )
    assert second_cancel.status_code == 400

    event_final = client.get(f"/api/events/{event_id}", headers=alice_headers)
    assert event_final.json()["seats_available"] == 10


def test_cancel_booking_by_non_owner_returns_403(client: TestClient) -> None:
    """POST /api/bookings/{id}/cancel by another user returns 403 Forbidden."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    alice_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    bob_headers = _auth_headers(
        client, name="Bob", email="bob@example.com", role="user"
    )
    event = _create_event(client, admin_headers, seats_available=10)

    book_res = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=alice_headers,
    )
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    forbidden = client.post(
        f"/api/bookings/{booking_id}/cancel", headers=bob_headers
    )
    assert forbidden.status_code == 403


def test_cancel_booking_after_event_started_returns_400(
    client: TestClient,
) -> None:
    """POST /api/bookings/{id}/cancel after event has started returns 400 Bad Request."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    alice_headers = _auth_headers(
        client, name="Alice", email="alice@example.com", role="user"
    )
    event = _create_event(client, admin_headers, days_offset=2, seats_available=10)
    event_id = event["id"]

    book_res = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": 2},
        headers=alice_headers,
    )
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    # Move event start time into the past to simulate event already started
    past_dt = (datetime.now(UTC) - timedelta(hours=1)).isoformat()
    update_res = client.put(
        f"/api/events/{event_id}",
        json={"date_time": past_dt},
        headers=admin_headers,
    )
    assert update_res.status_code == 200

    cancel_res = client.post(
        f"/api/bookings/{booking_id}/cancel", headers=alice_headers
    )
    assert cancel_res.status_code == 400
