# PRM · Part Relationship Manager

An Angular 21 standalone workspace for marketplace operations, supplier relationships, seller tools, CRM, and platform administration. The frontend uses backend authentication; parts, suppliers, inventory, and RFQs are also connected to the NestJS/PostgreSQL backend.

## Run locally

- Install dependencies: `npm install --legacy-peer-deps` (ngx-echarts is pinned to its Angular 21 compatible major; the compatibility flag may be needed with this scaffold's npm dependency tree).
- Start development: `npm start` (requires the backend API at `http://localhost:3000`; `/api` requests are proxied to it).
- Production build: `npm run build`
- Playwright browser tests (starts the Angular app automatically): `npm test`
- Playwright UI mode: `npm run test:e2e:ui`
- Playwright headed mode: `npm run test:e2e:headed`
- Lint / format: `npm run lint` / `npm run format`

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project**, import `koradaNaresh/PRM_TOOL`, and leave the root directory as `./`.
3. Vercel uses the included `vercel.json` to install dependencies, run the production build, publish `dist/prm/browser`, and route direct links (such as `/login`) to the Angular app.
4. Choose **Deploy**. The frontend uses backend authentication by default. Deploy the NestJS API separately and configure the deployment to forward same-origin `/api` requests to that API before using sign-in.

The Vercel deployment serves the browser app only; it does not deploy the backend or proxy API requests. Sign-in will fail until a backend is deployed and `/api` is routed to it. The client does not authenticate against demo account data or expose demo credentials.

For local development, start the backend and run its development seeder if you need local test accounts. These are database records: the backend validates credentials, stores password hashes, and returns the authenticated user profile. The login page accepts credentials without embedding or displaying seeded account data. Production accounts must be provisioned with production credentials. Registration uses the backend; password recovery requires SMTP configuration.

| Role | Demo access |
| --- | --- |
| Platform administrator | All workspace areas, administration, seller, buyer, and engineer tools |
| Supplier | Seller console, inventory, fulfillment, RFQs, orders, subscriptions, usage, and payouts |
| Buyer (`B2B`) | Marketplace, cart/checkout, RFQs, orders, invoices, and buyer billing |
| B2C buyer | Marketplace, cart/checkout, RFQs, orders, invoices, and buyer billing |
| Engineer (`B2C`) | Parts, relationships, policies, AI assistant, marketplace search, and RFQs |

## Architecture

- `src/design-system`: master SCSS entry point with design tokens, theme variants, shared component rules, focus mixins, and RTL layout rules.
- `src/app/core`: API contracts, mock data adapter, interceptors, guards, error handling, models, and cross-cutting infrastructure.
- `src/app/core/auth`: replaceable `AuthProvider` contract, `MockAuthProvider`, `ApiAuthProvider`, local mock fixtures, and persisted session state. Normal builds select the API provider; the Angular dev server and SSR server proxy `/api` requests to NestJS.
- `src/app/shared`: reserved for reusable design-system components and widgets.
- `src/app/features`: lazy-loaded dashboard, auth, profile, onboarding, marketplace, commerce, CRM/workspace, and reusable feature pages.
- `src/app/features/marketplace`: storefront home, search, part detail, supplier, BOM explorer, and compare screens derived from the PRM UI walkthrough.
- `src/app/features/commerce`: RFQ, quotes, cart, checkout, order lifecycle, invoice, dispute, subscription, usage, and split-payout screens. Route definitions are centralized in `src/app/app.routes.ts` and SSR render policy in `src/app/app.routes.server.ts`.
- `src/assets/mock-data`: JSON fixtures; `MockResourceApi` loads them with a 500 ms delay and persists local edits in browser storage for mock mode. Backend mode initializes the parts, suppliers, inventory, and RFQ fixture rows into per-user PostgreSQL tables, then uses authenticated CRUD APIs.
- `tests`: Playwright browser coverage for authentication, role navigation, workspace flows, and responsive behavior.

The workspace enables standalone routing and hydration infrastructure. Browser-dependent AG Grid and local mock data views are client-rendered; Angular server setup proxies authenticated API calls to the backend in Docker mode.

## Included capabilities

- Navigation for onboarding/KYC, marketplace, RFQs, cart/checkout, orders, invoices, CRM, seller console, admin, messaging, usage, subscriptions, disputes, payouts, and analytics.
- Walkthrough pages 6–30 are implemented for business verification, supplier profiles, storefront discovery/search/detail, BOM/compare, RFQ/quotes, cart/checkout, subscriptions, usage, split payouts, order lifecycle, invoice, and disputes.
- Responsive shell with breadcrumb title, collapsible mobile drawer, notifications, theme toggle, and workspace profile actions.
- Centralized appearance presets on `/profile`: Light, Dark, and Midnight themes; Trade Orange, Enterprise Blue, AI Violet, and Graphite accents; Inter, Segoe UI, Arial, and Tahoma fonts; Small, Standard, or Large text size; Comfortable or Compact density; CRM, Marketplace, or Minimal templates; and persistent LTR/RTL direction.
- User-specific profile details (display name, email, organization, and role) with editable display name/organization and appearance choices saved in browser storage.
- Four deck-aligned access roles: `ROLE_ADMIN`, `ROLE_SUPPLIER`, `ROLE_BUYER`, and `ROLE_ENGINEER`. B2B and B2C are buyer persona segments on the profile, not separate authorization roles. Route guards and menu visibility enforce role access in the demo.
- Dashboard KPIs, pipeline, recent activity, quick links, and ECharts revenue trend.
- Reusable AG Grid workspace pages with sorting, filtering, pagination, multi-selection, inline editing, CSV and XLSX export, saved column order, mock create/update/delete, and 500 ms API latency.
- Reusable `DataGridComponent` for shared table behavior: grouped headers, dynamic visibility, frozen columns, CSV/XLSX/PDF downloads, pagination, row selection, saved column state, and a selected-row master/detail panel. Apply it to feature routes with row data, grouped column definitions, and a stable grid key.
- Reactive RFQ creation, API-backed login and registration, role guard, refreshable auth guard, HTTP interceptor, global error overlay, and JSON mock datasets.
- Angular Material/CDK, Bootstrap 5, AG Grid Community, ngx-echarts, RxJS, Playwright, ESLint, and Prettier dependencies.

## Important production notes

- The default login calls the backend API; the backend validates credentials and returns the user profile. Mock authentication and client-side role checks are not security boundaries. Server-side authorization is enforced for supported marketplace resources; other mock-backed workflows are not production security boundaries.
- Native AG Grid row grouping, pivot mode, and Enterprise master/detail require a commercial AG Grid Enterprise license. The shared component shows clearly marked Enterprise gates by default. Licensed deployments can provide registered Enterprise modules through `extraModules` and set `enterpriseFeatures`; do not enable that flag without the corresponding license/modules. The current master/detail panel, pinned columns, sorting, filtering, CSV, custom XLSX (`fflate`), and PDF (`jsPDF`) work with Community.
- No payment, payout, KYC, email, supplier integration, or external data call is performed by this mock application.
- Review `npm audit` before deployment. Real environment secrets and production backend services are not provisioned.
