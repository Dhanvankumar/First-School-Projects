# ARUN SIR GANGA GHAAT — Web (React)

Frontend for the multi-school management platform: one Super Admin manages many mini schools, their admins, teachers, students and parents.

**Stack:** React 19 with the React Compiler · TypeScript 7 (strict) · Vite 8 · Tailwind CSS 4 · Radix UI (shadcn-style components) · React Router 8 · TanStack Query 5 · TanStack Table 9 · Zustand 5 · React Hook Form + Zod 4 · Recharts 3 · Axios.

Architecture, routing, auth flow, design tokens and the API contract are in **[docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)**.

## Run it

```bash
npm install
cp .env.example .env.local     # VITE_ENABLE_MOCKS=true runs without a backend
npm run dev                    # http://localhost:5173
```

With mocks on, sign in with any of these accounts, password `Password@123`:

| Email | Role |
|---|---|
| superadmin@asgg.in | Super Admin |
| schooladmin@asgg.in | School Admin |
| teacher@asgg.in | Teacher |
| student@asgg.in | Student |
| parent@asgg.in | Parent |

To use the real Spring Boot API in [`../backend`](../backend/README.md), start it, then set `VITE_ENABLE_MOCKS=false` and point `VITE_DEV_PROXY_TARGET` at it (default `http://localhost:8080`). Vite proxies `/api` there, so cookies stay same-origin.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run typecheck` | Strict TypeScript check |
| `npm run build` | Type-check, then production build in `dist/` |
| `npm run analyze` | Production build plus `dist/stats.html` bundle treemap |
| `npm run preview` | Serve the production build locally |

## What's built (Phases 1–5)

- Design system: navy, white and gold tokens; light, dark and system themes; responsive layout from mobile to desktop.
- Auth: login, in-memory access token, HttpOnly refresh cookie, silent refresh, session-expiry handling, logout across tabs, and 401, 403 and 404 pages.
- Role-based layouts for 5 roles: collapsible sidebar, mobile drawer, breadcrumbs, Ctrl+K command palette.
- Super Admin dashboard: 9 KPIs with change vs the previous period, engagement trend, school comparison, live activity timeline, and filters for date range, custom range and school (kept in the URL).
- Schools: server-paginated table with search, status filter, sorting, column visibility, row selection, bulk activate/suspend (optimistic), and a 3-step registration wizard with Zod validation and server field errors.
- Summary dashboards for School Admin, Teacher, Student and Parent.
- Every other module in the navigation is routed and permission-aware. It shows a "coming in Phase N" page until it's built; nothing pretends to work.

## Production notes

- Mock code (`src/mocks`, MSW) is excluded from production builds automatically.
- Serve `dist/` as a SPA (fallback to `index.html`), with long-cache headers on `/assets/*`.
- Spring Boot must: set the refresh cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`; enable `CookieCsrfTokenRepository`; return `ProblemDetail` errors; enforce every role, permission and school scope server-side.
