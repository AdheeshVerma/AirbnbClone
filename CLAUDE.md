CLAUDE.md --- Airbnb Clone Engineering Rules
This file is the source of truth for AI coding agents working in this
repository. Read it before making changes and follow it for every
implementation.
1. Project objective
Build a small, maintainable Airbnb-style marketplace using:
- Frontend: Next.js, React, TypeScript
- Backend: FastAPI, Python
- Database: SQLite
- ORM: SQLAlchemy
- Backend validation: Pydantic
- Frontend validation: Zod
- Styling: Tailwind CSS
Prioritize a working end-to-end MVP: browse/search listings, view
listing details, create bookings with date-overlap protection, view
trips, and host listing CRUD. Use seeded data and mocked guest/host
identities where appropriate. Payments, messaging, identity
verification, and live maps are out of scope unless explicitly
requested.

Do not add infrastructure or features that are not needed for the
assignment.
2. Non-negotiable architecture
2.1 Backend: every API follows three layers
Every backend endpoint must use this flow:

Router/API -> Validation -> Service -> Repository -> Database

The router must not contain business logic or direct database queries.
1. Validation layer
   - Define request and response contracts with Pydantic schemas.
   - Validate path, query, body, and response data at the API
     boundary.
   - Keep validation rules reusable when the same rule applies in
     multiple use cases.
   - Use Pydantic validators for field-level and cross-field input
     rules.
   - Do not duplicate validation already guaranteed by database
     constraints; translate constraint failures into clear
     application errors where needed.
2. Service layer
   - Own business rules and use-case orchestration.
   - Coordinate multiple repositories when necessary.
   - Enforce ownership, booking availability, guest capacity, date
     rules, pricing, and state transitions.
   - Must not depend on FastAPI Request, Response, or HTTP status
     codes.
   - Raise domain/application exceptions, not framework-specific HTTP
     exceptions.
3. Repository layer
   - Own all SQLAlchemy queries and persistence operations.
   - Expose intention-revealing methods such as get_by_id,
     list_filtered, create, update, and delete.
   - Must not contain business rules or HTTP concerns.
   - Do not leak SQLAlchemy query construction into routers or
     services.
The router should be thin: parse dependencies, call the service, and map
application results/exceptions to HTTP responses. FastAPI/Pydantic
request validation may happen automatically at the boundary, but keep
schemas in the validation/schema module and do not bypass the
three-layer flow.
2.2 Frontend: every API operation follows three layers
Every frontend API operation must use this flow:

Input validation -> API client call -> Output validation / error normalization
1. Input validation
   - Validate parameters and payloads before sending a request.
   - Use reusable Zod schemas.
   - Infer TypeScript types from schemas where practical.
   - Reject invalid values early; do not silently coerce unexpected
     input unless the schema explicitly defines the coercion.
2. API call
   - Make HTTP requests only through the shared API client.
   - Components and hooks must not call fetch or Axios directly.
   - Centralize base URL, headers, serialization, timeout policy if
     used, and transport error handling.
   - Keep endpoint functions small and typed.
3. Output validation and error handling
   - Parse successful response bodies with the corresponding Zod
     response schema.
   - Treat malformed or unexpected server responses as API contract
     errors.
   - Normalize backend errors, network failures, and validation
     failures into one typed frontend error shape.
   - UI components should receive typed data or a typed error; they
     should not parse raw backend error payloads.
A component should call a domain API function or hook, never construct
endpoint URLs itself.
3. Recommended repository structure
Keep the structure consistent and avoid unnecessary files. A practical
starting point:
.
├── CLAUDE.md
├── README.md
├── frontend/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── listings/
│   │   │   ├── schemas.ts
│   │   │   ├── types.ts
│   │   │   ├── api.ts
│   │   │   └── hooks.ts
│   │   ├── bookings/
│   │   └── users/
│   ├── lib/
│   │   ├── api-client.ts
│   │   └── api-error.ts
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── errors.py
│   │   ├── db/
│   │   │   ├── session.py
│   │   │   └── base.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── repositories/
│   │   ├── services/
│   │   └── routers/
│   ├── tests/
│   └── requirements.txt
└── .github/
    └── workflows/
Feature-specific files should be added only when they contain meaningful
code. Do not create empty folders, empty abstractions, or
one-file-per-function structures.
4. Dependency direction
Keep dependencies flowing inward:
- Routers may depend on schemas, services, and dependency providers.
- Services may depend on repository interfaces/instances, domain
  models, and application exceptions.
- Repositories may depend on SQLAlchemy models and the database
  session.
- Schemas must not import routers, services, or repositories.
- Frontend UI may depend on feature hooks/API functions and shared UI
  components.
- Frontend API functions may depend on schemas and the shared API
  client.
- The shared API client must not depend on React components.
Avoid circular imports. Do not make backend modules import frontend code
or vice versa.
5. Reuse and design patterns
Use design patterns when they solve a real problem. Do not force
patterns into simple code just to demonstrate knowledge.
Dependency injection --- preferred
- Use FastAPI dependencies to provide a request-scoped SQLAlchemy
  session and repositories/services.
- Pass dependencies explicitly rather than importing global mutable
  instances.
- Keep construction/configuration in one composition or dependency
  module.
- In tests, override dependencies to provide test sessions or fakes.
Repository pattern --- required
- All database reads/writes go through repositories.
- Repositories should expose domain-relevant operations, not generic
  query-building APIs.
- Avoid a generic base repository unless it removes substantial,
  repeated code without hiding important behavior.
Service/use-case pattern --- required
- Each endpoint delegates business behavior to a service.
- Services own transactions when a use case spans multiple persistence
  operations.
- Keep services cohesive; avoid a giant AppService or
  ListingService that owns unrelated features.
Factory pattern --- use when justified
Use a factory when object creation has meaningful branching,
configuration, or multiple implementations (for example, creating a
payment provider in a future extension). Do not create factories for
simple constructors or a single fixed implementation.
Singleton pattern --- use sparingly
- Do not implement hand-written singletons for repositories, services,
  database sessions, or request data.
- Use one application-scoped configuration/settings object or shared
  immutable client only when appropriate.
- Database sessions must be request-scoped, never global singletons.
- Prefer FastAPI dependency injection and module-level construction of
  immutable configuration over a custom singleton class.
Strategy pattern --- optional
Use it only when there are multiple interchangeable algorithms (for
example, pricing policies). A single pricing formula should remain a
simple function/service method.
Adapter pattern --- optional
Use it when integrating an external provider or isolating a third-party
interface. Do not add adapters for internal functions that already have
a stable interface.
Frontend patterns
- Use feature/domain modules to group schemas, API functions, hooks,
  and types.
- Use custom hooks for reusable stateful behavior, not as wrappers
  around every line.
- Use composition for reusable UI.
- Use a shared API client and typed error model.
- Avoid global state libraries unless local state, URL state, and
  server data hooks are genuinely insufficient.
6. API contracts and errors
Backend
- Use consistent plural resource paths, such as /api/listings and
  /api/bookings.
- Use correct HTTP methods and status codes.
- Return explicit response schemas; do not return raw ORM objects.
- Use 404 for missing resources, 403 for forbidden actions, 409
  for state conflicts such as overlapping bookings, and 422 for
  invalid request data.
- Define a consistent error response format, for example:
{
  "error": {
    "code": "BOOKING_CONFLICT",
    "message": "The property is unavailable for these dates."
  }
}
- Never expose stack traces, SQL statements, secrets, or internal
  exception details to clients.
- Add pagination with bounded limit and a predictable response shape
  when listing data grows.
Frontend
- Define shared Zod schemas for API success and error payloads.
- The API client must check HTTP status before parsing the expected
  success schema.
- Parse error payloads defensively; the server may return non-JSON or
  an unexpected shape.
- Use a typed error class or discriminated union with fields such as
  code, message, status, and kind (http, network,
  contract).
- Display safe, actionable messages to users. Keep technical details
  in development logs only.
- Do not use any to bypass response typing. Use unknown at
  untrusted boundaries and validate it.
7. Domain rules that must be enforced
Listings
- Only the owning host may update or delete a listing.
- Validate required title, location, price, and guest capacity.
- Price must be positive; guest capacity must be a positive integer.
- Do not trust a host ID supplied by the browser. Derive the current
  mock user from the backend's approved mock identity mechanism.
Bookings
- Check-out must be later than check-in.
- Check-in must not be in the past, using the agreed application
  timezone/date policy.
- Guest count must be positive and no greater than listing capacity.
- Calculate nights and total price on the backend. Never trust a
  client-submitted total.
- A booking conflicts with an existing confirmed booking when:
  existing.check_in < requested.check_out AND existing.check_out > requested.check_in
- Adjacent stays are allowed: one guest may check out on the same date
  another guest checks in.
- Check for conflicts and create the booking within one transaction.
- Only confirmed bookings block availability in the MVP.
- Cancellation must follow an explicit status transition and must not
  physically delete booking history.
- Use integer minor currency units or Decimal for money; avoid
  binary floating-point totals.
8. Database and persistence
- Use SQLAlchemy models with explicit foreign keys and relationships.
- Enable SQLite foreign-key enforcement for every connection.
- Add useful indexes for foreign keys and frequently filtered columns.
- Use database constraints for uniqueness and basic invariants where
  appropriate.
- Keep schema changes reproducible through migrations if the project
  uses Alembic; otherwise document the MVP schema initialization
  clearly.
- Seed deterministic sample data through an idempotent seed script.
- Do not commit real user data, local database files containing
  personal data, or production secrets.
- Do not silently create a second database path in different modules;
  centralize database configuration.
9. Code quality and style
- Keep files small and cohesive, but do not split code into tiny files
  without a clear reason.
- Prefer descriptive names and straightforward control flow.
- Keep comments minimal. Comments should explain why only when the
  reason is not obvious; do not narrate what the code does.
- Add docstrings only for public or non-obvious interfaces,
  complicated business rules, and important architectural decisions.
- Avoid dead code, commented-out code, unused imports, unused
  variables, debug prints, and placeholder TODOs that are not
  actionable.
- Do not duplicate schemas, constants, validation rules, error
  mapping, or query logic.
- Avoid premature abstraction, speculative extensibility, and
  unnecessary design patterns.
- Avoid broad exception handling. Catch specific exceptions and
  preserve useful context.
- Do not swallow exceptions or return fake success responses.
- Use structured logging where useful; never log credentials, tokens,
  secrets, or sensitive personal data.
- Never use print() for production application logging.
- Keep secrets in environment variables; commit .env.example, never
  .env.
- Pin or constrain dependencies and remove unused packages.
- Do not add a dependency for functionality that can be implemented
  cleanly with the existing stack.
Python
- Use type hints for public functions, service methods, repository
  methods, and dependency providers.
- Follow PEP 8.
- Use ruff for linting/formatting and mypy or an agreed type
  checker where practical.
- Use pytest for tests.
- Do not use mutable default arguments.
- Prefer explicit SQLAlchemy session lifecycle management.
TypeScript / React
- Keep TypeScript strict mode enabled.
- Avoid any; use unknown and narrow/validate it.
- Use Zod for external input and response validation.
- Keep components focused and accessible.
- Use semantic HTML, labels for inputs, keyboard-operable controls,
  and meaningful alt text.
- Do not suppress TypeScript or ESLint errors without a documented,
  narrow reason.
- Use ESLint and Prettier consistently.
- Do not put business rules or raw HTTP calls inside presentation
  components.
10. Repository scanning, static analysis, and CI
Optimize for genuine code quality and maintainability, not for gaming
automated scanners or hiding findings.

Before considering a task complete:
1. Run the frontend linter.
2. Run frontend TypeScript type checking/build.
3. Run backend linting.
4. Run backend tests.
5. Run formatting checks.
6. Resolve new warnings and errors introduced by the change.
7. Check for secrets and accidentally committed generated files.
Recommended checks (adapt scripts to the actual package configuration):
Frontend
- ESLint
- Prettier check
- tsc --noEmit
- Next.js production build
- Unit tests for validation and API client behavior
Backend
- Ruff lint and format check
- Mypy if configured
- Pytest
- Tests for service rules and repository behavior
- FastAPI OpenAPI generation/startup check
Repository/security
- Add .gitignore entries for .env, .venv, __pycache__,
  .next, node_modules, coverage, build output, and local database
  files as appropriate.
- Add .env.example with placeholder values only.
- Keep dependency manifests and lockfiles committed.
- Use a clear README with setup, run, test, architecture, schema, API,
  and assumptions.
- Add a lightweight GitHub Actions workflow for lint, type checks,
  tests, and build when time permits.
- Use meaningful commit messages and keep commits focused.
- Do not add fake tests, meaningless comments, blanket lint
  suppressions, generated-code hacks, or duplicated code to influence
  scan scores.
- Do not claim a check passed unless it was actually run and passed.
- Do not introduce known vulnerable or abandoned dependencies
  knowingly.
11. Testing expectations
Test behavior at the layer where it belongs:
- Validation tests: invalid payloads, malformed dates, negative
  prices, invalid guest counts.
- Repository tests: persistence, filtering, relationships,
  uniqueness.
- Service tests: ownership, booking overlap, adjacent dates,
  pricing, cancellation rules.
- API tests: status codes, response schemas, error shape,
  dependency overrides.
- Frontend tests: input schema failures, successful response
  parsing, malformed response handling, network errors, and key user
  interactions.
Prioritize tests for booking overlap and ownership over superficial
snapshot tests.

Use a temporary test database. Tests must not depend on the developer's
local SQLite database or execution order.
12. AI agent workflow
Before editing:
1. Inspect the existing repository and follow its established
   conventions where they do not conflict with this document.
2. Identify the relevant frontend and backend modules.
3. Trace the current API flow and reuse existing schemas, services,
   repositories, and API client.
4. State a short implementation plan for changes spanning multiple
   files.
While editing:
1. Implement the smallest complete change.
2. Preserve the three backend layers and three frontend API layers.
3. Reuse existing code rather than creating parallel implementations.
4. Keep comments minimal.
5. Do not rewrite unrelated files or change public contracts without a
   reason.
6. Do not add dependencies or patterns without explaining their value.
After editing:
1. Run relevant tests, lint, type checks, and build checks that are
   available.
2. Fix regressions caused by the change.
3. Summarize files changed, behavior added, checks actually run, and
   any remaining limitations.
4. If a check could not be run, say why; never imply it passed.
If a requirement is ambiguous, choose the simplest implementation
consistent with the assignment and document the assumption. Ask before
making destructive changes or introducing a major architectural
dependency.
13. Definition of done for every API feature
A backend API feature is complete only when:
- [ ] Request and response schemas exist.
- [ ] Router delegates to a service.
- [ ] Service contains the business rules.
- [ ] Repository owns database access.
- [ ] Errors map to consistent HTTP responses.
- [ ] Ownership and data-integrity rules are enforced where relevant.
- [ ] Tests cover the important success and failure paths.
A frontend API feature is complete only when:
- [ ] Input is validated with Zod.
- [ ] The shared API client performs the HTTP request.
- [ ] Success output is validated with Zod.
- [ ] Errors are normalized into the shared error shape.
- [ ] The UI handles loading, success, empty, and error states.
- [ ] No component makes a raw HTTP request.
Golden rule: Prefer simple, explicit, testable code over clever
abstractions. Architecture must make changes safer and reuse real---not
merely increase the number of files.
14. Git workflow and production-style branching
Use a disciplined, branch-based workflow. Never do feature development directly on main.
Branch rules
- main is the stable, submission-ready branch. It must remain runnable.
- Create a short-lived branch for each feature, fix, refactor, or documentation task.
- Use these branch prefixes:
  - feature/<short-description> — new user-facing functionality.
  - fix/<short-description> — bug fixes.
  - refactor/<short-description> — internal restructuring without behavior changes.
  - docs/<short-description> — documentation-only changes.
  - test/<short-description> — test-only changes.
  - chore/<short-description> — tooling, dependencies, configuration, or maintenance.
- Use lowercase kebab-case names, for example feature/listing-search or fix/booking-date-overlap.
- Keep branches focused. Do not combine unrelated features in one branch.
Required workflow for every task
1. Inspect current state
   - Run git status and inspect the current branch before editing.
   - Check whether there are uncommitted user changes. Never discard, overwrite, or automatically stash user work.
   - Fetch or inspect the latest remote state when a remote is configured.
2. Start from an up-to-date base
   - Create the task branch from the latest main (or the repository's explicitly designated integration branch).
   - If already on a task branch, verify that it is the correct branch for the requested work before continuing.
   - Never create a branch from an unrelated or stale feature branch unless the task explicitly depends on that branch.
3. Implement incrementally
   - Make the smallest coherent change that completes the task.
   - Keep frontend, backend, tests, and documentation changes together when they belong to the same feature.
   - Do not mix unrelated cleanup into a feature branch.
4. Verify before committing
   - Run relevant tests, lint, type checks, and build checks.
   - Inspect git diff and git status.
   - Check for accidental secrets, local databases, generated files, and unrelated changes.
5. Commit with clear messages
   - Use imperative, descriptive commit subjects, preferably following Conventional Commits:
     - feat: add listing search filters
     - fix: reject overlapping bookings
     - refactor: isolate booking repository
     - test: cover adjacent booking dates
     - docs: document local setup
     - chore: configure lint workflow
   - Keep commits small and logically cohesive.
   - Do not amend, reset, rebase, force-push, or rewrite commits that may already be shared unless explicitly authorized.
6. Integrate through review
   - Push the task branch when a remote is configured and the user has authorized pushing.
   - Open or prepare a pull request targeting main; summarize intent, implementation, tests, screenshots for UI changes, and any known limitations.
   - Review the diff as if reviewing another engineer's work.
   - Merge only after checks pass and the user has authorized the merge. Do not merge automatically merely because implementation is complete.
7. Finish cleanly
   - Confirm the resulting branch and working-tree state.
   - Report the branch name, commit hash(es), checks run, and whether the work is committed, pushed, or merged.
   - Do not claim a push, PR, or merge occurred unless the corresponding Git operation succeeded.
Branch integration and conflict handling
- Prefer a normal merge or the repository's established merge strategy.
- Rebase only when the repository workflow calls for it and the branch is not shared; never force-push without explicit permission.
- If conflicts occur, inspect both sides and preserve intended behavior. Do not blindly choose ours or theirs.
- Run relevant tests after resolving conflicts.
- Do not merge a branch with failing checks or unresolved conflicts.
- Keep main deployable and avoid committing broken intermediate states to it.
Parallel AI agents
- Give each agent a separate task branch or isolated worktree when agents work concurrently.
- Assign clear file/module ownership to avoid simultaneous edits to the same files.
- Do not let multiple agents independently merge into main.
- Integrate agent branches through a reviewed integration branch or pull requests.
- Before integration, inspect overlapping changes and run the full relevant test suite.
- Never assume another agent's work is correct merely because it completed successfully.
Practical workflow for this assignment
For a small team or a single developer under a tight deadline, keep branching lightweight:
- main — stable working submission.
- feature/backend-foundation
- feature/listing-browse
- feature/booking-flow
- feature/host-dashboard
- fix/<specific-bug>
- docs/readme-and-setup
These are examples, not branches to create all at once. Create each branch when its work begins. Merge completed, tested work back into main in dependency order. If the project is a solo 12-hour build, do not create a branch for every tiny edit; use one focused branch per meaningful milestone.

Git safety rule: Never run destructive commands such as git reset --hard, git clean -fd, force-push, or branch deletion when there may be uncommitted or unmerged work. Inspect first and ask the user before any operation that could discard or rewrite their work.