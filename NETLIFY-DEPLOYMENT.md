# WATCH NEW — Netlify Deployment (Free Plan)

This project is prepared to deploy on **Netlify** while preserving the existing WATCH NEW frontend, data model, and API behavior.

## What was adapted

- Existing frontend remains in `public/` (no redesign/rebuild).
- Existing Node server logic was refactored into `app.mjs` (request handler) and a thin local runner `server.mjs`.
- Netlify Functions wrapper: `netlify/functions/api.mjs`.
- Netlify config: `netlify.toml`.
- SPA routing is handled by Netlify redirects to `index.html`.
- `/api/*`, `/robots.txt`, and `/sitemap.xml` are routed to the Netlify Function.

## Netlify settings

- **Repository:** `tpledition-design/watch-new`
- **Branch:** `main`
- **Build command:** `npm run build`
- **Publish directory:** `public`
- **Functions directory:** `netlify/functions` (from `netlify.toml`)

## Required Netlify environment variables

Set these in Netlify UI: **Site configuration → Environment variables**.

### Required for production

- `NODE_ENV=production`
- `PUBLIC_URL=https://<your-netlify-site>.netlify.app` (or your custom domain)
- `SESSION_SECRET=<long-random-secret>`
- `DATABASE_URL=<shared Postgres connection string>` **recommended for persistence**

### Database options (choose one)

**Option A (recommended): External/shared PostgreSQL** (Supabase/Neon/existing Render Postgres/external Postgres)
- `DATABASE_URL=...`
- `DIRECT_URL=...` (optional; only if your provider gives a direct URL)
- `DATABASE_SSL=true` (set `false` only for local/non-SSL DB)

**Option B: Turso/libSQL** (only if intentionally used)
- `TURSO_DATABASE_URL=libsql://...`
- `TURSO_AUTH_TOKEN=...`

### Optional
- `SITE_URL=` (legacy fallback; `PUBLIC_URL` preferred)
- `UPLOAD_DIR=uploads` (local cache only; not persistent on Netlify)

## Important persistence warning (Netlify)

Netlify Functions are serverless and **do not provide persistent local disk**.
The app supports local JSON fallback (`data/db.json`) for local/dev use, but on Netlify you must use a **shared external database** (`DATABASE_URL` or Turso) for all writes; otherwise admin mutations return an explicit configuration error instead of silently losing data.

The existing uploaded media files (`data/uploads/`, ~59 MB) are **not** bundled into the Netlify Function (function bundles have a 50 MB limit). The app already supports storing upload bytes in the shared database `watchnew_blobs` table and serving them through `/api/uploads/<id>`. Before going live:

1. Set `DATABASE_URL` (or `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`) locally to the same shared DB used by Netlify.
2. Run `npm run migrate:uploads` once to copy the 35 existing upload files into `watchnew_blobs` (`INSERT ... ON CONFLICT DO NOTHING`; non-destructive).
3. Verify `/api/uploads/<id>` returns the expected images on the live Netlify site.

All new admin uploads are then written to and served from the shared database automatically. No external object storage is required.

## Deploy steps (Netlify UI)

1. Push code to GitHub `main`.
2. In Netlify: **Add new site → Import an existing project → GitHub**.
3. Select `tpledition-design/watch-new`.
4. Confirm build settings:
   - Build command: `npm run build`
   - Publish directory: `public`
5. Add environment variables (above).
6. Deploy.
7. Open the site and test `/api/health`.

## Local run (unchanged)

```bat
npm install
npm start
```

or `start.bat`.

## Post-deploy verification checklist

- `/` loads homepage
- `/movies`, `/series`, `/watch/:slug` routes load (SPA refresh works)
- `/api/health` returns `{ status: "ok" }`
- `/api/public` returns movies/series/settings
- Login works (`/api/login`)
- Admin login and dashboard work
- Movie details/playback links work
- Existing `/api/uploads/*` images load
- Mobile layout works

## Safety notes

- Do **not** commit `.env`.
- Do **not** run destructive DB operations.
- Keep Render DB/data untouched until Netlify is verified.
