# PRM · Part Relationship Manager

An Angular 21 standalone workspace for marketplace operations, supplier relationships, seller tools, CRM, and platform administration. This delivery provides a responsive, navigable product foundation with mock data and workflow demonstrations. Backend access is isolated behind API adapters for a future Spring Boot/OpenAPI integration.

## Run locally

- Install dependencies: `npm install --legacy-peer-deps` (ngx-echarts is pinned to its Angular 21 compatible major; the compatibility flag may be needed with this scaffold's npm dependency tree).
- Start development: `npm start`
- Production build: `npm run build`
- Unit tests (Jasmine/Karma): `npm test`
- Cypress E2E: start the app, then `npm run test:e2e`
- Lint / format: `npm run lint` / `npm run format`

The local demo sign-in email is prefilled at `/login`; enter any nonempty mock password to enter the workspace. It uses a mock JWT only. Do not enter real credentials. Registration, recovery, and RFQ are workflow prototypes and do not send external requests.

## Architecture

- `src/design-system`: master SCSS entry point with design tokens, theme variants, shared component rules, focus mixins, and RTL layout rules.
- `src/app/core`: API contracts, mock data adapter, interceptors, guards, error handling, models, and cross-cutting infrastructure.
- `src/app/shared`: reserved for reusable design-system components and widgets.
- `src/app/features`: lazy-loaded dashboard, auth, and reusable workspace feature pages. Route definitions are centralized in `src/app/app.routes.ts` and SSR render policy in `src/app/app.routes.server.ts`.
- `src/assets/mock-data`: JSON fixtures; `MockResourceApi` loads them with a 500 ms delay and persists local edits in browser storage.
- `cypress/e2e`: core user journey and mobile navigation smoke tests.

The workspace enables standalone routing and hydration infrastructure. Browser-dependent AG Grid and local mock data views are client-rendered; Angular server setup remains available for features made SSR-safe. `MockResourceApi` is the seam for replacing mock persistence with generated OpenAPI clients.

## Included capabilities

- Navigation for marketplace, RFQs, cart/checkout, orders, invoices, CRM, seller console, admin, messaging, usage, subscriptions, and analytics.
- Responsive shell with breadcrumb title, collapsible mobile drawer, notifications, theme toggle, and workspace profile actions.
- Centralized light/dark theme tokens and persistent user-controlled LTR/RTL direction, including mirrored mobile navigation.
- User-specific profile details (display name, email, organization, and role) with editable display name/organization saved to browser storage.
- Dashboard KPIs, pipeline, recent activity, quick links, and ECharts revenue trend.
- Reusable AG Grid workspace pages with sorting, filtering, pagination, multi-selection, inline editing, CSV and XLSX export, saved column order, mock create/update/delete, and 500 ms API latency.
- Reactive RFQ creation, demo login/registration/recovery, role guard, auth guard, mock token handling, HTTP interceptor, global error overlay, and JSON mock datasets.
- Angular Material/CDK, Bootstrap 5, AG Grid Community, ngx-echarts, RxJS, Jasmine/Karma, Cypress, ESLint, and Prettier dependencies.

## Important production notes

- Mock authentication and role checks are UX scaffolding only. Enforce all permissions and tenant boundaries in the future backend.
- Native AG Grid Excel export and enterprise row grouping require a commercial AG Grid Enterprise license. Current XLSX export uses an isolated Open XML adapter built on `fflate`; saved column state and CSV export work with Community.
- No payment, payout, KYC, email, supplier integration, or external data call is performed by this mock application.
- Review `npm audit` before deployment. Cloud-specific deployment configuration and real environment secrets are intentionally not provisioned.
