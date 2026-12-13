# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **FastAPI**, **SQLAlchemy 2.0**, **React**, **TypeScript**, and **Tailwind CSS**, following strict **Test-Driven Development (Red → Green → Refactor)**, **SOLID principles**, and a clean layered architecture.

---

## Live Demo

- **Frontend (Vercel):** `https://your-frontend-app.vercel.app` *(update after deployment)*
- **Backend API (Render):** `https://your-backend-api.onrender.com` *(update after deployment)*
- **Interactive API Docs (Swagger UI):** `https://your-backend-api.onrender.com/docs`
- **Walkthrough Demo Video:** [Watch Demo Video](#demo-video--screenshots) ([docs/demo/demo-video.webm](docs/demo/demo-video.webm))

### Demo Credentials (Pre-Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@incubyte.co` | `Admin@123` |
| **Member (User)** | `user@incubyte.co` | `User@123` |

---

## Architecture & SOLID Design Decisions

### 1. Layered Backend Architecture (`Router → Service → Repository → DB`)
- **Routers (`backend/app/routers/`)**: Handle HTTP transport, request/response Pydantic validation, and FastAPI dependency injection (`get_current_user`, `require_admin`). They contain zero business logic.
- **Services (`backend/app/services/`)**: Encapsulate domain rules (duplicate checks, upcoming-event filtering, seat validation, price snapshotting, cancellation ownership/timing checks). Services depend on **`Protocol` abstractions** (`UserRepositoryProtocol`, `EventRepositoryProtocol`, `BookingRepositoryProtocol`) rather than concrete SQLAlchemy classes (**Dependency Inversion Principle**), and raise pure domain exceptions (`DuplicateEntityError`, `InsufficientSeatsError`, `InvalidBookingStateError`, `PermissionDeniedError`, etc.) with **zero HTTP framework coupling**.
- **Repositories (`backend/app/repositories/`)**: Encapsulate SQLAlchemy 2.0 queries and atomic transaction boundaries.
- **Centralized Exception Mapping (`backend/app/main.py`)**: A single FastAPI exception handler maps pure `DomainError` subclasses to HTTP status codes (`400`, `401`, `403`, `404`, `409`), keeping services transport-agnostic (**Single Responsibility Principle**).

### 2. Transactional Booking Concurrency Safety
- Seat deductions (`POST /api/events/{id}/book`) and seat restorations (`POST /api/bookings/{id}/cancel`) execute inside a **single atomic database transaction**:
  - `BookingRepository.create_booking_atomic` executes a conditional SQL `UPDATE events SET seats_available = seats_available - :tickets WHERE id = :event_id AND seats_available >= :tickets` before inserting the `Booking` record, preventing overselling under concurrent requests.
  - `BookingRepository.cancel_booking_atomic` updates `booking.status = "cancelled"` and restores `seats_available` in one commit, rolling back on any failure.
  - `total_price` is snapshotted at booking time (`ticket_price * tickets`) so future admin price changes do not alter past receipts.

### 3. Strict TDD Workflow (Red → Green → Refactor)
Every backend module was built in strict TDD cycles:
1. **RED**: Write failing integration tests against an isolated file-based SQLite database (`./test_events.db`, created and destroyed per test) before any model or route exists.
2. **GREEN**: Implement the minimum clean layered code to pass all tests.
3. **REFACTOR**: Extract pure domain exceptions, centralize HTTP error mapping, add CORS middleware, and create idempotent database seeding while keeping 100% of tests green.

---

## Local Setup & Running Instructions

### Prerequisites
- Python `3.12+`
- Node.js `20+` and `npm`

### 1. Backend Setup & Seeding
```bash
cd backend
python -m venv ../venv
source ../venv/bin/activate
pip install -r requirements.txt

# Populate demo Admin, demo User, and 6 upcoming events (idempotent)
python seed.py

# Start FastAPI development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
The API will be available at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).

### 2. Running the Backend Test Suite
```bash
cd backend
pytest --cov=app --cov-report=term-missing
```

### 3. Frontend Setup & Running
```bash
cd frontend
npm install

# Optional: point to a custom backend URL (defaults to http://localhost:8000)
# export VITE_API_URL=http://localhost:8000

npm run dev
```
The frontend will be available at `http://localhost:5173`.

---

## API Reference

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Service health check (`{"status": "ok"}`) |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`name`, `email`, `password`, optional `role`) → `201` / `409` |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT bearer token + user info → `200` / `401` |

### Events (`/api/events`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events` | Admin | Create an event (`event_code`, `name`, `venue`, `category`, `date_time`, `ticket_price`, `seats_available`) → `201` / `409` |
| `GET` | `/api/events` | Member / Admin | List upcoming events (`date_time > now`) ordered chronologically → `200` |
| `GET` | `/api/events/search` | Member / Admin | Filter by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price` → `200` |
| `GET` | `/api/events/{id}` | Member / Admin | Retrieve single event details → `200` / `404` |
| `PUT` | `/api/events/{id}` | Admin | Update event details (validates unique `event_code`) → `200` / `409` |
| `DELETE` | `/api/events/{id}` | Admin | Delete an event → `204` |
| `POST` | `/api/events/{id}/add-seats` | Admin | Increment `seats_available` by `seats > 0` → `200` / `400` |

### Bookings (`/api`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/{id}/book` | Member / Admin | Book `tickets` for an upcoming event atomically → `201` / `400` |
| `GET` | `/api/bookings/me` | Member / Admin | List logged-in user's bookings with nested event details → `200` |
| `POST` | `/api/bookings/{id}/cancel` | Owner | Cancel confirmed future booking & restore seats → `200` / `400` / `403` |

---

## Test Suite & Coverage Report

All **22 integration tests** pass with **94% overall coverage** (`pytest --cov=app --cov-report=term-missing`):

```text
22 passed in 4.87s

Name                                     Stmts   Miss  Cover   Missing
----------------------------------------------------------------------
app/__init__.py                              0      0   100%
app/core/__init__.py                         0      0   100%
app/core/config.py                          17      0   100%
app/core/exceptions.py                      11      0   100%
app/core/security.py                        46      6    87%   59-60, 63, 78-79, 83
app/database.py                             18      4    78%   30-34
app/main.py                                 27      0   100%
app/models/__init__.py                       4      0   100%
app/models/booking.py                       15      0   100%
app/models/event.py                         30      4    87%   22, 24, 31, 34
app/models/user.py                          10      0   100%
app/repositories/__init__.py                 0      0   100%
app/repositories/booking_repository.py      54     13    76%   61-62, 76-78, 93-95, 107-108, 111-113
app/repositories/event_repository.py        52      0   100%
app/repositories/user_repository.py         18      0   100%
app/routers/__init__.py                      0      0   100%
app/routers/auth.py                         16      0   100%
app/routers/bookings.py                     28      0   100%
app/routers/events.py                       36      0   100%
app/schemas/__init__.py                      0      0   100%
app/schemas/auth.py                         11      0   100%
app/schemas/booking.py                       8      0   100%
app/schemas/event.py                        19      0   100%
app/services/__init__.py                     0      0   100%
app/services/auth_service.py                20      0   100%
app/services/booking_service.py             46      4    91%   61, 77, 87, 98
app/services/event_service.py               34      1    97%   100
----------------------------------------------------------------------
TOTAL                                      520     32    94%
```

---

## Demo Video & Screenshots

### Walkthrough Demo

<video src="https://github.com/cybobug/incubyte-event-booking-system/raw/main/docs/demo/demo-video.webm" controls playsinline muted width="100%">
  <p>Your browser or viewer does not support inline video. <a href="docs/demo/demo-video.webm">Watch / Download Demo Video (WebM)</a>.</p>
</video>

> **Direct file link:** [docs/demo/demo-video.webm](docs/demo/demo-video.webm) *(Tip: on GitHub, you can also drag & drop `demo-video.webm` directly into the GitHub README web editor if you want GitHub's native CDN video player.)*

### Screenshots

| View | Light Mode | Dark Mode |
| :--- | :--- | :--- |
| **Sign In** | ![Sign In Light](docs/screenshots/sign-in-light.png) | ![Sign In Dark](docs/screenshots/sign-in-dark.png) |
| **Create Account** | — | ![Create Account Dark](docs/screenshots/create-account-dark.png) |
| **Events Dashboard** | ![User Dashboard Light](docs/screenshots/user-dashboard-light.png) | ![Admin Dashboard Dark](docs/screenshots/admin-dashboard-dark.png) |
| **My E-Tickets** | ![My Bookings Light](docs/screenshots/my-bookings-light.png) | — |
| **Admin Studio** | — | ![Admin Studio Dark](docs/screenshots/admin-studio-dark.png) |

---

## My AI Usage

I treated AI as a structured pair-programming partner rather than an autopilot:

- **Gemini (Planning & Architecture)**: Used Gemini at the start of the project for SDLC planning, breaking the system into vertical TDD slices (Auth → Events → Bookings → Refactor → Frontend → CI/CD), mapping edge cases (such as `GET /api/events/search` route ordering, timezone-aware UTC storage in SQLite, and price snapshotting), and designing the SOLID `Protocol` boundaries between services and repositories.
- **Antigravity (Iterative Implementation & Verification)**: Used Antigravity in strict **Red → Green → Refactor** loops—first generating failing `pytest` integration tests (`test_auth.py`, `test_events.py`, `test_bookings.py`), verifying the RED failures, then implementing the minimal layered FastAPI/SQLAlchemy code to reach GREEN, and finally refactoring domain exceptions, Tailwind React views, and GitHub Actions CI (`ci.yml`) with live test/build/lint verification at every step.

### Reflection
Enforcing strict TDD (writing and running failing tests *before* writing models, services, or routes) prevented blind AI code generation. Every endpoint contract—such as returning `400 Bad Request` on non-integer ticket counts (`1.5`), preventing double-cancellation seat inflation, and keeping services decoupled from FastAPI HTTP exceptions—was proven by an automated test rather than assumed, resulting in a clean, maintainable codebase with 94% backend test coverage.
