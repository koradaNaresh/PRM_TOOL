# PRM Backend

NestJS REST API foundation with authentication and role-based authorization for the PRM application roles.

## Current scope

- NestJS 12 / TypeScript 6 on Node.js 22.22.3 or newer.
- PostgreSQL 17 in Docker Compose, with a persistent local volume.
- Prisma 7 schema with the PostgreSQL driver adapter and migrations for users, partners, roles, permissions, refresh sessions, and password-reset tokens.
- Central environment validation, `/api/v1` route prefix, request DTO validation pipe, and configurable CORS.
- Swagger UI at `/api/docs` and a database-aware `GET /api/v1/health` endpoint.
- Email/password registration and sign-in, short-lived JWT access tokens, rotating HttpOnly refresh cookies, logout, password change/reset, failed-login lockout, and account activation.
- Role and permission guards using `ROLE_ADMIN`, `ROLE_SUPPLIER`, `ROLE_BUYER`, and `ROLE_ENGINEER`.
- Authenticated, per-user CRUD endpoints and typed PostgreSQL tables for parts, suppliers, inventory, and RFQs.

Business workflows and RAG interfaces are not implemented yet.

## Run with Docker

Requires Docker Desktop with Compose and a configured `.env` file. On Windows, enable Intel VT-x/Intel Virtualization Technology or AMD-V/SVM in UEFI/BIOS if Docker Desktop reports that virtualization is disabled, then restart Windows. If WSL is also missing, open PowerShell as Administrator and run `wsl --install`, restart, and start Docker Desktop. Check with your IT administrator before changing firmware on a managed device.

From the repository root, copy `backend\.env.example` to `backend\.env` if needed. Set distinct random values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (at least 32 characters each; neither may start with `replace-`), and configure `PRM_BOOTSTRAP_ADMIN_EMAIL` plus `PRM_BOOTSTRAP_ADMIN_PASSWORD` (12-72 UTF-8 bytes). The Compose migration job applies migrations and seeds roles, local demo accounts, and the configured bootstrap admin before starting the API. Demo accounts are seeded only when `NODE_ENV` is not `production`.

```powershell
docker compose -f backend\docker-compose.yml up --build
```

The Angular frontend starts at `http://localhost:4200`; sign in with the bootstrap admin credentials from `.env`. The frontend server proxies `/api` requests to the backend. Parts, suppliers, inventory, and RFQ rows are initialized from the app's starter fixtures into per-user PostgreSQL records on first access, then read and changed through authenticated APIs. Other feature areas still use the frontend mock-data adapter. The API is at `http://localhost:3000`; Swagger is at `http://localhost:3000/api/docs`; health is at `http://localhost:3000/api/v1/health`.

Stop with `docker compose -f backend\docker-compose.yml down`. To also delete the local database volume, explicitly run `docker compose -f backend\docker-compose.yml down --volumes`.

## Run locally

Requires Node.js 22.22.3+ and a PostgreSQL database. From this directory:

```powershell
npm ci
Copy-Item .env.example .env
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run start:dev
```

Set `DATABASE_URL` in `.env` to the local PostgreSQL connection string before applying migrations. In non-production mode, `npm run db:seed` also creates local development accounts as database records; the frontend sends sign-in credentials to the backend API for validation. For development schema changes in PowerShell, run `node .\node_modules\prisma\build\index.js migrate dev --name=your_migration_name`.

Set distinct random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values (at least 32 characters) before starting the API. `db:seed` creates the application roles and permissions. To create an active local administrator, configure both `PRM_BOOTSTRAP_ADMIN_EMAIL` and `PRM_BOOTSTRAP_ADMIN_PASSWORD` in `.env` before seeding; the password must be 12-72 UTF-8 bytes. Registration creates pending buyer accounts, which an administrator can activate with `PATCH /api/v1/auth/users/:userId/status`.

Password-recovery endpoints require all `SMTP_*` settings. The refresh token is kept in an HttpOnly cookie; clients should send credentials when refreshing or logging out.

## Authentication endpoints

- `POST /api/v1/auth/register` — create a pending buyer account.
- `POST /api/v1/auth/login` — authenticate with `{ "username": "<email>", "password": "..." }`; returns the access token and user profile.
- `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` — rotate or revoke the refresh session.
- `GET /api/v1/auth/me` — return the current user, roles, and permissions (Bearer access token required).
- `POST /api/v1/auth/change-password`, `POST /api/v1/auth/forgot-password`, and `POST /api/v1/auth/reset-password` — manage passwords.
- `PATCH /api/v1/auth/users/:userId/status` — administrator-only account activation/status change.

## Marketplace endpoints

The authenticated marketplace API supports `parts`, `suppliers`, `inventory`, and `rfqs` at `/api/v1/marketplace/:resource`: `GET` lists a user's rows; `POST` creates; `PATCH /:id` updates; and `DELETE /:id` removes. The UI sends its starter fixture to `POST /:resource/initialize` once per account so the first view has usable rows. Each record is stored in a typed PostgreSQL table and scoped to the signed-in user. Backend role checks restrict writes by resource; other application sections remain mock-backed.

## Checks

```powershell
npm test
npm run lint
npm run build
```

## Version selection

The initial scaffold pins NestJS 12.7.6, `@nestjs/config` 12.1.2, Swagger 12.2.0, Prisma 7.10.1, TypeScript 6.0.3, Node.js 22 in Docker, and PostgreSQL 17 in Docker Compose. The backend lockfile captures the resolved dependency tree. The API runtime image omits development tools; a separate one-shot Compose service applies migrations before starting the API.
