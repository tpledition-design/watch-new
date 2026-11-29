/**
 * Watch New — local full-stack server.
 * No external services: data lives in data/db.json, images in data/uploads.
 * Run: node server.mjs   (or double-click start.bat)
 */
import http from "node:http";
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, createReadStream, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, "public");
const DATA = path.join(ROOT, "data");
const DB_FILE = path.join(DATA, "db.json");
const UPLOADS = path.join(DATA, "uploads");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";

if (!existsSync(DB_FILE)) {
  console.error("Database missing. Run: node seed.mjs <backup-directory>");
  process.exit(1);
}
mkdirSync(UPLOADS, { recursive: true });

const nodeRequire = createRequire(import.meta.url);
const bcryptPaths = [
  path.join(process.env.USERPROFILE || process.env.HOME || "", "agasobanuyenew.com", "node_modules", "bcryptjs"),
  path.join(ROOT, "node_modules", "bcryptjs"),
];
let bcrypt;
for (const candidate of bcryptPaths) {
  try { bcrypt = nodeRequire(candidate); break; } catch { /* try next */ }
}
if (!bcrypt) {
  console.error("bcryptjs not found. Run: npm install bcryptjs");
  process.exit(1);
}

let db = JSON.parse(readFileSync(DB_FILE, "utf8"));

const save = () => {
  const tmp = `${DB_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, DB_FILE);
};

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(body));
};

const publicUser = (user) => {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
};

const getCookies = (req) =>
  Object.fromEntries((req.headers.cookie || "").split(";").filter(Boolean).map((part) => {
    const [key, ...rest] = part.trim().split("=");
    return [key, decodeURIComponent(rest.join("="))];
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

const createSession = (user, res) => {
  const token = crypto.randomBytes(24).toString("hex");
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt) > new Date());
  db.sessions.push({
    id: crypto.randomUUID(), token, userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 864e5).toISOString(),
  });
  save();
  res.writeHead(200, {
    "content-type": "application/json; charset=utf-8",
    "set-cookie": `watchnew_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 86400}`,
  });
  res.end(JSON.stringify({ user: publicUser(user) }));
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 45 * 1024 * 1024) {
        reject(new Error("Body too large (max 45 MB)."));
        req.destroy();
      } else chunks.push(chunk);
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
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon",
};

const serveStatic = (req, res, pathname) => {
  let rel = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
  const file = path.join(PUBLIC, path.normalize(rel).replace(/^([/\\]|\.\.[/\\])+/, ""));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: "Forbidden." });
  let target = existsSync(file) && !file.endsWith(path.sep) ? file : path.join(PUBLIC, "index.html");
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, { "content-type": mime[ext] || "application/octet-stream", "cache-control": "no-cache" });
  const stream = createReadStream(target);
  stream.on("error", () => { if (!res.headersSent) send(res, 404, { error: "File not found." }); else res.end(); });
  stream.pipe(res);
};

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, `http://${req.headers.host || HOST}`);

    if (pathname === "/api/health") return send(res, 200, { status: "ok", app: "Watch New", time: new Date().toISOString() });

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
      save();
      return createSession(user, res);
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
      save();
      return send(res, 200, { user: publicUser(user) });
    }

    if (pathname === "/api/collection" && req.method === "POST") {
      const user = sessionUser(req);
      if (!user) return send(res, 401, { error: "Sign in required." });
      const { kind, movieId, seriesId } = await readBody(req);
      const collection = kind === "watchlist" ? db.watchlist : db.favorites;
      const key = seriesId ? "seriesId" : "movieId";
      const value = seriesId || movieId;
      if (!value) return send(res, 400, { error: "Select a movie or a series." });
      const index = collection.findIndex((row) => row.userId === user.id && row[key] === value);
      if (index >= 0) collection.splice(index, 1);
      else collection.unshift({ id: crypto.randomUUID(), userId: user.id, [key]: value, createdAt: new Date().toISOString() });
      save();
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
      save();
      return send(res, 200, { ok: true });
    }

    if (pathname === "/api/login" && req.method === "POST") {
      const { email, password } = await readBody(req);
      const user = db.users.find((u) => u.email.toLowerCase() === String(email || "").toLowerCase());
      if (!user || !bcrypt.compareSync(String(password || ""), user.passwordHash)) {
        return send(res, 401, { error: "Invalid email or password." });
      }
      return createSession(user, res);
    }

    if (pathname === "/api/logout" && req.method === "POST") {
      const token = getCookies(req).watchnew_session;
      db.sessions = db.sessions.filter((s) => s.token !== token);
      save();
      res.writeHead(200, { "content-type": "application/json; charset=utf-8", "set-cookie": "watchnew_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" });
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
        save();
        return send(res, 200, { ok: true, item: publicUser(record) });
      }
      save();
      return send(res, 200, { ok: true, item });
    }

    if (pathname === "/api/admin/delete" && req.method === "POST") {
      if (!requireAdmin(req, res)) return;
      const { type, id } = await readBody(req);
      const collection = COLLECTIONS[type];
      if (!collection) return send(res, 400, { error: `Unknown type: ${type}` });
      db[collection] = db[collection].filter((row) => row.id !== id);
      if (type === "series") {
        const seasonIds = db.seasons.filter((s) => s.seriesId === id).map((s) => s.id);
        db.seasons = db.seasons.filter((s) => s.seriesId !== id);
        db.episodes = db.episodes.filter((e) => !seasonIds.includes(e.seasonId));
      }
      if (type === "season") db.episodes = db.episodes.filter((e) => e.seasonId !== id);
      save();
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
      writeFileSync(path.join(UPLOADS, `${id}.${ext}`), bytes);
      const image = { id, mimeType, fileName: `${id}.${ext}`, createdAt: new Date().toISOString(), originalName: fileName || "upload" };
      db.images.unshift(image);
      save();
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
      if (movies || episodes) save();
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
        }
        db.images = db.images.filter((image) => !unused.includes(image));
        save();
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
      const file = path.join(UPLOADS, image.fileName);
      if (!existsSync(file)) return send(res, 404, { error: "Image not found." });
      res.writeHead(200, { "content-type": image.mimeType, "cache-control": "public, max-age=3600" });
      const stream = createReadStream(file);
      stream.on("error", () => { if (!res.headersSent) send(res, 404, { error: "Image not found." }); else res.end(); });
      return stream.pipe(res);
    }

    if (pathname === "/api/view" && req.method === "POST") {
      const { id } = await readBody(req);
      const movie = db.movies.find((m) => m.id === id);
      if (movie) { movie.views = (movie.views || 0) + 1; save(); }
      return send(res, 200, { ok: true });
    }

    if (pathname.startsWith("/api/")) return send(res, 404, { error: "Not found." });
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "Method not allowed." });
    return serveStatic(req, res, pathname);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) send(res, 500, { error: error.message || "Server error." });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Watch New running at http://${HOST}:${PORT}`);
  console.log(`Data: ${DB_FILE}`);
  console.log(`Admin: http://${HOST}:${PORT}/#/admin`);
});
