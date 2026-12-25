# PRM · Part Relationship Manager

An Angular 21 standalone workspace for marketplace operations, supplier relationships, seller tools, CRM, and platform administration. This delivery provides a responsive, navigable product foundation with mock data and workflow demonstrations. Backend access is isolated behind API adapters for a future Spring Boot/OpenAPI integration.

## Run locally

- Install dependencies: `npm install --legacy-peer-deps` (ngx-echarts is pinned to its Angular 21 compatible major; the compatibility flag may be needed with this scaffold's npm dependency tree).
- Start development: `npm start`
- Production build: `npm run build`
- Unit tests (Jasmine/Karma): `npm test`
- Cypress E2E: start the app, then `npm run test:e2e`
- Lint / format: `npm run lint` / `npm run format`

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project**, import `koradaNaresh/PRM_TOOL`, and leave the root directory as `./`.
3. Vercel uses the included `vercel.json` to install dependencies, run the production build, publish `dist/prm/browser`, and route direct links (such as `/login`) to the Angular app.
4. Choose **Deploy**. No environment variables are required for this mock-data demo.

The deployment serves the browser app; it does not deploy a backend. Authentication and data remain demo-only and browser-based. Do not use the published demo credentials or mock authorization for real users or production data.

The `/login` page exposes four **demo-only** accounts. Click an account card to fill its username and password, then sign in:

| Persona | Username | Password |
| --- | --- | --- |
| Platform administrator | `admin@prm.demo` | `PRMAdmin!2026` |
| Supplier | `supplier@prm.demo` | `PRMSupplier!2026` |
| B2B OEM buyer | `buyer@prm.demo` | `PRMBuyer!2026` |
| Design engineer / B2C maker | `engineer@prm.demo` | `PRMEngineer!2026` |

These accounts and mock JWTs are hard-coded for local demonstrations only. **Never reuse these passwords or deploy them as production credentials.** Registration, password reset, and RFQ are UI-only/mock workflows.

| Role | Demo access |
| --- | --- |
| Platform administrator | All workspace areas, administration, seller, buyer, and engineer tools |
| Supplier | Seller console, inventory, fulfillment, RFQs, orders, subscriptions, usage, and payouts |
| Buyer (`B2B`) | Marketplace, cart/checkout, RFQs, orders, invoices, and buyer billing |
| Engineer (`B2C`) | Parts, relationships, policies, AI assistant, marketplace search, and RFQs |

## Architecture

- `src/design-system`: master SCSS entry point with design tokens, theme variants, shared component rules, focus mixins, and RTL layout rules.
- `src/app/core`: API contracts, mock data adapter, interceptors, guards, error handling, models, and cross-cutting infrastructure.
- `src/app/core/auth`: replaceable `AuthProvider` contract, `MockAuthProvider`, `ApiAuthProvider`, and session state. Switch the `AUTH_PROVIDER` binding in `app.config.ts` to `ApiAuthProvider` for the Spring Boot endpoint at `/api/v1/auth/login`.
- `src/app/shared`: reserved for reusable design-system components and widgets.
- `src/app/features`: lazy-loaded dashboard, auth, profile, onboarding, marketplace, commerce, CRM/workspace, and reusable feature pages.
- `src/app/features/marketplace`: storefront home, search, part detail, supplier, BOM explorer, and compare screens derived from the PRM UI walkthrough.
- `src/app/features/commerce`: RFQ, quotes, cart, checkout, order lifecycle, invoice, dispute, subscription, usage, and split-payout screens. Route definitions are centralized in `src/app/app.routes.ts` and SSR render policy in `src/app/app.routes.server.ts`.
- `src/assets/mock-data`: JSON fixtures; `MockResourceApi` loads them with a 500 ms delay and persists local edits in browser storage.
- `cypress/e2e`: core user journey and mobile navigation smoke tests.

The workspace enables standalone routing and hydration infrastructure. Browser-dependent AG Grid and local mock data views are client-rendered; Angular server setup remains available for features made SSR-safe. `MockResourceApi` is the seam for replacing mock persistence with generated OpenAPI clients.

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
- Reactive RFQ creation, demo login/registration/recovery, role guard, auth guard, mock token handling, HTTP interceptor, global error overlay, and JSON mock datasets.
- Angular Material/CDK, Bootstrap 5, AG Grid Community, ngx-echarts, RxJS, Jasmine/Karma, Cypress, ESLint, and Prettier dependencies.

## Important production notes

- Mock authentication, local-storage JWTs, demo passwords, and client-side role checks are UX scaffolding only. Replace the provider and enforce all permissions and tenant boundaries in the future backend; do not treat these demo credentials as secrets or production auth.
- Native AG Grid row grouping, pivot mode, and Enterprise master/detail require a commercial AG Grid Enterprise license. The shared component shows clearly marked Enterprise gates by default. Licensed deployments can provide registered Enterprise modules through `extraModules` and set `enterpriseFeatures`; do not enable that flag without the corresponding license/modules. The current master/detail panel, pinned columns, sorting, filtering, CSV, custom XLSX (`fflate`), and PDF (`jsPDF`) work with Community.
- No payment, payout, KYC, email, supplier integration, or external data call is performed by this mock application.
- Review `npm audit` before deployment. Real environment secrets and production backend services are not provisioned.
