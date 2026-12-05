# AptiIQ Frontend

The React frontend for the AptiIQ aptitude learning platform. It uses the API in `../backend` for authentication, learning content, tests, progress, and real-time updates.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_URL` to the backend API URL (local default: `http://localhost:3000/api`).
3. Set `VITE_GOOGLE_CLIENT_ID` only if Google sign-in is enabled.
4. Run `npm install`, then `npm run dev`.

Use `npm run build` to create a production build. See the repository root README for full-stack setup and `DEPLOYMENT.md` for frontend hosting options.
