# PandaEdu Frontend

React 18 + Vite 5 + React Router 6 + Axios.

## Setup
1. `npm install`
2. `cp .env.example .env` (set `VITE_API_URL`)
3. `npm run dev` then open http://localhost:5173

## Environment variables
| Name | Purpose |
|---|---|
| `VITE_API_URL` | Backend base URL including `/api/v1`. Public: never put secrets here. |

## Auth flow
- `api/api.js`: Axios instance, adds `Authorization: Bearer <token>`, on 401 (except login) clears the session and fires `auth:logout`.
- `api/authApi.js`: `login(email, password)` returns `{ user, token }`.
- `context/AuthContext.jsx`: holds `user` and `token`, restores them from localStorage (`pandaEduToken`, `pandaEduUser`) unless the JWT has expired.
- `components/ProtectedRoute.jsx`: login check plus optional `allowedRoles`.
- Role homes: `/admin`, `/teacher`, `/student`.
