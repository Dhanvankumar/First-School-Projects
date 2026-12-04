# ASGG API (Spring Boot backend)

REST API for the Arun Sir Ganga Ghaat platform. It implements the contract in
[docs/ARCHITECTURE.md §10](../docs/ARCHITECTURE.md) that the React app (and its MSW mocks) already use,
plus the Ganga Guide assistant endpoint.

| Area | Choice |
|---|---|
| Runtime | Java 25 (LTS), virtual threads on |
| Framework | Spring Boot 4.2 (Spring Framework 7, Spring Security 7, Jackson 3) |
| Data | PostgreSQL in production, H2 (PostgreSQL mode) for zero-install local dev; Flyway migrations; Hibernate 7 with `ddl-auto=validate` |
| Auth | HS256 JWT access tokens (15 min, memory only in the browser) + rotating opaque refresh tokens in an HttpOnly `SameSite=Strict` cookie, stored as SHA-256 hashes, with reuse detection |
| CSRF | `XSRF-TOKEN` cookie / `X-XSRF-TOKEN` header, enforced on the cookie-authenticated `/auth/refresh` and `/auth/logout` |
| Errors | RFC 9457 `application/problem+json`; validation is 422 with `errors: { field: [messages] }` |
| Rate limits | Bucket4j per client IP on login, refresh and chat |
| Assistant | Claude (`claude-opus-5-5`) via the official Anthropic Java SDK, streamed as plain text |
| Docs | OpenAPI + Swagger UI at `/swagger-ui.html` (dev profile only) |

## Run locally

Needs **JDK 25** (for example [Temurin 25](https://adoptium.net/)). Nothing else: the dev profile uses
a file-based H2 database in `backend/data/` and seeds demo data.

```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"     # Windows
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev           # macOS / Linux
```

The API listens on `http://localhost:8080`. The Vite dev server already proxies `/api` there.
To use the real API instead of the browser mocks, set `VITE_ENABLE_MOCKS=false` in
`frontend/.env.local` and restart `npm run dev` in `frontend/`.

Demo accounts (dev profile only), all with password `Password@123`:
`superadmin@asgg.in`, `schooladmin@asgg.in`, `teacher@asgg.in`, `student@asgg.in`, `parent@asgg.in`.

To reset the dev database, stop the server and delete `backend/data/`.

### Assistant (Ganga Guide)

Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without a key, `POST /api/v1/chat`
answers 503 and the website's chat widget falls back to its built-in keyword replies.
The system prompt lives in `src/main/resources/prompts/ganga-guide-system.md`.

The endpoint is public, so it is rate-limited (20 requests per minute per IP) and keeps only the last
20 messages of up to 1,000 characters each. Set a monthly spend limit in the Anthropic Console as well.

## Tests

```powershell
.\mvnw.cmd test
```

`ApiIntegrationTest` boots the full app against in-memory H2 and covers login, cookies, CSRF,
refresh rotation and reuse detection, logout, permissions and school scoping, form validation,
idempotent lesson progress, dashboards, analytics and the assistant's no-key behaviour.

## Production

```bash
cd backend
docker compose up --build          # PostgreSQL 18 + the API
```

Or run the jar with `SPRING_PROFILES_ACTIVE=prod` and these environment variables:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | yes | PostgreSQL connection (JDBC URL) |
| `JWT_SECRET` | yes | Base64 key of at least 32 bytes: `openssl rand -base64 48`. The app refuses to start without it outside dev/test |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | first run | Creates the first Super Admin when none exists (password of 12+ characters). Remove the password afterwards |
| `ANTHROPIC_API_KEY` | for the assistant | Claude API key |
| `CORS_ALLOWED_ORIGINS` | only cross-origin | Needed only if the frontend is not served from the same origin as `/api` |

Serve `frontend/dist/` and proxy `/api` to this service from the same origin (Nginx or
Cloudflare), so cookies stay first-party. `server.forward-headers-strategy=native` makes the API
trust `X-Forwarded-*`, so only expose it behind your proxy. Health probes:
`/actuator/health/liveness` and `/actuator/health/readiness`.

Rate-limit buckets are in memory. If you run more than one instance, move them to Redis
(`bucket4j-redis`).

## What is real and what is not yet

- **Real data:** schools, school admins, classes, users, enrollments, lesson progress, watch time,
  streaks, daily active users, course completion, and the activity log.
- **Not built yet (reported as 0):** attendance rate, assignment completion and exam scores. Their
  modules (Phases 6–9) need their own tables; the response shape already matches the frontend.
- **School admin onboarding:** registering a school creates its admin account without a password.
  An invite/set-password flow (email) is the next piece to add before school admins can sign in.
- **Enrollment:** there is no purchase/enroll endpoint yet; enrollments come from the seed data or
  the database. Public course pages still use the frontend's local demo enrollment.

## Layout

```
src/main/java/com/asgg/api/
  auth/          login, refresh, logout, me
  security/      JWT, refresh tokens, Spring Security config, rate limiting
  school/        schools list/create/status
  schoolclass/   classes per school
  learning/      student activity and lesson progress
  analytics/     platform analytics, dashboards, activity feed
  activity/      audit log and daily-active marks
  chat/          Ganga Guide assistant
  bootstrap/     first Super Admin, dev demo data
src/main/resources/db/migration/   Flyway SQL (V2 seeds the course catalog from the frontend)
```

`V2__course_catalog.sql` was generated from `frontend/src/features/courses/data/courseCatalog.ts`. If you
change the catalog, add a new migration with the same lesson ids (`<course>-m<module>-l<lesson>`).
