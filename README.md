# AptiIQ Full Stack

Aptitude learning platform with a React frontend and a TypeScript API backend. The app supports student, teacher, and admin workflows for learning, practice tests, classes, progress tracking, analytics, notifications, and tournaments.

## Project layout

- `Frontend Apti!Q/` — React 19, TypeScript, and Vite frontend
- `backend/` — Express API, Prisma/PostgreSQL data layer, Redis jobs, and Socket.IO events

## Run locally

You need Node.js/npm, PostgreSQL, and Redis. The backend README has Docker setup and API details.

1. Configure the backend:
   - Copy `backend/.env.example` to `backend/.env` and set the local database, Redis, and authentication values.
   - From `backend/`, run `npm install`, `npx prisma generate`, `npx prisma migrate dev`, then `npm run dev`.
2. Configure the frontend:
   - Copy `Frontend Apti!Q/.env.example` to `Frontend Apti!Q/.env`.
   - Set `VITE_API_URL` to `http://localhost:3000/api`. Set `VITE_GOOGLE_CLIENT_ID` only if using Google sign-in.
   - From `Frontend Apti!Q/`, run `npm install` and `npm run dev`.

The Vite development server defaults to `http://localhost:5173`.

## Useful documentation

- [Backend setup and API](backend/README.md)
- [Frontend setup](Frontend%20Apti!Q/README.md)
- [Frontend deployment](Frontend%20Apti!Q/DEPLOYMENT.md)
- [Google OAuth setup](Frontend%20Apti!Q/GOOGLE_OAUTH_SETUP.md)
- [Real-time feature testing](TESTING_REAL_TIME_FEATURES.md)
