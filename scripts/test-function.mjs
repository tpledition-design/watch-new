/**
 * Local smoke test for the Netlify Functions adapter (no database writes).
 * Usage: node scripts/test-function.mjs
 */
import handler from "../netlify/functions/api.mjs";
import { readFileSync } from "node:fs";

const base = "https://watch-new-test.netlify.app";
const db = JSON.parse(readFileSync(new URL("../data/db.json", import.meta.url), "utf8"));
const checks = [
  ["/api/health", {}],
  ["/api/public", {}],
  ["/api/session", {}],
  ["/robots.txt", {}],
  ["/sitemap.xml", {}],
  ["/api/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "no-such-user@example.invalid", password: "wrong" }),
  }],
  ["/api/uploads/" + db.images[0].id, {}],
];

let failed = 0;
for (const [p, init] of checks) {
  const expected = p === "/api/login" ? 401 : 200;
  const res = await handler(new Request(base + p, {
    headers: { host: "watch-new-test.netlify.app", ...(init.headers || {}) },
    ...init,
  }), { ip: "127.0.0.1" });
  const buf = Buffer.from(await res.arrayBuffer());
  const ok = res.status === expected && buf.length > 0;
  if (!ok) failed++;
  console.log(ok ? "PASS" : "FAIL", res.status, p, buf.length, res.headers.get("content-type"));
}
process.exit(failed ? 1 : 0);
