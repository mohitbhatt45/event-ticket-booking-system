# Stubs: Event Ticket Booking System

A full-stack event ticketing app built for the Incubyte TDD kata. Users register, browse and search upcoming events, book a chosen number of tickets and cancel before the event starts. Admins create, edit and delete events and add seats.
## Live Demo

- [Live Application](https://event-ticket-booking-frontend-d1s2.onrender.com)
- [Backend Health Check](https://event-ticket-booking-system-hqk2.onrender.com/api/health)

### Hosting

- Frontend: Render Static Site
- Backend: Render Web Service
- Database: SQLite

Note: The application is hosted on Render's free tier.
The first request may take up to a minute after inactivity.
Demo data may reset after a server restart or redeployment.

- **Backend:** Node.js, TypeScript, Express 5, SQLite (file-backed, Node built-in `node:sqlite`, no native build), JWT auth, Zod validation, Jest + Supertest
- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Vitest + Testing Library

## Project layout

```
backend/    REST API   routes -> services -> repositories -> SQLite
frontend/   React SPA  pages, components, typed API client
docs/       test report, screenshots
prompts/    AI chat history (unedited exports)
```

### Design decisions

| Concern | Decision |
|---|---|
| Layers | Routes only parse HTTP; **services** hold business rules; **repositories** hold SQL. Each layer depends on the one below through constructor injection (`src/app.ts` is the composition root). |
| Time | Services receive a `Clock`, so "event already started" rules are tested deterministically. |
| No overselling | `UPDATE ... WHERE seats_available >= ?` makes check-and-decrement one atomic statement, inside a transaction with the booking insert. A race test covers it. |
| Money | Stored as integer minor units (paise); the booking stores the unit price at booking time, so later price edits never change past totals. |
| Event code | Normalised to upper case, unique at the DB level and checked in the service for a clear error. |
| Admin accounts | Public registration only creates `user`. Admins come from the seed script. |
| Deleting events | Refused (409) while confirmed bookings exist; cancelled bookings are removed with the event. |
| Error format | Always `{ "error": { "code", "message", "details?" } }` with stable codes. |

## Run locally

Requires Node 22.13 or newer.

### Backend

```bash
cd backend
npm install
cp .env.example .env      # then set JWT_SECRET (16+ chars)
npm run seed              # creates admin + sample events
npm run dev               # http://localhost:4000
```

Seeded admin: `admin@example.com` / `Admin@12345` (override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` when seeding).

### Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173 (proxies /api to :4000)
```

### Tests

```bash
cd backend  && npm test            # or npm run test:coverage
cd frontend && npm test            # or npm run test:coverage
```

Full output: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## API summary

All routes except auth need `Authorization: Bearer <token>`.

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{ name, email, password }` |
| POST | `/api/auth/login` | public | `{ email, password }` |
| GET | `/api/events` | user | upcoming events, soonest first |
| GET | `/api/events/search` | user | `q, name, venue, category, dateFrom, dateTo, minPrice, maxPrice, includePast` |
| GET | `/api/events/:id` | user | |
| POST | `/api/events` | admin | create |
| PUT | `/api/events/:id` | admin | partial update (seats change via add-seats) |
| DELETE | `/api/events/:id` | admin | 409 if confirmed bookings exist |
| POST | `/api/events/:id/add-seats` | admin | `{ seats }` |
| POST | `/api/events/:id/book` | user | `{ tickets }` |
| GET | `/api/bookings/me` | user | newest first, with event details |
| POST | `/api/bookings/:id/cancel` | owner | before the event starts; once only |

Status codes: `400` invalid input, `401` not logged in, `403` not allowed, `404` not found, `409` rule conflict (`SOLD_OUT`, `INSUFFICIENT_SEATS`, `EVENT_STARTED`, `ALREADY_CANCELLED`, `DUPLICATE_EVENT_CODE`, ...).

## Screenshots

## Screenshots

### Login Page
![Login](docs/screenshots/login.png)

### Event Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Event Details
![Event](docs/screenshots/event.png)

### Ticket Booking
![Booking](docs/screenshots/booking.png)

### Manage Events (Admin)
![Manage Events](docs/screenshots/manageevent.png)
## Test report

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md). Backend: 86 tests, ~98% line coverage. Frontend: 28 tests covering the API client, status rules, route guards, event card and booking dialog.

## My AI Usage

> # AI Usage Documentation

## Claude AI (Anthropic)

Claude AI was used for:

- Understanding project requirements
- Designing the application architecture
- Developing backend REST APIs
- Implementing JWT authentication
- Integrating SQLite database
- Developing React and Tailwind CSS frontend
- Implementing booking and cancellation logic
- Writing automated test cases
- Generating project documentation

## ChatGPT (OpenAI)

ChatGPT was used for:

- Reviewing project implementation
- Verifying assessment requirements
- Testing application functionality
- Providing local setup guidance
- Assisting with README documentation
- Providing Git and submission guidance


## My AI Usage

### AI Tools Used

- Claude AI (Anthropic)
- ChatGPT (OpenAI)

### How I Used AI

#### Claude AI

I used Claude AI to assist with the initial development
of the application, including:

- Designing the project architecture.
- Generating backend APIs using Node.js, Express and TypeScript.
- Implementing SQLite database integration.
- Implementing JWT-based authentication.
- Developing the frontend using React and Tailwind CSS.
- Implementing ticket booking and cancellation functionality.
- Generating automated tests and initial documentation.

#### ChatGPT

I used ChatGPT to assist with:

- Reviewing the application against the assessment requirements.
- Running and reviewing automated tests.
- Setting up the application locally.
- Improving project documentation.
- Understanding Git and submission requirements.

### Reflection

AI significantly accelerated the development process by
helping generate the initial implementation, test cases
and documentation.

I ran the application locally and explored its functionality.
The review process highlighted the importance of validating
AI-generated code, understanding business rules and maintaining
a transparent development workflow.

This experience also highlighted the importance of following
Test-Driven Development from the beginning of a project.
