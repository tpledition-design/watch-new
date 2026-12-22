import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Netlify publishes the existing static frontend from /public.
// This script performs a build-time check without connecting to any database.
const root = process.cwd();
const pub = path.join(root, "public");
const required = [
  "public/index.html",
  "public/app.js",
  "public/styles.css",
  "public/manifest.webmanifest",
  "public/sw.js",
  "app.mjs",
  "netlify/functions/api.mjs",
];
const missing = required.filter((p) => !existsSync(path.join(root, p)));
if (missing.length) {
  console.error("Build failed. Missing required files:\n- " + missing.join("\n- "));
  process.exit(1);
}

// Verify PWA manifest is valid JSON and every referenced icon exists.
try {
  const manifest = JSON.parse(readFileSync(path.join(pub, "manifest.webmanifest"), "utf8"));
  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
  if (!icons.length) throw new Error("manifest.webmanifest has no icons");
  for (const icon of icons) {
    const target = path.join(pub, String(icon.src || "").replace(/^\/+/, ""));
    if (!icon.src || !target.startsWith(pub + path.sep) || !existsSync(target)) {
      throw new Error(`missing or invalid icon asset: ${icon.src}`);
    }
  }
} catch (error) {
  console.error("Build failed. Invalid PWA manifest:", error.message);
  process.exit(1);
}

mkdirSync(pub, { recursive: true });
console.log("WATCH NEW Netlify build check passed (no database connection required).");
console.log("Publish directory:", pub);
