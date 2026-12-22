# Watch New

A new edition of **AGASOBANUYE NEW** — public catalogue, categories, library,
watch pages, help, accounts and a professional admin panel with a dashboard and tools.

Deployed on **Netlify** (GitHub → Netlify Functions) with a shared PostgreSQL or
Turso database for production data/uploads; locally it runs from `data/db.json`
and `data/uploads/`. See `NETLIFY-DEPLOYMENT.md` for environment variables and
deployment steps.

## Run locally
1. Double-click `start.bat` (or run `node server.mjs` in this folder).
2. Public site: **http://127.0.0.1:3000**
3. Admin panel: **http://127.0.0.1:3000/#/admin**
4. Sign in with your existing admin/viewer account from `data/db.json` (do not
   commit credentials or `.env` to Git).

## Public sections (same shape as the original app)
- **Home** — featured titles, new movies, series, live counts
- **Movies / Series** — full catalogue with search and genre filter
- **Categories** — genres and collections with movie counts and filtered views
- **Watch** — movie player and episode player (Google Drive / MEGA / direct links)
- **My library** — favourites, watchlist and continue watching (sign in required)
- **Search** — movies and series
- **Help** — how to watch, video sources, accounts, contact
- **About**, **Sign in**, **Create account**, **My profile** (name/password)

## Admin sections
- **Dashboard** — counts and recent movies
- **Movies / Series / Episodes** — add, edit, delete, publish/unpublish
- **Categories** — genres and collections
- **Images** — upload and copy image URLs for posters/backdrops
- **Users** — manage accounts and roles
- **History** — watch history
- **Tools** — bulk video-link import (`movie,slug,link` / `episode,episodeId,link`)
  and a preview-before-delete scan for unused images
- **Settings** — site name, description, announcement, contact email

## Restored from the backup
- 22 movies, 3 series, 5 seasons, 14 episodes — **nothing was removed**
- 35 images, stored as files in `data/uploads/` (copied to shared DB blobs for Netlify)
- 2 users (USER / ADMIN), watch-history and settings preserved in `data/db.json`

## Re-seed from the backup
```powershell
node seed.mjs "$env:LOCALAPPDATA\Temp\opencode\agasobanye-backup-1795887380424"
```
This replaces `data/db.json` and rewrites the backup images — do not run it after
making edits in the admin panel unless you want to discard them.

## Technical layout
- `app.mjs` — shared HTTP request handler (API, HttpOnly cookie sessions, bcrypt
  password checks, JSON DB or shared Postgres/Turso DB, DB blob uploads)
- `server.mjs` — thin local Node HTTP server (no Express)
- `netlify/functions/api.mjs` — Netlify Functions adapter for the same handler
- `public/app.js` — single-page app: public site + admin (vanilla JS, hash router)
- `public/styles.css` — cinematic responsive dark/gold theme
- `prisma/schema.prisma` — inspection-only Prisma schema for shared tables
- `scripts/validate-env.mjs`, `scripts/check-prisma.mjs`, `scripts/migrate-uploads.mjs`
  — env validation, static Prisma audit, non-destructive upload migration
- `data/db.json` — local JSON database, written atomically after every change
- `data/uploads/` — local image cache; production reads/writes shared DB blobs

The UI is in English. Movie and series content stays exactly as it was in the
original database.
