# ARUN SIR GANGA GHAAT — Frontend Architecture

Multi-school management platform. One **Super Admin** runs a network of mini schools; each school has **School Admins**, **Teachers**, **Students** and view-only **Parents**. This document covers the ten deliverables the master prompt asks for before any code is written. The code in this repository implements Phases 1–5.

| Status | Phase |
|---|---|
| ✅ Done | 1. Vite + React + TypeScript setup |
| ✅ Done | 2. Design system and reusable UI components |
| ✅ Done | 3. Authentication and application layouts |
| ✅ Done | 4. Super Admin dashboard (plus a summary dashboard for the other four roles) |
| ✅ Done | 5. Mini School management (list, search, filter, sort, register, activate/suspend) |
| ⏳ Next | 6. Students & teachers · 7. Courses & LMS · 8. Activity & analytics · 9. Finance, notifications, reports · 10. Hardening & deployment |

---

## 1. Project architecture

```
 Browser
 ┌──────────────────────────────────────────────────────────────────┐
 │ React 19 (React Compiler) · React Router 8 (lazy routes)           │
 │                                                                    │
 │  Pages ──► feature hooks ──► TanStack Query ──► feature api/*.ts   │
 │    │            │                (server state,     │              │
 │    │            │                 cache, retries)   ▼              │
 │    │            └──► Zustand (auth session in memory, UI prefs)    │
 │    ▼                                         services/http/apiClient│
 │  components/ui (Radix + Tailwind tokens)      Axios + interceptors │
 └───────────────────────────────────────────────────────┬────────────┘
                                                         │ HTTPS, JSON
                                  Bearer access token ───┤ + HttpOnly refresh cookie
                                                         ▼  + X-XSRF-TOKEN
                                            Spring Boot REST API (/api/v1)
                                            Spring Security = final authority
```

Principles:

- **Feature-first.** Each feature owns its `api/`, `hooks/`, `components/`, `schemas/`, `types.ts` and `pages/`. Features import shared code from `components/`, `hooks/`, `services/`, `store/`, `utils/`, never from each other's internals. The one exception is query-key invalidation, for example schools invalidating dashboard analytics.
- **Server state ≠ client state.** Everything from the API lives in TanStack Query. Zustand holds only the in-memory auth session and UI preferences.
- **The backend is the authority.** Roles and permissions only hide UI. Every request is re-authorized by Spring Security.
- **No fake UI.** Modules not built yet render a "coming in Phase N" page with no action buttons. Every number shown comes from an API response.

## 2. Dependencies (installed, latest stable on 26 Nov 2026)

| Area | Package | Version |
|---|---|---|
| Core | react, react-dom | 19.3 |
| | typescript (strict) | 7.0 |
| | vite | 8.3 (Rolldown) |
| | @vitejs/plugin-react + @rolldown/plugin-babel + babel-plugin-react-compiler | 6.3 / 0.3 / 1.0 |
| Styling | tailwindcss + @tailwindcss/vite | 4.3 |
| | Radix UI primitives (dialog, alert-dialog, dropdown-menu, popover, select, tabs, tooltip, checkbox, avatar, label, slot) | latest 1.x/2.x |
| | class-variance-authority, clsx, tailwind-merge | 0.7 / 2.1 / 3.7 |
| | lucide-react | 1.81 |
| | @fontsource-variable/inter, plus-jakarta-sans | 5.3 |
| Routing | react-router | 8.5 |
| State | zustand | 5.1 |
| | @tanstack/react-query (+ devtools, dev only) | 5.108 |
| Forms | react-hook-form · zod · @hookform/resolvers | 7.92 · 4.6 · 7.0 |
| Tables | @tanstack/react-table | 9.3 |
| Charts | recharts | 3.11 |
| HTTP | axios | 1.21 |
| UX | cmdk (command palette), sonner (toasts), react-day-picker | 1.1 · 2.0 · 10.0 |
| Dates | date-fns | 4.4 |
| Dev only | msw (mock API), rollup-plugin-visualizer | 3.0 · 7.3 |

Added in later phases when first needed: `@tanstack/react-virtual` (Phase 6 student tables), a PDF viewer (`react-pdf`) and an HLS-capable video player (`hls.js` or `vidstack`) for Phase 7, Vitest + Testing Library + Playwright for Phase 10.

> shadcn/ui is a copy-in component collection, not a package. The components in `src/components/ui` follow the shadcn pattern (Radix + CVA + Tailwind tokens), are owned by this repo, and can be extended with the shadcn CLI later.

## 3. Folder structure

The repository has two parts: `frontend/` (this React app) and `backend/` (the Spring Boot API). Paths below are inside `frontend/`.

```
src/
  app/
    App.tsx              RouterProvider inside providers
    router.tsx           route tree generated from constants/navigation.ts
    providers/           AppProviders (Query, Theme, Tooltip, AuthBootstrap, Toaster), ThemeProvider
    layouts/             AppShell, Sidebar, UserMenu, CommandPalette, ModulePlannedPage
  components/
    ui/                  button, card, input, field, label, badge, skeleton, dialog/sheet,
                         alert-dialog, dropdown-menu, select, tabs, tooltip, popover,
                         checkbox, avatar, table, sonner
    common/              PageHeader, StatCard, EmptyState/ErrorState, ErrorBoundary,
                         Breadcrumbs, DateRangeFilter, ThemeToggle, BrandMark, loaders
    charts/              shared chart pieces (tooltip)
    tables/              DataTable (server-side), DataTablePagination
    forms/               (Phase 6+: file upload, multi-select, rich inputs)
  features/
    auth/                api, schemas, hooks (login/logout), guards, AuthBootstrap, pages
    dashboard/           analytics api, filters-in-URL hook, KPI grid, charts, timeline, pages
    schools/             api, zod schemas, hooks (list/create/optimistic status), table page, wizard
    students/ teachers/ courses/ attendance/ assignments/ examinations/
    activities/ finance/ notifications/ reports/ settings/      ← later phases
  hooks/                 useDebouncedValue, useHotkey, usePermission
  services/              http/apiClient (Axios + refresh), http/apiError, queryClient
  store/                 authStore (memory only), uiStore (persisted prefs)
  constants/             roles & permissions, navigation, env
  types/                 api (Page, ProblemDetail), auth
  utils/                 cn, format, dateRange
  styles/globals.css     design tokens (light/dark) + Tailwind theme
  mocks/                 MSW handlers + fixtures (development only, never bundled in prod)
```

## 4. Routing structure

The route tree is **generated from `constants/navigation.ts`**, so sidebar, command palette, breadcrumbs and routes can never drift apart.

```
/                       → redirect to the signed-in role's home
/login                  GuestOnly (signed-in users bounce to their dashboard)
/401  /403  *(404)
<RequireAuth>
  <AppShell>                               sidebar · top bar · breadcrumbs · Ctrl+K
    /super-admin        <RequireRole SUPER_ADMIN>
        (index)         Dashboard                         ✅ lazy chunk
        schools         Schools                           ✅ lazy chunk
        analytics, students, teachers, courses, media, activity,
        attendance, audit-log, finance, notifications, reports, settings   ⏳
    /school-admin       <RequireRole SCHOOL_ADMIN>   (index ✅ summary) + 10 module routes
    /teacher            <RequireRole TEACHER>        (index ✅ summary) + 8 module routes
    /student            <RequireRole STUDENT>        (index ✅ summary) + 7 module routes
    /parent             <RequireRole PARENT>         (index ✅ summary) + 5 module routes
```

- Every implemented page is a `lazy` route, so a student never downloads Super Admin code.
- `handle.crumb` on each route drives the breadcrumbs.
- `errorElement` catches render errors and stale-chunk failures after a deploy ("A new version is available → Reload").
- Each page's content also sits inside an `ErrorBoundary` keyed to the pathname, and each dashboard widget has its own boundary.

## 5. Authentication flow

```
Login form ──POST /auth/login──► Spring Boot
            ◄── 200 { accessToken, expiresIn, user }
                Set-Cookie: refresh_token=…; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth
   • accessToken → Zustand (memory only, never localStorage)
   • navigate to the page the user originally asked for, or the role home

Page reload ─► AuthBootstrap: POST /auth/refresh (cookie) ─► new access token, or anonymous
                Guards show "Restoring your session" while status = bootstrapping

API call ─► request interceptor adds  Authorization: Bearer <token>
        ◄── 401 ─► single-flight POST /auth/refresh (parallel 401s share one refresh)
                   ├─ ok   → retry the original request once
                   └─ fail → clearSession('expired') → login page shows "Session expired"

Proactive refresh: one minute before the JWT `exp` (decoded only for timing, never for authorization)
Logout: POST /auth/logout (server revokes the refresh token, clears the cookie) → clear store
        → queryClient.clear() → BroadcastChannel tells other tabs to log out too
```

Security notes:

- **Token storage.** The access token is held only in memory. An XSS payload can't steal a persisted token, and the refresh token is unreadable to JavaScript (HttpOnly).
- **CSRF.** The refresh cookie is `SameSite=Strict` and scoped to `/api/v1/auth`. Axios also sends Spring's `XSRF-TOKEN` cookie back as `X-XSRF-TOKEN` (`CookieCsrfTokenRepository.withHttpOnlyFalse()`). Enable CSRF checking on the cookie-authenticated `/auth/refresh` and `/auth/logout`. Bearer-only endpoints are not CSRF-exposed.
- **XSS-safe rendering.** All data is rendered through JSX escaping. `dangerouslySetInnerHTML` is not used anywhere. Add a CSP header at the CDN (`script-src 'self'`).
- **Errors.** Spring `ProblemDetail` (RFC 9457) responses are normalised into `ApiError` with `status`, `detail` and per-field `errors`. Field errors map straight back onto form fields.
- **Authorization.** The session's `permissions[]` only hides UI (`<Can>`, `usePermission`). Spring Security enforces every rule, including school scoping: a School Admin can only ever see their own `schoolId`.

## 6. Role-based navigation design

| Role | Home | Sections → items |
|---|---|---|
| Super Admin | `/super-admin` | Overview (Dashboard, Analytics) · Network (Schools, Students, Teachers) · Learning (Courses, Media library) · School management (Classes) · Monitoring (Activity, Attendance, Audit log) · Operations (Finance, Notifications, Reports, Settings) |
| School Admin | `/school-admin` | Overview · People (Students, Teachers, Classes & sections) · Academics (Attendance, Course access, Assignments, Examinations) · Insights (Analytics, Notifications, Reports) |
| Teacher | `/teacher` | Overview · Teaching (My classes, Students, Attendance, Course materials, Assignments, Examinations, Performance) · Inbox |
| Student | `/student` | Learn (Dashboard, My courses, Assignments, Examinations) · My record (Attendance, Progress, Results, Announcements) |
| Parent (view-only) | `/parent` | My child (Dashboard, Attendance, Progress, Results, Announcements) · Account |

Items can carry a `permission`, and are hidden when the session lacks it. The same filtered list feeds the sidebar (collapsible on desktop, a drawer on mobile/tablet), the Ctrl+K command palette, and the routes.

## 7. Reusable component architecture

Three layers:

1. **`components/ui` — primitives.** Radix-based, unstyled behaviour plus token-driven Tailwind classes, with variants via CVA. They never fetch data. `Field` wires label, control, hint and error together with `useId` and `aria-describedby` / `aria-invalid`.
2. **`components/common`, `tables`, `charts` — composites.** `StatCard`, `EmptyState`, `ErrorState`, `ErrorBoundary`, `DateRangeFilter`, `Breadcrumbs`, and `DataTable`, a TanStack Table v9 wrapper with server pagination, sorting, row selection, bulk actions, column visibility, plus loading, error and empty states. These take data and callbacks as props.
3. **`features/*/components` — feature widgets.** They connect a composite to a query hook, for example `KpiGrid`, `TrendChartCard`, `CreateSchoolDialog` or `StatusChangeDialog`.

Every data widget renders four states: **loading** (skeleton shaped like the content), **error** (message plus retry), **empty** (explanation), and **data**.

## 8. UI/UX design system

| Token | Light | Dark | Use |
|---|---|---|---|
| `--primary` | navy `oklch(0.30 0.085 262)` | `oklch(0.74 0.10 255)` | primary actions, chart series |
| `--gold` | `oklch(0.76 0.13 82)` | `oklch(0.79 0.13 84)` | accents only: active nav bar, icon chips, focus of attention |
| `--sidebar` | deep navy | deeper navy | sidebar, login brand panel |
| `--background / --card` | cool white / white | navy-black / raised navy | surfaces |
| `--success / --warning / --destructive` | reserved for status | | always paired with an icon and label |
| `--radius` | 0.75 rem (cards 1 rem) | | |
| Type | Plus Jakarta Sans (headings), Inter (UI, tabular numbers) | | |
| Shadow | `--shadow-card`, soft and two-layer | | |

- Tokens live in `styles/globals.css` and are exposed to Tailwind through `@theme inline`. Re-branding means editing one file.
- Dark mode is a separately chosen palette (not an inverted one), applied before first paint by an inline script, so there is no flash. Users choose Light, Dark or System.
- Motion is kept to colour and width transitions. `prefers-reduced-motion` turns it off.
- Charts show one measure per axis, with tabs to switch the metric (no dual axes). Text uses text tokens and the bars or lines carry the colour. Every chart has a hover tooltip.

## 9. Dashboard wireframes

**Super Admin** (implemented)

```
┌ Sidebar ┐┌───────────────────────────────────────────────────────────────┐
│ ARUN SIR ││ Super Admin › Dashboard          [Search… Ctrl K] ☀  (AK)    │
│ GANGA    │├───────────────────────────────────────────────────────────────┤
│ GHAAT    ││ Welcome back, Arun       [All schools ▾] [Last 30 days ▾] [↻] │
│          ││ ┌Schools──┐ ┌Students─┐ ┌Teachers─┐                          │
│ Overview ││ │ 46      │ │ 14,675  │ │ 665     │   9 KPI cards, each with  │
│ Network  ││ ├DAU──────┤ ├Attend.──┤ ├Complet.─┤   change vs the previous  │
│ Learning ││ ├Video h──┤ ├Assign.──┤ ├Exam avg─┤   period                  │
│ Monitor  ││ ┌Engagement trend [Users|Attend|Video|Subm]┐ ┌Recent activity┐│
│ Ops      ││ │  area chart, one metric at a time        │ │ timeline,     ││
│          ││ └──────────────────────────────────────────┘ │ refresh 60 s  ││
│ «Collapse││ ┌School-wise comparison [Attend|Exam|Completion]────────────┐ │
└──────────┘│ │  horizontal bars, top 10 schools                         │ │
            └───────────────────────────────────────────────────────────────┘
```

Filters (range preset, custom range, school) live in the URL, so any filtered view can be bookmarked or shared.

**School Admin / Teacher / Student / Parent** (summary implemented; full layouts in later phases)

```
School Admin: KPI row (students, teachers, attendance today, fees) → attendance trend
              by class → pending approvals → recent notices
Teacher:      today's classes timeline → attendance quick-mark → submissions to grade → class performance
Student:      continue-learning card (last video) → course progress rings → due assignments
              → upcoming exams → attendance %
Parent:       child switcher → attendance calendar → progress & latest results → announcements
```

## 10. API integration architecture

`services/http/apiClient.ts` holds one Axios instance with `baseURL=/api/v1`, `withCredentials`, the XSRF config, a bearer-token request interceptor, and a 401 → refresh → retry response interceptor. Every error becomes an `ApiError`. Each feature has a thin `api/*.ts` (typed request and response, no React), and `hooks/*.ts` wrap it in TanStack Query with key factories.

**Query conventions**

- Keys come from factories: `schoolKeys.list(query)` and `analyticsKeys.overview(filters)`. Every server-side input (page, size, sort, q, status, range, school) is part of the key.
- `placeholderData: keepPreviousData` keeps the old page visible while the next one loads.
- An `AbortSignal` is passed to every request, so changing filters cancels requests that are still in flight.
- Mutations invalidate by prefix. Status changes are optimistic: the cache is updated in `onMutate`, a snapshot is restored on error, and the cache is invalidated when the request settles.
- Retries: no retry on 4xx, up to 2 retries on network or 5xx errors.

**Contract the Spring Boot backend should implement** (the dev mocks in `src/mocks/handlers.ts` follow it exactly)

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }` | `AuthSession` + refresh cookie |
| POST | `/auth/refresh` | refresh cookie | `AuthSession` (rotate the cookie) |
| POST | `/auth/logout` | refresh cookie | 204 |
| GET | `/auth/me` | — | `AuthUser { id, fullName, email, role, schoolId, schoolName, avatarUrl, permissions[] }` |
| GET | `/analytics/platform/overview` | `from, to, schoolId?` | `{ totalSchools, activeSchools, inactiveSchools, totalStudents, totalTeachers, dailyActiveUsers, attendanceRate, courseCompletionRate, videoWatchHours, assignmentCompletionRate, avgExamScore }`, each `{ value, previous }` |
| GET | `/analytics/platform/trends` | `from, to, schoolId?` | `{ points: [{ date, activeUsers, attendanceRate, videoWatchHours, assignmentsSubmitted }] }` |
| GET | `/analytics/platform/school-comparison` | `from, to, limit` | `{ schools: [{ schoolId, schoolName, students, attendanceRate, avgExamScore, courseCompletionRate }] }` |
| GET | `/activity` | `limit, schoolId?` | `{ items: [{ id, actorName, actorRole, action, target, schoolName, occurredAt }] }` |
| GET | `/schools/options` | — | `[{ id, name }]` |
| GET | `/schools` | `page, size, sort=field,dir, q?, status?` | Spring `Page<School>` |
| POST | `/schools` | school + admin fields | `School` (201); 422 with `errors: { field: [msg] }` |
| PATCH | `/schools/status` | `{ ids[], status, reason? }` | 204 (write the audit log server-side) |
| GET | `/schools/{schoolId}/classes` | — | `SchoolClass[]`, scoped to the caller's school unless Super Admin |
| POST | `/schools/{schoolId}/classes` | `{ name, section }` | `SchoolClass` (201); 422 for a duplicate class/section |
| GET | `/dashboard/summary` | — | `{ title, subtitle, cards: [{ key, label, value, previous, format }] }`, scoped to the caller |
| GET | `/students/me/activity` | — | `StudentActivitySummary` for the authenticated student |
| PUT | `/students/me/courses/{courseId}/lessons/{lessonId}/progress` | `{ completed?, watchedSeconds? }` | Updated `StudentActivitySummary`; `watchedSeconds` is cumulative for that lesson |
| POST | `/chat` (public, rate-limited) | `{ messages: [{ role: 'user' \| 'assistant', text }] }` | Ganga Guide reply streamed as `text/plain`; 503 when no Claude API key is configured |

This contract is implemented by the Spring Boot service in [`backend/`](../backend/README.md).

Errors use `application/problem+json` (`ProblemDetail`) with an optional `errors` map for validation. Dates are ISO-8601 strings, and percentages are numbers from 0 to 100.

**Student activity (Phase 7 starter).** The learning room shows account-backed course progress, completed lessons, watch time, a seven-day activity chart, a streak and recent activity for authenticated students. The current dev mock fixture is explicitly marked as sample data. The backend must derive the student from the bearer token (never accept a client-supplied student ID), verify course enrollment and lesson ownership, and treat cumulative `watchedSeconds` updates idempotently. The UI can mark a lesson complete now; accurate watch-time updates require connected video playback.

**Media (Phase 7).** The frontend never sees storage credentials. Uploads use `POST /media/upload-url`, which returns a pre-signed PUT URL (Cloudflare R2 or S3) that the browser uploads to directly with progress. The backend then confirms. Playback uses `GET /media/{id}/play`, which returns a short-lived signed URL or HLS manifest. PDFs are served the same way and shown in an in-app viewer.

**Public course preview (prototype).** `/courses/{courseId}` shows the sample course outline and `/courses/{courseId}/learn` provides the demo learning room. The catalog is static, and demo enrollment is saved only in the current browser's local storage; it is not a payment, account enrollment, or access-control mechanism. Production purchases require server-verified payment and enrollment endpoints. Connect lesson playback through the signed media flow above; no course videos are currently configured.

## 11. Development workflow and next steps

| Phase | Scope |
|---|---|
| 6 | Students and teachers: virtualised server tables (TanStack Virtual), CSV import, profile pages, class and section assignment |
| 7 | Courses and LMS: course, chapter and lesson builder, drag-to-reorder, direct-to-storage uploads, assign to schools, publish states; student player with progress tracking; PDF viewer; assignments and online exams |
| 8 | Activity and analytics: full analytics page, attendance heatmaps, audit-log viewer, teacher and student activity monitors |
| 9 | Finance (fees, collections), notifications and announcements (targeting by school, class or role), reports with export, platform settings |
| 10 | Tests (Vitest, Testing Library, Playwright), CSP and security headers, bundle budget in CI (`npm run analyze`), error reporting, deployment (static build on Cloudflare Pages or Nginx; `/api` proxied to the Spring Boot droplet) |
