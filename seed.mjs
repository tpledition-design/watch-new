/**
 * Seeds Watch New from the full Agasobanuye New backup.
 * Source: NDJSON files (including base64 image blobs).
 * Output: data/db.json (metadata only) + data/uploads/<id>.<ext> (binary files).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BACKUP = process.argv[2];
if (!BACKUP || !existsSync(BACKUP)) {
  console.error("Usage: node seed.mjs <backup-directory>");
  process.exit(1);
}

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, "data");
const UPLOADS = path.join(DATA, "uploads");
mkdirSync(UPLOADS, { recursive: true });

const lines = (name) => {
  const file = path.join(BACKUP, `${name}.ndjson`);
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
};

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

const images = [];
for (const image of lines("uploadedImage")) {
  const ext = EXT[image.mimeType] || "bin";
  const bytes = Buffer.from(image.data?.$base64 || "", "base64");
  writeFileSync(path.join(UPLOADS, `${image.id}.${ext}`), bytes);
  images.push({ id: image.id, mimeType: image.mimeType, createdAt: image.createdAt, fileName: `${image.id}.${ext}` });
}

const settings = Object.fromEntries(lines("adminSetting").map((row) => [row.key, row.value]));

const db = {
  movies: lines("movie"),
  series: lines("series"),
  seasons: lines("season"),
  episodes: lines("episode"),
  genres: lines("genre"),
  categories: lines("category"),
  images,
  users: lines("user"),
  sessions: lines("session"),
  watchHistory: lines("watchHistory"),
  favorites: lines("favorite"),
  watchlist: lines("watchlist"),
  emailTokens: lines("emailVerificationToken"),
  resetTokens: lines("passwordResetToken"),
  settings,
  seededAt: new Date().toISOString(),
  source: BACKUP,
};

writeFileSync(path.join(DATA, "db.json"), JSON.stringify(db, null, 2));
console.log("Watch New seeded:");
console.log(`  movies=${db.movies.length} series=${db.series.length} seasons=${db.seasons.length} episodes=${db.episodes.length}`);
console.log(`  images=${images.length} users=${db.users.length} history=${db.watchHistory.length} settings=${Object.keys(settings).length}`);
