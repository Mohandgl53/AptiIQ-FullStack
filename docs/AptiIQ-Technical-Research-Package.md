# AptiIQ — Technical Research Package

**Prepared:** 14 December 2026
**Prepared for:** LinkedIn project showcase content planning
**Evidence base:** the AptiIQ repository working tree (latest commit `1044f9b` plus local changes), the local PostgreSQL database, and the running application (`localhost:5173`, `localhost:3000`).

> This document reports only what the source code, schema, documentation and running application support. Local development data is labelled as such and is not production usage. Items that could not be verified are called out explicitly.

---

## Contents

1. Project Overview
2. Feature Inventory
3. Architecture Overview
4. Database Engineering
5. Engineering Decisions
6. Challenges and Lessons
7. Scale and Implementation Evidence
8. Visual Material Recommendations
9. LinkedIn Publishing Material
10. Limitations and Unverifiable Items

---

## 1. Project Overview

**AptiIQ** is a full-stack aptitude learning and assessment platform for exam preparation in Quantitative Aptitude, Logical Reasoning and Verbal Ability. It combines three products in one application:

1. **A digital textbook** - a structured curriculum (Subject → Unit → Topic → Lesson) read page by page in a notebook-style reader.
2. **A test engine** - timed practice, topic/unit/domain-scoped tests, classroom tests and full mock tests, with review and analytics afterwards.
3. **A classroom platform** - teachers run classes, assign tests, share materials and grade submissions; administrators manage users and content.

**Primary purpose:** keep lessons, practice, assessment, analytics and competition in one place instead of scattered PDFs and quiz sites.

**Intended users:** students preparing for placement and aptitude exams, teachers running classes, administrators managing content.

**Main modules (15 frontend feature folders):** landing, auth, dashboard, learning, test-engine, teacher, student, admin, analytics, achievements, leaderboard, tournaments, profile, settings, demo.

**What makes it interesting from an engineering perspective:** a topic-aware curriculum layered over a legacy chapter model, seeded question selection, a server-side test lifecycle with anti-cheat accounting, role-based JWT authentication with refresh-token revocation, a Socket.IO notification channel, and a long-running content-import pipeline.

---

## 2. Feature Inventory

Status legend: **Implemented** - working end to end. **Partial** - some pieces exist. **Planned** - schema or UI hooks only.

| Feature | Status | Evidence |
| --- | --- | --- |
| Student dashboard | Implemented | `frontend/src/features/dashboard/pages/DashboardPage.tsx`, `/dashboard` route |
| Learning management (subjects → units → topics → lessons) | Implemented | `curriculumService.ts`, `/learn/:domainId`, `/learn/topics/:topicId/lessons`, `/lessons/:id` |
| Subject / chapter / lesson organisation | Implemented | `Subject`, `Chapter`, `Lesson`, `CurriculumUnit`, `Topic` models; `/subjects/:id/chapters`, `/chapters/:id/lessons` |
| Three aptitude domains | Implemented (content depth varies) | 3 subjects seeded; test setup shows Quant 2,695 / Logical 1,567 / Verbal 4 questions (local DB, 14 Dec 2026) |
| Book-style lesson reader | Implemented | `LessonContent.tsx` + `react-pageflip`: paginated markdown, formula cards, section navigator, keyboard paging |
| Practice and revision | Implemented | Practice tests scoped by topic/unit/domain; results review with explanations |
| Online assessment | Implemented | `testService.ts`, `test.ts` routes (6 endpoints), TestSelectionPage → TestInstructionsPage → TestPage → TestResultsPage |
| Timed examinations | Implemented | Per-test timer with normal/warning/critical states; expiry auto-submits (`TestPage.tsx`) |
| Question randomisation | Implemented | `seedrandom(userId + timestamp)` shuffle in `testService.startTest`; seed stored in `Test.randomSeed` |
| Automatic submission | Implemented | Timer expiry and server-side violation threshold (`finalizeTest(..., 'AUTO_SUBMITTED')`) |
| Anti-cheat monitoring | Implemented | Tab switch (`visibilitychange`), window blur, fullscreen exit, right-click, copy/cut/paste, `beforeunload` guard (`TestPage.tsx`) |
| Violation persistence | Implemented | `Violation` model (`TAB_SWITCH`, `EXIT_FULLSCREEN`, `RIGHT_CLICK`, `COPY_PASTE`); `POST /tests/:testId/violation`; auto-submit after more than 3 |
| Student performance analytics | Implemented | `analyticsService.ts`, `/analytics`, Chart.js charts |
| Leaderboards | Implemented | `leaderboardService.getGlobal` aggregates completed-test scores; `GET /leaderboard/global`, `/college` |
| Gamification (badges, streaks) | Implemented | `badgeService.ts`, 25 badges in the local DB, streak fields on `User`, `/badges` |
| Tournaments | Partial | Schema (`Tournament`, `TournamentParticipant`), 6 endpoints, page exists; marked "In development" in the nav |
| Admin dashboard | Implemented | `/admin` route plus 14 admin endpoints (users, questions, lesson classification, stats) |
| Question and content management | Implemented | Admin question CRUD; curriculum/lesson/content seeds; DOCX import scripts (git-ignored) |
| Authentication | Implemented | `/auth` (8 endpoints): register, login, refresh, logout, Google, forgot/reset password |
| Authorisation | Implemented | JWT access + refresh, `ProtectedRoute` with teacher/admin guards, server-side role checks |
| Real-time updates | Implemented for notifications | Socket.IO with JWT handshake, `user:<id>` rooms, `notification:new` and `notification:count` events |
| Teacher classroom tools | Implemented | 20 teacher endpoints, 11 student endpoints, submissions, grading, materials |
| Account settings, export, deletion | Implemented | `/settings`, `GET /profile/export`, `DELETE /profile/account` (transactional hard delete) |
| Rate limiting | Implemented | `express-rate-limit`: global, auth and test-start limiters |
| File uploads | Implemented | Multer with MIME + extension allowlist; Cloudinary for profile images |
| Redis caching | Planned / not wired | `config/redis.ts` connects optionally, but no cache reads or writes exist |
| Figure-based questions with images | Planned | `QuestionContent` supports image URLs; source figure documents contain only empty placeholders |

---

## 3. Architecture Overview

```mermaid
flowchart LR
  subgraph Client["Frontend - React 19 + Vite + TypeScript"]
    UI["Pages and components\nTailwind, framer-motion, GSAP, Chart.js"]
    Q["TanStack Query + Zustand"]
    SC["Socket.IO client"]
    AX["Axios API client"]
    UI --> Q --> AX
    UI --> SC
  end

  subgraph Server["Backend - Node.js + Express 4 + TypeScript"]
    R["REST API /api\n12 domain route modules + index\n95 endpoints"]
    MW["Middleware\nauth - Zod validation - rate limit - Helmet/CORS"]
    SVC["Services\nauth - test - curriculum - analytics - badges - notifications - admin"]
    REP["Repositories\n(test data access)"]
    IO["Socket.IO\nJWT handshake - user rooms"]
    R --> MW --> SVC
    SVC --> REP
    SVC --> IO
  end

  subgraph Data["Data and integrations"]
    P["Prisma 6 ORM"]
    PG[("PostgreSQL")]
    RD[("Redis - optional\nconnection only, no cache usage")]
    CL["Cloudinary\nprofile images"]
    SMTP["SMTP\npassword-reset email"]
  end

  AX -->|"HTTPS JSON, Bearer JWT"| R
  SC <-->|"WebSocket"| IO
  SVC --> P --> PG
  SVC -.-> RD
  SVC --> CL
  SVC --> SMTP
```

**Frontend architecture:** React 19 + TypeScript + Vite, Tailwind CSS 3.4, React Router 7 (lazy-loaded feature routes with `ProtectedRoute` / `PublicOnlyRoute` guards), TanStack Query for server state, Zustand for auth/session state, an Axios client (`services/api.ts`), Chart.js for analytics, framer-motion and GSAP for animation, `react-pageflip` for the book reader, and a Socket.IO client.

**Backend architecture:** a layered Express app - routes → middleware (auth, Zod validation, rate limiting) → controllers → services (business logic) → Prisma. Socket.IO shares the HTTP server. Winston logging, a central error handler, and `/api` globally rate-limited.

**API design:** REST under `/api`, grouped by domain: auth (8), tests (6), learning (9), teacher (20), student (11), profile (9), leaderboard (3), analytics (1), admin (14), notifications (5), tournaments (6), upload (2), health (1) = **95 endpoints**.

**Authentication and authorisation:** JWT access + refresh tokens; refresh tokens persisted with a `revoked` flag; bcrypt password hashing; account lockout (`failedLoginAttempts`, `lockedUntil`); Google ID-token verification with explicit login vs register intent (registration requires an explicit student/teacher role); email password reset tokens.

**Database:** PostgreSQL via Prisma (see section 4).

**Caching:** Redis is configured and connects when available, but no feature caches through it yet; the API runs without Redis.

**Validation and error handling:** Zod schemas through `validateBody` / `validateQuery`; typed errors (`NotFoundError`, `AuthorizationError`, `ValidationError`) handled centrally.

**Security mechanisms:** Helmet, CORS allow-list, rate limiting, Prisma parameterised queries, role checks, upload allowlists, 1 MB body limit, configurable `trust proxy` for Render, and production boot checks for secrets, origins and the uploads directory.

**Deployment and infrastructure:** `render.yaml` (Docker web service + free PostgreSQL, Singapore, `prisma migrate deploy && npm start`, health check `/api/health`, `TRUST_PROXY_HOPS=1`); `frontend/vercel.json` SPA rewrites; GitHub Actions CI (frontend lint + build, backend generate + build); local `docker-compose.yml` for PostgreSQL 15 and Redis 7. **Not present:** Nginx (Render terminates TLS) and AWS services.

### Technology Stack (verified)

| Technology | Where | Why it is used |
| --- | --- | --- |
| React 19 + TypeScript 5.9 | Frontend | Component UI with type safety |
| Vite 7 | Frontend | Dev server and production build |
| Tailwind CSS 3.4 | Frontend | Design system and responsive UI |
| React Router 7 | Frontend | Routes with guards and lazy loading |
| TanStack Query 5 | Frontend | Server-state caching |
| Zustand 5 | Frontend | Auth/session state |
| Axios | Frontend | Typed API client |
| Chart.js / react-chartjs-2 | Frontend | Analytics charts |
| framer-motion, GSAP | Frontend | UI animation |
| react-pageflip | Frontend | Book-style lesson reader |
| Three.js / react-three-fiber | Frontend | Decorative hero/auth background |
| Socket.IO client | Frontend | Real-time notifications |
| Node.js + Express 4 | Backend | HTTP API |
| TypeScript | Backend | Type-safe server code |
| Prisma 6 | Backend | Typed data access, migrations |
| PostgreSQL | Database | Relational data store |
| JWT (jsonwebtoken) | Backend | Access/refresh authentication |
| bcryptjs | Backend | Password hashing |
| Zod 4 | Backend | Request validation |
| Socket.IO | Backend | Real-time rooms with JWT handshake |
| express-rate-limit | Backend | Abuse protection |
| Helmet + CORS | Backend | HTTP hardening |
| Multer + Cloudinary | Backend | Uploads and profile images |
| Nodemailer | Backend | Password-reset email |
| Winston | Backend | Structured logging |
| ioredis | Backend | Optional Redis connection (no caching use yet) |
| seedrandom | Backend | Deterministic question shuffle |
| Docker + Docker Compose | Local/deploy | API image; local PostgreSQL + Redis |
| Render | Deployment | API web service + PostgreSQL blueprint |
| Vercel | Deployment | Frontend SPA hosting config |
| GitHub Actions | CI | Lint, build and type-check |

**Not used:** Nginx, AWS services.

---

## 4. Database Engineering

- **28 models, 16 enums, 13 migrations** (`backend/prisma/schema.prisma`, 709 lines).
- **Curriculum hierarchy (topic-aware):** `Subject → CurriculumUnit → Topic` with `TopicAlias`, `TopicLink` and a `ChapterTopic` bridge to the legacy `Chapter` model; `Lesson` and `Question` reference `Topic` (`topicId`, `topicOrderIndex`).
- **Legacy hierarchy:** `Subject → Chapter → Lesson`, kept because tests and older content still reference chapters; `TestScopeType` includes `LEGACY_CHAPTER`.
- **Assessment:** `Test` (user, scope snapshot, seed, status, score, violation count) → `TestAnswer` (per question: selected answer, correctness, mark-for-review, time spent, topic snapshot); `TestScopeTopic` records which topics a test covered.
- **Teacher assessment:** `TeacherTest` → `TeacherTestQuestion`; `TestSubmission` stores answers as JSON with violation data.
- **Progress and gamification:** `LessonProgress` (unique per user + lesson), `Badge` / `UserBadge`, and streak fields on `User`.
- **Important constraints and indexes:** unique `[topicId, topicOrderIndex]` on lessons, unique `[testId, questionId]` on answers, unique `[userId, lessonId]`, unique `[unitId, key]` and `[unitId, orderIndex]` on topics, plus indexes on `testId`, `topicId`, `userId`, `completedAt` and `[subjectId, isActive, orderIndex]`.
- **Why these structures were necessary:** the dual hierarchy allows migrating to topics without breaking chapter-based tests and lessons; snapshot columns (`scopeNameSnapshot`, `topicNameSnapshot`) keep historical results readable after renames; cascade rules make account deletion and content replacement predictable (Cascade for owned rows, Restrict for referenced curriculum rows, SetNull for optional links).
- **Migrations:** six early ones (init, teacher role, teacher features, tournaments/notifications/password reset, material metadata, badge criteria) and seven recent ones (profile image ids, badge criteria expansion, unique badges, topic-aware curriculum, teacher-test violations and copy-paste, notification preferences).

---

## 5. Engineering Decisions

1. **Topic-aware curriculum over the legacy chapter model.** Instead of replacing chapters, the migration added `CurriculumUnit` / `Topic` plus a `ChapterTopic` bridge and a `LEGACY_CHAPTER` scope type. Tests can be scoped by domain, unit, topic list, chapter or the full bank.
2. **Scope validation as a service.** `QuestionScopeService.resolve()` rejects contradictory selections (unit not in the chosen domain, chapter conflicting with a topic scope) before a test is created.
3. **Seeded randomisation.** `seedrandom(userId + timestamp)` shuffles the eligible pool, and the seed is persisted so a test's selection is reproducible.
4. **Answer secrecy during a test.** `getTest()` strips `correctAnswer` and `explanation` while a test is `IN_PROGRESS`; correctness is computed only at finalisation.
5. **Server-side lifecycle and anti-cheat accounting.** Violations are recorded per test on the server, and after more than three the service finalises the test as `AUTO_SUBMITTED` with a stored score, so a client cannot skip submission.
6. **Deterministic scoring.** `finalizeTest` recomputes correctness, stores `isCorrect` per answer, computes score as correct/total × 100, and then triggers badge, streak and notification side effects.
7. **Refresh-token revocation and lockout.** Refresh tokens are database rows with a `revoked` flag; failed logins increment a counter with a lockout window.
8. **Google auth intent split.** `login` never creates an account (404 → the frontend redirects to registration); `register` requires an explicit role.
9. **Content pipeline instead of manual entry.** DOCX → text → normalising parser → idempotent Prisma importers with stable lesson/question IDs and per-topic ordering.
10. **Transactional hard account deletion.** A shared service deletes the user and all owned rows in one transaction with best-effort Cloudinary cleanup, reused by self-service and admin deletion.

---

## 6. Challenges and Lessons

| Challenge | Evidence | Lesson |
| --- | --- | --- |
| Curriculum migration without breaking legacy data | Bridge tables, legacy scope enum, preserved-row assertions in the integration test | Parallel models plus a compatibility layer are safer than a big-bang rename |
| Hiding answers during a test | `testService.getTest` strips them for IN_PROGRESS tests | Enforce secrecy on the server, never only in the UI |
| Limits of browser anti-cheat | Violation listeners in `TestPage`; server-side threshold | Describe it as monitored assessment, not cheat-proof |
| Inconsistent DOCX sources | Parser normalisation plus a 2,400-page content audit | Treat content as data that must be validated |
| Correct client IP behind a proxy | `TRUST_PROXY_HOPS` documented and set to 1 on Render | Rate limiting is only as correct as the proxy setup |
| Test debt after content growth | Integration test expects earlier counts (31 lessons, 20 questions, 146 topics, 9 migrations) | Snapshot tests need maintenance, and CI should run them |
| Configuration drift | Production boot checks in `index.ts` | Fail fast when secrets, origins or upload paths are missing |

---

## 7. Scale and Implementation Evidence

Measurements taken 14 December 2026 from the working tree and local database.

| Metric | Value | How measured |
| --- | --- | --- |
| Frontend source | 94 files, 18,002 lines | `frontend/src` `.ts` / `.tsx` / `.css` |
| Backend source | 60 files, 6,426 lines | `backend/src` `.ts` |
| Database schema | 28 models, 16 enums, 709 lines | `schema.prisma` |
| Migrations | 13 | `prisma/migrations` |
| API endpoints | 95 | `router.<method>(` across 13 route files |
| Frontend page components | 42 | `*Page.tsx` |
| Feature modules | 15 | `frontend/src/features` |
| CI | Frontend lint + build; backend generate + build | `.github/workflows/ci.yml` |
| Content in local DB | 3 domains, 24 units, 150 topics, 434 lessons, 4,266 questions | SQL counts |
| Local dev data (not production) | 8 users, 10 tests, 136 answers, 25 badges, 3 classes, 2 teacher tests, 4 tournaments | SQL counts |

---

## 8. Visual Material Recommendations

Actual screens worth capturing from the running app (`docs/assets/screenshots/` already contains `landing.jpg` and `dashboard.jpg`):

| Purpose | Screen | Route |
| --- | --- | --- |
| Main dashboard | Student dashboard | `/dashboard` |
| Learning | Topic lessons list | `/learn/topics/:id/lessons` |
| Learning | Lesson reader (a pattern page with callouts) | `/lessons/:id` |
| Assessment | Active test (question + navigator) | `/test/active` |
| Assessment | Results page (score ring + review) | `/test/:id/results` |
| Analytics | Student analytics | `/analytics` |
| Admin | Admin dashboard | `/admin` |
| Teacher | Teacher dashboard / class detail | `/teacher/dashboard` |

Real screenshots are embedded in the PDF version of this document: the landing page plus fresh captures of the student dashboard, topic lesson list, lesson reader, test results, teacher dashboard, teacher analytics and the admin panel (`docs/assets/screenshots/live-*`, captured 14 Dec 2026).

**Format recommendation:** a single strong image (dashboard or landing) for Post 1, a multi-image post of 4-5 screenshots for Post 2, and a PDF carousel or architecture diagram for Post 3. A short screen recording is best saved for a later post about the test engine, because it shows the timer, navigator and review flow better than stills.

---

## 9. LinkedIn Publishing Material

> Personal story is intentionally left out. Add your own motivation, struggles and reflections before publishing.

### Post 1 - Introducing AptiIQ

> I built **AptiIQ**, a full-stack aptitude learning and assessment platform. It brings structured lessons, timed tests and performance analytics into one application.
>
> The idea: aptitude preparation is usually scattered across PDFs, quiz websites and coaching notes. AptiIQ organises it as a curriculum (domain → unit → topic), with lessons you read like a notebook and tests you can scope to exactly what you studied.
>
> What it does today:
> - 150 topics across Quantitative Aptitude, Logical Reasoning and Verbal Ability
> - A paginated lesson reader with worked examples and formula cards
> - Timed tests with question navigation, mark-for-review and post-test review
> - Per-topic analytics, streaks, badges and a leaderboard
> - Teacher classrooms with tests, grading and materials
>
> Stack: React + TypeScript, Express, PostgreSQL with Prisma, Socket.IO.
>
> [Add your personal note here: why you started it, who it is for.]

### Post 2 - Inside AptiIQ

> Some of the features inside AptiIQ and how they work:
>
> **Scoped practice.** Start a test on one topic, several topics, a whole unit, a domain or the full question bank. The API validates the scope before creating the test.
>
> **Seeded randomisation.** Question order is shuffled with a seeded RNG and the seed is stored with the test, so a test's selection is reproducible.
>
> **Timed exams.** The timer has warning and critical states, and the test auto-submits at zero.
>
> **Monitored assessment.** Tab switches, fullscreen exits, right clicks and copy/paste are recorded as violations; the server auto-submits after the threshold.
>
> **Book-style lessons.** Lesson content is parsed into pages and rendered in a flip-book reader with a section navigator.
>
> [Add your personal note here: which feature you are proudest of.]

### Post 3 - Engineering AptiIQ

> The engineering behind AptiIQ:
>
> **Architecture.** React SPA → Express REST API (95 endpoints) → PostgreSQL via Prisma, with Socket.IO for notifications.
>
> **A dual curriculum model.** Instead of replacing the old chapter-based model, I added a topic-aware one (domain → unit → topic) alongside it, bridged by mapping tables so existing tests keep working.
>
> **Data model.** 28 Prisma models, 16 enums, 13 migrations. Test answers store a topic snapshot so old results survive renames.
>
> **Hardening.** JWT access/refresh with revocation, bcrypt, login lockout, Zod validation, Helmet, CORS allow-list, rate limiting with proxy-aware IP handling, and upload allowlists.
>
> **Deployment.** API on Render (Docker + managed Postgres), frontend on Vercel, CI on GitHub Actions.
>
> [Add your personal note here: the hardest bug and the biggest lesson.]

---

## 10. Limitations and Unverifiable Items

- No production usage, adoption or performance data exists in the repository; none is claimed.
- The content figures come from the local development database on 14 Dec 2026 and will change as content is imported.
- Content depth is uneven: Verbal Ability has very few questions, and figure-based questions have no image assets.
- Tournaments are marked "In development" in the application navigation.
- Redis is connected optionally but not used for caching by any feature.
- The single integration test suite's expectations encode an earlier database state and need updating; it was not run because it writes fixtures to the database.
- Nginx and AWS are not part of this implementation.
