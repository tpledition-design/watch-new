/**
 * Static Prisma / PostgreSQL configuration audit (no DB connection, no secrets).
 *
 * Verifies that prisma/schema.prisma matches the tables and env keys actually used
 * by app.mjs and scripts/migrate-uploads.mjs, and that no destructive Prisma
 * migrations or Prisma Accelerate URLs are required to build/run the app.
 *
 * Usage: node scripts/check-prisma.mjs
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const errors = [];

const schemaPath = path.join(ROOT, "prisma/schema.prisma");
if (!existsSync(schemaPath)) {
  console.error("FAIL: prisma/schema.prisma is missing.");
  process.exit(1);
}
const schema = read("prisma/schema.prisma");
const app = read("app.mjs");
const migrate = read("scripts/migrate-uploads.mjs");
const example = read(".env.example");
const pkg = JSON.parse(read("package.json"));

const check = (condition, message) => { if (!condition) errors.push(message); };

// Datasource & generator
check(/generator\s+client\s*\{\s*provider\s*=\s*"prisma-client-js"/.test(schema), "generator client / prisma-client-js missing");
check(/datasource\s+db\s*\{\s*provider\s*=\s*"postgresql"/.test(schema), "datasource provider must be postgresql");
check(/url\s*=\s*env\("DATABASE_URL"\)/.test(schema), 'datasource must use env("DATABASE_URL")');
check(/directUrl\s*=\s*env\("DIRECT_URL"\)/.test(schema) || /\/\/\s*directUrl\s*=\s*env\("DIRECT_URL"\)/.test(schema), "optional DIRECT_URL reference missing");
check(/DATABASE_URL=/.test(example) && /DIRECT_URL=/.test(example), ".env.example must mirror DATABASE_URL and DIRECT_URL");

// Table-name parity with the runtime SQL (non-destructive CREATE TABLE IF NOT EXISTS)
const appTable = /DATA_TABLE\s*=\s*"([^"]+)"/.exec(app)?.[1];
const appBlob = /BLOB_TABLE\s*=\s*"([^"]+)"/.exec(app)?.[1];
check(appTable === "watchnew_app_data" && schema.includes(`@@map("${appTable}")`), "watchnew_app_data table mapping mismatch");
check(appBlob === "watchnew_blobs" && schema.includes(`@@map("${appBlob}")`), "watchnew_blobs table mapping mismatch");
check(migrate.includes("watchnew_blobs") && migrate.includes("CREATE TABLE IF NOT EXISTS"), "migrate-uploads.mjs must create/use watchnew_blobs non-destructively");
check(app.includes("CREATE TABLE IF NOT EXISTS"), "app.mjs must create tables non-destructively");

// Prisma Client generation is not required: the runtime uses pg / @libsql/client.
check(!/@prisma\/client/.test(app) && !/@prisma\/client/.test(migrate), "unexpected @prisma/client runtime import");
const scripts = Object.values(pkg.scripts || {}).join(" ");
check(!/prisma\s+(migrate|db\s+push)/.test(scripts), "npm scripts must not run destructive Prisma migrations");
const migrationsDir = path.join(ROOT, "prisma/migrations");
if (existsSync(migrationsDir) && readdirSync(migrationsDir).some((name) => name.endsWith(".sql"))) {
  errors.push("destructive Prisma migration SQL files found in prisma/migrations");
}
check(!/prisma\+postgres:\/\//.test(pkg.scripts ? JSON.stringify(pkg) : ""), "package.json must not hardcode a Prisma Accelerate URL");

if (errors.length) {
  for (const message of errors) console.error("FAIL:", message);
  process.exit(1);
}
console.log("PASS Prisma/PostgreSQL static audit");
console.log("  datasource: postgresql via env(DATABASE_URL), optional env(DIRECT_URL)");
console.log("  tables: watchnew_app_data, watchnew_blobs (match app.mjs)");
console.log("  migrations: none (non-destructive CREATE TABLE IF NOT EXISTS only)");
console.log("  Prisma Client generation: not required (runtime uses pg / @libsql/client)");
console.log("  build: no live database connection required");
