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
JWT token endpoints: `POST /api/v1/auth/token/` and `POST /api/v1/auth/token/refresh/` (Django's default username-based account is used until the account feature is implemented).

## Frontend setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend defaults to `http://localhost:8000/api/v1`. Change `VITE_API_BASE_URL` if the API is hosted elsewhere.

## Security notes

- Never commit `.env` files or production credentials.
- JWT authentication is configured; account endpoints are added as a later feature.
- Resume upload validation, ownership enforcement, private storage, and upload limits must be implemented before accepting resume files.
- Use HTTPS, a strong secret key, restricted allowed hosts/CORS, and private object storage in production.
