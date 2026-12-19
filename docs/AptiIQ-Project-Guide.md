# AptiIQ - The Complete Project Guide

Prepared for interview preparation. Part 1 is what an interviewer will ask. Part 2 is everything about the project.

---

# PART 1 - INTERVIEW ESSENTIALS

## The 60-second pitch

AptiIQ is an aptitude learning and assessment platform that I built end to end. It has a React and TypeScript frontend, an Express API, and a PostgreSQL database accessed through Prisma. Students read structured lessons in a book-style reader and take timed practice tests. Teachers run classes with join codes and assign their own tests. Admins manage users, questions, the curriculum and assessments. The most interesting engineering is a topic-aware curriculum migrated from an older chapter model without losing data, a single scope service that builds any test from any slice of the syllabus, server-enforced time limits, layered security, and free-tier operations kept reliable with keep-alive pings and verified database backups.

## Architecture in one picture

Browser (React single-page app, hosted on Vercel) sends HTTPS JSON calls with an Authorization header to the API server (Express and TypeScript, hosted on Render), which talks through Prisma to PostgreSQL (hosted on Neon).

## The vocabulary you must be able to name

- SPA: single-page application. One HTML file; React swaps the screens with React Router.
- REST API: resources over HTTP, for example GET /api/learning/lessons/:id and POST /api/tests/start.
- Middleware: a function that runs before the handler. Examples: authenticate, rate limiter, Zod validation.
- JWT: JSON Web Token. A signed (not encrypted) string carrying claims: userId, email, role, issued-at, expiry, audience, issuer.
- Prisma ORM: the TypeScript Object-Relational Mapper over PostgreSQL. Its schema.prisma is the single source of truth, it generates a type-safe client, and it manages versioned migrations.
- Zod: schema validation for request bodies.
- bcrypt: password hashing.
- TanStack Query: caches server data in the frontend.
- Axios: the HTTP client (with a 45 second timeout for cold starts).
- Vite: the frontend build tool.
- Tailwind CSS: utility-first styling.
- Socket.io: realtime events over websockets.
- Multer: file upload handling.
- CORS: which browser origins may call the API.
- Rate limiting: a cap on requests per window per client.
- Migration: a versioned SQL change to the database schema.
- Integration test: a test against the real database and services, not mocks.
- Cold start: a sleeping free-tier server waking up, up to about 60 seconds.
- Vercel, Render, Neon: hosting for frontend, API and database.

## The database in one diagram

Subject leads to CurriculumUnit, which leads to Topic, which owns Lesson and Question. In parallel, the legacy Chapter also owns Lesson and Question, and ChapterTopic bridges a Chapter to the new Topics. User owns Test, which owns TestAnswer (each pointing at a Question) and Violation. Teacher-side: Class owns ClassStudent and TeacherTest, which owns TeacherTestQuestion and TestSubmission. Progress and gamification: LessonProgress, Badge, UserBadge. Extras: RefreshToken, PasswordResetToken, Notification, Tournament, TournamentParticipant, Material.

## Trace one click: read a lesson

1. The student opens a topic. The React page calls GET /api/learning/curriculum/topics/:topicId/lessons with TanStack Query.
2. The authenticate middleware verifies the JWT signature and expiry and attaches the user.
3. The controller calls the learning service, which uses Prisma to fetch the topic header and its lessons with full markdown content.
4. The JSON response is cached by TanStack Query and rendered.
5. LessonContent parses the markdown: each ## heading becomes one book page, callouts (Core rule, Recognition clues, Worked Example) become styled cards, and the reader paginates with Prev and Next.
6. Completing the lesson calls POST /api/learning/lessons/:id/complete, which writes LessonProgress and may award a badge.

## Trace one click: take a test

1. POST /api/tests/start with a scope (DOMAIN, UNIT, TOPIC, TOPICS, LEGACY_CHAPTER or ALL).
2. questionScopeService.resolve turns the scope into a Prisma where clause.
3. The service picks random questions (seeded by randomSeed), creates a Test and one TestAnswer per question, and sets expiresAt (the server-side time limit).
4. Each saved answer goes through POST /api/tests/:id/answers with Zod validation; the service rejects it if expiresAt has passed.
5. POST /api/tests/:id/submit grades the test (AUTO_SUBMITTED if time ran out) and the results page shows the score, breakdowns and explanations.

## The questions you will be asked, with answers

**What is a JWT and why did you use it?**
A JSON Web Token is a signed string of three parts: header, payload and signature. The payload carries claims such as userId and role. I used it because authentication becomes stateless: the server verifies the signature on each request instead of remembering sessions, so it scales. The app issues a short-lived access token plus a refresh token; the refresh tokens are stored in the database so they can be revoked.

**What is Prisma?**
The TypeScript ORM over PostgreSQL. schema.prisma declares the tables and relations, Prisma Migrate versions the schema changes as SQL migrations, and the generated client gives type-safe queries such as prisma.lesson.findMany({ where: { topicId } }).

**How is the database structured?**
A curriculum tree (Subject, Unit, Topic, Lesson, Question), a preserved legacy chapter layer bridged by ChapterTopic, users with roles, assessment tables (Test, TestAnswer, Violation, TeacherTest, TestSubmission), classroom tables, and gamification (Badge, LessonProgress, Tournament, Notification).

**How does authentication and authorization work?**
bcrypt hashes passwords. Login returns an access JWT and a refresh token. Middleware verifies the token; requireRole checks the role claim for teacher and admin routes. RefreshToken rows allow revocation, and PasswordResetToken handles resets. Rate limiting and account lockout after failed attempts add brute-force protection.

**How is the time limit enforced?**
Server-side. Test.expiresAt is set when the test starts; late answers are rejected and the test is auto-submitted with status AUTO_SUBMITTED. The client clock cannot cheat.

**How did you deploy it?**
Vercel hosts the frontend and auto-deploys on push. Render hosts the Express API. Neon hosts PostgreSQL, with Prisma migrations applied through the direct (non-pooled) endpoint. GitHub Actions runs a keep-alive ping and a daily database backup.

**What is the hardest part you solved?**
The curriculum migration: adding a Topic layer beside the legacy Chapter model without losing data, mapping chapters to topics, making lessons and questions optionally topic-linked, and keeping every old route working while the new reader and scope service were built on top.

**What would you improve?**
More figure assets for non-verbal questions, deeper question banks per topic, Redis caching for hot reads, an admin audit log, and fully automated restore drills.

## Honest limitations (interviewers respect these)

- Free-tier hosting still cold-starts occasionally (about 60 s worst case), mitigated by an in-process keep-alive cron, an external ping and a 45 s client timeout.
- Figure-based questions (mirror images, paper folding) are weak without image assets.
- Question-bank depth varies by topic.
- The deployed database still carries some legacy rows alongside the new curriculum.

---

# PART 2 - EVERYTHING ABOUT THE PROJECT

## 1. What AptiIQ is

A full-stack aptitude platform for competitive-exam preparation with three kinds of users:

- Students: learn from structured lessons and take timed tests.
- Teachers: run classes and create their own tests and materials.
- Admins: manage users, content, curriculum and assessments.

## 2. Technology stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Framer Motion, Lucide icons.
- Backend: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Socket.io, Zod, JWT, bcrypt, express-rate-limit, Multer.
- Auth: email and password plus Google sign-in (OAuth).
- Hosting: Vercel (frontend), Render (API), Neon (PostgreSQL).
- Tooling: ESLint, TypeScript compiler, Prisma Migrate, node:test integration tests, GitHub Actions.

## 3. Repository layout

- frontend/: the React app (features/auth, learning, test-engine, admin, teacher, profile; shared UI; services/api.ts).
- backend/: the Express API (src/routes, controllers, services, middleware, config; prisma/schema.prisma, migrations, seed and import scripts; test/).
- landing-static/: a standalone HTML landing copy.
- docs/: deployment, research package, production-readiness tracker.
- scripts/: backup-db.ps1.
- .github/workflows/: keep-alive and database backup.

## 4. Feature map by role

Student:
- Learn: 3 domains, 24 units, 150 topics; book-style lesson reader; progress tracking; lesson completion.
- Practice tests: any scope, timed, results with score ring, subject and topic breakdowns, All/Correct/Wrong/Skipped filters, explanations.
- Profile: badges (25 types), streaks, lesson history, notifications.
- Tournaments: competitions with participants, scores and ranks.

Teacher:
- Dashboard with stats.
- Classes with join codes.
- Teacher-authored tests with questions, marks and schedules.
- Submissions with scores, feedback and violation counts.
- Materials: notes, documents, links, videos.

Admin:
- Overview statistics.
- User management.
- Question management with filters and pagination.
- Curriculum management: assign lessons to topics.
- Assessment management across all tests.

## 5. Request lifecycle

Every API call follows the same path: Axios (with the JWT header) sends the request to Express; CORS and the body parser run; the rate limiter checks the window; authenticate verifies the JWT; the route's Zod schema validates the body; the controller extracts parameters and calls a service; the service uses Prisma against PostgreSQL; the controller returns a JSON envelope (success, data, message, timestamp); a global error handler converts failures into safe error responses. The frontend receives the JSON through Axios, caches it with TanStack Query and re-renders.

## 6. Authentication and security

- Passwords: bcrypt hashes only; never stored in plain text.
- Tokens: access JWT (short-lived) and refresh token (stored in refresh_tokens, revocable).
- Authorization: Role enum (STUDENT, TEACHER, ADMIN) with requireRole middleware.
- Validation: every request body through Zod.
- Abuse protection: global and test-specific rate limiters; failedLoginAttempts and lockedUntil on the user.
- Transport and headers: HTTPS in production, CORS restricted to the app origins.
- Data integrity: database-level enums, unique constraints and foreign keys.

## 7. The test engine

- Scopes: DOMAIN, UNIT, TOPIC, TOPICS, LEGACY_CHAPTER, ALL - one service resolves them all.
- Question selection: random with a stored randomSeed, so a test can be reproduced.
- Time limit: expiresAt set at start; late answers rejected; AUTO_SUBMITTED on expiry.
- Answer handling: upsert per (test, question) with markedForReview, timeSpentSeconds and topic snapshots.
- Anti-cheat: Violation rows for TAB_SWITCH, EXIT_FULLSCREEN, RIGHT_CLICK, COPY_PASTE during teacher tests.
- Results: score, correct/incorrect/skipped, per-topic breakdown, explanations.

## 8. Curriculum and content pipeline

The curriculum model is Subject, CurriculumUnit, Topic, with Lesson and Question attached to topics. The legacy Chapter model is preserved and mapped through ChapterTopic. Content arrives as structured source documents and is loaded by idempotent importer scripts: validate (unique ids, A-D answers, explanations, minimum pages), then upsert in one transaction. The same pipeline filled all 73 initially empty topics. Each topic has 6 to 10 lessons and a 12-question bank. Lessons are multi-page markdown with worked examples, callouts and revision checklists.

## 9. The database, model by model

Curriculum: subjects (3), curriculum_units (24), topics (150), topic_aliases, topic_links, chapter_topics.

Legacy: chapters, lessons (optionally topic-linked with topic_order_index), questions (optionally topic-linked).

Users: users (roles, streaks, lockout fields), refresh_tokens, password_reset_tokens.

Assessments: tests (scope, snapshots, expires_at, random_seed, status), test_answers (topic snapshots, marked for review), test_scope_topics, violations.

Classroom: classes (join code), class_students, teacher_tests, teacher_test_questions, test_submissions (answers and violations as JSON).

Progress and rewards: lesson_progress, badges, user_badges.

Engagement: tournaments, tournament_participants, notifications, materials.

Design choices: UUID keys, snake_case tables via @@map, enums for roles and statuses, composite unique keys, indexes on foreign keys, Cascade for owned rows, Restrict for curriculum references, SetNull for optional links, and name snapshots so historical results stay readable after renames.

## 10. Frontend architecture

Feature folders (auth, learning, test-engine, admin, teacher, profile) with shared UI components. Server state lives in TanStack Query; the Axios client attaches the JWT and handles timeouts. The router (app/router.tsx) maps URLs to pages. The reader (LessonContent.tsx) turns markdown into paginated book pages, merges sparse pages and keeps section navigation.

## 11. Deployment and operations

- Frontend: Vercel, auto-deploy on push to main.
- API: Render, Node web service, cold starts on the free tier.
- Database: Neon PostgreSQL; migrations via prisma migrate deploy on the direct endpoint; the pooler is used by the app.
- Keep-alive: an in-process cron pings /api/health every 4 minutes (keeps Render and Neon awake), plus a GitHub Actions workflow as an external backup; an optional cron-job.org monitor covers the rest.
- Backup: scripts/backup-db.ps1 takes compressed pg_dump snapshots with retention; a daily GitHub Actions workflow uploads them as artifacts; a restore has been tested (923 lessons, 5,183 questions, 150 topics restored identically).
- Content sync: selective, transactional pg_dump and psql restore into Neon with ON CONFLICT DO NOTHING.

## 12. Quality: tests and validation

- TypeScript build (tsc) and ESLint must pass.
- Integration tests (node:test) run against a rehearsal database. They create fixture rows, exercise the curriculum, scope, test-start and admin services, and assert that every table count returns to its baseline (so tests can never leak data), and that the migration ledger matches the migration files in the repository.
- The content importer validates before writing: unique ids, A-D answers, difficulty, explanations and a minimum page count per lesson.

## 13. Numbers worth quoting

- 3 subjects, 24 units, 150 topics.
- 923 lessons and 5,183 questions in the deployed database (901 lessons and 5,142 questions local; the extra deployed rows are legacy).
- 25 badges.
- 14 database migrations.
- 73 previously empty topics fully populated.

## 14. Known limits and roadmap

- Deepen question banks per topic.
- Figure assets for non-verbal questions.
- Redis caching; admin audit log and announcements.
- Automated restore drills and external uptime alerts.
- Occasional free-tier cold starts remain possible.

## 15. Glossary

API, SPA, REST, JWT, OAuth, ORM, Prisma, PostgreSQL, Neon, Vercel, Render, middleware, Zod, bcrypt, JWT claims, migration, seed, CORS, rate limit, cold start, cron, keep-alive, pg_dump, integration test, TypeScript, Tailwind, Vite, TanStack Query, Axios, Socket.io, Multer, ESLint, tsc.

---

# APPENDIX A - BUTTON BY BUTTON, FILE BY FILE

## A.1 Project structure

- AptiIQ App/
  - frontend/ (React, TypeScript, Vite)
    - src/app/router.tsx - URL to page mapping.
    - src/features/auth - login, register, Google sign-in.
    - src/features/learning - Learn pages and the lesson reader.
    - src/features/test-engine - taking a test and the results page.
    - src/features/admin - AdminPage and admin/components.
    - src/features/teacher - teacher dashboard, classes.
    - src/features/profile - badges, streaks, history.
    - src/shared/ui - reusable Card, Skeleton, Pagination.
    - src/services/api.ts - the Axios client (JWT header, timeout).
  - backend/ (Express, TypeScript)
    - src/index.ts - app bootstrap, HTTP server, Socket.io.
    - src/routes - auth, learning, test, admin, teacher, student, upload, profile.
    - src/controllers - parse the request, call a service.
    - src/services - business logic (curriculumService, questionScopeService, testService, adminService).
    - src/middleware - auth (JWT and roles), validation (Zod), rate limiting.
    - src/config - database (Prisma), logger, upload.
    - src/lib - keepAlive.ts, the in-process cron.
    - prisma/schema.prisma - the single source of truth.
    - prisma/migrations - 14 versioned SQL migrations.
    - prisma/import*.cjs - content importers.
    - test - integration tests.
  - docs - deployment notes, this guide, the readiness tracker.
  - scripts - backup and PDF builder.
  - .github/workflows - keep-alive and database backup.

## A.2 The universal pipeline

Button in React, then the Axios client with the JWT header, then the Express route, then middleware (CORS, rate limit, authenticate, Zod validation), then the controller, then the service, then Prisma, then PostgreSQL. Back comes a JSON envelope (success, data, message, timestamp), cached by TanStack Query, and React re-renders.

Every button in the app is a variation of this same path - say that sentence and you can explain any feature.

## A.3 Button example: Login

1. On the login page (features/auth) the user enters the email and password and clicks Login.
2. services/api.ts sends POST /api/auth/login with a JSON body through Axios.
3. backend/src/routes/auth.ts matches the route; the Zod schema validates the body.
4. controllers/authController.ts takes the body and calls the service.
5. services/authService.ts uses Prisma to find the user by email, bcrypt compares the password, and a JWT access token plus a refresh token are created (the refresh token is stored in refresh_tokens).
6. PostgreSQL: one user row read, one refresh-token row written.
7. The response is { success: true, data: { user, accessToken, refreshToken } }.
8. The frontend saves the token, Axios attaches Authorization: Bearer ... to every later call, and the router goes to the dashboard.

Say: "The password is never stored - only its bcrypt hash. The access token is stateless; the refresh token is stored so sessions can be revoked."

## A.4 Button example: Open a topic

1. LearnDomainPage lists units and topics from GET /api/learning/curriculum (cached by TanStack Query).
2. Clicking a topic navigates to /learn/topics/:topicId/lessons.
3. TopicLessonsPage calls GET /api/learning/curriculum/topics/:topicId/lessons.
4. The authenticate middleware verifies the JWT; the learning service uses Prisma to fetch the topic header and its lessons with the full markdown content.
5. LessonDetailPage renders it through LessonContent.tsx, which treats each ## heading as one book page, turns bold-labelled lines (Core rule, Recognition clues) into callout cards and paginates with Prev and Next.
6. Finishing calls POST /api/learning/lessons/:id/complete, writing LessonProgress; progress bars update and a badge may be awarded.

## A.5 Button example: Start a test

1. POST /api/tests/start with testType, questionCount and scope.
2. questionScopeService.resolve turns DOMAIN, UNIT, TOPIC, TOPICS, LEGACY_CHAPTER or ALL into one Prisma where clause.
3. testService picks random questions (seeded), creates the Test and one TestAnswer per question, and sets expiresAt.
4. Answers save through POST /api/tests/:id/answers and are rejected after expiresAt.
5. Submit grades the test - or marks it AUTO_SUBMITTED when time ran out.

## A.6 The 30-second spoken version

"The frontend is a React SPA. A click calls an endpoint through an Axios client carrying a JWT. Express runs CORS, a rate limiter, the auth middleware and Zod validation before the controller. The controller calls a service, which talks to PostgreSQL through Prisma, and the JSON returns to TanStack Query, which caches it and re-renders the page. For tests, the scope service builds the question set, the server sets the expiry time, and answers after it are rejected."

---

End of guide. Built from the AptiIQ repository and its documentation.

