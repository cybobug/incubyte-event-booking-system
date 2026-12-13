# AI Prompt Archive — StagePass (Event Ticket Booking System)

**Tools Used:** Gemini (SDLC planning & prompt structuring) & Antigravity (iterative TDD implementation, frontend UI/UX, CI/CD, and refactoring)

> Exact, unedited prompts used throughout the development of this project.

---

## Phase 1: SDLC Architecture & Test Harness

### Prompt 1 — Architecture & Isolated File-Based Test Harness

Act as a Senior Software Craftsperson. We are building a full-stack Event Ticket Booking System using Python (FastAPI) + SQLAlchemy + React (Tailwind) following strict SDLC, SOLID principles, and Test-Driven Development.

Task for THIS step only (do NOT write business features yet):

Create a clean layered folder structure inside backend/: app/models/, app/schemas/, app/repositories/, app/services/, app/routers/, app/core/ (config, security, exceptions), and tests/.

Set up backend/app/database.py using SQLAlchemy 2.0 with a configurable DATABASE_URL defaulting to a file-based SQLite DB (sqlite:///./events.db)—never in-memory.

Create backend/app/main.py with a simple GET /health endpoint returning {"status": "ok"}.

Create backend/pytest.ini and backend/tests/conftest.py using an isolated file-based SQLite test database (./test_events.db) that creates tables before each test and drops/deletes the file after each test.

Write backend/tests/test_health.py and run pytest to confirm our harness works.



## Phase 2: Authentication & RBAC (TDD Cycle 1)

### Prompt 2 — Auth RED Phase (Failing Tests First)

Follow strict TDD (RED phase). Do NOT implement any auth models, services, or routes yet.

Write backend/tests/test_auth.py covering:

POST /api/auth/register creates a user (name, email, password, optional role defaulting to "user"), returns 201, and never exposes password hashes.

Registering with a duplicate email returns 409 Conflict.

POST /api/auth/login with valid credentials returns 200 with access_token, token_type: "bearer", and user info (id, name, email, role).

POST /api/auth/login with wrong password or unknown email returns 401 Unauthorized.

Accessing a protected test dependency without a token returns 401.

Run pytest and verify all new auth tests fail (RED).



### Prompt 3 — Auth GREEN Phase (Implementation)

Now implement the minimum clean code (GREEN phase) to pass backend/tests/test_auth.py following Single Responsibility and Dependency Inversion:

User SQLAlchemy model (id, name, email unique indexed, hashed_password, role supporting "user" and "admin").

Password hashing via pwdlib[argon2] and JWT token generation/verification via pyjwt in app/core/security.py.

UserRepository (app/repositories/user_repository.py), AuthService (app/services/auth_service.py), and FastAPI dependencies get_current_user and require_admin.

POST /api/auth/register and POST /api/auth/login in app/routers/auth.py.

Run pytest and confirm all tests pass (GREEN).



---

## Phase 3: Event Management & Search (TDD Cycle 2)

### Prompt 4 — Events RED Phase (Failing Tests First)

Follow strict TDD (RED phase). Do NOT create Event models, services, or routes yet.

Write backend/tests/test_events.py covering every requirement:

POST /api/events: Admin creates an event (event_code, name, venue, category, date_time, ticket_price, seats_available) -> 201. Non-admin user gets 403 Forbidden.

Duplicate event_code on POST /api/events -> 409 Conflict.

GET /api/events: Authenticated user sees only upcoming events (date_time > now), ordered chronologically; past events are excluded.

GET /api/events/search: Filters accurately by name (partial case-insensitive), venue, category, date range (start_date, end_date), and price range (min_price, max_price).

PUT /api/events/{id}: Admin updates event details -> 200; updating event_code to one already used by another event -> 409 Conflict; non-admin -> 403.

DELETE /api/events/{id}: Admin deletes event -> 204; non-admin -> 403.

Run pytest and confirm all new event tests fail (RED).


### Prompt 5 — Events GREEN Phase (Implementation)

Implement the clean layered architecture (GREEN phase) to pass backend/tests/test_events.py:

Event SQLAlchemy model (id, event_code unique indexed, name, venue, category, date_time timezone-aware UTC, ticket_price, seats_available).

EventRepository, EventService, and app/routers/events.py.

Ensure GET /api/events/search is registered before GET /api/events/{id} so route matching never conflicts.

Enforce require_admin on POST, PUT, and DELETE, and get_current_user on GET endpoints.

Run pytest and confirm all tests pass (GREEN).


---

## Phase 4: Bookings, Seat Management & Cancellations (TDD Cycle 3)

### Prompt 6 — Bookings RED Phase (Failing Tests First)

Follow strict TDD (RED phase). Do NOT implement Booking models or endpoints yet.

Write backend/tests/test_bookings.py testing every business rule and edge case:

POST /api/events/{id}/book:

Valid booking ({"tickets": 2}) -> 201, decreases seats_available by 2, stores user_id, event_id, tickets, total_price (ticket_price * tickets snapshot at booking time), booked_at, and status == "confirmed".

Reject tickets <= 0, non-integer (1.5), or tickets > seats_available -> 400 Bad Request, and verify seats_available is unchanged.

Reject booking an event whose date_time has already passed -> 400 Bad Request.

POST /api/events/{id}/add-seats:

Admin adds seats ({"seats": 50}) -> 200 and increments seats_available. Non-admin -> 403. Invalid count (<= 0) -> 400.

GET /api/bookings/me: Returns only the logged-in user's bookings with event details.

POST /api/bookings/{id}/cancel:

Booking owner cancels before event starts -> 200, marks status == "cancelled", and returns tickets back to event.seats_available.

Another user attempting to cancel -> 403 Forbidden.

Cancelling after event has started -> 400 Bad Request.

Cancelling an already-cancelled booking -> 400 Bad Request (cannot cancel twice, seats not double-restored).

Run pytest and confirm all new booking tests fail (RED).


### Prompt 7 — Bookings GREEN Phase (Implementation)

Implement transactional booking and cancellation logic (GREEN phase) to pass backend/tests/test_bookings.py:

Booking SQLAlchemy model (id, user_id, event_id, tickets, total_price, booked_at, status).

BookingRepository and BookingService executing seat deductions/restorations and booking status changes inside a single atomic DB transaction.

POST /api/events/{id}/book, POST /api/events/{id}/add-seats, GET /api/bookings/me, and POST /api/bookings/{id}/cancel.

Run pytest --cov=app and verify 100% of tests pass with high coverage.


---

## Phase 5: Refactoring & Clean Code Polish

### Prompt 8 — Backend Refactor & Database Seed Script

Perform the REFACTOR phase without breaking any existing tests:

Extract domain-specific exceptions in app/core/exceptions.py (DuplicateEntityError, InsufficientSeatsError, InvalidBookingStateError, PermissionDeniedError) and register centralized FastAPI exception handlers in app/main.py so services have zero HTTP framework coupling (pure SOLID).

Add CORS middleware configured via environment variable ALLOWED_ORIGINS.

Create backend/seed.py that populates 1 demo Admin account (admin@incubyte.co / Admin@123), 1 demo User account (user@incubyte.co / User@123), and 6 realistic upcoming events across concert, conference, sports, and theatre categories so evaluators and live demo visitors have immediate data.

Run pytest --cov=app to ensure all tests remain green.


---

## Phase 6: Frontend SPA (React + TypeScript + Tailwind CSS)

### Prompt 9 — Frontend Setup & Auth Flows

Now let's build the frontend inside frontend/ using Vite + React + TypeScript + Tailwind CSS.

Task for THIS step only:

Scaffold Vite React-TS inside frontend/ and configure Tailwind CSS.

Build an API client (src/api/client.ts) using VITE_API_URL (default http://localhost:8000) that attaches the JWT Bearer token automatically.

Create AuthContext (src/context/AuthContext.tsx) persisting token and user role (user vs admin).

Build clean, modern, responsive Login and Register pages (including a clean role selector toggle on Register so evaluators can test both User and Admin roles effortlessly, plus quick-fill demo credentials buttons).

Build a responsive top Navigation Bar showing user badge (Admin / Member), links to Events, My Bookings, Admin Studio (visible to admins), and Logout.


### Prompt 10 — Events Dashboard, Search/Filters, Booking Modal, My Bookings & Admin UI

Complete the full frontend user and admin experience with crisp, SaaS-grade Tailwind UI:

Events Dashboard (/): Displays all upcoming events as responsive cards showing event_code badge, category pill, venue, formatted date/time, price, and live seats-remaining indicator.

Search & Filter Bar: Wired to GET /api/events/search supporting search by name, venue, category dropdown (All, concert, conference, sports, theatre), date range (start_date, end_date), and price range (min_price, max_price), with a Reset button.

Ticket Booking Modal: Clicking "Book" opens a modal showing live total price calculation (tickets * ticket_price), validates 1 <= tickets <= seats_available, submits POST /api/events/{id}/book, and refreshes events immediately. Disable the "Book" button with a clear label ("Sold Out" or "Event Started") when seats_available === 0 or date_time <= now.

My Bookings (/bookings): Lists logged-in user's bookings with status badges (CONFIRMED / CANCELLED), total paid, booking timestamp, and a "Cancel Booking" button (with confirmation prompt) enabled only for confirmed future events.

Admin Studio (/admin): Allows admins to create new events, edit existing events, delete events, and add seats (POST /api/events/{id}/add-seats) with clear toast feedback for validation/duplicate code errors.


---

## Phase 7: DevOps CI/CD Pipeline & Live Deployment

### Prompt 11 — GitHub Actions CI/CD & Production Config

Let's add DevOps automation so every push runs backend tests and frontend build checks:

Create .github/workflows/ci.yml that runs on push and pull_request to main:

Job 1 (backend-test): Sets up Python 3.12, installs backend/requirements.txt, and runs pytest --cov=app --cov-report=term-missing.

Job 2 (frontend-build): Sets up Node 20, installs frontend/ dependencies, and runs npm run build.

Add backend/Procfile and backend/render.yaml (running python seed.py && uvicorn app.main:app --host 0.0.0.0 --port $PORT) and frontend/vercel.json (SPA rewrite rules) for zero-friction cloud deployment.

---

## Phase 8: Documentation, UI/UX Polish, Lifespan Seeding & Mobile Responsiveness

### Prompt 12 — Comprehensive README.md with Architecture, Test Report & "My AI Usage"

Write a thorough, well-structured README.md at the repository root containing:

Project Overview & Live Demo Links (leave clear placeholders for Render Backend URL & Vercel Frontend URL that I will fill in right after deploying).

Architecture & SOLID Design Decisions (explaining the Router -> Service -> Repository -> DB separation, transactional booking concurrency safety, and TDD Red-Green-Refactor workflow).

Local Setup & Running Instructions (step-by-step commands for Backend, Seeding demo accounts, Running pytest, and Frontend).

API Reference Table covering all Auth, Events, and Bookings endpoints.

Test Suite & Coverage Report (include the real pytest --cov=app output).

Screenshots Section (referencing docs/screenshots/dashboard.png, booking-modal.png, my-bookings.png, admin-studio.png).

## My AI Usage (mandatory Incubyte section): Detail how I used Gemini (for SDLC planning, TDD commit breakdown, and requirement mapping) and Antigravity (for iterative test generation, FastAPI/React implementation, and CI setup), plus a candid reflection on how strict TDD prevented blind AI code generation and kept the architecture clean.

### Prompt 13 — UI/UX Flagship Upgrade

Let's elevate the UI/UX of frontend/ from a basic template into a flagship, Eventbrite/Linear-inspired modern ticketing platform (StagePass) without changing any backend API contracts.

Upgrade these 5 visual & UX areas across frontend/src/:

Hero Banner & Quick Category Pills (EventsDashboard):

Add a sleek dark slate/indigo gradient hero header (bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white) with a bold headline, subtitle, and clickable quick-filter category pills (All Events, Concert, Conference, Sports, Theatre) synced with the search bar.

Rich Event Cards (EventCard):

Give each card a distinct category-themed top visual banner (rich mesh gradient + crisp vector icon for Concert, Conference, Sports, Theatre) with the event_code badge overlaid cleanly.

Add a visual Seat Availability Progress Bar (green when plenty of seats, amber when < 25% left with a "Filling Fast" badge, red when 0 seats left with "Sold Out").

Add subtle hover elevation (hover:-translate-y-1 hover:shadow-xl transition-all duration-200).

Interactive Ticket Stepper & E-Ticket Confirmation (BookingModal):

Replace plain number typing with - / + ticket stepper buttons, quick-select pills (1, 2, 4), itemized price breakdown (Ticket Price × Qty + ₹0 Service Fee = Total), and an instant "Booking Confirmed!" digital pass preview inside the modal after successful booking.

Perforated Digital E-Ticket Cards (MyBookings):

Redesign each booking item as a two-part digital ticket stub with a dashed vertical divider (border-dashed), circular notch cutouts, a generated SVG QR-style ticket code on the right stub, clear CONFIRMED / CANCELLED status stamps, and a clean confirmation dialog before cancelling.

Admin Studio KPI Header & Toast Notifications (AdminStudio):

Add a 4-card KPI summary strip at the top of Admin Studio (Total Events, Total Available Seats, Sold Out Events, Lowest Ticket Price) computed from the loaded events, plus non-blocking slide-in toast notifications for Create, Edit, Delete, and Add Seats actions.

Keep all existing TypeScript types, AuthContext, and API endpoints working seamlessly, and run npm run build inside frontend/ to verify zero TypeScript or Vite build errors.

### Prompt 14 — Refined Card Gradients

In frontend/src/components/EventCard.tsx, tone down the bright neon gradients on the card top banners so the palette feels cohesive with the dark slate/indigo hero header. Replace the bright rainbow gradients with deeper, refined slate/indigo/emerald/amber dark gradients (for example from-slate-800 to-indigo-900, from-slate-900 to-slate-800, from-indigo-950 to-slate-900, from-zinc-900 to-slate-800) while keeping the subtle category icon and crisp white event_code text

### Prompt 15 — Widescreen Layout & Persistent Dark/Light Mode

Act as a Senior Product Designer and Frontend Engineer. Apply two final layout and theme refinements across frontend/ without altering any API calls or business logic:

Widescreen Responsive Container & 4-Column Grid:

Update the top Navbar inner container and all main page wrappers (EventsDashboard, MyBookings, AdminStudio) from narrow max-widths to max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 so the layout utilizes widescreen desktop space comfortably instead of leaving large empty side gutters.

Update the upcoming events grid to grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6.

Persistent Dark / Light Mode Toggle (Tailwind v4):

Configure class-based dark mode in frontend/src/index.css (@custom-variant dark (&:where(.dark, .dark *));).

Create a clean ThemeContext (persisted in localStorage under stagepass-theme, respecting prefers-color-scheme on first load) and add a sleek Sun / Moon icon toggle button in the Navbar next to the user badge.

Style all surfaces (bg-slate-50 dark:bg-slate-950 page background, bg-white dark:bg-slate-900 cards/modals/tables/inputs, crisp border-slate-200 dark:border-slate-800 borders, and high-contrast text) so both Light Mode and Dark Mode look crisp and accessible.

### Prompt 16 — Light Mode Palette Refinement (Hero & Event Cards)

Keep Dark Mode (dark:...) 100% unchanged, and refine only the Light Mode color palette across frontend/src/ so there are no harsh dark blocks clashing against the light background:

Hero Banner (EventsDashboard): In Light Mode, replace the dark navy block with a crisp, airy indigo-to-slate light gradient (bg-gradient-to-r from-indigo-50 via-white to-slate-100 border border-indigo-100 text-slate-900 with dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 dark:border-slate-800 dark:text-white), updating the hero subtitle (text-slate-600 dark:text-slate-300), "LIVE BOX OFFICE" badge (bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300), and category pills (bg-white text-slate-700 border-slate-200 hover:bg-indigo-50 for inactive, bg-indigo-600 text-white for active in light mode).

Event Card Top Headers (EventCard): In Light Mode, replace the heavy dark charcoal headers with soft pastel-tinted category headers (bg-indigo-50 text-indigo-950 border-b border-indigo-100 for Concert, bg-sky-50 text-sky-950 border-b border-sky-100 for Conference, bg-emerald-50 text-emerald-950 border-b border-emerald-100 for Sports, bg-amber-50 text-amber-950 border-b border-amber-100 for Theatre), while keeping the rich dark headers (dark:from-slate-900 ...) in Dark Mode. Ensure the event_code pill, venue subtitle, and category icon inside the banner use matching dark-on-light contrast (text-slate-600, bg-white/80 text-slate-800) in Light Mode.

### Prompt 17 — FastAPI Lifespan Startup Seeding

In backend/app/main.py, add a FastAPI lifespan context manager that runs Base.metadata.create_all(bind=engine) and calls seed_database() (from seed.py, refactored so its seeding logic is importable as an idempotent function) on application startup. Verify that all 22 pytest tests still pass, then commit and push to main.

### Prompt 18 — Mobile Responsiveness

make it mobile responsive also ,else everything is fine
