# WATCH NEW — Netlify Deployment (Free Plan)

This project is deployed on **Netlify** while preserving the existing WATCH NEW frontend, data model, API behavior, and all existing environment variables.

## What was adapted

- Existing frontend remains in `public/` (cinematic redesign preserved).
- Existing Node server logic was refactored into `app.mjs` (request handler) and a thin local runner `server.mjs`.
- Netlify Functions wrapper: `netlify/functions/api.mjs`.
- Netlify config: `netlify.toml` (build/publish/functions/redirects/Secrets Scanning omit keys).
- Prisma-compatible PostgreSQL schema (inspection only): `prisma/schema.prisma`.
- Environment validation: `scripts/validate-env.mjs` (runs automatically during `npm run build`).
- Static Prisma/PostgreSQL audit: `scripts/check-prisma.mjs` (`npm run prisma:check`, also part of `npm test`).
- PWA assets: `public/icons/icon-192.png` and `public/icons/icon-512.png` (validated during build).

## Netlify build settings

- **Repository:** `tpledition-design/watch-new`
- **Branch:** `main`
- **Build command:** `npm run build`
- **Publish directory:** `public`
- **Functions directory:** `netlify/functions` (from `netlify.toml`)

## Environment variables (mirrors local `.env`)

`.env` stays local and is excluded from Git (`.gitignore`). `.env.example` contains **no real credentials**. All values below must be entered manually in **Netlify UI → Site configuration → Environment variables**; none are invented or committed here.

| Key | Local `.env` purpose | Netlify production |
|---|---|---|
| `NODE_ENV` | `development` | `production` (set by Netlify) |
| `HOST` | local bind address (`127.0.0.1`) | ignored by serverless runtime |
| `PORT` | local port (`3000`) | ignored by serverless runtime |
| `PUBLIC_URL` | local URL for robots/sitemap | **set manually**: `https://<your-site>.netlify.app` (or custom domain) |
| `SITE_URL` | optional legacy URL fallback | optional (leave blank) |
| `DATABASE_URL` | blank = local `data/db.json` | **required manually**: Prisma-compatible PostgreSQL URL |
| `DIRECT_URL` | optional direct DB URL | optional: direct (non-pooled) URL for Prisma migrations |
| `DATABASE_SSL` | `true` | `true` (set `false` only for local non-SSL DB) |
| `TURSO_DATABASE_URL` | optional Turso alternative | optional: use INSTEAD of `DATABASE_URL` |
| `TURSO_AUTH_TOKEN` | optional Turso token | required if using `TURSO_DATABASE_URL` |
| `SESSION_SECRET` | blank locally | **required manually**: long random value (32+ chars) |
| `UPLOAD_DIR` | local upload/cache folder | local-only; ignored in production |

### Must be configured manually in Netlify (no credentials invented)

1. `DATABASE_URL` — `postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require` (shared PostgreSQL; e.g. existing Render/Supabase/Neon Postgres). For a pooler (PgBouncer/Supabase transaction pooler), include `?pgbouncer=true&sslmode=require` and set `DIRECT_URL` to the direct connection.
2. `SESSION_SECRET` — generate a long random secret locally and paste into Netlify UI.
3. `PUBLIC_URL` — final Netlify site URL.
4. Optional: `DIRECT_URL`, `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (only if choosing Turso instead of PostgreSQL), `SECRETS_SCAN_OMIT_KEYS`.

### PostgreSQL / Prisma notes

- `prisma/schema.prisma` maps the two existing tables (`watchnew_app_data`, `watchnew_blobs`) to Prisma models using `env("DATABASE_URL")` (and optional `directUrl = env("DIRECT_URL")` for poolers). It is **inspection-only**: no Prisma Client generation or Prisma migration is needed to build or run WATCH NEW (the runtime uses `pg` / `@libsql/client`). `npm run prisma:check` statically verifies schema/table/env parity without connecting to a database.
- Use a **standard PostgreSQL URL** (`postgresql://` / `postgres://`). `prisma+postgres://` (Prisma Accelerate) URLs are rejected with a clear error because the app uses `node-postgres`.
- `npm run build` validates env-var syntax and static assets; it **does not connect to the database**. Only runtime requests connect, and production requires valid shared-DB credentials.
- Do **not** run `prisma migrate dev` or `prisma db push` against production. The app creates its tables non-destructively with `CREATE TABLE IF NOT EXISTS`; existing movies, images, users, sessions, and settings must not be overwritten.

### Missing production database credentials

When `NETLIFY=true` or `NODE_ENV=production`, `scripts/validate-env.mjs` (build) and `app.mjs` (runtime) fail with a clear error instead of silently loading `data/db.json`:

> `Production database credentials are missing. Set DATABASE_URL (...) or TURSO_DATABASE_URL + TURSO_AUTH_TOKEN in Netlify environment variables. Refusing to fall back to local JSON storage (data/db.json).`

Local development (`NODE_ENV=development`, no `NETLIFY`) continues to work with `data/db.json`.

### Netlify Secrets Scanning (no global disable)

`netlify.toml` sets `SECRETS_SCAN_OMIT_KEYS` to omit **only non-sensitive configuration keys** that can cause false positives:

```
NODE_ENV,HOST,PORT,PUBLIC_URL,SITE_URL,DATABASE_SSL,UPLOAD_DIR
```

Secrets Scanning remains **enabled globally**. Sensitive keys (`DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `TURSO_AUTH_TOKEN`, `TURSO_DATABASE_URL`) are deliberately **not** omitted, and `scripts/validate-env.mjs` rejects any omit list that includes them.

If Netlify flags a non-sensitive key when saving it in the UI, first save `SECRETS_SCAN_OMIT_KEYS` with the same non-sensitive list in **Site configuration → Environment variables**, then save the key (UI-level scanning happens before `netlify.toml` is read). Never set `SECRETS_SCAN_ENABLED=false`.

## Persistent uploads in production

Netlify functions have no persistent local disk. In production, all uploads are written to and served from the shared database `watchnew_blobs` table (`BYTEA`/`BLOB`), never from `/tmp` or `UPLOAD_DIR`:

1. Set `DATABASE_URL` (or Turso) locally to the **same shared DB** used by Netlify.
2. Run `npm run migrate:uploads` once to copy the 35 existing `data/uploads/*` files (~59 MB) into `watchnew_blobs` (`INSERT ... ON CONFLICT DO NOTHING`, non-destructive, safe to re-run).
3. Verify `/api/uploads/<id>` on the live site.

`UPLOAD_DIR` is only a local dev cache setting and is ignored in production.

## Validation, tests, and build

```bat
npm run validate:env
npm run prisma:check
npm run check
npm test
npm run build
```

- `validate:env` checks types/URLs, Prisma-compatible DB URL format, required production secrets, conflicting DB backends, and Secrets Scanning omit-list safety (prints key names/status only, never values).
- `check` runs JS syntax checks for all modules.
- `test` runs environment validation cases + the Netlify Function adapter smoke test.
- `build` validates environment variables before the Netlify build check.

## Deploy steps

1. Push code to GitHub `main` (only safe config files; no `.env` or secrets).
2. In Netlify: **Add new site → Import an existing project → GitHub → `tpledition-design/watch-new`**.
3. Confirm build settings above (read from `netlify.toml`).
4. Add the required environment variables manually in Netlify UI.
5. Deploy, then run `npm run migrate:uploads` against the shared DB.
6. Verify `/api/health`, `/api/public`, `/robots.txt`, `/sitemap.xml`, `/api/uploads/<id>`, `/admin`, and SPA routes.

## Safety notes

- Never commit `.env` or real secrets.
- Never run destructive DB migrations or delete existing data.
- Keep the existing Render service/DB intact until Netlify is fully verified.
