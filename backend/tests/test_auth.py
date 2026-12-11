"""TDD (RED phase) tests for authentication endpoints and dependencies."""

from fastapi import Depends
from fastapi.testclient import TestClient


def test_register_creates_user_with_default_role_and_hides_password(
    client: TestClient,
) -> None:
    """POST /api/auth/register creates a user, defaults role to 'user', and omits password hashes."""
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "StrongPassword123!",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert data["id"] is not None
    assert data["name"] == "Alice"
    assert data["email"] == "alice@example.com"
    assert data["role"] == "user"
    assert "password" not in data
    assert "hashed_password" not in data
    assert "password_hash" not in data
    assert "StrongPassword123!" not in response.text


def test_register_duplicate_email_returns_409(client: TestClient) -> None:
    """POST /api/auth/register with an already registered email returns 409 Conflict."""
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "StrongPassword123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Two",
            "email": "alice@example.com",
            "password": "AnotherPassword123!",
        },
    )

    assert duplicate.status_code == 409


def test_login_valid_credentials_returns_token_and_user_info(
    client: TestClient,
) -> None:
    """POST /api/auth/login with valid credentials returns 200, bearer token, and user info."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Bob",
            "email": "bob@example.com",
            "password": "BobPassword123!",
            "role": "organizer",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "bob@example.com",
            "password": "BobPassword123!",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data["access_token"], str)
    assert len(data["access_token"]) > 0
    assert data["token_type"] == "bearer"
    assert data["user"]["id"] is not None
    assert data["user"]["name"] == "Bob"
    assert data["user"]["email"] == "bob@example.com"
    assert data["user"]["role"] == "organizer"
    assert "password" not in data["user"]
    assert "hashed_password" not in data["user"]
    assert "password_hash" not in data["user"]


def test_login_wrong_password_returns_401(client: TestClient) -> None:
    """POST /api/auth/login with wrong password returns 401 Unauthorized."""
    client.post(
        "/api/auth/register",
        json={
            "name": "Carol",
            "email": "carol@example.com",
            "password": "CarolPassword123!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "carol@example.com",
            "password": "WrongPassword!",
        },
    )

    assert response.status_code == 401


def test_login_unknown_email_returns_401(client: TestClient) -> None:
    """POST /api/auth/login with unknown email returns 401 Unauthorized."""
    response = client.post(
        "/api/auth/login",
        json={
            "email": "nobody@example.com",
            "password": "SomePassword123!",
        },
    )

    assert response.status_code == 401


def test_protected_dependency_without_token_returns_401(client: TestClient) -> None:
    """Accessing a route protected by get_current_user without a token returns 401."""
    from app.core.security import get_current_user
    from app.main import app

    @app.get("/_test/protected")
    def protected_route(current_user: object = Depends(get_current_user)) -> dict[str, str]:
        return {"status": "authorized"}

    try:
        response = client.get("/_test/protected")
        assert response.status_code == 401
    finally:
        app.router.routes = [
            route for route in app.router.routes if getattr(route, "path", None) != "/_test/protected"
        ]
