# AptiIQ

AptiIQ is a full-stack aptitude learning platform for students, teachers, and administrators. Students work through structured lessons, take practice and classroom tests, and track their progress; teachers run classes, tests, and study materials; administrators manage users and curriculum content.

## Features

- **Structured learning** — subjects, chapters, and paged lessons with progress tracking.
- **Test engine** — timed practice tests, teacher-assigned tests, answer review, and anti-cheat signals.
- **Classroom tools** — classes, join codes, assignments, materials, and grading for teachers.
- **Analytics** — personal performance trends, subject strengths and weaknesses, and teacher dashboards.
- **Leaderboards and tournaments** — college and global rankings with real-time score updates.
- **Real-time notifications** — Socket.IO events for submissions, grading, and announcements.
- **Secure accounts** — JWT access and refresh tokens, hashed passwords, rate limiting, lockout, and Google sign-in.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Chart.js, Socket.IO client |
| Backend | Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Redis (optional cache), Socket.IO |
| Auth and validation | JWT, bcryptjs, Zod, Google Identity Services |
| Infrastructure | Docker Compose (local), Render (`render.yaml`), Vercel (frontend) |

## Repository layout

```
AptiIQ App/
├── frontend/        React + Vite single-page application
├── backend/         Express API, Prisma schema, migrations, and seed data
├── docs/            Deployment and Google OAuth guides
├── render.yaml      Render blueprint for the API and database
├── README.md
└── LICENSE
```

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- PostgreSQL 15 or newer
- Redis 7 (optional; the API runs without it and disables caching)
- Docker (recommended for local PostgreSQL and Redis)

## Quick start

### 1. Start PostgreSQL and Redis

```bash
cd backend
docker compose up -d
```

Or point `DATABASE_URL` and the Redis variables at your own instances.

### 2. Configure and run the API

```bash
cd backend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed           # development only; refuses to run in production
npm run dev
```

The API listens on `http://localhost:3000`. Health check: `GET http://localhost:3000/api/health`.

### 3. Configure and run the frontend

```bash
cd frontend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. `VITE_API_URL` must point at the API and end with `/api`.

### Seeded development accounts

`npm run prisma:seed` creates local demo accounts and refuses to run when `NODE_ENV=production`. Passwords come from `SEED_ADMIN_PASSWORD`, `SEED_STUDENT_PASSWORD`, and `SEED_TEACHER_PASSWORD`; when those are unset the script generates random passwords and prints them once. Use these only on local, disposable databases and never on a publicly reachable deployment.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. |
| `JWT_ACCESS_SECRET` | Yes | Access-token signing secret. Production requires 32+ characters. |
| `JWT_REFRESH_SECRET` | Yes | Refresh-token secret. Production requires 32+ characters. |
| `CORS_ORIGIN` | Production | Comma-separated list of exact allowed frontend origins. |
| `FRONTEND_URL` | No | Origin used to build password-reset links (default `http://localhost:5173`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Production | SMTP settings for password-reset emails. |
| `UPLOADS_DIR` | Production | Absolute path to persistent upload storage. Defaults to `./uploads`. |
| `TRUST_PROXY_HOPS` | No | Number of trusted reverse proxies (default `0`; use `1` on Render). |
| `PORT` | No | HTTP port (default `3000`). |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | No | Redis connection. Caching is skipped when Redis is unavailable. |
| `GOOGLE_CLIENT_ID` | No | Enables Google sign-in and verifies Google ID tokens. |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | No | Global rate-limit window and request budget. |
| `MAX_FAILED_ATTEMPTS`, `LOCKOUT_DURATION_MINUTES` | No | Account lockout policy. |
| `LOG_LEVEL` | No | Winston log level (default `info`). |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | API base URL including `/api`, for example `http://localhost:3000/api`. |
| `VITE_GOOGLE_CLIENT_ID` | No | Google OAuth web client ID. Omit to hide Google sign-in. |

Never commit `.env` files. Use the host's secret manager for deployment values.

## Scripts

### Frontend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build for production. |
| `npm run lint` | Run ESLint. |
| `npm run preview` | Preview the production build locally. |

### Backend

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with hot reload. |
| `npm run build` | Compile TypeScript to `dist/`. |
| `npm start` | Run the compiled API. |
| `npm run prisma:generate` | Generate the Prisma client. |
| `npm run prisma:migrate` | Create and apply development migrations. |
| `npm run prisma:seed` | Seed demo data (development only). |
| `npm run prisma:studio` | Open Prisma Studio. |

## Quality checks

```bash
cd backend && npm run build
cd frontend && npm run lint && npm run build
```

The GitHub Actions workflow in `.github/workflows/ci.yml` runs the same checks on every push and pull request.

## Deployment

- The API and PostgreSQL database are defined in `render.yaml`. Apply database migrations automatically with `prisma migrate deploy` before starting the server (the Docker image already does this).
- The frontend is a static Vite build and can be hosted on Vercel, Netlify, or any CDN. Configure `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` in the host's environment settings.
- Uploaded files are written to `UPLOADS_DIR`. Use a persistent volume in production; an ephemeral filesystem will lose files on restart.

See [docs/deployment.md](docs/deployment.md) for a step-by-step walkthrough and [docs/google-oauth.md](docs/google-oauth.md) for Google sign-in setup.

## Security

- Report vulnerabilities privately through GitHub security advisories instead of opening a public issue.
- Keep secrets in environment variables, never in source control.
- Production startup fails fast when required secrets, `CORS_ORIGIN`, or `UPLOADS_DIR` are missing or unsafe.
- Password-reset links are printed only in development; production requires SMTP and never logs reset tokens.
- Run the demo seed script only in development; it creates demo accounts whose passwords are printed once.

## License

[MIT](LICENSE)
