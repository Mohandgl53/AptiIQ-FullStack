# AptiIQ Backend API

Express + TypeScript API for the AptiIQ aptitude learning platform, backed by PostgreSQL through Prisma and using Redis for caching when available.

## Features

- JWT authentication with refresh tokens, account lockout, and optional Google sign-in
- Role-based access for students, teachers, and administrators
- Test engine with timed sessions, answer persistence, grading, and anti-cheat events
- Learning content, class management, materials, analytics, leaderboards, and tournaments
- Zod request validation, Helmet headers, CORS allow-listing, and rate limiting
- Socket.IO notifications and live leaderboard updates
- Validated file uploads with signature checks and safe storage paths

## Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7 (optional; caching is disabled when Redis is unreachable)
- Docker and Docker Compose for the local database services

## Setup

```bash
# 1. Start PostgreSQL and Redis
docker compose up -d

# 2. Install dependencies
npm install

# 3. Configure the environment
cp .env.example .env      # Windows: copy .env.example .env

# 4. Prepare the database
npx prisma generate
npx prisma migrate dev
npm run prisma:seed       # development only; refuses to run in production

# 5. Start the API
npm run dev
```

The API listens on `http://localhost:3000` by default. Verify it with `GET /api/health`.

## Environment variables

Copy `.env.example` and fill in the values. Production startup validates the critical ones.

| Variable | Default | Notes |
| --- | --- | --- |
| `DATABASE_URL` | - | Required. PostgreSQL connection string. |
| `JWT_ACCESS_SECRET` | - | Required. Minimum 32 characters in production. |
| `JWT_REFRESH_SECRET` | - | Required. Minimum 32 characters in production. |
| `CORS_ORIGIN` | - | Required in production. Exact, comma-separated frontend origins. |
| `FRONTEND_URL` | `http://localhost:5173` | Origin used to build password-reset links. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | - | Required in production to deliver password-reset emails. Port defaults to `587`. |
| `UPLOADS_DIR` | `./uploads` | Must be an absolute path to persistent storage in production. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | - | Cloudinary credentials required for profile photo uploads. Keep them only in the backend environment. |
| `TRUST_PROXY_HOPS` | `0` | Set to the number of reverse proxies in front of the API. |
| `PORT` | `3000` | HTTP port. |
| `NODE_ENV` | `development` | Set to `production` on deployed environments. |
| `REDIS_HOST` | `localhost` | Redis host. Caching is optional. |
| `REDIS_PORT` | `6379` | Redis port. |
| `REDIS_PASSWORD` | - | Redis password, if any. |
| `GOOGLE_CLIENT_ID` | - | Enables Google sign-in and ID-token verification. |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window. |
| `RATE_LIMIT_MAX_REQUESTS` | `1000` | Requests allowed per window. |
| `MAX_FAILED_ATTEMPTS` | `5` | Failed logins before lockout. |
| `LOCKOUT_DURATION_MINUTES` | `30` | Lockout duration. |
| `LOG_LEVEL` | `info` | Winston log level. |
| `SEED_ADMIN_PASSWORD`, `SEED_STUDENT_PASSWORD`, `SEED_TEACHER_PASSWORD` | generated | Optional passwords for the development seed script. |

Generate secrets with:

```bash
openssl rand -base64 32
```

## API overview

All routes are prefixed with `/api`.

- `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/google`
- `POST /auth/forgot-password`, `/auth/reset-password`
- `GET|POST /tests/*` - start, load, answer, submit, and review tests
- `GET|POST /learning/*` - subjects, chapters, lessons, and progress
- `/teacher/*` - classes, tests, materials, submissions, and analytics
- `/student/*` - classes, assignments, materials, and results
- `/profile/*` - profile, password, statistics, and test history
- `/leaderboard/*`, `/analytics/*`, `/admin/*`, `/notifications/*`, `/tournaments/*`
- `POST /upload` - validated file upload (authenticated)
- `GET /health` - database health check

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start with hot reload. |
| `npm run build` | Compile to `dist/`. |
| `npm start` | Run the compiled server. |
| `npm run prisma:generate` | Generate the Prisma client. |
| `npm run prisma:migrate` | Create and apply a development migration. |
| `npm run prisma:seed` | Seed demo data (development only). |
| `npm run prisma:seed-content` | Seed curriculum content. |
| `npm run prisma:seed-lessons` | Seed lesson content. |
| `npm run prisma:studio` | Open Prisma Studio. |

## Project structure

```
backend/
├── prisma/
│   ├── migrations/          committed SQL migrations
│   ├── schema.prisma        data model
│   └── seed*.ts             development seed scripts
├── src/
│   ├── config/              database, Redis, logging, uploads
│   ├── controllers/         HTTP handlers
│   ├── services/            business logic
│   ├── repositories/        data access
│   ├── middleware/          auth, validation, errors, rate limiting
│   ├── routes/              API routes
│   ├── utils/               JWT, bcryptjs, responses, errors
│   └── index.ts             server entry point
├── Dockerfile
└── docker-compose.yml
```

## Database changes

Commit every migration with its `schema.prisma` change:

```bash
npx prisma migrate dev --name describe_change
```

In production, apply committed migrations only:

```bash
npx prisma migrate deploy
```

Do not use `prisma migrate reset` against a shared or production database.

## Uploads

Files are validated by MIME type, extension, and file signature before being accepted. Profile photos are stored in Cloudinary and their secure URL/public ID are saved in PostgreSQL; configure the `CLOUDINARY_*` variables in the backend environment. Other uploaded files use `UPLOADS_DIR`, which must be persistent in production.

## Docker

```bash
docker build -t aptiiq-api .
docker run --env-file .env -p 3000:3000 -v "$PWD/uploads:/app/uploads" aptiiq-api
```

## Security notes

- The seed script refuses to run with `NODE_ENV=production`.
- Production requires long JWT secrets, an explicit CORS origin list, an absolute upload directory, and SMTP settings for password resets.
- Password-reset links are printed to the console only in development; production requires SMTP for delivery and never logs the token. Without SMTP, the public response stays generic and a warning is logged.
- Never commit `.env` files or real credentials.
