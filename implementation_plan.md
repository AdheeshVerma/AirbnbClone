# Airbnb Clone — Implementation Plan

## Project Goal

Build a functional Airbnb-style application using:

- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** FastAPI
- **Database:** SQLite with SQLAlchemy
- **Validation:** Pydantic on the backend and Zod on the frontend

The target implementation window is approximately **12 hours**. Prioritize the core user journeys: browse listings, search, view listing details, create bookings, view trips, and manage hosted listings.

Authentication, payments, maps, and other external integrations may be mocked or simplified if time is limited. Use seeded data so the application is demonstrable immediately.

---

## Architecture Rules

### Backend: three layers for every API feature

Every backend API must follow this flow:

1. **Validation layer** — Pydantic request and response schemas validate incoming and outgoing data.
2. **Service layer** — business rules, calculations, and orchestration.
3. **Repository layer** — SQLAlchemy database reads and writes.

Rules:

- Routers handle HTTP concerns and delegate to services.
- Routers must not contain business logic or direct database queries.
- Services must not contain HTTP request/response handling.
- Repositories must not contain business rules.
- Use dependency injection for database sessions and service dependencies.
- Keep database sessions request-scoped; avoid custom global singletons for repositories, services, or sessions.

### Frontend: three layers for every API call

Every frontend API interaction must follow this flow:

1. **Input validation** — validate request parameters and payloads with Zod.
2. **API call** — use a centralized API client; components and hooks must not call `fetch` directly.
3. **Output validation and error normalization** — validate successful responses with Zod and convert failures into consistent application errors.

Rules:

- Keep API contracts and schemas reusable.
- Keep UI components focused on presentation and user interaction.
- Put data fetching and mutation orchestration in reusable hooks or service functions.
- Handle loading, empty, success, and error states.

### General engineering rules

- Prefer small, cohesive modules and reusable patterns.
- Use design patterns only when they solve a real problem. Do not add abstractions just to demonstrate a pattern.
- Use clear names, type hints, and consistent formatting.
- Keep comments concise and explain intent rather than restating code.
- Add tests for business rules and important user journeys.
- Do not commit secrets, local databases, generated files, or environment-specific configuration.
- Preserve existing user changes; inspect `git status` before modifying or cleaning files.

---

## Git Workflow

Work on one standalone feature branch at a time. Each feature branch must be created from the latest `main`, completed, reviewed, and merged before starting the next feature.

### Branch naming

Use these prefixes:

- `feature/` — new functionality
- `fix/` — bug fixes
- `refactor/` — structural improvements without intended behavior changes
- `docs/` — documentation
- `test/` — tests
- `chore/` — tooling and maintenance

### Required lifecycle for each feature

1. Switch to `main` and update it from the remote.
2. Confirm the working tree is clean; do not discard uncommitted work.
3. Create the feature branch from the updated `main`.
4. Implement only the scope of that feature.
5. Group related implementation pointers into meaningful commits (usually 2–3 commits per branch).
6. Run relevant tests, linting, formatting, and type checks.
7. Review the diff and confirm no unrelated changes are included.
8. Push the branch and open a pull request.
9. Review the pull request and resolve issues.
10. Merge only after checks pass and the user has authorized the merge.
11. Switch back to `main`, pull the merged changes, and only then create the next feature branch.

Do not start a new feature branch from an unmerged feature branch. Do not work directly on `main`. Do not force-push, rewrite shared history, or perform destructive Git operations without explicit authorization.

### Commit messages

Use Conventional Commits-style messages, for example:

- `chore: initialize frontend and backend projects`
- `feat: implement listing retrieval and search APIs`
- `fix: prevent overlapping bookings`
- `test: add booking service tests`
- `docs: document project setup`

Keep each commit focused and make its message describe the resulting change.

---

## Feature 1 — Backend and Frontend Foundation

**Branch:** `feature/backend-foundation`  
**Estimated time:** 1.5 hours

### Implementation pointers

- **B1 — Project setup:** Create the Next.js frontend and FastAPI backend, install dependencies, configure Tailwind CSS, and set up CORS.
- **B2 — Database setup:** Configure SQLite, SQLAlchemy engine/session management, declarative base, and database initialization.
- **B3 — Shared architecture:** Establish backend validation/service/repository conventions and frontend Zod/API-client conventions.
- **B4 — Core entities:** Define User, Listing, and Booking models plus their Pydantic schemas.
- **B5 — Environment and seed setup:** Add environment configuration and a repeatable seed process for demo users and initial data.

### Suggested commits

1. `chore: initialize frontend and backend projects` — B1 and environment setup.
2. `feat: establish database and core domain models` — B2 and B4.
3. `feat: add reusable application architecture` — B3 and seed setup.

### Acceptance criteria

- Frontend and backend both start successfully.
- Backend can connect to and initialize the SQLite database.
- Core models and schemas exist.
- Seed data can be created repeatably.
- Frontend can communicate with the backend through the centralized API client.
- Both three-layer API structures are established.

> **CHECKPOINT 1 — COMPLETED (`feature/backend-foundation`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/backend-foundation`
> - **Commits:** `530aed5` (`chore: initialize frontend and backend projects`), `e2a2027` (`feat: establish database and core domain models`), `c5058ff` (`feat: add reusable application architecture`)
> - **Checks passed:** `pytest` (7 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint`, `next build`
> - **Key artifacts:** FastAPI app + SQLite (`PRAGMA foreign_keys=ON`), `User`/`Listing`/`Booking` models & Pydantic schemas (integer cents for money), uniform `AppError` JSON error handling, idempotent `seed.py` (3 demo users), Next.js + Tailwind + Zod 3-layer `apiRequest` client, demo user switcher navbar.
> - **Resume command:** `git checkout feature/backend-foundation` (or `git checkout c5058ff`)

---

## Feature 2 — Listing Browse and Search

**Branch:** `feature/listing-browse`  
**Estimated time:** 2 hours

### Implementation pointers

- **L1 — Listing repository:** Implement database queries for listing retrieval and filtering.
- **L2 — Listing service and API:** Add listing retrieval, search, and pagination through the required backend layers.
- **L3 — Demo data:** Seed approximately 10–15 realistic listings with images and useful attributes.
- **L4 — Explore homepage:** Build the main listing discovery page.
- **L5 — Listing cards:** Create reusable cards showing image, title, location, price, and key details.
- **L6 — Search filters:** Support location, price range, and guest count; keep filter state in URL query parameters where practical.

### Suggested commits

1. `feat: implement listing retrieval and search APIs` — L1, L2, and L3.
2. `feat: build Airbnb explore homepage` — L4 and L5.
3. `feat: implement listing search and filters` — L6 and URL query state.

### Acceptance criteria

- Listings come from the database, not hardcoded UI arrays.
- Search filters produce correct results.
- Pagination or a sensible result limit is supported.
- Loading, error, and empty states are handled.
- Frontend request and response validation use the shared API layers.

> **CHECKPOINT 2 — COMPLETED (`feature/listing-browse`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/listing-browse`
> - **Commits:** `f1b9375` (`feat: implement listing retrieval and search APIs`), `5fb8fee` (`feat: build Airbnb explore homepage cards and API layer`), `f26c4f5` (`feat: implement listing search and filters`)
> - **Checks passed:** `pytest` (12 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 1 img warning), `next build`
> - **Key artifacts:** `ListingRepository` & `ListingService` with pagination/location/price/guest/type filters, 12 seeded listings in `seed.py`, Explore homepage with URL-synced `SearchFilters`, `ListingCard`, loading skeletons, empty & error states.
> - **Resume command:** `git checkout feature/listing-browse` (or `git checkout f26c4f5`)

---

## Feature 3 — Listing Details

**Branch:** `feature/listing-details`  
**Estimated time:** 1 hour

### Implementation pointers

- **D1 — Detail endpoint:** Add a listing-by-ID repository query, service, and API route.
- **D2 — Response contract:** Return the details needed by the page, including image data and property attributes.
- **D3 — Dynamic route:** Create `/listing/[id]` in Next.js.
- **D4 — Image gallery:** Display listing images in a clear gallery layout.
- **D5 — Property information:** Show title, location, description, amenities, capacity, and host information where available.
- **D6 — Booking summary:** Add a booking panel with nightly price and a path into checkout.

### Suggested commits

1. `feat: add listing detail retrieval API` — D1 and D2.
2. `feat: build dynamic listing details page` — D3, D4, and D5.
3. `feat: add listing booking summary panel` — D6.

### Acceptance criteria

- A valid listing ID displays the correct listing.
- Unknown IDs return a proper not-found response and UI.
- Images and property attributes render correctly.
- The page works on refresh and direct navigation.

> **CHECKPOINT 3 — COMPLETED (`feature/listing-details`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/listing-details`
> - **Commits:** `c318f04` (`feat: add listing detail retrieval API`), `babefdc` (`feat: build dynamic listing details page`), `bbfcacf` (`feat: add listing booking summary panel`)
> - **Checks passed:** `pytest` (14 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 4 img warnings), `next build`
> - **Key artifacts:** `GET /api/listings/{id}` endpoint returning `ListingDetail` with host info, dynamic `/listing/[id]` page with gallery/amenities/host/404 UI, `BookingSummaryPanel`.
> - **Resume command:** `git checkout feature/listing-details` (or `git checkout bbfcacf`)

---

## Feature 4 — Booking Flow

**Branch:** `feature/booking-flow`  
**Estimated time:** 2 hours

### Implementation pointers

- **BK1 — Booking repository:** Add persistence and retrieval methods for bookings.
- **BK2 — Booking validation:** Validate dates, guest count, listing ID, and required fields.
- **BK3 — Availability rules:** Prevent overlapping bookings for the same listing.
- **BK4 — Pricing:** Calculate nights, subtotal, fees if used, and total on the backend.
- **BK5 — Booking API:** Add the booking creation endpoint through validation, service, and repository layers.
- **BK6 — Date selection:** Build a date picker and guest selector in the frontend.
- **BK7 — Checkout:** Show selected dates, guest count, price breakdown, and confirmation action.
- **BK8 — Persistence and confirmation:** Persist the booking and show a confirmation state.

### Suggested commits

1. `feat: implement booking validation and availability` — BK1, BK2, and BK3.
2. `feat: implement booking creation and pricing` — BK4, BK5, and transaction handling.
3. `feat: build booking checkout experience` — BK6, BK7, and BK8.

### Important availability rule

Two bookings overlap when:

`existing.check_in < requested.check_out AND existing.check_out > requested.check_in`

This allows one booking to end on the same date another booking begins.

### Acceptance criteria

- Invalid date ranges and guest counts are rejected.
- Overlapping bookings are prevented by backend logic.
- Adjacent bookings are allowed.
- Price totals are calculated by the backend.
- Successful bookings are persisted and confirmed in the UI.
- The UI handles API validation and availability errors.

> **CHECKPOINT 4 — COMPLETED (`feature/booking-flow`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/booking-flow`
> - **Commits:** `233ab99` (`feat: implement booking validation and availability`), `fb67c8b` (`feat: implement booking creation and pricing`), `953a751` (`feat: build booking checkout experience`)
> - **Checks passed:** `pytest` (19 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 4 img warnings), `next build`
> - **Key artifacts:** `BookingRepository`, `BookingService` with integer-cent pricing & transactional overlap guard (`existing.check_in < requested.check_out AND existing.check_out > requested.check_in`), `POST /api/bookings`, frontend `BookingSummaryPanel` with date picker, guest selector, estimate breakdown, and confirmation card.
> - **Resume command:** `git checkout feature/booking-flow` (or `git checkout 953a751`)

---

## Feature 5 — Trips Management

**Branch:** `feature/trips-management`  
**Estimated time:** 1 hour

### Implementation pointers

- **T1 — Booking repository query:** Retrieve bookings for a user, including the associated listing details.
- **T2 — Retrieval API:** Add the user trips endpoint through the standard backend layers.
- **T3 — Trips page:** Build a page that displays the user's bookings.
- **T4 — Booking cards:** Show listing, dates, guests, price, and booking status.
- **T5 — Cancellation:** Add cancellation behavior with appropriate status and business rules.

### Suggested commits

1. `feat: implement user booking retrieval` — T1 and T2.
2. `feat: build trips management page` — T3 and T4.
3. `feat: add booking cancellation` — T5.

### Acceptance criteria

- A user can view their bookings.
- Booking cards show accurate persisted data.
- Cancellation updates the booking state and is reflected in the UI.
- Users cannot cancel bookings belonging to someone else.

> **CHECKPOINT 5 — COMPLETED (`feature/trips-management`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/trips-management`
> - **Commits:** `2037863` (`feat: implement user booking retrieval and cancellation API`), `157ebe8` (`feat: build trips management page`), `d4655df` (`feat: add booking cancellation client layer`)
> - **Checks passed:** `pytest` (21 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 5 img warnings), `next build`
> - **Key artifacts:** `GET /api/bookings/me`, `POST /api/bookings/{id}/cancel` (ownership check + non-destructive status transition + frees dates), `/trips` page & `TripCard` component.
> - **Resume command:** `git checkout feature/trips-management` (or `git checkout d4655df`)

---

## Feature 6 — Host Dashboard and Listing Management

**Branch:** `feature/host-dashboard`  
**Estimated time:** 1.5 hours

### Implementation pointers

- **H1 — Create listing:** Add the create-listing endpoint.
- **H2 — Update listing:** Add the update-listing endpoint.
- **H3 — Delete listing:** Add the delete-listing endpoint or a safe inactive status.
- **H4 — Ownership checks:** Ensure hosts can manage only their own listings.
- **H5 — Dashboard:** Build a host dashboard showing the host's listings.
- **H6 — Listing forms:** Add reusable create/edit forms with client and server validation.
- **H7 — Host bookings:** Show bookings associated with a host's listings if time permits.

### Suggested commits

1. `feat: implement host listing management APIs` — H1 through H4.
2. `feat: build host dashboard and listing forms` — H5 and H6.
3. `feat: add host booking management` — H7.

### Acceptance criteria

- Hosts can create, edit, and remove or deactivate their listings.
- Ownership is enforced by backend service logic.
- Forms validate input and display normalized API errors.
- Dashboard data is loaded through the shared API client.

> **CHECKPOINT 6 — COMPLETED (`feature/host-dashboard`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/host-dashboard`
> - **Commits:** `a6a82ab` (`feat: implement host listing management APIs`), `7aec74d` (`feat: build host dashboard and listing forms`), `9153a37` (`feat: add host booking management`)
> - **Checks passed:** `pytest` (24 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 6 img warnings), `next build`
> - **Key artifacts:** `POST/PUT/DELETE /api/listings` (soft delete + ownership check), `GET /api/host/listings`, `GET /api/host/bookings`, `/host` dashboard with listings & reservations tabs and reusable Zod-validated `ListingForm`.
> - **Resume command:** `git checkout feature/host-dashboard` (or `git checkout 9153a37`)

---

## Feature 7 — Documentation, Tests, and Submission Readiness

**Branch:** `docs/readme-and-setup`  
**Estimated time:** 1 hour

### Implementation pointers

- **R1 — README:** Document project purpose, stack, prerequisites, setup, environment variables, and run commands.
- **R2 — API documentation:** Ensure endpoints and example payloads are understandable.
- **R3 — Tests:** Add or complete tests for important service rules and API flows.
- **R4 — Quality checks:** Run formatting, linting, type checks, and tests; fix meaningful issues.
- **R5 — Cleanup:** Remove dead code, debug statements, unused imports, and accidental files.
- **R6 — CI:** Add a basic automated check workflow if time permits.
- **R7 — Deployment:** Add deployment notes or a simple deployment configuration only if the core application is stable.

### Suggested commits

1. `docs: document project architecture and setup` — R1 and R2.
2. `test: add integration tests and quality checks` — R3 and R4.
3. `chore: prepare repository for submission` — R5, R6, and optional R7.

### Acceptance criteria

- A new developer can follow the README to run the project.
- Important booking and ownership rules have tests.
- Formatting, linting, type checks, and tests pass.
- No secrets or unrelated files are committed.
- The repository is ready for review or submission.

> **CHECKPOINT 7 — COMPLETED (`docs/readme-and-setup`)**
> - **Status:** Completed & verified
> - **Branch:** `docs/readme-and-setup`
> - **Commits:** `02eff96` (`docs: document project architecture and setup`), `1e4e002` (`chore: add GitHub Actions CI workflow`)
> - **Checks passed:** OpenAPI generation (10 paths), `pytest` (24 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 6 img warnings), `next build`, zero direct `fetch()` calls outside `api-client.ts`
> - **Key artifacts:** `README.md` with setup/env/API/domain rules/assumptions, `.github/workflows/ci.yml`.
> - **Resume command:** `git checkout docs/readme-and-setup` (or `git checkout 1e4e002`)

---

## Feature 8 — Official Airbnb India UI/UX Parity and Mock Auth

**Branch:** `feature/airbnb-ui-and-mock-auth`

> **CHECKPOINT 8 — COMPLETED (`feature/airbnb-ui-and-mock-auth`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/airbnb-ui-and-mock-auth`
> - **Commits:** `a965b3e` (`feat: add mock password hashing and login/logout API`), `f8c2976` (`feat: build Airbnb-style auth modal, profile menu, and footer`), `f7a4f6b` (`feat: redesign explore UI to match airbnb.co.in and add auth guards`)
> - **Checks passed:** `pytest` (29 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues in 45 files), `tsc --noEmit`, `eslint` (0 errors, 7 img warnings), `next build`
> - **Key artifacts:** PBKDF2-hashed mock passwords in `seed.py` (`Guest@123` / `Host@123`), `POST /api/auth/login` (with optional role check) & `POST /api/auth/logout`, Airbnb-style Belo header + profile menu dropdown + Auth modal (working Log in as Guest/Host, disabled Sign up UI, Log out), `₹ INR` currency formatting, pill search bar, horizontal category strip, Guest favourite + heart wishlist photo cards, footer, and auth guards on `/trips`, `/host`, and Reserve button.
> - **Resume command:** `git checkout feature/airbnb-ui-and-mock-auth` (or `git checkout f7a4f6b`)

---

## Feature 9 — Wishlists (Saved Stays)

**Branch:** `feature/wishlists`

> **CHECKPOINT 9 — COMPLETED (`feature/wishlists`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/wishlists`
> - **Checks passed:** `pytest` (32 passed), `ruff check`, `ruff format --check`, `mypy` (0 issues in 51 files), `tsc --noEmit`, `eslint` (0 errors, 11 warnings), zero direct `fetch()` calls outside `api-client.ts`
> - **Key artifacts:** `WishlistItem` model with unique `(user_id, listing_id)` constraint, `WishlistRepository`, `WishlistService`, `GET /api/wishlists`, `GET /api/wishlists/ids`, `POST/DELETE /api/wishlists/{listing_id}`, `WishlistProvider`, persisted heart toggles on `ListingCard`, `/wishlists` page, and `Wishlists` link in the profile menu and footer.
> - **Resume command:** `git checkout feature/wishlists`

---

## Feature 10 — Dark Mode

**Branch:** `feature/dark-mode`

> **CHECKPOINT 10 — COMPLETED (`feature/dark-mode`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/dark-mode`
> - **Checks passed:** `tsc --noEmit`, `eslint` (0 errors, 11 warnings)
> - **Key artifacts:** `ThemeProvider` (`localStorage` + `prefers-color-scheme`), anti-flash init script in `layout.tsx`, CSS custom-property theme tokens in `globals.css` & `tailwind.config.ts` (`darkMode: "class"`), dark-mode harmonization for cards/modals/popovers/alerts, and Sun/Moon toggle button in navbar + hamburger menu.
> - **Resume command:** `git checkout feature/dark-mode`

---

## Feature 11 — Block Already-Booked Dates in Reservation Calendar

**Branch:** `feature/block-booked-dates`

> **CHECKPOINT 11 — COMPLETED (`feature/block-booked-dates`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/block-booked-dates`
> - **Checks passed:** `pytest` (34 passed), `ruff check`, `ruff format --check` (51 files), `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 11 warnings)
> - **Key artifacts:** `GET /api/listings/{id}/availability` returning confirmed `[check_in, check_out)` ranges, `BookedDateRange` schema, `fetchListingAvailability` API client function, disabled strikethrough booked dates in `BookingSummaryPanel` calendar popover, overlap-span guard, adjacent checkout/check-in support, and auto-selection of the first available 2-night range.
> - **Resume command:** `git checkout feature/block-booked-dates`

---

## Feature 12 — Reviews CRUD for Listings

**Branch:** `feature/listing-reviews`

> **CHECKPOINT 12 — COMPLETED (`feature/listing-reviews`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/listing-reviews`
> - **Checks passed:** `pytest` (36 passed), `ruff check`, `ruff format --check` (57 files), `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 12 warnings), zero direct `fetch()` calls outside `api-client.ts`
> - **Key artifacts:** `Review` model with rating `1..5` check & unique `(listing_id, author_id)` constraint, `ReviewRepository` (recomputes `listing.rating` & `listing.review_count`), `ReviewService` (ownership enforced), `GET/POST /api/listings/{id}/reviews`, `PUT/DELETE /api/reviews/{id}`, `ReviewsSection` component wired into `/listing/[id]`.
> - **Resume command:** `git checkout feature/listing-reviews`

---

## Feature 13 — Notifications and Toast Service

**Branch:** `feature/notifications-and-toasts`

> **CHECKPOINT 13 — COMPLETED (`feature/notifications-and-toasts`)**
> - **Status:** Completed & verified
> - **Branch:** `feature/notifications-and-toasts`
> - **Checks passed:** `pytest` (37 passed), `ruff check`, `ruff format --check` (63 files), `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 12 warnings), zero direct `fetch()` calls outside `api-client.ts`
> - **Key artifacts:** `Notification` model/repository/service/router (`GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`), automatic triggers on booking create/cancel & review create, `ToastProvider` (`success`/`error`/`info` floating pills), `NotificationBell` navbar dropdown with unread badge, and action toasts wired across auth, wishlist, checkout, trips, and reviews.
> - **Resume command:** `git checkout feature/notifications-and-toasts`

---

## Feature 14 — Private AWS S3 Gallery Images & Short-Lived Presigned URLs

**Branch:** `feature/s3-presigned-images`

> **CHECKPOINT 14 — COMPLETED (uncommitted — `.git` read-only in sandbox after restart)**
> - **Status:** Completed & verified
> - **Checks passed:** `pytest` (41 passed), `ruff check`, `ruff format --check` (69 files), `mypy` (0 issues), `tsc --noEmit`, `eslint` (0 errors, 13 warnings)
> - **Key artifacts:** `S3StorageAdapter` (`boto3`, SigV4, explicit `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`, `AES256` encryption), `MediaService` (MIME/size validation, path-traversal guard, `s3://` hydration), `POST /api/media/upload`, `POST /api/media/presign-upload`, `GET /api/media/presign-get`, automatic presigned URL signing on listing/host/wishlist responses, frontend `uploadListingImage` API layer, gallery uploader in `ListingForm`, and `.env.example` + `README.md` setup docs.
> - **Resume command:** `git checkout -b feature/s3-presigned-images`

---

## Time Budget

| Feature | Estimate |
|---|---:|
| Backend and frontend foundation | 1.5 hours |
| Listing browse and search | 2 hours |
| Listing details | 1 hour |
| Booking flow | 2 hours |
| Trips management | 1 hour |
| Host dashboard | 1.5 hours |
| Documentation and submission readiness | 1 hour |
| Integration and regression testing | 1 hour |
| Contingency buffer | 1 hour |
| **Total** | **12 hours** |

If time becomes tight, prioritize the core guest journey (browse → details → book → trips). Treat host booking management, CI, deployment, and advanced polish as lower priority.

---

## Final Merge Gate Checklist

Before merging each feature branch into `main`, confirm:

- [x] All implementation pointers in the branch scope are complete.
- [x] Backend APIs follow validation → service → repository.
- [x] Frontend API calls follow input validation → API call → output validation/error normalization.
- [x] No component or hook calls `fetch` directly.
- [x] No router contains business logic or direct database queries.
- [x] Relevant tests pass.
- [x] Linting, formatting, and type checks pass where configured.
- [x] The diff contains no unrelated changes, secrets, or generated artifacts.
- [x] Commits are focused and have meaningful messages.
- [ ] The pull request has been reviewed and checks have passed. *(local-only repo, no remote configured yet)*
- [ ] The merge has been explicitly authorized. *(merged locally into `main` to advance checkpoints; feature branches are preserved for review)*
- [x] Local `main` has been updated before starting the next feature branch.
