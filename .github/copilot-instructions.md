# PRM workspace instructions

- Use Angular 21 standalone components, lazy routes, signals for local UI state, and strict TypeScript in `frontend`.
- Keep frontend domain/API contracts in `frontend/src/app/core`; place UI and workflows under `frontend/src/app/features/<domain>`; keep shared components framework-agnostic where practical.
- Treat `MockResourceApi` as the mock-data adapter boundary. Preserve `Observable<GenericResponse<T>>` contracts and the simulated 500 ms latency. Production auth, authorization, payments, and tenant boundaries must be enforced server-side.
- Use Angular's modern template control flow (`@if`, `@for`), reactive forms for workflows, and route guards for protected areas.
- AG Grid Community is the baseline. Do not rely on Enterprise-only grouping/export functionality without a license; XLSX is provided through the separate `xlsx` adapter.
- Keep interactive layouts keyboard accessible and responsive. Verify frontend changes from `frontend` with `npm run build` and `npm test` when possible.
- Keep backend APIs and domain logic in `backend/src`; use NestJS modules, DTO validation, Prisma data access, and server-side authorization. Follow the backend project README for phase scope.
- Do not commit credentials, private customer data, or production secrets. Mock JWTs and browser storage are demo-only.
