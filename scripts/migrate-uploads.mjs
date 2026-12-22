/**
 * Non-destructive helper: copy existing local data/uploads/* files into the
 * shared database BLOB table so Netlify Functions can serve them without
 * bundling ~59 MB of binaries into the function.
 *
 * Usage (with DATABASE_URL or TURSO_DATABASE_URL set):
 *   node scripts/migrate-uploads.mjs
 *
 * Safe to re-run: uses INSERT ... ON CONFLICT DO NOTHING and never deletes
 * local files or database rows.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Load local .env if present (does not override existing process.env values).
if (existsSync(path.join(ROOT, ".env"))) {
  for (const line of readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i.exec(line);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

const tursoUrl = process.env.TURSO_DATABASE_URL ||
  (String(process.env.DATABASE_URL || "").startsWith("libsql://") ? process.env.DATABASE_URL : null);

let driver;
if (tursoUrl) {
  const { createClient } = await import("@libsql/client");
  driver = {
    kind: "libsql",
    client: createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN || undefined }),
  };
} else if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  driver = {
    kind: "postgres",
    pool: new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
      max: 2,
    }),
  };
} else {
  console.error("Set DATABASE_URL (Postgres) or TURSO_DATABASE_URL before running this migration.");
  process.exit(1);
}

const query = async (sql, params = []) => {
  if (driver.kind === "postgres") return driver.pool.query(sql, params);
  const args = params.map((v) => (Buffer.isBuffer(v) ? new Uint8Array(v) : v));
  const result = await driver.client.execute({ sql: sql.replace(/\$\d+/g, "?"), args });
  return { rows: result.rows, rowCount: result.rows.length };
};

const blobColumn = driver.kind === "postgres" ? "data BYTEA NOT NULL" : "data BLOB NOT NULL";
await query(
  "CREATE TABLE IF NOT EXISTS watchnew_blobs (" +
  "id TEXT PRIMARY KEY, file_name TEXT NOT NULL, mime_type TEXT NOT NULL, " + blobColumn + ", created_at TEXT NOT NULL)"
);

const DB_FILE = path.join(ROOT, "data", "db.json");
const db = JSON.parse(readFileSync(DB_FILE, "utf8"));
const dirs = [
  path.join(ROOT, "data", "uploads"),
  ...(process.env.UPLOAD_DIR ? [path.resolve(process.env.UPLOAD_DIR)] : []),
];

let inserted = 0, existing = 0, missing = 0, failed = 0;
for (const image of db.images || []) {
  const fileName = path.basename(image.fileName || "");
  const file = dirs.map((dir) => path.join(dir, fileName)).find((p) => existsSync(p));
  if (!file) { missing++; console.warn("Missing local file for:", image.id, fileName); continue; }
  const bytes = readFileSync(file);
  try {
    const res = await query(
      "INSERT INTO watchnew_blobs (id, file_name, mime_type, data, created_at) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING RETURNING id",
      [image.id, fileName, image.mimeType || "application/octet-stream", bytes, image.createdAt || new Date().toISOString()]
    );
    if (res.rowCount) inserted++; else existing++;
  } catch (error) {
    failed++;
    console.error("Failed for", image.id, error.message);
  }
}

console.log(`Upload migration complete: inserted=${inserted}, already-present=${existing}, missing=${missing}, failed=${failed}`);
if (driver.kind === "postgres") await driver.pool.end();
process.exit(failed ? 1 : 0);
