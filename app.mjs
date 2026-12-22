/**
 * Watch New — full-stack server.
 * When DATABASE_URL is set, data and uploaded images live in shared Postgres.
 * Otherwise data lives in data/db.json for local/offline use.
 */
import http from "node:http";
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, createReadStream, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_CANDIDATES = [
  MODULE_DIR,
  process.cwd(),
  path.resolve(MODULE_DIR, ".."),
  path.resolve(MODULE_DIR, "../.."),
  path.resolve(MODULE_DIR, "../../.."),
  process.env.LAMBDA_TASK_ROOT || "",
].filter(Boolean);
const ROOT = ROOT_CANDIDATES.find((dir) => existsSync(path.join(dir, "data", "db.json"))) ||
  ROOT_CANDIDATES.find((dir) => existsSync(path.join(dir, "public", "index.html"))) || MODULE_DIR;
const PUBLIC = path.join(ROOT, "public");
const DATA = path.join(ROOT, "data");
const DB_FILE = path.join(DATA, "db.json");
const UPLOADS = path.join(DATA, "uploads");
const UPLOAD_FALLBACKS = [UPLOADS, ...(process.env.UPLOAD_DIR ? [path.resolve(process.env.UPLOAD_DIR)] : [])]
  .filter((dir, index, list) => list.indexOf(dir) === index);
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const DATA_TABLE = "watchnew_app_data";
const BLOB_TABLE = "watchnew_blobs";

const ARRAY_COLLECTIONS = [
  "movies", "series", "seasons", "episodes", "genres", "categories",
  "images", "users", "sessions", "watchHistory", "favorites", "watchlist",
  "comments", "emailTokens", "resetTokens",
];
const META_KEYS = ["seededAt", "source"];

const isProduction = Boolean(process.env.NETLIFY) || process.env.NODE_ENV === "production";
const PRODUCTION_DB_ERROR = "Production database credentials are missing. Set DATABASE_URL (PostgreSQL, Prisma-compatible postgresql://user:password@host:5432/db?sslmode=require) or TURSO_DATABASE_URL + TURSO_AUTH_TOKEN in Netlify environment variables. Refusing to fall back to local JSON storage (data/db.json).";

let driver = null;
const tursoUrl = process.env.TURSO_DATABASE_URL ||
  (String(process.env.DATABASE_URL || "").startsWith("libsql://") ? process.env.DATABASE_URL : null);

if (String(process.env.DATABASE_URL || "").startsWith("prisma+postgres://")) {
  throw new Error("DATABASE_URL uses a Prisma Accelerate URL (prisma+postgres://), which is not supported by the node-postgres driver. Use a standard postgresql://...?sslmode=require connection string.");
}
if (isProduction && !tursoUrl && !process.env.DATABASE_URL) {
  throw new Error(PRODUCTION_DB_ERROR);
}

if (tursoUrl) {
  const { createClient } = await import("@libsql/client");
  driver = {
    kind: "libsql",
    client: createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN || undefined }),
  };
} else if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
    max: 5,
  });
  pool.on("error", (error) => console.error("Postgres pool error:", error.message));
  driver = { kind: "postgres", pool };
}

const normalizeSql = (sql) =>
  driver?.kind === "libsql" ? String(sql).replace(/\$\d+/g, "?") : sql;

const normalizeArgs = (args = []) => {
  if (driver?.kind !== "libsql") return args;
  return args.map((value) => {
    if (value === null || typeof value === "number" || typeof value === "bigint") return value;
    if (Buffer.isBuffer(value)) return new Uint8Array(value);
    if (value instanceof Uint8Array) return value;
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  });
};

const query = async (sql, params = []) => {
  if (!driver) throw new Error("No database driver configured.");
  if (driver.kind === "postgres") return driver.pool.query(sql, params);
  const result = await driver.client.execute({ sql: normalizeSql(sql), args: normalizeArgs(params) });
  return { rows: result.rows, rowCount: result.rows.length };
};

const withTransaction = async (fn) => {
  if (!driver) return fn(query);
  if (driver.kind === "postgres") {
    const client = await driver.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn((sql, params = []) => client.query(sql, params));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* keep original error */ }
      throw error;
    } finally {
      client.release();
    }
  }
  const tx = await driver.client.transaction();
  try {
    const result = await fn((sql, params = []) =>
      tx.execute({ sql: normalizeSql(sql), args: normalizeArgs(params) })
        .then((r) => ({ rows: r.rows, rowCount: r.rows.length })));
    await tx.commit();
    return result;
  } catch (error) {
    try { await tx.rollback(); } catch { /* keep original error */ }
    throw error;
  }
};

import bcrypt from "bcryptjs";

const emptyDb = () => ({
  movies: [], series: [], seasons: [], episodes: [], genres: [], categories: [],
  images: [], users: [], sessions: [], watchHistory: [], favorites: [], watchlist: [],
  comments: [], emailTokens: [], resetTokens: [], settings: {}, seededAt: null, source: null,
});

let db = emptyDb();

const reloadData = async () => {
  if (!driver) return;
  const result = await query("SELECT collection, id, data FROM " + DATA_TABLE + " ORDER BY collection, position");
  const fresh = emptyDb();
  for (const row of result.rows) {
    let value = row.data;
    if (driver.kind === "libsql" && typeof value === "string") {
      try { value = JSON.parse(value); } catch { /* keep raw string */ }
    }
    if (row.collection === "settings") fresh.settings = value || {};
    else if (row.collection === "meta") fresh[row.id] = value;
    else if (ARRAY_COLLECTIONS.includes(row.collection)) fresh[row.collection].push(value);
  }
  db = fresh;
};

const withRetry = async (fn, attempts = 5) => {
  let last;
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); }
    catch (error) { last = error; await new Promise((resolve) => setTimeout(resolve, 500 * (i + 1))); }
  }
  throw last;
};

const writeData = async (collections = []) => {
  if (!driver) {
    const tmp = `${DB_FILE}.tmp`;
    writeFileSync(tmp, JSON.stringify(db, null, 2));
    renameSync(tmp, DB_FILE);
    return;
  }
  const names = (Array.isArray(collections) && collections.length ? collections : Array.isArray(collections) ? [] : [collections]);
  const targets = names.length ? names : [...ARRAY_COLLECTIONS, "settings", "meta"];
  // Upsert rows individually and delete only stale IDs so concurrent serverless
  // instances cannot wipe out each other's newly written records.
  const upsert = "INSERT INTO " + DATA_TABLE + " (collection, id, position, data) VALUES ($1, $2, $3, $4) " +
    "ON CONFLICT (collection, id) DO UPDATE SET position = EXCLUDED.position, data = EXCLUDED.data";
  await withTransaction(async (run) => {
    for (const name of targets) {
      const rows = [];
      if (name === "settings") {
        rows.push(["__settings__", 0, JSON.stringify(db.settings || {})]);
      } else if (name === "meta") {
        for (const key of META_KEYS) {
          if (db[key] !== undefined) rows.push([key, 0, JSON.stringify(db[key])]);
        }
      } else if (ARRAY_COLLECTIONS.includes(name)) {
        for (const [index, row] of (db[name] || []).entries()) {
          rows.push([row.id || `${name}-${index}`, index, JSON.stringify(row)]);
        }
      } else continue;
      for (const [id, position, data] of rows) {
        await run(upsert, [name, id, position, data]);
      }
      const keepIds = rows.map(([id]) => id);
      let deleteSql = "DELETE FROM " + DATA_TABLE + " WHERE collection = $1";
      const params = [name];
      if (keepIds.length) {
        deleteSql += " AND id NOT IN (" + keepIds.map((_, i) => "$" + (i + 2)).join(", ") + ")";
        params.push(...keepIds);
      }
      await run(deleteSql, params);
    }
  });
};

const save = async (collections = []) => {
  if (!driver) {
    if (isProduction) throw new Error(PRODUCTION_DB_ERROR);
    const tmp = `${DB_FILE}.tmp`;
    writeFileSync(tmp, JSON.stringify(db, null, 2));
    renameSync(tmp, DB_FILE);
    return;
  }
  await withRetry(() => writeData(collections));
};

export const initData = async () => {
  if (!driver) {
    if (isProduction) throw new Error(PRODUCTION_DB_ERROR);
    try { mkdirSync(UPLOADS, { recursive: true }); } catch { /* read-only local cache */ }
    if (!existsSync(DB_FILE)) {
      throw new Error("Database missing. Run: node seed.mjs <backup-directory> or set DATABASE_URL.");
    }
    db = JSON.parse(readFileSync(DB_FILE, "utf8"));
    console.log("Data: " + DB_FILE);
    return;
  }
  const dataColumn = driver.kind === "postgres" ? "data JSONB NOT NULL" : "data TEXT NOT NULL";
  const blobColumn = driver.kind === "postgres" ? "data BYTEA NOT NULL" : "data BLOB NOT NULL";
  await query(
    "CREATE TABLE IF NOT EXISTS " + DATA_TABLE + " (" +
    "collection TEXT NOT NULL, id TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, " + dataColumn + ", " +
    "PRIMARY KEY (collection, id))"
  );
  await query(
    "CREATE TABLE IF NOT EXISTS " + BLOB_TABLE + " (" +
    "id TEXT PRIMARY KEY, file_name TEXT NOT NULL, mime_type TEXT NOT NULL, " + blobColumn + ", created_at TEXT NOT NULL)"
  );
  await reloadData();
  const empty = ARRAY_COLLECTIONS.every((key) => !db[key]?.length) && !Object.keys(db.settings || {}).length;
  if (empty) {
    const seed = existsSync(DB_FILE) ? JSON.parse(readFileSync(DB_FILE, "utf8")) : {};
    db = { ...emptyDb(), ...seed };
    await save();
    console.log("Seeded shared database from data/db.json");
  }
  console.log("Data: " + (driver.kind === "libsql" ? "Turso/libSQL (shared)" : "Postgres (shared)"));
};

let _initPromise;
export const initDataOnce = () => (_initPromise ||= initData());

if (driver) {
  setInterval(() => {
    withRetry(reloadData, 3).catch((error) => console.error("Refresh failed:", error.message));
  }, 5000).unref();
}

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(body));
};

const publicUser = (user) => {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
};

const commentView = (comment, viewer) => {
  const author = db.users.find((user) => user.id === comment.userId);
  return {
    id: comment.id,
    movieId: comment.movieId,
    body: comment.body,
    createdAt: comment.createdAt,
    authorName: author?.name || "WATCH NEW viewer",
    authorAvatar: author?.avatarUrl || null,
    mine: Boolean(viewer && viewer.id === comment.userId),
    canDelete: Boolean(viewer && (viewer.id === comment.userId || viewer.role === "ADMIN")),
  };
};

const getCookies = (req) =>
  Object.fromEntries((req.headers.cookie || "").split(";").filter(Boolean).map((part) => {
    const [key, ...rest] = part.trim().split("=");
    let value = rest.join("=");
    try { value = decodeURIComponent(value); } catch { /* keep raw value */ }
    return [key, value];
  }));

const sessionUser = (req) => {
  const token = getCookies(req).watchnew_session;
  if (!token) return null;
  const session = db.sessions.find((s) => s.token === token && new Date(s.expiresAt) > new Date());
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) || null;
};

const requireAdmin = (req, res) => {
  const user = sessionUser(req);
  if (!user || user.role !== "ADMIN") {
    send(res, 401, { error: "Admin access required." });
    return null;
  }
  return user;
};

const createSession = async (user, res) => {
  const token = crypto.randomBytes(24).toString("hex");
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt) > new Date());
  db.sessions.push({
    id: crypto.randomUUID(), token, userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 864e5).toISOString(),
  });
  await save("sessions");
  res.writeHead(200, {
    "content-type": "application/json; charset=utf-8",
    "set-cookie": `watchnew_session=${token}; Path=/; HttpOnly; SameSite=Lax${isProduction ? "; Secure" : ""}; Max-Age=${30 * 86400}`,
  });
  res.end(JSON.stringify({ user: publicUser(user) }));
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on("data", (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > 45 * 1024 * 1024) {
        tooLarge = true;
        reject(new Error("Image too large for upload. Please use a smaller photo (under 20 MB)."));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); }
      catch { reject(new Error("Invalid JSON body.")); }
    });
    req.on("error", reject);
  });

const COLLECTIONS = {
  movie: "movies", series: "series", season: "seasons", episode: "episodes",
  genre: "genres", category: "categories", user: "users",
};

const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon",
};

const serveStatic = (req, res, pathname) => {
  let rel;
  try { rel = decodeURIComponent(pathname === "/" ? "/index.html" : pathname); }
  catch { return send(res, 400, { error: "Bad request." }); }
  const file = path.join(PUBLIC, path.normalize(rel).replace(/^([/\\]|\.\.[/\\])+/, ""));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: "Forbidden." });
  let target = existsSync(file) && !file.endsWith(path.sep) ? file : path.join(PUBLIC, "index.html");
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { "content-type": mime[ext] || "application/octet-stream", "cache-control": "no-cache" });
  const stream = createReadStream(target);
  stream.on("error", () => { if (!res.headersSent) send(res, 404, { error: "File not found." }); else res.end(); });
  stream.pipe(res);
};

export const handleRequest = async (req, res) => {
  try {
    await initDataOnce();
    const requestUrl = new URL(req.url, `http://${req.headers.host || HOST}`);
    const { pathname } = requestUrl;

    if (pathname === "/api/health") return send(res, 200, { status: "ok", app: "Watch New", storage: driver ? (driver.kind === "libsql" ? "turso" : "postgres") : "json", time: new Date().toISOString() });

    if (pathname === "/api/public" && req.method === "GET") {
      const visible = (items) => items.filter((item) => item.published !== false);
      return send(res, 200, {
        movies: visible(db.movies), series: visible(db.series),
        seasons: visible(db.seasons), episodes: visible(db.episodes),
        genres: db.genres, categories: db.categories, settings: db.settings,
      });
    }

    if (pathname === "/api/session" && req.method === "GET") {
      return send(res, 200, { user: publicUser(sessionUser(req)) });
    }

    if (pathname === "/api/me" && req.method === "GET") {
      const user = sessionUser(req);
      if (!user) return send(res, 401, { error: "Sign in required." });
      return send(res, 200, {
        user: publicUser(user),
        favorites: db.favorites.filter((f) => f.userId === user.id),
        watchlist: db.watchlist.filter((w) => w.userId === user.id),
        history: db.watchHistory.filter((h) => h.userId === user.id).sort((a, b) => String(b.watchedAt).localeCompare(String(a.watchedAt))),
      });
    }

    if (pathname === "/api/register" && req.method === "POST") {
      const { name, email, password } = await readBody(req);
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!name || !cleanEmail || String(password || "").length < 8) return send(res, 400, { error: "Name, email and a password of at least 8 characters are required." });
      if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) return send(res, 400, { error: "That email is already registered." });
      const now = new Date().toISOString();
      const user = { id: crypto.randomUUID(), name: String(name).trim(), email: cleanEmail, passwordHash: bcrypt.hashSync(String(password), 10), role: "USER", avatarUrl: null, emailVerifiedAt: null, createdAt: now, updatedAt: now };
      db.users.push(user);
      await save("users");
      return await createSession(user, res);
    }

    if (pathname === "/api/profile" && req.method === "POST") {
      const user = sessionUser(req);
      if (!user) return send(res, 401, { error: "Sign in required." });
      const { name, password } = await readBody(req);
      if (name) user.name = String(name).trim();
      if (password) {
        if (String(password).length < 8) return send(res, 400, { error: "Password must be at least 8 characters." });
        user.passwordHash = bcrypt.hashSync(String(password), 10);
      }
      user.updatedAt = new Date().toISOString();
      await save("users");
      return send(res, 200, { user: publicUser(user) });
    }

    if (pathname === "/api/collection" && req.method === "POST") {
      const user = sessionUser(req);
      if (!user) return send(res, 401, { error: "Sign in required." });
      const { kind, movieId, seriesId } = await readBody(req);
      const target = kind === "watchlist" ? "watchlist" : "favorites";
      const collection = db[target];
      const key = seriesId ? "seriesId" : "movieId";
      const value = seriesId || movieId;
      if (!value) return send(res, 400, { error: "Select a movie or a series." });
      const index = collection.findIndex((row) => row.userId === user.id && row[key] === value);
      if (index >= 0) collection.splice(index, 1);
      else collection.unshift({ id: crypto.randomUUID(), userId: user.id, [key]: value, createdAt: new Date().toISOString() });
      await save(target);
      return send(res, 200, { ok: true, saved: index < 0 });
    }

    if (pathname === "/api/history" && req.method === "POST") {
      if (!sessionUser(req)) return send(res, 200, { ok: true });
      const user = sessionUser(req);
      const { movieId, episodeId, progressSeconds } = await readBody(req);
      if (!movieId && !episodeId) return send(res, 400, { error: "A movie or episode is required." });
      let row = db.watchHistory.find((h) => h.userId === user.id && (movieId ? h.movieId === movieId : h.episodeId === episodeId));
      if (!row) {
        row = { id: crypto.randomUUID(), userId: user.id, movieId: movieId || null, episodeId: episodeId || null, progressSeconds: 0, watchedAt: new Date().toISOString() };
        db.watchHistory.unshift(row);
      }
      if (progressSeconds !== undefined) row.progressSeconds = Number(progressSeconds) || 0;
      row.watchedAt = new Date().toISOString();
      await save("watchHistory");
      return send(res, 200, { ok: true });
    }

    if (pathname === "/api/comments" && req.method === "GET") {
      const movieId = String(requestUrl.searchParams.get("movieId") || "").trim();
      if (!movieId) return send(res, 400, { error: "A movie is required." });
      const viewer = sessionUser(req);
      const comments = db.comments
        .filter((comment) => comment.movieId === movieId)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .map((comment) => commentView(comment, viewer));
      return send(res, 200, { comments });
    }

    if (pathname === "/api/comments" && req.method === "POST") {
      const user = sessionUser(req);
      if (!user) return send(res, 401, { error: "Sign in to comment." });
      const { movieId, body } = await readBody(req);
      const movie = db.movies.find((item) => item.id === movieId && item.published !== false);
      if (!movie) return send(res, 404, { error: "Movie not found." });
      const text = String(body || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
      if (text.length < 2) return send(res, 400, { error: "Write at least 2 characters." });
      if (text.length > 1000) return send(res, 400, { error: "Comments are limited to 1,000 characters." });
      const recent = db.comments.find((comment) => comment.userId === user.id && comment.movieId === movieId && Date.now() - new Date(comment.createdAt).getTime() < 10000);
      if (recent) return send(res, 429, { error: "Please wait a few seconds before commenting again." });
      const comment = { id: crypto.randomUUID(), movieId, userId: user.id, body: text, createdAt: new Date().toISOString() };
      db.comments.unshift(comment);
      await save("comments");
      return send(res, 200, { ok: true, comment: commentView(comment, user) });
    }

    if (pathname === "/api/comments" && req.method === "DELETE") {
      const user = sessionUser(req);
      if (!user) return send(res, 401, { error: "Sign in required." });
      const { id } = await readBody(req);
      const comment = db.comments.find((item) => item.id === id);
      if (!comment) return send(res, 404, { error: "Comment not found." });
      if (comment.userId !== user.id && user.role !== "ADMIN") return send(res, 403, { error: "You can only delete your own comment." });
      db.comments = db.comments.filter((item) => item.id !== id);
      await save("comments");
      return send(res, 200, { ok: true });
    }

    if (pathname === "/api/login" && req.method === "POST") {
      const { email, password } = await readBody(req);
      const user = db.users.find((u) => u.email.toLowerCase() === String(email || "").toLowerCase());
      if (!user || !bcrypt.compareSync(String(password || ""), user.passwordHash)) {
        return send(res, 401, { error: "Invalid email or password." });
      }
      return await createSession(user, res);
    }

    if (pathname === "/api/logout" && req.method === "POST") {
      const token = getCookies(req).watchnew_session;
      db.sessions = db.sessions.filter((s) => s.token !== token);
      await save("sessions");
      res.writeHead(200, { "content-type": "application/json; charset=utf-8", "set-cookie": `watchnew_session=; Path=/; HttpOnly; SameSite=Lax${isProduction ? "; Secure" : ""}; Max-Age=0` });
      return res.end(JSON.stringify({ ok: true }));
    }

    if (pathname === "/api/admin" && req.method === "GET") {
      if (!requireAdmin(req, res)) return;
      const clean = (items) => items.map(({ passwordHash, ...rest }) => rest);
      return send(res, 200, {
        movies: db.movies, series: db.series, seasons: db.seasons, episodes: db.episodes,
        genres: db.genres, categories: db.categories, images: db.images,
        users: clean(db.users), watchHistory: db.watchHistory, favorites: db.favorites,
        watchlist: db.watchlist, settings: db.settings,
      });
    }

    if (pathname === "/api/admin/save" && req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const { type, item } = await readBody(req);
      if (type === "setting") {
        db.settings[item.key] = item.value;
        await save("settings");
      } else {
        const collection = COLLECTIONS[type];
        if (!collection) return send(res, 400, { error: `Unknown type: ${type}` });
        const record = { ...item };
        if (type === "user") {
          if (record.password) {
            record.passwordHash = bcrypt.hashSync(String(record.password), 10);
            delete record.password;
          }
          record.emailVerifiedAt = record.emailVerifiedAt || new Date().toISOString();
        }
        record.updatedAt = new Date().toISOString();
        const index = db[collection].findIndex((row) => row.id === record.id);
        if (index >= 0) db[collection][index] = { ...db[collection][index], ...record };
        else {
          record.id = record.id || crypto.randomUUID();
          record.createdAt = record.createdAt || new Date().toISOString();
          db[collection].unshift(record);
        }
        await save(collection);
        return send(res, 200, { ok: true, item: publicUser(record) });
      }
      return send(res, 200, { ok: true, item });
    }

    if (pathname === "/api/admin/delete" && req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const { type, id } = await readBody(req);
      const collection = COLLECTIONS[type];
      if (!collection) return send(res, 400, { error: `Unknown type: ${type}` });
      db[collection] = db[collection].filter((row) => row.id !== id);
      const affected = new Set([collection]);
      if (type === "series") {
        const seasonIds = db.seasons.filter((s) => s.seriesId === id).map((s) => s.id);
        db.seasons = db.seasons.filter((s) => s.seriesId !== id);
        db.episodes = db.episodes.filter((e) => !seasonIds.includes(e.seasonId));
        affected.add("seasons");
        affected.add("episodes");
      }
      if (type === "season") {
        db.episodes = db.episodes.filter((e) => e.seasonId !== id);
        affected.add("episodes");
      }
      await save([...affected]);
      return send(res, 200, { ok: true });
    }

    if (pathname === "/api/admin/upload" && req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const { fileName, mimeType, base64 } = await readBody(req);
      if (!/^image\/(jpeg|png|webp|gif)$/.test(mimeType || "")) return send(res, 400, { error: "Only JPEG, PNG, WebP or GIF are allowed." });
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[mimeType];
      const id = crypto.randomUUID();
      const bytes = Buffer.from(String(base64 || ""), "base64");
      if (!bytes.length || bytes.length > 20 * 1024 * 1024) return send(res, 400, { error: "Images must be under 20 MB." });
      const storedName = `${id}.${ext}`;
      if (driver) {
        await withRetry(() => query(
          "INSERT INTO " + BLOB_TABLE + " (id, file_name, mime_type, data, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING",
          [id, storedName, mimeType, bytes, new Date().toISOString()]
        ));
      } else {
        if (isProduction) return send(res, 503, { error: PRODUCTION_DB_ERROR });
        try { mkdirSync(UPLOADS, { recursive: true }); writeFileSync(path.join(UPLOADS, storedName), bytes); } catch (e) { if (!driver) throw e; console.warn("Local upload cache write skipped:", e.message); }
      }
      const image = { id, mimeType, fileName: storedName, createdAt: new Date().toISOString(), originalName: fileName || "upload" };
      db.images.unshift(image);
      await save("images");
      return send(res, 200, { ok: true, image, url: `/api/uploads/${id}` });
    }

    if (pathname === "/api/admin/tools/import" && req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const { csv } = await readBody(req);
      const rows = String(csv || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      let movies = 0, episodes = 0;
      const errors = [];
      rows.forEach((line, index) => {
        if (index === 0 && /^type[,;]\s*key[,;]\s*link/i.test(line)) return;
        const parts = line.split(/[,;]/).map((part) => part.trim());
        const [type, key] = parts;
        const link = parts.slice(2).join(",").trim();
        if (!/^https?:\/\//.test(link)) { errors.push(`Line ${index + 1}: invalid link`); return; }
        if (type === "movie") {
          const movie = db.movies.find((m) => m.slug === key || m.id === key);
          if (!movie) { errors.push(`Line ${index + 1}: movie not found`); return; }
          movie.videoUrl = link; movies++;
        } else if (type === "episode") {
          const episode = db.episodes.find((e) => e.id === key);
          if (!episode) { errors.push(`Line ${index + 1}: episode not found`); return; }
          episode.videoUrl = link; episodes++;
        } else errors.push(`Line ${index + 1}: unknown type "${type}"`);
      });
      const affected = [];
      if (movies) affected.push("movies");
      if (episodes) affected.push("episodes");
      if (affected.length) await save(affected);
      return send(res, 200, { ok: true, movies, episodes, errorCount: errors.length, errors: errors.slice(0, 20) });
    }

    if (pathname === "/api/admin/tools/cleanup" && req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const { apply } = await readBody(req);
      const referenced = new Set();
      const add = (url) => {
        if (typeof url === "string" && url.includes("/api/uploads/")) referenced.add(url.split("/api/uploads/")[1]);
      };
      for (const item of [...db.movies, ...db.series, ...db.seasons, ...db.episodes, ...db.users]) {
        for (const key of ["posterUrl", "backdropUrl", "avatarUrl", "videoUrl"]) add(item[key]);
      }
      const unused = db.images.filter((image) => !referenced.has(image.fileName) && !referenced.has(image.id));
      if (apply === true) {
        for (const image of unused) {
          const file = path.join(UPLOADS, image.fileName);
          if (existsSync(file)) { try { unlinkSync(file); } catch { /* keep going */ } }
          if (driver) {
            try { await query("DELETE FROM " + BLOB_TABLE + " WHERE id = $1", [image.id]); } catch { /* keep going */ }
          }
        }
        db.images = db.images.filter((image) => !unused.includes(image));
        await save("images");
        return send(res, 200, { ok: true, applied: true, scanned: db.images.length + unused.length, removed: unused.length, kept: db.images.length });
      }
      return send(res, 200, {
        ok: true, applied: false, scanned: db.images.length,
        unused: unused.length,
        files: unused.slice(0, 50).map((image) => ({ id: image.id, name: image.originalName || image.fileName })),
      });
    }

    const uploadMatch = /^\/api\/uploads\/([0-9a-f-]+)$/.exec(pathname);
    if (uploadMatch && req.method === "GET") {
      const image = db.images.find((i) => i.id === uploadMatch[1]);
      if (!image) return send(res, 404, { error: "Image not found." });
      if (driver) {
        try {
          const blob = await query("SELECT mime_type, data FROM " + BLOB_TABLE + " WHERE id = $1", [uploadMatch[1]]);
          if (blob.rowCount) {
            const bytes = driver.kind === "libsql" ? Buffer.from(blob.rows[0].data) : blob.rows[0].data;
            res.writeHead(200, { "content-type": blob.rows[0].mime_type || image.mimeType, "cache-control": "public, max-age=3600" });
            return res.end(bytes);
          }
        } catch (error) {
          console.error("Blob lookup failed, trying local file:", error.message);
        }
      }
      if (isProduction && driver) return send(res, 404, { error: "Image not found." });
      const name = path.basename(image.fileName || "");
      const file = UPLOAD_FALLBACKS.map((dir) => path.join(dir, name)).find((p) => existsSync(p));
      if (!file) return send(res, 404, { error: "Image not found." });
      res.writeHead(200, { "content-type": image.mimeType, "cache-control": "public, max-age=3600" });
      return res.end(readFileSync(file));
    }

    if (pathname === "/api/view" && req.method === "POST") {
      const { id } = await readBody(req);
      const movie = db.movies.find((m) => m.id === id);
      if (movie) { movie.views = (movie.views || 0) + 1; await save("movies"); }
      return send(res, 200, { ok: true });
    }

    if (pathname === "/robots.txt" && req.method === "GET") {
      const base = (process.env.PUBLIC_URL || process.env.SITE_URL || process.env.URL || process.env.DEPLOY_PRIME_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" });
      return res.end(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${base}/sitemap.xml\n`);
    }

    if (pathname === "/sitemap.xml" && req.method === "GET") {
      const base = (process.env.PUBLIC_URL || process.env.SITE_URL || process.env.URL || process.env.DEPLOY_PRIME_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
      const xmlEscape = (value) => String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
      const entries = [
        { path: "/", lastmod: null },
        { path: "/movies", lastmod: null },
        { path: "/series", lastmod: null },
        { path: "/categories", lastmod: null },
        { path: "/help", lastmod: null },
        { path: "/about", lastmod: null },
        ...db.movies.filter((m) => m.published !== false && m.slug).map((m) => ({ path: `/movie/${encodeURIComponent(m.slug)}`, lastmod: m.updatedAt || m.createdAt })),
        ...db.series.filter((s) => s.published !== false && s.slug).map((s) => ({ path: `/series/${encodeURIComponent(s.slug)}`, lastmod: s.updatedAt || s.createdAt })),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map((e) => `<url><loc>${xmlEscape(base + e.path)}</loc>${e.lastmod ? `<lastmod>${xmlEscape(String(e.lastmod).slice(0, 10))}</lastmod>` : ""}</url>`).join("")}</urlset>`;
      res.writeHead(200, { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" });
      return res.end(xml);
    }

    if (pathname.startsWith("/api/")) return send(res, 404, { error: "Not found." });
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "Method not allowed." });
    return serveStatic(req, res, pathname);
  } catch (error) {
    console.error(error);
    // Never expose database connection strings or internal errors to clients in production.
    if (!res.headersSent) send(res, 500, { error: isProduction ? "Server error." : (error.message || "Server error.") });
  }
};


export const createAppServer = () => http.createServer(async (req, res) => { await handleRequest(req, res); });
export { db, PORT, HOST };
