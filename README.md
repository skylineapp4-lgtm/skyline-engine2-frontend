# Skyline AI — Frontend

Next.js 16 (App Router) UI for Skyline AI. This is the **frontend-only** half of the split system:
it renders the CEO and employee dashboards, login/2FA, and setup screens. All business logic, the
database, jobs, email, AI and payments live in the separate backend project (`skyline-backend`).

## How it talks to the backend

The UI calls relative URLs (`/api/v1/...`, see `lib/api.ts`). `next.config.mjs` proxies those
requests to `BACKEND_URL`:

```
browser → https://your-frontend.vercel.app/api/v1/... → https://your-backend.onrender.com/api/v1/...
```

Because the browser only ever sees the frontend origin, the backend's session and CSRF cookies stay
first-party — no CORS configuration, no `SameSite=None` third-party cookie issues, and `document.cookie`
can read the CSRF token exactly as in the single-app version. Paystack webhooks go **directly** to the
backend URL, never through this proxy.

## Requirements

- Node.js 20.9+ (Node 22 recommended)
- The backend running and reachable at `BACKEND_URL`

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `BACKEND_URL` | Yes | Base URL of the backend API, e.g. `https://skyline-api.onrender.com` (no trailing slash). Read by `next.config.mjs` rewrites at build/start time, so redeploy after changing it. |

Copy `.env.example` to `.env.local` for local development.

## Local development

```bash
pnpm install
cp .env.example .env.local   # set BACKEND_URL=http://localhost:8080
pnpm dev                     # http://localhost:3000
```

Run the backend locally (`pnpm server` in the backend project, port 8080) or point `BACKEND_URL`
at your deployed Render API.

If `BACKEND_URL` is missing, `/api/v1/*` requests return 404 and the UI shows network errors.

## Deploying to Vercel

1. Push this folder to a GitHub repository (or use it as the repo root).
2. Import it in Vercel. Vercel auto-detects Next.js and pnpm (`pnpm-lock.yaml`).
3. Add `BACKEND_URL` = your Render API URL (e.g. `https://skyline-api.onrender.com`) to Production
   (and Preview if desired).
4. Deploy. Then make sure the backend's `APP_BASE_URL` / `FRONTEND_URL` are set to this Vercel URL
   and the backend's `CORS_ORIGINS` includes it when needed.

## Project layout

- `app/` — routes: `/setup`, `/login`, `/ceo/*`, `/employee/*`
- `components/` — shell, auth flow, session provider, shared views, UI primitives
- `lib/api.ts` — typed `fetch` wrapper (`api()`, `useApi()` SWR hook), CSRF header handling
- `lib/money.ts`, `lib/utils.ts` — formatting/util helpers
- `public/` — icons and static assets

## Notes

- No secrets belong in this project. Only `BACKEND_URL` is needed.
- Security headers (HSTS, `X-Frame-Options`, CSP report-only) are set in `next.config.mjs`.
- The backend worker (`pnpm worker` on Render) must be running for emails, research polling,
  deliveries, backups and periodic jobs to execute.
