# Airbnb Clone MVP

A full-stack Airbnb-style marketplace built with **Next.js (TypeScript + Tailwind CSS)**, **FastAPI (Python)**, **SQLite + SQLAlchemy**, and strict dual-layer validation using **Pydantic** on the backend and **Zod** on the frontend.

## Architecture

### Backend (3-layer flow)

Every API endpoint follows:

`Router -> Validation (Pydantic) -> Service (business rules) -> Repository (SQLAlchemy) -> SQLite`

- `backend/app/routers/` — Thin HTTP controllers delegating to services.
- `backend/app/schemas/` — Pydantic request/response contracts (no ORM leaks).
- `backend/app/services/` — Business rules (overlap checks, server-side pricing, ownership, state transitions) with no HTTP dependencies.
- `backend/app/repositories/` — SQLAlchemy data access and queries.
- `backend/app/core/errors.py` — Domain exceptions mapped to a consistent JSON error payload:
  ```json
  {
    "error": {
      "code": "BOOKING_CONFLICT",
      "message": "The property is unavailable for these dates."
    }
  }
  ```
- `backend/app/api/deps.py` — Request-scoped DB session and dependency injection providers, including mock identity resolution via `X-User-Id`.

### Frontend (3-layer API flow)

Every frontend API operation follows:

`Input validation (Zod) -> Centralized API client (apiRequest) -> Output validation (Zod) & error normalization`

- `frontend/lib/api-client.ts` — Single centralized HTTP client with timeout, `X-User-Id` header injection, Zod input/output checks, and typed errors.
- `frontend/lib/api-error.ts` — Typed `ApiError` (`http`, `network`, `contract`, `validation`) and safe user-facing messages.
- `frontend/features/{listings,bookings,users}/` — Domain Zod schemas, types, and API functions.
- `frontend/app/` — App Router pages: Explore (`/`), Listing Details (`/listing/[id]`), Trips (`/trips`), and Host Dashboard (`/host`).

## Prerequisites

- Python **3.12+**
- Node.js **20+** and npm

## Quick Start

### 1. Backend setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Seed deterministic demo users and 12 sample listings (idempotent)
python -m app.db.seed

# Start FastAPI server (http://localhost:8000)
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### 2. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env.local

# Start Next.js dev server (http://localhost:3000)
npm run dev
```

### 3. Run with Docker Compose

```bash
# Ensure backend/.env exists (copy from backend/.env.example if needed)
cp -n backend/.env.example backend/.env

# Build and start both containers (frontend :3000, backend :8000)
docker compose up --build
```

- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:8000` (Swagger docs at `/docs`)
- SQLite data persists in the named Docker volume `backend_data` (`/data/airbnb.db`) and is seeded idempotently on startup.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `APP_NAME` | `Airbnb Clone API` | API title shown in OpenAPI docs |
| `ENVIRONMENT` | `development` | Runtime environment label |
| `DATABASE_URL` | `sqlite:///./airbnb.db` | SQLAlchemy SQLite connection string |
| `CORS_ORIGINS` | `["http://localhost:3000","http://127.0.0.1:3000"]` | Allowed frontend origins |
| `DEFAULT_USER_EMAIL` | `guest@example.com` | Default demo user when `X-User-Id` is omitted |
| `DEFAULT_TIMEZONE` | `UTC` | Timezone used for past check-in validation |
| `AWS_ACCESS_KEY_ID` | `""` | IAM access key required for S3 gallery uploads & presigned URLs |
| `AWS_SECRET_ACCESS_KEY` | `""` | IAM secret key paired with `AWS_ACCESS_KEY_ID` |
| `AWS_REGION` | `ap-south-1` | AWS region where your private S3 bucket lives |
| `S3_BUCKET_NAME` | `""` | Private S3 bucket name (keep "Block all public access" ON) |
| `S3_PRESIGNED_URL_EXPIRY_SECONDS` | `300` | TTL (60–3600s) for short-lived SigV4 presigned GET/PUT URLs |
| `S3_KEY_PREFIX` | `listings` | Safe key prefix used for listing gallery objects |

#### S3 Gallery Security Endpoints

- `POST /api/media/upload` — uploads a validated image (JPEG/PNG/WebP/GIF, ≤ 5 MB) privately with `AES256` encryption and returns `{ object_key, storage_ref, url, expires_in }`.
- `POST /api/media/presign-upload` — generates a short-lived SigV4 presigned PUT URL for direct uploads.
- `GET /api/media/presign-get?key=...` — issues a fresh short-lived presigned GET URL (validates `S3_KEY_PREFIX` and rejects path traversal).
- Listings store `s3://listings/{owner_id}/{uuid}.{ext}` in SQLite and automatically return freshly signed short-lived URLs on read. Never commit real AWS keys — keep them only in `backend/.env`.

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Base URL for the FastAPI backend |

## Demo Accounts (Seeded)

Use the profile menu in the top-right header → **Log in** to sign in as a Guest or Host (Sign up UI is included for parity with Airbnb, while actual registration is disabled in this demo):

- **Maya Patel** (`guest@example.com` / `Guest@123`) — Guest
- **Clara Bennett** (`clara.host@example.com` / `Host@123`) — Host (Superhost)
- **Daniel Morales** (`daniel.host@example.com` / `Host@123`) — Host (Superhost)

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check and DB connectivity |
| `POST` | `/api/auth/login` | Mock login with email, PBKDF2-hashed password check, and optional role check |
| `POST` | `/api/auth/logout` | Stateless mock logout confirmation |
| `GET` | `/api/users` | List seeded demo users |
| `GET` | `/api/users/me` | Resolve active mock user |
| `GET` | `/api/listings` | Search/filter listings (`location`, `min_price_cents`, `max_price_cents`, `guests`, `property_type`, `page`, `page_size`) |
| `GET` | `/api/listings/{id}` | Retrieve listing details and host info |
| `POST` | `/api/listings` | Create listing (host derived from active user) |
| `PUT` | `/api/listings/{id}` | Update owned listing (403 for non-owners) |
| `DELETE` | `/api/listings/{id}` | Soft-delete owned listing (`is_active = false`) |
| `POST` | `/api/bookings` | Create booking with server-side pricing and overlap check |
| `GET` | `/api/bookings/me` | List bookings for the active user |
| `POST` | `/api/bookings/{id}/cancel` | Cancel owned booking (non-destructive status change) |
| `GET` | `/api/host/listings` | List active listings owned by the active host |
| `GET` | `/api/host/bookings` | List bookings across the active host's listings |

### Example `POST /api/bookings` payload

```json
{
  "listing_id": 1,
  "check_in": "2027-01-10",
  "check_out": "2027-01-13",
  "guests": 2
}
```

## Key Domain Rules

- **Money representation:** All prices, fees, and totals are stored and computed in integer minor units (cents).
- **Server-side pricing:** `subtotal_cents`, `service_fee_cents` (12%), and `total_price_cents` are always calculated on the backend.
- **Booking overlap rule:** Two confirmed bookings conflict when `existing.check_in < requested.check_out AND existing.check_out > requested.check_in`. Adjacent check-out/check-in on the same date is allowed.
- **Cancellation:** Transitions `confirmed` → `cancelled` without deleting history and frees dates for rebooking.
- **Ownership:** Only a listing's host can edit/deactivate it; only a booking's guest can cancel it.
- **SQLite integrity:** `PRAGMA foreign_keys=ON` is enforced on every connection with check constraints on prices, dates, capacities, and statuses.

## Quality Checks & Tests

```bash
# Backend
cd backend
.venv/bin/pytest -q
.venv/bin/ruff check .
.venv/bin/ruff format --check .
.venv/bin/mypy app tests

# Frontend
cd frontend
npm run typecheck
npm run lint
npm run build
```

## Assumptions & Scope

- Authentication is mocked with an optional `X-User-Id` header resolved against seeded DB users.
- Payments, messaging, identity verification, and live maps are intentionally out of scope for the MVP.
- Check-in validation uses `DEFAULT_TIMEZONE` (`UTC` by default).
- Schema tables are initialized automatically on FastAPI startup via SQLAlchemy `Base.metadata.create_all`; `python -m app.db.seed` populates demo records idempotently.
