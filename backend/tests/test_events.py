"""TDD (RED phase) tests for event management endpoints."""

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
        json={
            "name": name,
            "email": email,
            "password": password,
            "role": role,
        },
    )
    assert reg_res.status_code == 201

    login_res = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _future_iso(days: int = 5) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).isoformat()


def _past_iso(days: int = 5) -> str:
    return (datetime.now(UTC) - timedelta(days=days)).isoformat()


def _event_payload(
    *,
    event_code: str = "EVT-001",
    name: str = "Tech Summit 2027",
    venue: str = "Grand Hall",
    category: str = "Conference",
    date_time: str | None = None,
    ticket_price: float = 99.50,
    seats_available: int = 150,
) -> dict[str, object]:
    return {
        "event_code": event_code,
        "name": name,
        "venue": venue,
        "category": category,
        "date_time": date_time or _future_iso(5),
        "ticket_price": ticket_price,
        "seats_available": seats_available,
    }


def test_admin_creates_event_returns_201(client: TestClient) -> None:
    """POST /api/events by an admin creates the event and returns 201."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    payload = _event_payload()

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 201
    data = response.json()
    assert data["id"] is not None
    assert data["event_code"] == "EVT-001"
    assert data["name"] == "Tech Summit 2027"
    assert data["venue"] == "Grand Hall"
    assert data["category"] == "Conference"
    assert data["ticket_price"] == 99.50
    assert data["seats_available"] == 150


def test_non_admin_cannot_create_event_returns_403(client: TestClient) -> None:
    """POST /api/events by a regular user returns 403 Forbidden."""
    user_headers = _auth_headers(
        client, name="User", email="user@example.com", role="user"
    )

    response = client.post(
        "/api/events", json=_event_payload(), headers=user_headers
    )

    assert response.status_code == 403


def test_create_duplicate_event_code_returns_409(client: TestClient) -> None:
    """POST /api/events with an existing event_code returns 409 Conflict."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    first = client.post(
        "/api/events",
        json=_event_payload(event_code="DUP-100"),
        headers=admin_headers,
    )
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json=_event_payload(event_code="DUP-100", name="Other Event"),
        headers=admin_headers,
    )

    assert duplicate.status_code == 409


def test_get_events_returns_only_upcoming_ordered_chronologically(
    client: TestClient,
) -> None:
    """GET /api/events returns only upcoming events ordered by date_time ascending."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="User", email="user@example.com", role="user"
    )

    # Past event (should be excluded)
    assert (
        client.post(
            "/api/events",
            json=_event_payload(
                event_code="PAST-1",
                name="Past Concert",
                date_time=_past_iso(3),
            ),
            headers=admin_headers,
        ).status_code
        == 201
    )

    # Later upcoming event
    assert (
        client.post(
            "/api/events",
            json=_event_payload(
                event_code="FUT-2",
                name="Later Gala",
                date_time=_future_iso(10),
            ),
            headers=admin_headers,
        ).status_code
        == 201
    )

    # Sooner upcoming event
    assert (
        client.post(
            "/api/events",
            json=_event_payload(
                event_code="FUT-1",
                name="Sooner Meetup",
                date_time=_future_iso(2),
            ),
            headers=admin_headers,
        ).status_code
        == 201
    )

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    events = response.json()
    codes = [event["event_code"] for event in events]
    assert codes == ["FUT-1", "FUT-2"]


def test_search_events_filters_by_name_venue_category_date_and_price(
    client: TestClient,
) -> None:
    """GET /api/events/search filters accurately across all supported query params."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="User", email="user@example.com", role="user"
    )

    day_3 = _future_iso(3)
    day_7 = _future_iso(7)
    day_14 = _future_iso(14)

    events_to_create = [
        _event_payload(
            event_code="JAZZ-1",
            name="Midnight Jazz Festival",
            venue="Blue Note",
            category="Music",
            date_time=day_3,
            ticket_price=45.0,
        ),
        _event_payload(
            event_code="JAZZ-2",
            name="Smooth Jazz Night",
            venue="City Theater",
            category="Music",
            date_time=day_7,
            ticket_price=120.0,
        ),
        _event_payload(
            event_code="TECH-1",
            name="AI Builders Summit",
            venue="Blue Note",
            category="Tech",
            date_time=day_14,
            ticket_price=80.0,
        ),
    ]
    for payload in events_to_create:
        assert (
            client.post("/api/events", json=payload, headers=admin_headers).status_code
            == 201
        )

    # Partial case-insensitive name filter
    by_name = client.get("/api/events/search?name=jazz", headers=user_headers)
    assert by_name.status_code == 200
    assert {e["event_code"] for e in by_name.json()} == {"JAZZ-1", "JAZZ-2"}

    # Venue filter
    by_venue = client.get(
        "/api/events/search?venue=Blue Note", headers=user_headers
    )
    assert by_venue.status_code == 200
    assert {e["event_code"] for e in by_venue.json()} == {"JAZZ-1", "TECH-1"}

    # Category filter
    by_category = client.get("/api/events/search?category=Tech", headers=user_headers)
    assert by_category.status_code == 200
    assert [e["event_code"] for e in by_category.json()] == ["TECH-1"]

    # Date range filter (start_date .. end_date)
    start_date = (datetime.now(UTC) + timedelta(days=5)).isoformat()
    end_date = (datetime.now(UTC) + timedelta(days=10)).isoformat()
    by_date = client.get(
        "/api/events/search",
        params={"start_date": start_date, "end_date": end_date},
        headers=user_headers,
    )
    assert by_date.status_code == 200
    assert [e["event_code"] for e in by_date.json()] == ["JAZZ-2"]

    # Price range filter (min_price .. max_price)
    by_price = client.get(
        "/api/events/search",
        params={"min_price": 50.0, "max_price": 100.0},
        headers=user_headers,
    )
    assert by_price.status_code == 200
    assert [e["event_code"] for e in by_price.json()] == ["TECH-1"]


def test_update_event_admin_success_and_conflict_and_non_admin_403(
    client: TestClient,
) -> None:
    """PUT /api/events/{id} updates for admin, returns 409 on duplicate code, 403 for non-admin."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="User", email="user@example.com", role="user"
    )

    ev1 = client.post(
        "/api/events",
        json=_event_payload(event_code="UPD-1", name="Original Name"),
        headers=admin_headers,
    )
    ev2 = client.post(
        "/api/events",
        json=_event_payload(event_code="UPD-2", name="Second Event"),
        headers=admin_headers,
    )
    assert ev1.status_code == 201
    assert ev2.status_code == 201
    ev1_id = ev1.json()["id"]

    # Non-admin forbidden
    forbidden_res = client.put(
        f"/api/events/{ev1_id}",
        json={"name": "Hacked Name"},
        headers=user_headers,
    )
    assert forbidden_res.status_code == 403

    # Duplicate event_code conflict
    conflict_res = client.put(
        f"/api/events/{ev1_id}",
        json={"event_code": "UPD-2"},
        headers=admin_headers,
    )
    assert conflict_res.status_code == 409

    # Valid admin update
    update_res = client.put(
        f"/api/events/{ev1_id}",
        json={"name": "Updated Name", "ticket_price": 149.0},
        headers=admin_headers,
    )
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["name"] == "Updated Name"
    assert updated["ticket_price"] == 149.0
    assert updated["event_code"] == "UPD-1"


def test_delete_event_admin_204_and_non_admin_403(client: TestClient) -> None:
    """DELETE /api/events/{id} returns 403 for non-admin and 204 for admin."""
    admin_headers = _auth_headers(
        client, name="Admin", email="admin@example.com", role="admin"
    )
    user_headers = _auth_headers(
        client, name="User", email="user@example.com", role="user"
    )

    created = client.post(
        "/api/events",
        json=_event_payload(event_code="DEL-1"),
        headers=admin_headers,
    )
    assert created.status_code == 201
    event_id = created.json()["id"]

    forbidden_res = client.delete(
        f"/api/events/{event_id}", headers=user_headers
    )
    assert forbidden_res.status_code == 403

    delete_res = client.delete(
        f"/api/events/{event_id}", headers=admin_headers
    )
    assert delete_res.status_code == 204
