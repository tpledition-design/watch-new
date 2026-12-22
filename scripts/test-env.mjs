/**
 * Environment-configuration tests (no real credentials, no database writes).
 * Usage: node scripts/test-env.mjs
 */
import { spawnSync } from "node:child_process";

const BASE_ENV = {
  ...process.env,
  // Remove inherited DB/session values so each case is deterministic.
  DATABASE_URL: "",
  DIRECT_URL: "",
  DATABASE_SSL: "",
  TURSO_DATABASE_URL: "",
  TURSO_AUTH_TOKEN: "",
  SESSION_SECRET: "",
  PUBLIC_URL: "",
  SITE_URL: "",
  SECRETS_SCAN_OMIT_KEYS: "",
};

const run = (extraEnv, code = "import('./scripts/validate-env.mjs')") =>
  spawnSync(process.execPath, ["-e", code], {
    cwd: process.cwd(),
    env: { ...BASE_ENV, ...extraEnv },
    encoding: "utf8",
  });

const checks = [
  {
    name: "local dev allows JSON fallback",
    env: { NODE_ENV: "development", NETLIFY: "" },
    expectOk: true,
  },
  {
    name: "Netlify production rejects missing DB credentials",
    env: { NODE_ENV: "production", NETLIFY: "true" },
    expectOk: false,
    expectText: "Production database credentials are missing",
  },
  {
    name: "Prisma Accelerate URL is rejected with clear guidance",
    env: {
      NODE_ENV: "production", NETLIFY: "true",
      DATABASE_URL: "prisma+postgres://accelerate.prisma-data.net/?api_key=not-a-real-key",
      SESSION_SECRET: "dummy-test-session-secret-0123456789",
      PUBLIC_URL: "https://example.invalid",
    },
    expectOk: false,
    expectText: "prisma+postgres://",
  },
  {
    name: "Netlify production accepts well-formed Prisma-compatible Postgres config",
    env: {
      NODE_ENV: "production", NETLIFY: "true",
      DATABASE_URL: "postgresql://USER:PASSWORD@example.invalid:5432/watchnew?sslmode=require",
      DIRECT_URL: "postgresql://USER:PASSWORD@example.invalid:5432/watchnew?sslmode=require",
      SESSION_SECRET: "dummy-test-session-secret-0123456789",
      PUBLIC_URL: "https://example.invalid",
    },
    expectOk: true,
  },
  {
    name: "build chain succeeds without a live DB connection",
    env: {
      NODE_ENV: "production", NETLIFY: "true",
      DATABASE_URL: "postgresql://USER:PASSWORD@example.invalid:5432/watchnew?sslmode=require",
      SESSION_SECRET: "dummy-test-session-secret-0123456789",
      PUBLIC_URL: "https://example.invalid",
    },
    expectOk: true,
    code: "import('./scripts/validate-env.mjs').then(() => import('./scripts/netlify-build.mjs'))",
  },
  {
    name: "Secrets Scanning omit list cannot include sensitive keys",
    env: {
      NODE_ENV: "production", NETLIFY: "true",
      DATABASE_URL: "postgresql://USER:PASSWORD@example.invalid:5432/watchnew?sslmode=require",
      SESSION_SECRET: "dummy-test-session-secret-0123456789",
      PUBLIC_URL: "https://example.invalid",
      SECRETS_SCAN_OMIT_KEYS: "PUBLIC_URL,SESSION_SECRET",
    },
    expectOk: false,
    expectText: "never omit sensitive keys",
  },
  {
    name: "app.mjs refuses JSON fallback at runtime in production",
    env: { NODE_ENV: "production", NETLIFY: "true" },
    expectOk: false,
    expectText: "Refusing to fall back to local JSON storage",
    code: "import('./app.mjs').then((m) => m.initData()).catch((e) => { console.error(e.message); process.exit(1); })",
  },
];

let failed = 0;
for (const check of checks) {
  const result = run(check.env, check.code);
  const output = (result.stdout || "") + (result.stderr || "");
  const ok = (result.status === 0) === check.expectOk &&
    (!check.expectText || output.includes(check.expectText));
  if (!ok) failed++;
  console.log(ok ? "PASS" : "FAIL", check.name);
  if (!ok) console.log("   status:", result.status, "output:", output.trim().slice(0, 400));
}
console.log(`Environment tests: ${checks.length - failed}/${checks.length} passed`);
process.exit(failed ? 1 : 0);
