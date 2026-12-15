# Deployment

AptiIQ has two deployable parts: a static frontend and a long-running API with PostgreSQL. Redis is optional but recommended for caching in production.

## 1. Deploy the API (Render)

The repository includes `render.yaml`, which defines:

- `aptiiq-api` — Docker web service for `backend/`
- `aptiiq-postgres` — managed PostgreSQL database

Steps:

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select this repository.
3. Set the required environment variables:
   - `CORS_ORIGIN` — the deployed frontend origin, for example `https://aptiiq.vercel.app` (comma-separated for multiple origins)
   - `FRONTEND_URL` — the same origin, used to build password-reset links
   - `GOOGLE_CLIENT_ID` — optional, enables Google sign-in
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — required in production so password-reset emails can be delivered
   - `UPLOADS_DIR` — absolute persistent storage path (defaults to `/tmp/aptiq-uploads` in the blueprint)
4. Deploy. The container runs `npx prisma migrate deploy` before starting the API.
5. Confirm `https://<api-host>/api/health` returns `"status": "ok"`.

### Important production notes

- If you already have Render services created from an earlier version of the blueprint, add `FRONTEND_URL` and the `SMTP_*` variables in the existing service's **Environment** tab; the blueprint keeps the original service names so those resources are not replaced.
- The blueprint's free plan is intended for demos. Free PostgreSQL instances expire and free web instances have ephemeral disks and cold starts. For production, use a paid web service, a persistent disk mounted at `UPLOADS_DIR`, and a managed database.
- Render terminates TLS at its proxy. Keep `TRUST_PROXY_HOPS=1` so rate limiting and `req.ip` behave correctly.
- Set `NODE_ENV=production`. Startup fails when required secrets, `CORS_ORIGIN`, or `UPLOADS_DIR` are missing or unsafe.
- Generate new `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values (32+ characters) instead of reusing development secrets.

### Other hosts

Any container host works. Build `backend/Dockerfile`, provide the variables listed in [`../backend/README.md`](../backend/README.md), apply migrations with `npx prisma migrate deploy`, and mount persistent storage for uploads.

## 2. Deploy the frontend (Vercel)

1. Import the repository in Vercel.
2. Set the project root to `frontend`.
3. Framework preset: **Vite** (build `npm run build`, output `dist`).
4. Add environment variables:
   - `VITE_API_URL` — `https://<api-host>/api`
   - `VITE_GOOGLE_CLIENT_ID` — optional
5. Deploy. `frontend/vercel.json` rewrites all routes to `index.html` for client-side routing.

> If the Vercel project was imported before the `Frontend Apti!Q/` → `frontend/` folder rename, update **Settings → Build & Deploy → Root Directory** to `frontend`, otherwise future builds will fail.

The same `dist/` output works on Netlify, Cloudflare Pages, GitHub Pages, or any static CDN. Configure an SPA fallback so unknown routes serve `index.html`.

## 3. Keeping free tiers awake (optional)

Render free web services sleep after ~15 minutes without traffic, and Neon's free compute suspends after ~5 minutes idle. A periodic request to the API's health endpoint wakes both, because `GET /api/health` runs a database query.

### The free always-on recipe

1. **In-process keep-alive (primary).** When the API runs on Render, `startKeepAlive()` (`backend/src/lib/keepAlive.ts`) starts a cron job inside the server that requests its own `GET /api/health` every 4 minutes. Render sets `RENDER_EXTERNAL_URL` automatically; set `KEEP_ALIVE_MINUTES` (1–14) to tune the interval, or `KEEP_ALIVE_URL` to override the target. Because the health check runs a database query, this keeps both the API and Neon warm without any external service. It cannot *wake* a sleeping server, only prevent sleep.
2. **External wake-up ping (backup).**
   - `.github/workflows/keep-alive.yml` pings `${BACKEND_URL}/api/health` every 5 minutes (defaults to `https://aptiiq-api-live.onrender.com`; override with the repository variable `BACKEND_URL`). GitHub schedules are best-effort and can be delayed.
   - For a reliable wake-up, add a free 4-minute monitor at [cron-job.org](https://cron-job.org) or UptimeRobot for the same URL.
3. **Uptime alert (free):** point UptimeRobot at the same URL with email alerts, so you notice real downtime instead of a warm-but-broken API.

### Quotas to respect

- Render free: 750 instance-hours/month. One service awake 24/7 uses ~730, so avoid running other free services on the same account.
- Neon free: a compute-hour allowance sized for roughly one small always-on compute. It fits, but leaves little headroom for heavy traffic - if you exceed it, let the database scale to zero and accept the ~1 s wake instead of paying.
- If Render runs out of hours, it suspends the service regardless of pings; the same applies to Neon's compute allowance.

A paid Render instance (no sleep) plus Neon scale-to-zero is the better long-term balance once the project matters more than a few dollars a month.

## 4. Post-deployment checklist

- [ ] `GET /api/health` reports the database as healthy.
- [ ] `CORS_ORIGIN` exactly matches the production frontend origin.
- [ ] Auth flows work: register, login, refresh, logout, and (if enabled) Google sign-in.
- [ ] A password-reset request delivers an email with a working link.
- [ ] Uploads succeed and persist across a restart.
- [ ] Frontend deep links resolve instead of returning 404.
- [ ] Secrets exist only in the host's environment settings.
- [ ] The demo seed script has not been run against the production database.
