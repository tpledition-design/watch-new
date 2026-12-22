/**
 * WATCH NEW — environment variable validation.
 *
 * Local/dev:  JSON data mode (data/db.json) is allowed when DB credentials are empty.
 * Production: shared DB credentials and SESSION_SECRET are REQUIRED. Missing
 *             credentials fail loudly instead of silently falling back to JSON.
 *
 * Prints key names/status only — never prints secret values.
 *
 * Usage:
 *   node scripts/validate-env.mjs
 *   NETLIFY=true node scripts/validate-env.mjs    # strict production check
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Mirror of .env / .env.example. Local .env never overrides real process.env.
const KNOWN_KEYS = [
  "NODE_ENV", "HOST", "PORT", "PUBLIC_URL", "SITE_URL",
  "DATABASE_URL", "DIRECT_URL", "DATABASE_SSL",
  "TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN",
  "SESSION_SECRET", "UPLOAD_DIR",
];

if (!process.env.NETLIFY && existsSync(path.join(ROOT, ".env"))) {
  for (const line of readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i.exec(line);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

const env = process.env;
const isProduction = Boolean(env.NETLIFY) || env.NODE_ENV === "production";
const errors = [];
const warnings = [];
const status = new Map();

const setStatus = (key, value) => status.set(key, value);
const err = (key, message) => { errors.push(`${key}: ${message}`); setStatus(key, "ERROR"); };
const warn = (key, message) => { warnings.push(`${key}: ${message}`); if (!status.has(key) || status.get(key) !== "ERROR") setStatus(key, "WARN"); };
const ok = (key, detail = "") => { if (!status.has(key) || status.get(key) !== "ERROR") setStatus(key, detail ? `OK (${detail})` : "OK"); };
const val = (key) => String(env[key] || "").trim();

const parseUrl = (raw) => {
  try { return new URL(raw); } catch { return null; }
};
const isHttpUrl = (raw) => {
  const u = parseUrl(raw);
  return Boolean(u && (u.protocol === "http:" || u.protocol === "https:") && u.hostname);
};
const isPostgresUrl = (raw) => {
  const u = parseUrl(raw);
  return Boolean(u && (u.protocol === "postgresql:" || u.protocol === "postgres:") && u.hostname);
};

// --- Runtime basics -------------------------------------------------------
if (val("NODE_ENV") && !["development", "production", "test"].includes(val("NODE_ENV"))) {
  err("NODE_ENV", "must be one of development, production, test");
} else ok("NODE_ENV", val("NODE_ENV") || "development");

if (val("HOST")) ok("HOST"); else setStatus("HOST", "NOT SET (default 127.0.0.1)");

if (val("PORT")) {
  const port = Number(val("PORT"));
  if (!Number.isInteger(port) || port < 1 || port > 65535) err("PORT", "must be an integer between 1 and 65535");
  else ok("PORT");
} else setStatus("PORT", "NOT SET (default 3000)");

if (["true", "false"].includes(val("DATABASE_SSL").toLowerCase())) ok("DATABASE_SSL");
else if (val("DATABASE_SSL")) err("DATABASE_SSL", "must be true or false");
else setStatus("DATABASE_SSL", "NOT SET (default true)");

if (val("PUBLIC_URL")) {
  if (!isHttpUrl(val("PUBLIC_URL"))) err("PUBLIC_URL", "must be an http(s) URL");
  else ok("PUBLIC_URL");
} else if (isProduction) {
  if (isHttpUrl(val("URL")) || isHttpUrl(val("DEPLOY_PRIME_URL"))) {
    ok("PUBLIC_URL", "using Netlify URL fallback");
  } else {
    err("PUBLIC_URL", "required in production (or set URL / DEPLOY_PRIME_URL in Netlify)");
  }
} else setStatus("PUBLIC_URL", "NOT SET (default http://127.0.0.1:3000)");

if (val("SITE_URL")) {
  if (!isHttpUrl(val("SITE_URL"))) err("SITE_URL", "must be an http(s) URL");
  else ok("SITE_URL");
} else setStatus("SITE_URL", "NOT SET (optional legacy fallback)");

// --- Database (Prisma-compatible PostgreSQL or Turso/libSQL) --------------
const pgUrl = val("DATABASE_URL");
const tursoUrl = val("TURSO_DATABASE_URL");
const tursoToken = val("TURSO_AUTH_TOKEN");

if (pgUrl) {
  if (pgUrl.startsWith("prisma+postgres://")) {
    err("DATABASE_URL", "Prisma Accelerate URLs (prisma+postgres://) are not supported by the node-postgres driver; use a standard postgresql://...?sslmode=require connection string");
  } else if (pgUrl.startsWith("libsql://")) {
    warn("DATABASE_URL", "libsql:// URL detected; use TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for Turso");
    ok("DATABASE_URL", "libsql");
  } else if (!isPostgresUrl(pgUrl)) {
    err("DATABASE_URL", "must be a PostgreSQL URL (postgresql://user:password@host:5432/db?sslmode=require) or libsql:// for Turso");
  } else {
    const u = parseUrl(pgUrl);
    if (isProduction && (!u.username || !u.password)) {
      err("DATABASE_URL", "production PostgreSQL URL must include username and password (do not leave credentials blank)");
    } else if (isProduction && val("DATABASE_SSL").toLowerCase() !== "false" && !u.searchParams.has("sslmode")) {
      warn("DATABASE_URL", "add ?sslmode=require for hosted PostgreSQL / Prisma compatibility");
    } else ok("DATABASE_URL", "postgresql");
  }
} else setStatus("DATABASE_URL", isProduction ? "ERROR" : "NOT SET (local JSON mode)");

if (val("DIRECT_URL")) {
  if (!isPostgresUrl(val("DIRECT_URL"))) err("DIRECT_URL", "must be a direct PostgreSQL URL (postgresql://...) for Prisma migrations/pooler");
  else ok("DIRECT_URL", "postgresql");
} else setStatus("DIRECT_URL", "NOT SET (optional Prisma direct/migration URL)");

if (tursoUrl) {
  if (!/^(libsql|file):/.test(tursoUrl)) err("TURSO_DATABASE_URL", "must start with libsql:// or file:");
  else if (!tursoToken && !tursoUrl.startsWith("file:")) err("TURSO_AUTH_TOKEN", "required when TURSO_DATABASE_URL is set (libsql://)");
  else ok("TURSO_DATABASE_URL", "libsql");
} else setStatus("TURSO_DATABASE_URL", "NOT SET (optional Turso backend)");

if (tursoToken && !tursoUrl) warn("TURSO_AUTH_TOKEN", "set without TURSO_DATABASE_URL (ignored)");
else if (tursoToken) ok("TURSO_AUTH_TOKEN", "set");
else setStatus("TURSO_AUTH_TOKEN", "NOT SET");

if (pgUrl && tursoUrl && !tursoUrl.startsWith("file:")) {
  err("DATABASE_URL", "both DATABASE_URL and TURSO_DATABASE_URL are set; choose exactly one shared database");
}

// --- Sessions -------------------------------------------------------------
const secret = val("SESSION_SECRET");
if (isProduction) {
  if (!secret) err("SESSION_SECRET", "required in Netlify production (long random value, e.g. 32+ characters)");
  else if (secret.length < 16 || /^(change-me|replace|your[-_ ]|example|placeholder|changeme)/i.test(secret)) {
    err("SESSION_SECRET", "must be a real long random secret, not a placeholder");
  } else ok("SESSION_SECRET", `set (${secret.length} chars)`);
} else if (secret) {
  if (/^(change-me|replace|your[-_ ]|example|placeholder|changeme)/i.test(secret)) warn("SESSION_SECRET", "placeholder value; replace before production");
  else ok("SESSION_SECRET", `set (${secret.length} chars)`);
} else setStatus("SESSION_SECRET", "NOT SET (required in production)");

// --- Uploads --------------------------------------------------------------
if (val("UPLOAD_DIR")) {
  if (isProduction) warn("UPLOAD_DIR", "local-only setting; production uploads are stored persistently in the shared DB watchnew_blobs table");
  else ok("UPLOAD_DIR", "local cache only");
} else setStatus("UPLOAD_DIR", "NOT SET (local cache only)");

// --- Netlify Secrets Scanning omit list -----------------------------------
const omitKeys = val("SECRETS_SCAN_OMIT_KEYS").split(",").map((s) => s.trim()).filter(Boolean);
const SENSITIVE_KEYS = ["DATABASE_URL", "DIRECT_URL", "SESSION_SECRET", "TURSO_AUTH_TOKEN", "TURSO_DATABASE_URL"];
const unsafeOmits = omitKeys.filter((k) => SENSITIVE_KEYS.includes(k));
if (unsafeOmits.length) {
  err("SECRETS_SCAN_OMIT_KEYS", `never omit sensitive keys from scanning: ${unsafeOmits.join(", ")}`);
} else if (omitKeys.length) ok("SECRETS_SCAN_OMIT_KEYS", `${omitKeys.length} non-sensitive key(s)`);

// --- Production database requirement -------------------------------------
if (isProduction && !isPostgresUrl(pgUrl) && !/^libsql:/.test(tursoUrl)) {
  err("DATABASE_URL", "Production database credentials are missing. Set DATABASE_URL (PostgreSQL, Prisma-compatible) or TURSO_DATABASE_URL + TURSO_AUTH_TOKEN in Netlify. Refusing to fall back to local JSON storage (data/db.json).");
}

console.log(`WATCH NEW environment validation (${isProduction ? "production" : "local/dev"})`);
for (const key of KNOWN_KEYS) {
  console.log(`  ${key.padEnd(20)} ${status.get(key) || "NOT SET"}`);
}
for (const message of warnings) console.warn(`WARNING: ${message}`);
if (errors.length) {
  for (const message of errors) console.error(`ERROR: ${message}`);
  console.error(`\nValidation failed with ${errors.length} error(s). Fix the environment variables before deploying.`);
  process.exit(1);
}
console.log("Environment validation passed.");
