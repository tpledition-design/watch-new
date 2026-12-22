import { existsSync, mkdirSync, cpSync } from "node:fs";
import path from "node:path";

// Netlify publishes the existing static frontend from /public.
// This script validates required files and ensures the publish dir exists.
const root = process.cwd();
const pub = path.join(root, "public");
const required = ["public/index.html", "public/app.js", "public/styles.css", "app.mjs", "netlify/functions/api.mjs"];
const missing = required.filter((p) => !existsSync(path.join(root, p)));
if (missing.length) {
  console.error("Build failed. Missing required files:\n- " + missing.join("\n- "));
  process.exit(1);
}
mkdirSync(pub, { recursive: true });
// no-op copy hook for clarity; static files are already in public/
console.log("WATCH NEW Netlify build check passed.");
console.log("Publish directory:", pub);
