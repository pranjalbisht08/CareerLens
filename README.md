# CareerLens

CareerLens is an AI-powered career intelligence platform. This repository contains a React/Vite frontend and a Django REST Framework API.

## Phase 1 status

The foundation includes authentication-ready API configuration, versioned routing, a health endpoint, a responsive frontend shell, and health integration. Resume processing, matching, and analytics are intentionally planned for later phases; there are no fabricated scores or AI results.

## Project layout

```text
frontend/                 React + Vite application
backend/                  Django REST API
  config/                 Settings and root URL configuration
  apps/accounts/          Account domain
  apps/resumes/           Resume domain
  apps/jobs/              Job description domain
  apps/matching/          Explainable matching domain
  apps/analytics/         Dashboard domain
  ai_engine/              Isolated extraction and matching logic
```

## Backend setup

Requires Python 3.11+ (Python 3.14 is also supported by the selected dependencies).

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item ..\.env.example .env
python manage.py migrate
python manage.py test
python manage.py runserver
```

SQLite is used by default for local development. To use PostgreSQL, set `DB_ENGINE=postgres` and configure `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` in `.env`.

Health endpoint: `GET http://localhost:8000/api/v1/health/`.
Authentication endpoints: `POST /api/v1/auth/register/`, `POST /api/v1/auth/login/`, `POST /api/v1/auth/logout/`, `GET /api/v1/auth/me/`, and `POST /api/v1/auth/token/refresh/`. Login accepts email and password. Logout requires the active access token and its refresh token; refresh tokens are rotated and blacklisted on logout.

## Frontend setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend defaults to `http://127.0.0.1:8000/api/v1`. Local CORS allows Vite on both `localhost:5173` and `127.0.0.1:5173`. Change `VITE_API_BASE_URL` and `DJANGO_CORS_ALLOWED_ORIGINS` if the apps use different origins.

## Security notes

- Never commit `.env` files or production credentials.
- Authentication uses Django password hashing and SimpleJWT. The frontend keeps short-lived access and refresh tokens in per-tab `sessionStorage`; protect the app against XSS and consider an HttpOnly cookie flow before handling higher-risk production data.
- Resume upload validation, ownership enforcement, private storage, and upload limits must be implemented before accepting resume files.
- Use HTTPS, a strong secret key, restricted allowed hosts/CORS, and private object storage in production.
