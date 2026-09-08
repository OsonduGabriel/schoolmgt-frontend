# Registry — School Records frontend

A React (Vite) frontend for the School Records API: auth, students, teachers, classes, subjects, attendance, and results.

## Setup

1. `npm install`
2. `cp .env.example .env` (defaults to `/api/v1`, proxied to the API in dev)
3. Make sure the API is running on `http://localhost:3000` (see its own README) — its `app.js` now calls `app.use(cors())`, so it accepts requests from this app.
4. `npm run dev` and open the printed localhost URL.

## How it's wired to the API

- `src/api/client.js` — a single `fetch` wrapper that prefixes `VITE_API_URL`, attaches `Authorization: Bearer <token>` from `localStorage`, and throws on any `success: false` response.
- `src/api/resource.js` + `src/api/resources.js` — one small module per resource (students, teachers, classes, subjects, attendance, results), each built on the same list/create/update/delete pattern, matching the endpoints in the API's README exactly.
- `src/context/AuthContext.jsx` — stores the logged-in user + token, exposes `login`/`register`/`logout`, and logs the user out automatically if the API ever returns 401 (expired/invalid token).
- `src/components/ProtectedRoute.jsx` — redirects to `/login` if there's no session; can also gate a route to specific roles.
- Pages that create/delete records (Students, Teachers, Classes, Subjects) hide those actions unless `user.role === "admin"`, mirroring the API's own role checks.

## Known API shape notes

- Roles are lowercase on the server: `admin`, `teacher`, `student`.
- There's no `GET /results` (list-all) route — results are only reachable per-student, via `/results/transcript/:studentId` or the report-card route. The Results page reflects that: record + look-up-by-student, no global table.
- Creating a teacher profile assumes a matching user account already exists (per the API's model relationships) — see the note on that page.

## Where to go next

- Add the report-card view (`GET /results/report-card/:studentId/:term/:session`), including its `notify` query param to email it.
- Add pagination once the API supports it (listed under the API's own "Future Improvements").
- Swap `localStorage` token storage for an httpOnly cookie if you move auth server-side.
