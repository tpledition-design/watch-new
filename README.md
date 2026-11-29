# Watch New

A new edition of **AGASOBANUYE NEW**, built locally on this PC. It mirrors the
original app's structure — public catalogue, categories, library, watch pages,
help, accounts and a professional admin panel with a dashboard and tools.
No Render, no Cloudflare, no paid database — data lives in `data/db.json` and
images in `data/uploads/`.

## Run it
1. Double-click `start.bat` (or run `cd C:\Users\User\watch-new; node server.mjs`).
2. Public site: **http://127.0.0.1:3000**
3. Admin panel: **http://127.0.0.1:3000/#/admin**
4. Sign in with `tpledition@gmail.com` / `lioneli@1` (the original admin credentials,
   verified with bcrypt against the backup). Viewer account:
   `viewer@agasobanye.local` / `Viewer12345!`.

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
- 32 images (25 MB), stored as files in `data/uploads/`
- 2 users (USER / ADMIN), 7 watch-history records, 4 settings
- 9 sessions, tokens and other records preserved in `data/db.json`

## Re-seed from the backup
```powershell
node seed.mjs "$env:LOCALAPPDATA\Temp\opencode\agasobanye-backup-1795887380424"
```
This replaces `data/db.json` and rewrites the backup images — do not run it after
making edits in the admin panel unless you want to discard them.

## Technical layout
- `server.mjs` — plain Node HTTP server (no Express, no external services), API,
  HttpOnly cookie sessions and bcrypt password checks
- `public/app.js` — single-page app: public site + admin (vanilla JS, hash router)
- `public/styles.css` — professional, responsive dark theme
- `data/db.json` — JSON database, written atomically after every change
- `data/uploads/` — images from the backup or uploaded in the admin panel

The UI is in English. Movie and series content stays exactly as it was in the
original database. Nothing in `C:\Users\User\agasobanuyenew.com` was changed.
