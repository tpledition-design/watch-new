# WATCH NEW — Hosting Migration (Render -> Netlify)

## Goal
Move WATCH NEW hosting from Render to Netlify (free plan) with minimal risk and no data loss.

## What changed

### Removed / de-rendered
- `render.yaml` removed (Render blueprint no longer used by Netlify).
- Hardcoded Render sitemap/robots base URL replaced with env-driven `PUBLIC_URL`/`SITE_URL`/Netlify URL fallback.

### Added for Netlify
- `netlify.toml` — build/publish/functions/redirects config.
- `netlify/functions/api.mjs` — serverless adapter for existing API/SEO endpoints.
- `app.mjs` — shared app handler (used by local server and Netlify function).
- `scripts/netlify-build.mjs` — build validation.
- `.env.example`, local `.env` template, deployment docs.

### Preserved
- Frontend UI in `public/` (including the new cinematic redesign).
- Data model and API routes in server logic.
- `data/db.json` and `data/uploads/` preserved.
- Auth/session/admin/movie/series/favorites/history/comments flows preserved.

## Architecture note (important)

The original app used a long-running Node HTTP server (`server.mjs`). Netlify Functions are serverless, so the same handler is now executed per request via `netlify/functions/api.mjs`.

This means:
- **Code is portable**.
- **Local disk is not persistent on Netlify**.
- Use a shared DB (`DATABASE_URL` Postgres or Turso) for persistent app data in production.
- Use external object storage for new media uploads in production.

## Data migration / preservation plan

### Database
1. **Backup first** (already done locally before migration; also take provider backup).
2. Keep existing Render Postgres untouched.
3. Reuse the same `DATABASE_URL` in Netlify env vars (or restore a copy to a new Postgres and use that URL).
4. Verify counts before/after:
   - movies 22, series 3, seasons 5, episodes 14, genres 9, categories 6
   - images 35, users 2, sessions/history/favorites/watchlist/comments/settings as currently stored
5. No destructive migrations run automatically by this project.

### Uploads/media
- Current image records point to `/api/uploads/<id>` and files exist in `data/uploads/` (~59 MB total).
- Large binaries are **not** packaged into the Netlify Function (50 MB bundle limit).
- The app stores upload bytes in the shared database `watchnew_blobs` table when `DATABASE_URL`/Turso is configured.
- Run `npm run migrate:uploads` once against the shared DB to copy all 35 existing files into `watchnew_blobs` (non-destructive, safe to re-run).
- All new admin uploads are stored in the same shared DB table; no external object storage is required.

## Rollback

- Keep Render service and DB intact until Netlify is fully verified.
- Git revert the migration commit if needed (`git revert <commit>`), then push.
- Re-point DNS/custom domain back to Render if it was changed.

## Manual actions required (cannot be fully automated without credentials/UI)

- Connect GitHub repo to Netlify in Netlify UI (or provide Netlify auth token/CLI access).
- Add production env vars in Netlify UI (especially `DATABASE_URL` / `SESSION_SECRET` / `PUBLIC_URL`).
- Run `npm run migrate:uploads` against the production shared DB so existing `/api/uploads/*` media resolves on Netlify.
- Confirm the live Netlify URL and run final smoke tests.
