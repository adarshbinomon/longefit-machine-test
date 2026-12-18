# Longefit · Fitness Session Management

[![Longefit CI](https://github.com/adarshbinomon/longefit-machine-test/actions/workflows/ci.yml/badge.svg)](https://github.com/adarshbinomon/longefit-machine-test/actions/workflows/ci.yml)

A responsive dashboard for fitness administrators to schedule training, assign clients and trainers, and track session status. Search by title or participant, filter by status, and edit or cancel a session without leaving the dashboard.

[Quick start](#quick-start) · [Screenshots](#screenshots) · [Architecture](#architecture) · [Database](#database) · [REST API](#rest-api) · [Testing and CI](#testing-and-ci) · [Deployment](#deployment) · [Rollback](#rollback)

## Screenshots

These screenshots use fictional clients, trainers and mobile numbers. A fresh installation starts with an empty schedule.

### Session dashboard

![Dashboard showing eight training sessions, four upcoming and two completed, with search, status filters and row actions](docs/screenshots/dashboard.png)

### Session forms

| Create a session | Edit a session |
| --- | --- |
| ![Create session dialog with Pilates fundamentals, a client, a trainer and a start time selected](docs/screenshots/create-session.png) | ![Edit session dialog with the existing Functional strength schedule and participant details](docs/screenshots/edit-session.png) |

### Mobile view

On smaller screens, each session has its own card with a status selector and View, Edit and Delete actions.

<img src="docs/screenshots/mobile.png" width="390" alt="Mobile dashboard with summary cards, search, filters and session actions" />

## Quick start

Use Git and Docker Desktop or Docker Engine with Compose v2. The containers include Node.js and PostgreSQL. Run commands from the repository root unless indicated otherwise.

```sh
git clone https://github.com/adarshbinomon/longefit-machine-test.git
cd longefit-machine-test
cp .env.example .env
```

On Windows, use `Copy-Item .env.example .env` in PowerShell. **Set `POSTGRES_PASSWORD` in the root `.env` before the first launch.** Use a random URL-safe value such as the output of `openssl rand -hex 32`. Keep this file private. If you already have a configured `.env`, keep it.

```sh
docker compose up --build
```

Wait for the services to become healthy. Open [the dashboard](http://localhost:3001) and check [API health](http://localhost:5001/health). For background startup, use `docker compose up --build -d --wait`.

| Service | Host address | Container port | Readiness check |
| --- | --- | --- | --- |
| Frontend | http://localhost:3001 | 3000 | HTTP GET `/` |
| Backend | http://localhost:5001 | 5000 | `GET /health` runs `SELECT 1` |
| PostgreSQL 17 | Compose network only | 5432 | `pg_isready` |

**First session.** A fresh database starts empty. Choose **Create session**, then create a client and trainer using the buttons beside the dropdowns. Each person is saved immediately, even if you later cancel the session form. Enter a title, future start time and duration, then save. The total and upcoming counts should increase. Change the status to **Completed** to verify the dashboard updates.

### Docker operations

```sh
docker compose ps
docker compose logs --tail 100 backend
docker compose down
docker compose up -d --wait
```

The named `pgdata` volume survives container replacement and `docker compose down`. **Adding `-v` deletes the database volume.** Docker uses a separate database from a locally installed PostgreSQL server.

- Change `FRONTEND_PORT` or `BACKEND_PORT` in the root `.env` if the defaults are occupied. Rebuild the frontend after changing the API port. Next.js embeds `NEXT_PUBLIC_API_URL` at build time.
- If startup fails, check `docker compose logs db backend`. PostgreSQL applies its initial password only when creating the volume. Changing the environment file alone will not rotate an existing database password.
- The [backend image](backend/Dockerfile) includes compiled JavaScript, production dependencies and migrations. The [frontend image](frontend/Dockerfile) uses Next.js standalone output, static files and public assets. Both run as the non-root `node` user.

## Architecture

```mermaid
flowchart LR
  UI["Browser"] -->|Page and assets| Web["Next.js App Router"]
  UI -->|JSON requests| API["Express REST API"]
  API --> Validation["Zod validation"]
  Validation --> Controllers --> Services --> Repositories
  Repositories -->|Parameterized SQL via pg.Pool| DB[("PostgreSQL 17")]
  DB --> Volume[("pgdata")]
```

- [Frontend](frontend/src) uses TypeScript, React, Tailwind CSS and shadcn/ui. React Hook Form and Zod handle input. The browser calls the API directly, so the API URL must be reachable from the browser.
- [Backend](backend/src) separates HTTP handlers, business rules and database access. Express middleware handles validation, errors, CORS, security headers and request logging.
- [Compose](docker-compose.yml) waits for PostgreSQL, runs pending migrations, starts Express, then starts Next.js after the API becomes healthy. A migration failure prevents the API from starting.

## Local development

Use Node.js 24, npm and a running PostgreSQL instance. Create a database named `longefit` owned by your development role. Docker's database port is private, so these instructions assume a separate local database.

**Backend** — in the first terminal, run the following from the project root.

```sh
cd backend
npm ci
cp .env.example .env
```

Set `DATABASE_URL` to your PostgreSQL connection string, including the database name. URL-encode special characters in credentials. The defaults are `PORT=5000` and `FRONTEND_URL=http://localhost:3000`.

```sh
npm run migrate:up
npm run dev
```

**Frontend** — open a second terminal at the project root.

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The default API base is `http://localhost:5000/api`. To override it, copy [frontend/.env.example](frontend/.env.example) to `frontend/.env.local` and set `NEXT_PUBLIC_API_URL`. Never put secrets in public frontend variables.

## Database

| Table | Columns | Integrity rules |
| --- | --- | --- |
| `clients` | `id`, `name`, `mobileNumber`, `createdAt` | Nonblank name up to 100 characters, unique 10-digit mobile number |
| `trainers` | `id`, `name`, `mobileNumber`, `createdAt` | Same rules, with a separate mobile number constraint |
| `sessions` | `id`, `title`, `clientId`, `trainerId`, `startsAt`, `durationMinutes`, `status`, `createdAt`, `updatedAt` | Nonblank title up to 200 characters, positive integer duration, valid status and existing participants |

Each client and trainer can have many sessions. Foreign keys prevent deleting referenced people. Sessions are indexed by start time and both foreign keys. PostgreSQL stores timestamps as `timestamptz` and a trigger maintains `updatedAt`. The dashboard displays local time. Quote camelCase identifiers in SQL, for example `SELECT "startsAt" FROM sessions`.

[Versioned SQL migrations](backend/migrations) are tracked in `pgmigrations`. From `backend/`, use `npm run migrate:create -- change-name` to create a migration and `npm run migrate:up` to apply pending changes. Review both directions before deployment.

## REST API

The paths below are relative to the backend origin. Use `Content-Type: application/json` for request bodies.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/health` | 200 connected or 503 unavailable |
| GET | `/api/clients` | 200 client list |
| POST | `/api/clients` | 201 created client |
| GET | `/api/trainers` | 200 trainer list |
| POST | `/api/trainers` | 201 created trainer |
| GET | `/api/sessions` | 200 sessions, pagination and dashboard summary |
| POST | `/api/sessions` | 201 created session |
| GET | `/api/sessions/:id` | 200 session details with names and mobile numbers |
| PUT | `/api/sessions/:id` | 200 full replacement of editable fields |
| PATCH | `/api/sessions/:id/status` | 200 updated session |
| DELETE | `/api/sessions/:id` | 204 with no response body |

**Create a client or trainer** with a name and mobile number. The API normalizes spaces, parentheses, hyphens and an optional `+91` prefix.

```json
{ "name": "Alex", "mobileNumber": "1000000001" }
```

**Create or edit a session** using the IDs returned by the people endpoints. Supply a timestamp with a UTC offset or `Z`. Creation defaults to `Scheduled` when status is omitted. PUT requires all six fields.

```json
{
  "title": "Strength training",
  "clientId": 1,
  "trainerId": 1,
  "startsAt": "2030-01-15T09:00:00+05:30",
  "durationMinutes": 60,
  "status": "Scheduled"
}
```

**Update status** with `{"status":"Completed"}`. Allowed values are `Scheduled`, `In Progress`, `Completed` and `Cancelled`.

**List sessions** with `GET /api/sessions?page=1&limit=10&search=strength&status=Scheduled`. Pages start at 1. The default limit is 10 and the maximum is 100. Results sort by start time, then ID, both ascending. Search matches session titles, client names and trainer names.

The response contains `sessions`, `pagination` (page, limit, total, totalPages) and `summary` (total, upcoming, completed). Pagination counts filtered records. The summary covers the entire dataset, including cancelled sessions in the total. Upcoming means a future start time with status `Scheduled`.

**Errors** use `error.message` and optional `error.details` with field-specific messages. Invalid input or missing participant references return 400, missing sessions return 404, and duplicate mobile numbers return 409.

## Testing and CI

Run these commands in each application directory with dependencies installed and the backend environment configured.

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

[Backend tests](backend/tests) use Vitest and Supertest with mocked database queries. [Frontend tests](frontend/src/tests) use Vitest, jsdom and React Testing Library to cover dashboard interactions, forms and session actions.

The [GitHub Actions workflow](.github/workflows/ci.yml) runs on pushes, pull requests and manual dispatch. Parallel jobs install locked dependencies, lint, type-check, test and build both apps. After both pass, a separate job builds the Docker images, starts an isolated Compose stack and verifies the dashboard, PostgreSQL health and session listing. It removes the temporary containers and volume afterward. Image publishing and production deployment are manual.

## Deployment

The supplied Compose configuration binds to loopback for local review. **The application has no sign-in or authorization layer.** Keep it on a trusted network and use synthetic data. Before external use, protect both services with authenticated access and HTTPS, configure the public API build argument and the backend's allowed frontend origin, and keep PostgreSQL private.

For a single Docker host, use a dedicated checkout with a protected root `.env`. For a first installation, follow Quick start. For an update, pause writes and record the current commit and configuration. The following example uses a POSIX shell and a clean checkout.

```sh
set -eu
umask 077
previous=$(git rev-parse HEAD)
backup="../longefit-$previous-$(date +%Y%m%d%H%M%S).dump"
docker compose exec -T db pg_dump -U longefit -d longefit -Fc > "$backup"
docker compose exec -T db pg_restore --list < "$backup" > /dev/null
echo "Previous revision $previous, backup $backup"
git fetch origin
git switch --detach "${RELEASE_SHA:?Set RELEASE_SHA to the verified commit}"
docker compose up --build -d --wait
docker compose ps
curl -fsS http://localhost:5001/health
curl -fsS http://localhost:5001/api/sessions
```

Set `RELEASE_SHA` to the commit that passed CI before running the commands. Adjust ports if customized. Keep the backup and previous revision outside the checkout. Verify the dashboard, counts and a session detail before resuming writes.

## Rollback

1. Pause writes, capture logs and back up the current state. Compare the applied migrations with the previous release.
2. **Compatible schema:** Restore the previous configuration, switch to the recorded commit and rebuild using the commands below. Keep the same Compose project name and volume.
3. **Incompatible schema:** Review the down migrations from the newer checkout before switching versions. For a tested, reversible change, run `docker compose run --rm --no-deps backend npm run migrate:down` once per migration to reverse, newest first, with the application stopped and the database running. Some down migrations drop data. If reversal risks data loss, restore the backup into a separate database instead.
4. Verify health, session counts and participant relationships before reopening access. Reconcile any writes made since the backup.

```sh
git switch --detach "$previous"
docker compose up --build -d --wait
docker compose ps
curl -fsS http://localhost:5001/health
```

For a recovery rehearsal, restore into a fresh database name on the same database server. Leave the original database intact.

```sh
docker compose exec -T db createdb -U longefit longefit_recovery
docker compose exec -T db pg_restore -U longefit -d longefit_recovery --exit-on-error < "$backup"
docker compose exec -T db psql -U longefit -d longefit_recovery -c 'SELECT count(*) FROM sessions'
```

Before switching traffic, point the previous release's backend `DATABASE_URL` in the deployment configuration at the verified recovery database. The supplied Compose file sets that URL directly, so use a Compose override for this change. Keep the override in place for subsequent restarts.
