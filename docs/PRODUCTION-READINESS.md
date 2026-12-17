# Production Readiness Tracker

Every task is listed below with its own progress state. The tracker is updated
as each task is completed. Legend: [ ] pending, [~] in progress, [x] done,
[!] blocked or needs the user.

## 1. Database backup and restore procedure

- [x] Backup script committed (`scripts/backup-db.ps1`)
- [x] Scheduled backup workflow committed (`.github/workflows/db-backup.yml`, needs the `NEON_DATABASE_URL` secret)
- [x] One real backup taken and restore-tested (923 lessons / 5,183 questions / 150 topics restored identically)
- [x] Restore documented (script header; the Neon `pg_attver` attribute must be filtered for a stock server)

## 2. Retrofit every topic to 8 pages per lesson

- [~] 50 of 73 topics at 8+ pages
- [ ] Remaining topics (running in the background chain)

## 3. Deepen the question banks

- [ ] Decide a target per topic
- [ ] Extend the pilot topics first

## 4. QA pass (API level, since the UI cannot be seen here)

- [x] Backend starts clean (`/api/health` returns ok)
- [x] Auth flow (student login returns a token and role)
- [x] Curriculum endpoints (3 domains, 150 topics)
- [x] Lesson reader payload (10 Permutations lessons returned with full markdown content)
- [x] Test engine start + server-side expiry (test started with `expiresAt` set and scope snapshot recorded)

## 5. Refresh the integration tests

- [x] Read the stale expectations
- [x] Update them against the current database (baseline-relative instead of hard-coded counts)
- [x] Run the suite green (5/5 pass)
- [x] Local and rehearsal databases brought to all 14 migrations

## 6. Admin backlog (announcements, audit log)

- [ ] Backlog recorded

## 7. Figure assets for non-verbal topics

- [ ] Backlog recorded

## 8. Known limits that cannot be fixed from here

- [x] Free-tier cold starts mitigated (timeout 45 s, in-process cron, external ping)
- [!] Two locked binaries in the old OneDrive folder - needs a reboot
- [!] Listening/spoken practice is text-based by design
