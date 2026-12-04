# ARUN SIR GANGA GHAAT

Multi-school management and learning platform: one Super Admin runs a network of mini schools,
each with School Admins, Teachers, Students and view-only Parents, plus the public website and its
Ganga Guide assistant.

| Folder | What it is | Stack |
|---|---|---|
| [`frontend/`](frontend/README.md) | Website and dashboards | React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query |
| [`backend/`](backend/README.md) | REST API (`/api/v1`) | Java 25, Spring Boot 4.2, PostgreSQL, Flyway, Claude API |
| [`docs/`](docs/ARCHITECTURE.md) | Architecture and the API contract both sides follow | |

## Run both locally

Terminal 1, the API on `http://localhost:8080` (needs JDK 25; uses a local H2 database and demo data):

```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Terminal 2, the website on `http://localhost:5173` (Vite proxies `/api` to the backend):

```powershell
cd frontend
npm install
npm run dev
```

Set `VITE_ENABLE_MOCKS=false` in `frontend/.env.local` to use the real API. With `true`, the
frontend runs on its own with browser mocks and the backend is not needed.

Demo accounts, password `Password@123`: `superadmin@asgg.in`, `schooladmin@asgg.in`,
`teacher@asgg.in`, `student@asgg.in`, `parent@asgg.in`.

For the assistant, put `ANTHROPIC_API_KEY` in `backend/.env` (see `backend/.env.example`).
