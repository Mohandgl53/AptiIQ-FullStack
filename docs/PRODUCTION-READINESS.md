# Production Readiness Tracker

Every task is listed below with its own progress state. The tracker is updated
as each task is completed. Legend: [ ] pending, [~] in progress, [x] done,
[!] blocked or needs the user.

## 1. Database backup and restore procedure

- [ ] Backup script committed
- [ ] Scheduled backup workflow committed
- [ ] One real backup taken and restore-tested
- [ ] Restore documented

## 2. Retrofit every topic to 8 pages per lesson

- [~] 50 of 73 topics at 8+ pages
- [ ] Remaining topics (running in the background chain)

## 3. Deepen the question banks

- [ ] Decide a target per topic
- [ ] Extend the pilot topics first

## 4. QA pass (API level, since the UI cannot be seen here)

- [ ] Backend starts clean
- [ ] Auth flow
- [ ] Curriculum endpoints
- [ ] Lesson reader payload
- [ ] Test engine start + server-side expiry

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
