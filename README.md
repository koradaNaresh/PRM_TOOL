# PRM Tool

This repository contains the PRM frontend and a separately deployable backend:

- [`frontend/`](./frontend/README.md) — Angular 21 application with backend-authenticated development and Docker modes.
- [`backend/`](./backend/README.md) — NestJS API foundation, currently at Phase 1.

## Frontend

```powershell
cd frontend
npm install --legacy-peer-deps
npm start
```

Build and test from `frontend` with `npm run build` and `npm test`.

## Backend

See [`backend/README.md`](./backend/README.md) for setup and API details. Start and seed the NestJS/PostgreSQL backend before running the frontend; its non-production seed creates the five login personas shown in the UI. The API provides PostgreSQL-backed authentication plus typed parts, suppliers, inventory, and RFQ APIs; other business workflows are not implemented yet.

Authentication and the parts, suppliers, inventory, and RFQ workspace records use the backend and PostgreSQL. Other feature areas still use the mock-data adapter. Access tokens are persisted for the current session and refreshed through a rotating HttpOnly cookie. Frontend route guards are for UX; backend authorization and per-user record ownership are enforced server-side.

## Run the application with Docker

Docker Desktop must be running with Linux containers enabled. The screenshot shows hardware virtualization is disabled in firmware, so first enable Intel VT-x/Intel Virtualization Technology or AMD-V/SVM in UEFI/BIOS and restart Windows. If WSL is also missing, open PowerShell as Administrator and run `wsl --install`, then restart Windows and start Docker Desktop. On managed devices, ask your IT administrator before changing firmware settings.

After Docker Desktop is running, create `backend\.env` from `backend\.env.example` if it does not already exist. Set distinct random values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (at least 32 characters each; neither may start with `replace-`). Set `PRM_BOOTSTRAP_ADMIN_EMAIL` and `PRM_BOOTSTRAP_ADMIN_PASSWORD` (12-72 UTF-8 bytes) to provision the first active admin, then start the app from the repository root:

```powershell
docker compose -f backend\docker-compose.yml up --build
```

Open the frontend at `http://localhost:4200`, the API at `http://localhost:3000`, and Swagger at `http://localhost:3000/api/docs`. Sign in with the bootstrap admin credentials from `backend\.env`. The parts, suppliers, inventory, and RFQ collections are initialized into PostgreSQL the first time the signed-in user opens each workspace; later edits are stored per user. Other feature areas remain mock-backed. Stop the containers with `Ctrl+C`, or run `docker compose -f backend\docker-compose.yml down` from another terminal.
