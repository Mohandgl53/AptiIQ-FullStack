<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./frontend/public/logo-dark.svg" />
    <img src="./frontend/public/logo.svg" alt="AptiIQ animated logo" width="400" />
  </picture>
</p>

<h1 align="center">AptiIQ</h1>

<p align="center">
  <strong>Master Aptitude Tests — Learn. Practice. Compete.</strong>
</p>

<p align="center">
  A full-stack aptitude learning platform for students, teachers, and administrators.<br/>
  Structured lessons, a timed test engine, classroom tools, analytics, and real-time updates — in one app.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/CI-GitHub_Actions-9B59B6?style=for-the-badge&amp;logo=githubactions&amp;logoColor=white" alt="CI with GitHub Actions" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&amp;logo=react&amp;logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&amp;logo=typescript&amp;logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&amp;logo=vite&amp;logoColor=white" alt="Vite 7" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=for-the-badge&amp;logo=node.js&amp;logoColor=white" alt="Node.js 20 or newer" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&amp;logo=postgresql&amp;logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&amp;logo=prisma&amp;logoColor=white" alt="Prisma" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-9B59B6?style=for-the-badge" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#documentation">Documentation</a> ·
  <a href="#contributing">Contributing</a>
</p>

---

## Table of Contents

- [About AptiIQ](#about-aptiiq)
- [Architecture](#architecture)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Quality Checks](#quality-checks)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Security](#security)
- [Contributing](#contributing)
- [License](#license)

## About AptiIQ

AptiIQ helps learners prepare for aptitude-based exams through a structured curriculum of subjects, units, and topics, with page-by-page lessons and worked examples you can read like a book. Students then take timed, topic-wise practice tests and classroom tests, watch their accuracy and streaks grow, and compare themselves on leaderboards and in tournaments. Teachers run classes, create tests and materials, and track every student's progress, while administrators manage users, questions, and curriculum content.

| At a glance | |
| --- | --- |
| Frontend | `http://localhost:5173` (Vite dev server) |
| Backend API | `http://localhost:3000/api` |
| Health check | `GET http://localhost:3000/api/health` |
| Database | PostgreSQL via Prisma ORM |
| Roles | Student · Teacher · Admin |
| Content today | 3 domains · 24 units · 150 topics · 400+ lessons · 4,000+ questions |

## Architecture

<p align="center">
  <img src="./docs/assets/architecture.svg" alt="AptiIQ architecture: React SPA, Express API, PostgreSQL with Prisma, Redis (optional), Cloudinary and SMTP" width="900" />
</p>

A request travels a short, predictable path:

```text
React SPA  →  Axios (Bearer JWT)  →  Express route  →  Zod validation  →  service  →  Prisma  →  PostgreSQL
                                        │
                                        └─ Socket.IO (JWT handshake) pushes notifications into per-user rooms
```

- **Frontend** — React 19 + TypeScript on Vite. TanStack Query caches server state, Zustand holds the session, and the UI is styled with Tailwind.
- **Backend** — Express with layered routes → controllers → services → Prisma. Auth, validation, and rate limiting are middleware.
- **Data** — PostgreSQL through Prisma (28 models), with Cloudinary for profile images and SMTP for password-reset mail. Redis is optional and currently connected without caching any feature.

<details>
<summary><strong>Request flow: taking a test</strong> (Mermaid)</summary>

```mermaid
sequenceDiagram
    participant S as Student
    participant UI as React app
    participant API as Express API
    participant DB as PostgreSQL

    S->>UI: Start a topic test
    UI->>API: POST /api/tests/start (JWT)
    API->>API: Zod validation + scope resolution
    API->>DB: Shuffle with stored seed, create test + answers
    API-->>UI: Questions without answers
    S->>UI: Answer, mark for review, navigate
    UI->>API: POST /api/tests/:id/answer
    S->>UI: Submit
    UI->>API: POST /api/tests/:id/submit
    API->>DB: Grade, store score, update badges and streak
    API-->>UI: Result and review
```

</details>

## Features

### For students

- **Structured curriculum** — subjects, units, and topics (Quantitative Aptitude, Logical Reasoning, Verbal Ability) with lessons and topic-tagged question banks.
- **Book-style lesson reader** — page-by-page reading with formula cards, colour-highlighted headings and keywords, and worked examples split into step-by-step working + explanation lines, plus jump-to-section navigation and keyboard paging.
- **Timed test engine** — practice and classroom tests with a sticky timer, question navigator, mark-for-review, keyboard shortcuts (`A`–`D`, arrow keys, `M`), submit confirmation, and fullscreen anti-cheat violation tracking.
- **Progress analytics** — score trends, subject and difficulty breakdowns, test-mix charts, topic strengths, badges, and day streaks.
- **Competition** — global and college leaderboards, tournaments, and real-time notifications for submissions, grading, and announcements.
- **Account controls** — profile, timezone, photo, notification preferences, JSON data export, and complete self-service account deletion.

### For teachers

- Classes with join codes, enrolled-student management, and class analytics.
- Create lessons and tests, publish materials and announcements, and grade submissions.
- Per-student progress tracking across lessons and tests.

### For administrators

- User management: search, block/unblock, delete, and role changes.
- Question-bank and lesson classification tools (subject, chapter, unit, topic).
- Curriculum map explorer and assessment oversight (tests, violations, auto-submissions).
- Platform-wide statistics.

### Platform and security

- JWT access + refresh tokens, bcrypt-hashed passwords, account lockout, and rate limiting.
- **Google sign-in done right** — on the sign-in page it never auto-creates an account; a Google profile with no AptiIQ account is redirected to create one. On the create-account page, choosing **Student** or **Teacher** is mandatory before Google sign-up, and the API enforces it. There is no default role. See [docs/google-oauth.md](docs/google-oauth.md).
- Password reset by email, Zod request validation, Helmet headers, and a strict CORS allow-list.
- Real-time updates with Socket.IO, optional Redis caching, and Cloudinary-backed profile images.

## Screenshots

<p align="center">
  <a href="./docs/assets/screenshots/landing.jpg"><img src="./docs/assets/screenshots/landing.jpg" alt="AptiIQ landing page" width="860" /></a><br/>
  <sub><strong>Landing page</strong> — product overview, syllabus explorer and role-based entry points.</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <a href="./docs/assets/screenshots/live-dashboard.png"><img src="./docs/assets/screenshots/live-dashboard.png" alt="Student dashboard" /></a><br/>
      <sub><strong>Student dashboard</strong> — streaks, accuracy, topic progress across domains.</sub>
    </td>
    <td width="50%" align="center">
      <a href="./docs/assets/screenshots/live-lesson-reader.jpeg"><img src="./docs/assets/screenshots/live-lesson-reader.jpeg" alt="Lesson reader" /></a><br/>
      <sub><strong>Lesson reader</strong> — notebook pages, formula cards, worked examples.</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="./docs/assets/screenshots/live-test-results.jpeg"><img src="./docs/assets/screenshots/live-test-results.jpeg" alt="Test results" /></a><br/>
      <sub><strong>Test results</strong> — score ring, topic breakdown, question review.</sub>
    </td>
    <td align="center">
      <a href="./docs/assets/screenshots/live-admin-panel.jpeg"><img src="./docs/assets/screenshots/live-admin-panel.jpeg" alt="Admin panel" /></a><br/>
      <sub><strong>Admin panel</strong> — users, question bank, curriculum, assessments.</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="./docs/assets/screenshots/live-teacher-analytics.jpeg"><img src="./docs/assets/screenshots/live-teacher-analytics.jpeg" alt="Teacher analytics" /></a><br/>
      <sub><strong>Teacher analytics</strong> — class-level insight into student performance.</sub>
    </td>
    <td align="center">
      <a href="./docs/assets/screenshots/live-topic-lessons.png"><img src="./docs/assets/screenshots/live-topic-lessons.png" alt="Topic lessons" /></a><br/>
      <sub><strong>Topic lessons</strong> — the curriculum navigator students learn from.</sub>
    </td>
  </tr>
</table>

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript 5.9, Vite 7, Tailwind CSS 3.4, React Router 7, TanStack Query 5, Zustand 5, Chart.js 4, Framer Motion, GSAP, `@react-three/fiber`, `react-pageflip`, Socket.IO client |
| Backend | Node.js 20+, Express 4, TypeScript, Prisma 6 ORM, PostgreSQL, optional Redis, Socket.IO, Zod, bcryptjs |
| Auth & validation | JWT (access + refresh), bcryptjs, Google Identity Services (`google-auth-library`) |
| Infrastructure | Docker Compose (local services), Render blueprint (`render.yaml`), Vercel (frontend), GitHub Actions CI |

## Project Structure

<details open>
<summary>Repository layout</summary>

```text
AptiIQ-FullStack/
├── .github/workflows/     CI pipeline (type-check, lint, tests, build)
├── docs/                  Guides (deployment, Google OAuth), architecture SVG and README screenshots
├── backend/
│   ├── prisma/            Schema, migrations, curriculum & lesson seed data
│   ├── src/
│   │   ├── config/        Database, logger, mailer, Redis, uploads
│   │   ├── controllers/   HTTP handlers per domain
│   │   ├── middleware/    Auth, validation, rate limiting, error handling
│   │   ├── repositories/  Data access
│   │   ├── routes/        API route definitions
│   │   ├── services/      Business logic (auth, curriculum, tests, badges…)
│   │   └── utils/         JWT, bcrypt, errors, responses
│   ├── test/              Curriculum integration tests
│   ├── Dockerfile
│   └── docker-compose.yml Local PostgreSQL + Redis
├── frontend/
│   ├── public/            Animated logo and favicon
│   └── src/
│       ├── app/           Router, providers, layouts
│       ├── features/      auth · dashboard · learning · test-engine · teacher · student · admin · analytics · achievements …
│       ├── services/      Typed API client
│       ├── shared/        UI kit, hooks, types, constants
│       └── theme/         Design tokens
├── render.yaml            Render blueprint (API + PostgreSQL)
├── LICENSE
└── README.md
```

</details>

## Quick Start

### Prerequisites

- Node.js 20 or newer and npm 10 or newer
- PostgreSQL 15 or newer (or Docker for the provided local services)
- Redis 7 — optional; the API runs without it and simply disables caching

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

Additional seed scripts load curriculum structure and lesson content:

```bash
npm run prisma:seed-curriculum   # syllabus structure (subjects → units → topics)
npm run prisma:seed-lessons      # lesson content
npm run prisma:seed-content      # question-bank content
```

## Environment Variables

<details>
<summary><strong>Backend</strong> (<code>backend/.env</code>)</summary>

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. |
| `JWT_ACCESS_SECRET` | Yes | Access-token signing secret. Production requires 32+ characters. |
| `JWT_REFRESH_SECRET` | Yes | Refresh-token secret. Production requires 32+ characters. |
| `CORS_ORIGIN` | Production | Comma-separated list of exact allowed frontend origins. |
| `FRONTEND_URL` | No | Origin used to build password-reset links (default `http://localhost:5173`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Production | SMTP settings for password-reset emails. |
| `UPLOADS_DIR` | Production | Absolute path to persistent upload storage. Defaults to `./uploads`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Profile images | Cloudinary credentials. Keep them in the host's secret manager; never in the frontend or source control. |
| `TRUST_PROXY_HOPS` | No | Number of trusted reverse proxies (default `0`; use `1` on Render). |
| `PORT` | No | HTTP port (default `3000`). |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | No | Redis connection. Caching is skipped when Redis is unavailable. |
| `GOOGLE_CLIENT_ID` | No | Enables Google sign-in and verifies Google ID tokens. |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | No | Global rate-limit window and request budget. |
| `MAX_FAILED_ATTEMPTS`, `LOCKOUT_DURATION_MINUTES` | No | Account lockout policy. |
| `LOG_LEVEL` | No | Winston log level (default `info`). |

</details>

<details>
<summary><strong>Frontend</strong> (<code>frontend/.env</code>)</summary>

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | API base URL including `/api`, for example `http://localhost:3000/api`. |
| `VITE_GOOGLE_CLIENT_ID` | No | Google OAuth web client ID. Omit to hide Google sign-in. |

</details>

Never commit `.env` files. Use the host's secret manager for deployment values.

## Scripts

<details>
<summary><strong>Frontend</strong></summary>

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check and build for production. |
| `npm run lint` | Run ESLint. |
| `npm run preview` | Preview the production build locally. |

</details>

<details>
<summary><strong>Backend</strong></summary>

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with hot reload (tsx watch). |
| `npm run build` | Compile TypeScript to `dist/`. |
| `npm start` | Run the compiled API. |
| `npm run prisma:generate` | Generate the Prisma client. |
| `npm run prisma:migrate` | Create and apply development migrations. |
| `npm run prisma:seed` | Seed demo accounts (development only). |
| `npm run prisma:seed-curriculum` | Seed syllabus structure. |
| `npm run prisma:seed-lessons` | Seed lesson content. |
| `npm run prisma:seed-content` | Seed question-bank content. |
| `npm run prisma:studio` | Open Prisma Studio. |
| `npm run test:curriculum` | Build and run curriculum integration tests. |

</details>

## Quality Checks

```bash
cd backend && npm run build
cd frontend && npm run lint && npm run build
```

The GitHub Actions workflow in `.github/workflows/ci.yml` runs the same checks on every push and pull request.

## Deployment

- The API and PostgreSQL database are defined in `render.yaml` (`autoDeploy: true`, health check at `/api/health`). The Docker image applies migrations with `prisma migrate deploy` before starting the server. Note the blueprint's demo warning: the free Render tier has ephemeral storage and the free database expires after 30 days — use paid plans for anything serious.
- The frontend is a static Vite build and can be hosted on Vercel, Netlify, or any CDN. Configure `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` in the host's environment settings. A production build deliberately ignores localhost API URLs so a local `.env` can never leak into a deployed bundle.
- Uploaded files are written to `UPLOADS_DIR`; use a persistent volume in production, since an ephemeral filesystem loses files on restart.
- Profile photos go to Cloudinary; PostgreSQL stores the secure image URL and Cloudinary public ID. Other uploaded materials still use `UPLOADS_DIR`.

See [docs/deployment.md](docs/deployment.md) for a step-by-step walkthrough and [docs/google-oauth.md](docs/google-oauth.md) for Google sign-in setup.

## Documentation

| Document | Contents |
| --- | --- |
| [docs/deployment.md](docs/deployment.md) | End-to-end deployment walkthrough |
| [docs/google-oauth.md](docs/google-oauth.md) | Google OAuth client setup and the login/register intent policy |
| [docs/AptiIQ-Technical-Research-Package.pdf](docs/AptiIQ-Technical-Research-Package.pdf) | Technical research package: architecture, feature inventory, database engineering, engineering decisions and challenges |
| [frontend/README.md](frontend/README.md) | Frontend setup and structure |
| [backend/README.md](backend/README.md) | Backend API setup and features |

## Security

- Report vulnerabilities privately through GitHub security advisories instead of opening a public issue.
- Keep secrets in environment variables, never in source control. `.env` files are git-ignored by design.
- Production startup fails fast when required secrets, `CORS_ORIGIN`, or `UPLOADS_DIR` are missing or unsafe.
- Google sign-in distinguishes **login** from **register**: login never creates an account (missing accounts are redirected to registration), and registration requires an explicit Student/Teacher role enforced server-side.
- Password-reset links are printed only in development; production requires SMTP and never logs reset tokens.
- Run the demo seed script only in development; it creates demo accounts whose passwords are printed once.

## Contributing

Contributions are welcome:

1. Fork the repository and create a branch: `git checkout -b feature/my-change`.
2. Install dependencies in `frontend/` and `backend/`, copy each `.env.example` to `.env`, and start the local services (see [Quick Start](#quick-start)).
3. Make your change, keeping frontend features under `src/features/<domain>` and backend logic in the matching `services` / `controllers` / `routes` layers.
4. Run the quality checks above — type-check, lint, and build must pass.
5. Open a pull request describing what changed and how you verified it.

Please keep secrets out of commits and avoid adding generated or local-only files (build output, uploads, screenshots, scratch notes) — `.gitignore` covers the usual suspects.

## License

[MIT](LICENSE) © 2026 Mohandgl53

<p align="center"><sub>Built with React, Express, Prisma and PostgreSQL · Learn. Practice. Compete.</sub></p>
