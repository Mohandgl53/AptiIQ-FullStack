# AptiIQ Frontend

The React 19 + Vite single-page application for AptiIQ. It talks to the API in [`../backend`](../backend) for authentication, lessons, tests, analytics, classes, and real-time updates.

## Setup

```bash
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run dev
```

The development server runs at `http://localhost:5173`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | API base URL including `/api` (for example `http://localhost:3000/api`). |
| `VITE_GOOGLE_CLIENT_ID` | No | Google OAuth web client ID. Leave empty to hide Google sign-in. |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Type-check and build to `dist/`. |
| `npm run lint` | Run ESLint. |
| `npm run preview` | Preview the production build. |

## Structure

```
frontend/
├── public/             static assets (logo and favicon)
├── src/
│   ├── app/            providers, router, layouts
│   ├── features/       auth, dashboard, learning, tests, teacher, student, admin
│   ├── services/       API client
│   ├── shared/         reusable UI, hooks, types, constants
│   └── theme/          design tokens
├── index.html
└── vite.config.ts
```

## Deployment

`npm run build` produces a static bundle in `dist/`. Configure `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` in the hosting provider, then serve `index.html` for all routes. See [`../docs/deployment.md`](../docs/deployment.md).
