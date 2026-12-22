/* Watch New — public site + professional admin (vanilla JS SPA). */
const $app = document.getElementById("app");
const S = { public: null, admin: null, user: null, library: null, query: "", page: {}, mediaTarget: null, slideTimer: null };

const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const img = (url) => (url && (url.startsWith("/") || /^https?:\/\//.test(url)) ? url : "/placeholder.svg");

const THEME_KEY = "watchnew-theme";
const MOON_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>`;
const SUN_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>`;
const readThemeChoice = () => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } };
const storeThemeChoice = (value) => { try { localStorage.setItem(THEME_KEY, value); } catch { /* storage unavailable */ } };
const siteTheme = () => {
  const mode = S.public?.settings?.themeMode;
  return mode === "light" || mode === "auto" ? mode : "dark";
};
const themeToggleEnabled = () => {
  const value = S.public?.settings?.themeToggle;
  return value !== false && value !== "false";
};
const isLightMode = () => {
  const choice = readThemeChoice();
  if (themeToggleEnabled() && (choice === "light" || choice === "dark")) return choice === "light";
  const mode = siteTheme();
  return mode === "light" || (mode === "auto" && window.matchMedia("(prefers-color-scheme: light)").matches);
};
const applyTheme = () => {
  const light = isLightMode();
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const label = light ? "Switch to night mode" : "Switch to day mode";
  const icon = light ? SUN_ICON : MOON_ICON;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#f4f2ec" : "#07080a");
  document.querySelectorAll("[data-act='theme']").forEach((button) => {
    button.innerHTML = `${icon}<span class="theme-label">${light ? "Day" : "Night"}</span>`;
    button.setAttribute("aria-label", label);
    button.title = label;
  });
};
const themeToggleButton = () => themeToggleEnabled()
  ? `<button type="button" class="theme-toggle" data-act="theme" aria-label="Switch theme" title="Day / night mode"></button>`
  : "";

const CONTACT_FACEBOOK = "https://www.facebook.com/profile.php?id=61596909996789";
const CONTACT_WHATSAPP_DISPLAY = "0793551215";
const CONTACT_WHATSAPP_URL = "https://wa.me/250793551215";
const contactLinks = () => `<span class="contact-links">
  <a class="contact-social facebook" href="${CONTACT_FACEBOOK}" target="_blank" rel="noopener noreferrer" aria-label="WATCH NEW on Facebook">
    <svg viewBox="0 0 320 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z"/></svg>
    <span>Facebook</span>
  </a>
  <a class="contact-social whatsapp" href="${CONTACT_WHATSAPP_URL}" target="_blank" rel="noopener noreferrer" aria-label="Chat with WATCH NEW on WhatsApp">
    <svg viewBox="0 0 448 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.6l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>
    <span>WhatsApp ${CONTACT_WHATSAPP_DISPLAY}</span>
  </a>
</span>`;

const prepareImageForUpload = async (file) => {
  if (!file) return null;
  if (file.type === "image/gif") return { file, resized: false };
  try {
    const bitmap = await createImageBitmap(file);
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, 2400 / longest);
    if (scale >= 1 && file.size <= 5 * 1024 * 1024) { bitmap.close?.(); return { file, resized: false }; }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) return { file, resized: false };
    const name = String(file.name || "image").replace(/\.[^.]+$/, "") + ".jpg";
    return { file: new File([blob], name, { type: "image/jpeg" }), resized: true };
  } catch { return { file, resized: false }; }
};

const fmt = (n) => Number(n || 0).toLocaleString();
const slugify = (value) => String(value || "")
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "") || "movie";
const uniqueMovieSlug = (title) => {
  const base = slugify(title);
  const used = new Set((S.admin?.movies || []).map((m) => m.slug));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
};

const api = async (url, options = {}) => {
  const opts = { credentials: "same-origin", ...options };
  if (opts.body && typeof opts.body !== "string") {
    opts.headers = { "content-type": "application/json", ...(opts.headers || {}) };
    opts.body = JSON.stringify(opts.body);
  }
  let response;
  try { response = await fetch(url, opts); }
  catch { throw new Error("Cannot reach the server. Check your connection and try again — the site may be waking up."); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
};

const plainText = (value) => String(value || "").replace(/\*\*/g, "").replace(/[#>`*_]/g, "").replace(/\s+/g, " ").trim();
const absoluteAsset = (value) => {
  const url = String(value || "");
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${location.origin}${url}`;
  return `${location.origin}/placeholder.svg`;
};
const setMeta = (selector, value) => {
  const node = document.head.querySelector(selector);
  if (node && value) node.setAttribute("content", value);
};
const applySeo = (parts = []) => {
  const [head, slug] = parts;
  const d = S.public;
  let title = "WATCH NEW — Movies & Series";
  let description = "Watch movies, TV series and episodes from the Agasobanuye New library.";
  let image = "/placeholder.svg";

  if (head === "movie" && d) {
    const m = d.movies.find((x) => x.slug === slug);
    if (m) {
      title = `${m.title} — WATCH NEW`;
      description = plainText(m.description).slice(0, 160) || title;
      image = m.backdropUrl || m.posterUrl || image;
    }
  } else if (head === "series" && d) {
    const s = d.series.find((x) => x.slug === slug);
    if (s) {
      title = `${s.title} — Series on WATCH NEW`;
      description = plainText(s.description).slice(0, 160) || title;
      image = s.backdropUrl || s.posterUrl || image;
    }
  } else if (head === "watch" && d) {
    const m = d.movies.find((x) => x.slug === slug);
    const episode = slug === "episode" ? d.episodes.find((x) => x.id === parts[2]) : null;
    if (m || episode) {
      title = `Watch ${m?.title || episode?.title || "now"} — WATCH NEW`;
      description = plainText(m?.description || episode?.description).slice(0, 160) || title;
      image = m?.backdropUrl || m?.posterUrl || episode?.backdropUrl || image;
    }
  } else if (head === "trailer" && d) {
    const m = d.movies.find((x) => x.slug === slug);
    if (m) {
      title = `${m.title} — Trailer | WATCH NEW`;
      description = `Watch the official trailer for ${m.title}.`;
      image = m.backdropUrl || m.posterUrl || image;
    }
  } else if (head === "admin") {
    title = "Admin — WATCH NEW";
    description = "WATCH NEW admin dashboard.";
  }

  document.title = title;
  setMeta('meta[name="description"]', description);
  setMeta('meta[property="og:title"]', title);
  setMeta('meta[property="og:description"]', description);
  setMeta('meta[property="og:image"]', absoluteAsset(image));
  setMeta('meta[property="og:url"]', `${location.origin}${location.pathname}${location.search}`);
  setMeta('meta[name="twitter:title"]', title);
  setMeta('meta[name="twitter:description"]', description);
  setMeta('meta[name="twitter:image"]', absoluteAsset(image));

  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }
  canonical.href = `${location.origin}${location.pathname.replace(/\/$/, "") || "/"}`;

  document.head.querySelector('script[data-jsonld="watchnew"]')?.remove();
  let structured = null;
  if (head === "movie" && d) {
    const m = d.movies.find((x) => x.slug === slug);
    if (m) structured = {
      "@context": "https://schema.org", "@type": "Movie", name: m.title,
      description: plainText(m.description).slice(0, 300) || undefined,
      image: absoluteAsset(m.backdropUrl || m.posterUrl),
      datePublished: m.releaseYear ? String(m.releaseYear) : undefined,
      duration: m.durationMinutes ? `PT${Number(m.durationMinutes)}M` : undefined,
      aggregateRating: Number(m.rating) > 0 ? { "@type": "AggregateRating", ratingValue: String(m.rating), bestRating: "10" } : undefined,
    };
  } else if (head === "series" && d) {
    const s = d.series.find((x) => x.slug === slug);
    if (s) structured = {
      "@context": "https://schema.org", "@type": "TVSeries", name: s.title,
      description: plainText(s.description).slice(0, 300) || undefined,
      image: absoluteAsset(s.backdropUrl || s.posterUrl),
      datePublished: s.releaseYear ? String(s.releaseYear) : undefined,
    };
  }
  if (structured) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.jsonld = "watchnew";
    script.textContent = JSON.stringify(structured);
    document.head.appendChild(script);
  }
};

const LOADER_MIN_MS = 420;
let loaderShownAt = 0;
function showLoader() {
  const loader = document.getElementById("cinematicLoader");
  if (!loader) return;
  loader.hidden = false;
  loader.classList.remove("is-hidden");
  loaderShownAt = Date.now();
}
function hideLoader() {
  const loader = document.getElementById("cinematicLoader");
  if (!loader) return;
  const wait = Math.max(0, LOADER_MIN_MS - (Date.now() - loaderShownAt));
  setTimeout(() => loader.classList.add("is-hidden"), wait);
}

let toastTimer;
function toast(message, isError = false) {
  document.querySelector(".toast")?.remove();
  const node = document.createElement("div");
  node.className = `toast${isError ? " error" : ""}`;
  node.textContent = message;
  document.body.appendChild(node);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.remove(), 3600);
}

function clearSlideshow() {
  if (S.slideTimer) clearInterval(S.slideTimer);
  S.slideTimer = null;
}

const mount = (html, after) => {
  clearSlideshow();
  $app.innerHTML = html;
  window.scrollTo({ top: 0, behavior: "instant" });
  if (after) after();
  bindPlayers();
  hideLoader();
};

const route = () => {
  const pathParts = location.pathname.split("/").filter(Boolean);
  const hashParts = location.hash.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
  if (pathParts[0] === "admin" && hashParts[0] === "admin") return ["admin", ...hashParts.slice(1)];
  return pathParts.length ? pathParts : hashParts;
};

const go = (path) => {
  const clean = path.replace(/^\//, "");
  const url = clean ? "/" + clean : "/";
  if (location.pathname + location.search !== url) history.pushState({}, "", url);
  document.body.classList.remove("sidebar-open");
  document.querySelectorAll(".notification-wrap.open").forEach((node) => node.classList.remove("open"));
  showLoader();
  render();
};

/* ------------------------------ Public site ------------------------------ */
const ICONS = {
  home: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.8 12 3l9 7.8V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  explore: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9z"/></svg>`,
  movies: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>`,
  tv: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M8 3l4 2 4-2"/></svg>`,
  series: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="14" height="14" rx="2"/><path d="M7 9h6M7 13h6M19 8v9"/></svg>`,
  animations: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/><path d="M21 3v5h-5"/></svg>`,
  favorites: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7 2.7C19 15.6 12 20 12 20z"/></svg>`,
  history: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  profile: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>`,
};
const icon = (name, className = "") => `<span class="icon ${className}">${ICONS[name] || ""}</span>`;

const sidebarItems = [
  ["home", "Home", "/", "home"],
  ["explore", "Explore", "/categories", "explore"],
  ["movies", "Movies", "/movies", "movies"],
  ["tv", "TV Shows", "/tv-shows", "tv"],
  ["series", "Series", "/series", "series"],
  ["animations", "Animations", "/animations", "animations"],
  ["favorites", "Favorites", "/favorites", "favorites"],
  ["history", "History", "/history", "history"],
  ["profile", "Profile", "/profile", "profile"],
];
const activeSidebar = (active) => {
  if (!active || active === "home") return "home";
  return ({
    library: "favorites", account: "profile", categories: "explore", search: "explore", about: "explore", help: "explore",
  })[active] || active;
};

const sidebarNav = (active = "") => `<aside class="app-sidebar" aria-label="Main navigation">
  <a class="sidebar-brand" href="/" aria-label="WATCH NEW home"><span>WN</span><small>WATCH<br>NEW</small></a>
  <nav>${sidebarItems.map(([key, label, href, glyph]) => `
    <a class="${active === key ? "active" : ""}" href="${href}" title="${label}">${icon(glyph)}<span>${label}</span></a>`).join("")}</nav>
  <div class="sidebar-foot"><span>CINEMA</span><span>REIMAGINED</span></div>
</aside>`;

const siteHeader = (active = "") => {
  const key = activeSidebar(active);
  const announcement = String(S.public?.settings?.announcement || "").trim();
  const profileHref = S.user ? "/profile" : "/login";
  return `${sidebarNav(key)}<div class="site-shell">
  <header class="topbar">
    <button class="topbar-toggle" type="button" data-act="sidebar-toggle" aria-label="Open navigation">${icon("home")}</button>
    <a class="brand" href="/">WATCH NEW<small>AGASOBANUYE NETWORK</small></a>
    <nav class="top-nav" aria-label="Primary">
      <a class="${key === "movies" ? "active" : ""}" href="/movies">Movies</a>
      <a class="${key === "tv" ? "active" : ""}" href="/tv-shows">TV Shows</a>
      <a class="${key === "series" ? "active" : ""}" href="/series">Series</a>
      <a class="${key === "animations" ? "active" : ""}" href="/animations">Animations</a>
    </nav>
    <div class="top-actions">
      <a class="top-icon ${key === "explore" ? "active" : ""}" href="/search" aria-label="Search" title="Search">${icon("search")}</a>
      <div class="notification-wrap">
        <button class="top-icon" type="button" data-act="notifications" aria-label="Notifications" title="Notifications">${icon("bell")}${announcement ? '<i></i>' : ""}</button>
        <div class="notification-popover"><div class="eyebrow">From WATCH NEW</div><p>${esc(announcement || "You are all caught up. New releases will appear here when announced.")}</p><a href="/help">Visit help centre →</a></div>
      </div>
      ${themeToggleButton()}
      <a class="profile-chip ${key === "profile" ? "active" : ""}" href="${profileHref}"><span class="avatar">${esc((S.user?.name || "G")[0].toUpperCase())}</span><span>${S.user ? esc(S.user.name.split(" ")[0]) : "Sign in"}</span></a>
    </div>
  </header>`;
};

const footer = () => `<footer>
  <div class="footer-brand">WATCH NEW <span>AGASOBANUYE NETWORK</span></div>
  <p>New version of AGASOBANUYE NEW. Movies and series are shown from this site's own database.</p>
  <p class="footer-contact">Contact us: ${contactLinks()}</p>
  <p class="small">Videos play from authorized Google Drive or MEGA links only.</p>
</footer></div>`;

const isSaved = (kind, type, id) => {
  const rows = kind === "watchlist" ? S.library?.watchlist : S.library?.favorites;
  return Boolean(rows?.some((row) => (type === "series" ? row.seriesId === id : row.movieId === id)));
};

const movieCard = (m) => `<article class="card poster-card">
  <a class="card-link" href="/movie/${encodeURIComponent(m.slug)}" aria-label="${esc(m.title)}">
    <div class="poster"><img src="${img(m.posterUrl)}" alt="${esc(m.title)}" loading="lazy" decoding="async"><span class="badge">${esc(m.releaseYear || "")}</span>${scoreOf(m) ? `<span class="rating">★ ${esc(scoreOf(m))}</span>` : ""}</div>
    <div class="body"><h3>${esc(m.title)}</h3><div class="meta">${esc(genreName(m.genreId))} · ${fmt(m.views)} views</div></div>
  </a>
  <div class="card-actions">
    <a class="round-btn" href="/watch/${encodeURIComponent(m.slug)}" aria-label="Watch ${esc(m.title)}" title="Watch now">▶</a>
    <button class="round-btn ${isSaved("favorite", "movie", m.id) ? "saved" : ""}" type="button" data-act="collect" data-kind="favorite" data-type="movie" data-id="${esc(m.id)}" aria-label="Add ${esc(m.title)} to favourites" title="Favourite">♡</button>
  </div>
</article>`;

const seriesCard = (s) => `<article class="card poster-card">
  <a class="card-link" href="/series/${encodeURIComponent(s.slug)}" aria-label="${esc(s.title)}">
    <div class="poster"><img src="${img(s.posterUrl)}" alt="${esc(s.title)}" loading="lazy" decoding="async"><span class="badge">SERIES</span></div>
    <div class="body"><h3>${esc(s.title)}</h3><div class="meta">${esc(s.releaseYear || "")} · ${S.public?.seasons.filter((x) => x.seriesId === s.id).length || 0} seasons</div></div>
  </a>
  <div class="card-actions">
    <a class="round-btn" href="/series/${encodeURIComponent(s.slug)}" aria-label="Open ${esc(s.title)}" title="Open series">▶</a>
    <button class="round-btn ${isSaved("favorite", "series", s.id) ? "saved" : ""}" type="button" data-act="collect" data-kind="favorite" data-type="series" data-id="${esc(s.id)}" aria-label="Add ${esc(s.title)} to favourites" title="Favourite">♡</button>
  </div>
</article>`;

const safeSourceUrl = (value) => {
  const url = String(value || "").trim();
  return /^https?:\/\//i.test(url) || url.startsWith("/") ? url : "";
};

const resolveVideo = (value) => {
  const original = safeSourceUrl(value);
  if (!original) return null;

  const drive = original.match(/(?:drive\.google\.com\/file\/d\/|drive\.google\.com\/open\?id=|drive\.usercontent\.google\.com\/download\?id=)([A-Za-z0-9_-]+)/);
  if (drive) return { mode: "embed", url: `https://drive.google.com/file/d/${drive[1]}/preview`, original, note: "Google Drive preview — use fullscreen for the best view." };

  const youtube = original.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (youtube) return { mode: "embed", url: `https://www.youtube.com/embed/${youtube[1]}?rel=0`, original, note: "Playing from YouTube inside WATCH NEW." };

  const vimeo = original.match(/(?:player\.vimeo\.com\/video\/|vimeo\.com\/)(\d+)/);
  if (vimeo) return { mode: "embed", url: `https://player.vimeo.com/video/${vimeo[1]}`, original, note: "Playing from Vimeo inside WATCH NEW." };

  const daily = original.match(/(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/)([A-Za-z0-9]+)/);
  if (daily) return { mode: "embed", url: `https://www.dailymotion.com/embed/video/${daily[1]}`, original, note: "Playing from Dailymotion inside WATCH NEW." };

  const megaNew = original.match(/^https?:\/\/(?:www\.)?mega\.nz\/(?:file|embed)\/([A-Za-z0-9_-]+)#([A-Za-z0-9_-]+)/i);
  const megaOld = original.match(/^https?:\/\/(?:www\.)?mega\.nz\/(?:embed)?#!([A-Za-z0-9_-]+)!([A-Za-z0-9_-]+)/i);
  const mega = megaNew || megaOld;
  if (mega) {
    return { mode: "embed", url: `https://mega.nz/embed/${mega[1]}#${mega[2]}`, original, note: "Playing from MEGA's embedded player inside WATCH NEW." };
  }

  if (/\.(mp4|webm|ogg|m4v|mov|m3u8)(\?|$)/i.test(original)) {
    return { mode: "video", url: original, original, note: "Direct video file — playback depends on your device and connection." };
  }

  if (/mediafire\.com/i.test(original)) {
    return { mode: "external", url: original, original, note: "MediaFire share pages cannot play inside WATCH NEW. Replace the link with a direct .mp4/.webm file URL to play here." };
  }

  if (/mega\.nz/i.test(original)) {
    return { mode: "external", url: original, original, note: "This MEGA link is missing its #key or is a folder. Paste the full file link including the #key to play it here." };
  }

  return { mode: "external", url: original, original, note: "This source cannot be embedded here. Use the button below to open it." };
};

const resolveDownload = (value) => {
  const original = safeSourceUrl(value);
  if (!original) return null;

  const drive = original.match(/(?:drive\.google\.com\/file\/d\/|drive\.google\.com\/open\?id=|drive\.usercontent\.google\.com\/download\?id=)([A-Za-z0-9_-]+)/);
  if (drive) return { url: `https://drive.google.com/uc?export=download&id=${drive[1]}`, note: "Downloads from Google Drive. If a warning page appears, press Download there.", direct: false };

  if (/\.(mp4|webm|ogg|m4v|mov|m3u8)(\?|$)/i.test(original)) return { url: original, note: "Direct file download — save it to your phone or computer.", direct: true };

  const megaFile = /^https?:\/\/(?:www\.)?mega\.nz\/(?:file|embed)\/[A-Za-z0-9_-]+#[A-Za-z0-9_-]+/i.test(original)
    || /^https?:\/\/(?:www\.)?mega\.nz\/(?:embed)?#![A-Za-z0-9_-]+![A-Za-z0-9_-]+/i.test(original);
  if (megaFile) return { url: original, note: "Opens the MEGA file page — press MEGA's Download button there.", direct: false };

  if (/mediafire\.com/i.test(original)) return { url: original, note: "Opens MediaFire — press its Download button there.", direct: false };

  return { unavailable: true, note: "This provider does not offer a direct download in WATCH NEW." };
};

const downloadControl = (value, small = false) => {
  const d = resolveDownload(value);
  if (!d) return "";
  const size = small ? " small" : "";
  if (d.unavailable) return `<button class="btn secondary${size}" disabled title="${esc(d.note)}">⇩ Download</button>`;
  return `<a class="btn gold${size}" href="${esc(d.url)}" ${d.direct ? "download" : 'target="_blank" rel="noopener noreferrer"'}>⇩ Download</a>`;
};

const movieParts = (item) => (Array.isArray(item?.parts) ? item.parts : []).filter((p) => p && safeSourceUrl(p.videoUrl));

const videoSource = (item) => {
  const link = item.videoUrl || movieParts(item)[0]?.videoUrl || (item.driveFileId ? `https://drive.google.com/file/d/${encodeURIComponent(item.driveFileId)}/view` : "");
  return resolveVideo(link);
};

const playerBox = (source, poster, subtitleUrl = "") => {
  if (!source) return `<div class="empty">No video link is available for this title yet.</div>`;
  let player;
  if (source.mode === "embed") {
    player = `<iframe class="player-frame" data-player-frame src="${esc(source.url)}" title="Video player" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>`;
  } else if (source.mode === "video") {
    const subtitle = safeSourceUrl(subtitleUrl);
    player = `<video class="player-frame" data-player-frame controls playsinline poster="${img(poster)}" src="${esc(source.url)}">${subtitle ? `<track kind="subtitles" src="${esc(subtitle)}" srclang="en" label="Subtitles" default>` : ""}</video>`;
  } else {
    player = `<div class="source-player"><div class="source-player-inner"><h2>Ready to watch</h2>
      <p>This provider keeps playback on its own website.</p>
      <a class="btn gold" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">▶ Open video at source</a></div></div>`;
  }
  const links = source.mode === "external"
    ? `<a href="${esc(source.original)}" target="_blank" rel="noopener noreferrer">Open original link ↗</a>`
    : "";
  const d = resolveDownload(source.original);
  const downloadBar = d ? `<div class="source-download"><span>${esc(d.note)}</span>${downloadControl(source.original, true)}</div>` : "";
  return `<div class="player-shell"><div class="player-loading"><span class="film-spinner"></span><small>Preparing your stream…</small></div>${player}</div><div class="source-links"><span>${esc(source.note)}</span>${links}</div>${downloadBar}`;
};

function bindPlayers() {
  document.querySelectorAll(".player-shell").forEach((shell) => {
    const frame = shell.querySelector("[data-player-frame]");
    if (!frame) { shell.classList.add("is-ready"); return; }
    const ready = () => shell.classList.add("is-ready");
    frame.addEventListener("loadeddata", ready, { once: true });
    frame.addEventListener("canplay", ready, { once: true });
    frame.addEventListener("load", ready, { once: true });
    setTimeout(ready, 5000);
  });
}

const collectButton = (kind, type, id) =>
  `<button class="btn secondary small" data-act="collect" data-kind="${kind}" data-type="${type}" data-id="${esc(id)}">${kind === "favorite" ? "♡ Favourite" : "＋ Watchlist"}</button>`;

const commentDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" });
};

const commentItem = (comment) => `<article class="comment-item">
  <div class="comment-avatar">${comment.authorAvatar ? `<img src="${img(comment.authorAvatar)}" alt="">` : esc(String(comment.authorName || "W").slice(0, 1).toUpperCase())}</div>
  <div class="comment-copy">
    <div class="comment-meta"><b>${esc(comment.authorName)}</b><span>${esc(commentDate(comment.createdAt))}</span></div>
    <p>${esc(comment.body).replaceAll("\n", "<br>")}</p>
    ${comment.canDelete ? `<button class="comment-delete" type="button" data-delete-comment="${esc(comment.id)}">Delete</button>` : ""}
  </div>
</article>`;

const commentsSection = (movieId) => `<section class="panel comments-section" id="commentsSection" data-movie-id="${esc(movieId)}">
  <div class="comments-head"><div><h2>Comments</h2><p class="meta" id="commentCount">Loading comments…</p></div></div>
  <div class="comment-list" id="commentList"></div>
  <div id="commentComposer"></div>
</section>`;

async function initComments(movieId) {
  const section = document.getElementById("commentsSection");
  if (!section) return;
  const list = document.getElementById("commentList");
  const composer = document.getElementById("commentComposer");
  const count = document.getElementById("commentCount");

  const render = (comments) => {
    count.textContent = `${comments.length} comment${comments.length === 1 ? "" : "s"}`;
    list.innerHTML = comments.length ? comments.map(commentItem).join("") : `<div class="comment-empty">No comments yet. Be the first to comment.</div>`;
    composer.innerHTML = S.user
      ? `<form class="comment-form" id="commentForm">
          <label for="commentBody">Add a comment</label>
          <textarea id="commentBody" maxlength="1000" rows="3" placeholder="Share your thoughts about this movie..." required></textarea>
          <div class="comment-form-actions"><span class="meta">Signed in as ${esc(S.user.name)}</span><button class="btn gold small" type="submit">Post comment</button></div>
        </form>`
      : `<div class="comment-signin"><span>Sign in to join the conversation.</span><a class="btn secondary small" href="/login">Sign in</a></div>`;
    const form = document.getElementById("commentForm");
    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const textarea = document.getElementById("commentBody");
      const button = form.querySelector('button[type="submit"]');
      const body = textarea.value.trim();
      if (body.length < 2) return toast("Write at least 2 characters.", true);
      button.disabled = true;
      button.textContent = "Posting…";
      try {
        await api("/api/comments", { method: "POST", body: { movieId, body } });
        await load();
        toast("Comment posted.");
      } catch (error) {
        toast(error.message, true);
        button.disabled = false;
        button.textContent = "Post comment";
      }
    });
  };

  const load = async () => {
    try {
      const data = await api(`/api/comments?movieId=${encodeURIComponent(movieId)}`);
      render(data.comments || []);
    } catch {
      count.textContent = "Comments unavailable";
      list.innerHTML = `<div class="comment-empty">Could not load comments right now.</div>`;
    }
  };

  list.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-delete-comment]");
    if (!button || !confirm("Delete this comment?")) return;
    button.disabled = true;
    try {
      await api("/api/comments", { method: "DELETE", body: { id: button.dataset.deleteComment } });
      await load();
      toast("Comment deleted.");
    } catch (error) {
      toast(error.message, true);
      button.disabled = false;
    }
  });

  await load();
}

const genreName = (id) => S.public?.genres.find((g) => g.id === id)?.name || "Movie";
const featuredMovies = () => S.public.movies.filter((m) => m.featured === true && m.published !== false);

const categoryTiles = (items, kind, countFn) => items.map((item) => {
  const count = countFn(item);
  return `<a class="category-tile" href="/${kind}/${encodeURIComponent(item.id)}">
    <span class="tile-name">${esc(item.name)}</span>
    <span class="tile-count">${count} title${count === 1 ? "" : "s"} →</span>
    ${item.description ? `<small>${esc(item.description)}</small>` : ""}
  </a>`;
}).join("");

const cardRail = ({ title, items, more, id, card = movieCard, note = "" }) => {
  if (!items.length) return "";
  return `<section class="rail-section" id="rail-${id}">
    <div class="rail-head"><div><h2>${esc(title)}</h2>${note ? `<span class="rail-note">${esc(note)}</span>` : ""}</div>
      <div class="rail-controls"><a href="${esc(more)}">More →</a>
        <button type="button" class="rail-arrow" data-rail="${id}" data-rail-dir="-1" aria-label="Scroll ${esc(title)} left">‹</button>
        <button type="button" class="rail-arrow" data-rail="${id}" data-rail-dir="1" aria-label="Scroll ${esc(title)} right">›</button></div></div>
    <div class="rail-track" id="track-${id}">${items.map(card).join("")}</div>
  </section>`;
};

const heroSlide = (m, i) => {
  const source = videoSource(m);
  return `<article class="hero-slide ${i === 0 ? "is-active" : ""}" data-index="${i}" aria-hidden="${i === 0 ? "false" : "true"}">
    <img class="hero-media" src="${img(m.backdropUrl || m.posterUrl)}" alt="" ${i === 0 ? "" : 'loading="lazy"'} decoding="async">
    <div class="hero-shade"></div>
    <div class="hero-featured"><span>✦</span> Featured</div>
    <div class="hero-copy">
      <div class="eyebrow">${i === 0 ? "Featured now" : "Coming up"}</div>
      <h2>${esc(m.title)}</h2>
      <div class="hero-meta"><span class="rating">★ ${esc(scoreOf(m) || "NEW")}</span><span>${esc(m.releaseYear || "")}</span><span>${esc(genreName(m.genreId))}</span>${m.durationMinutes ? `<span>${esc(m.durationMinutes)} min</span>` : ""}</div>
      <p>${esc(m.description || "")}</p>
      <div class="hero-actions">
        ${source ? `<a class="btn gold" href="/watch/${encodeURIComponent(m.slug)}">▶ Watch now</a>` : `<a class="btn gold" href="/movie/${encodeURIComponent(m.slug)}">View details</a>`}
        ${m.trailerUrl ? `<a class="btn glass" href="/trailer/${encodeURIComponent(m.slug)}">▶ Trailer</a>` : ""}
        <button class="btn glass" type="button" data-act="collect" data-kind="favorite" data-type="movie" data-id="${esc(m.id)}">${isSaved("favorite", "movie", m.id) ? "♥ Saved" : "♡ Add to favourites"}</button>
      </div>
    </div>
  </article>`;
};

function startSlideshow(root) {
  const slides = [...root.querySelectorAll(".hero-slide")];
  if (!slides.length) return;
  const dots = [...root.querySelectorAll(".progress-dot")];
  const last = slides.length - 1;
  let index = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));

  const paint = () => {
    const prev = (index - 1 + slides.length) % slides.length;
    const next = (index + 1) % slides.length;
    slides.forEach((slide, i) => {
      const position = i === index ? "is-active" : i === prev ? "is-prev" : i === next ? "is-next" : "is-far";
      slide.className = `hero-slide ${position}`;
      slide.setAttribute("aria-hidden", String(i !== index));
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === index);
      dot.setAttribute("aria-current", i === index ? "true" : "false");
    });
  };
  const stop = () => { clearSlideshow(); };
  const play = () => { stop(); if (slides.length > 1) S.slideTimer = setInterval(() => { index = index === last ? 0 : index + 1; paint(); }, 5500); };

  root.querySelector("[data-slide-prev]")?.addEventListener("click", () => { index = index === 0 ? last : index - 1; paint(); play(); });
  root.querySelector("[data-slide-next]")?.addEventListener("click", () => { index = index === last ? 0 : index + 1; paint(); play(); });
  dots.forEach((dot, i) => dot.addEventListener("click", () => { index = i; paint(); play(); }));
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", play);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", play);
  paint();
  play();
}

const scoreOf = (item) => {
  const n = Number(item?.rating);
  return Number.isFinite(n) && n > 0 && n <= 10 ? n.toFixed(1) : "";
};
const byViews = (a, b) => (Number(b.views || 0) - Number(a.views || 0)) || String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
const byNewest = (a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")) || Number(b.releaseYear || 0) - Number(a.releaseYear || 0);
const byRelease = (a, b) => Number(b.releaseYear || 0) - Number(a.releaseYear || 0) || String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
const byRating = (a, b) => Number(b.rating || 0) - Number(a.rating || 0) || byViews(a, b);

const mbCard = (m, rank = 0, type = "movie") => {
  const href = type === "series" ? `/series/${encodeURIComponent(m.slug)}` : `/movie/${encodeURIComponent(m.slug)}`;
  const watchHref = type === "series" ? href : `/watch/${encodeURIComponent(m.slug)}`;
  const score = scoreOf(m);
  const genre = genreName(m.genreId);
  const subtitle = [m.releaseYear, genre && genre !== "Movie" ? genre : ""].filter(Boolean).map((s) => esc(s)).join(" · ");
  return `<article class="mb-card">
    <a class="mb-card-link" href="${href}" aria-label="${esc(m.title)}">
      <div class="mb-poster">
        <img src="${img(m.backdropUrl || m.posterUrl)}" alt="${esc(m.title)}" loading="lazy" decoding="async">
        ${rank ? `<span class="mb-rank">${rank}</span>` : ""}
        ${score ? `<span class="mb-score">★ ${score}</span>` : ""}
        <span class="mb-play">▶</span>
      </div>
      <h3>${esc(m.title)}</h3>
      <p>${subtitle || "Watch now"}</p>
    </a>
    <div class="card-actions"><a class="round-btn" href="${watchHref}" aria-label="Watch ${esc(m.title)}" title="Watch now">▶</a>
      <button class="round-btn ${isSaved("favorite", type, m.id) ? "saved" : ""}" type="button" data-act="collect" data-kind="favorite" data-type="${type}" data-id="${esc(m.id)}" aria-label="Add ${esc(m.title)} to favourites" title="Favourite">♡</button></div>
  </article>`;
};

const mbRail = ({ title, items, more, id, card, note = "", flame = false }) => {
  if (!items.length) return "";
  const render = card || ((m) => mbCard(m));
  return `<section class="mb-section" id="mb-${id}">
    <div class="mb-section-head">
      <div class="mb-section-title"><h2>${esc(title)}${flame ? " 🔥" : ""}</h2>${note ? `<span>${esc(note)}</span>` : ""}</div>
      <div class="mb-section-actions"><a href="${esc(more)}">More</a>
        <button type="button" data-mb-rail="${id}" data-mb-dir="-1" aria-label="Scroll ${esc(title)} left">‹</button>
        <button type="button" data-mb-rail="${id}" data-mb-dir="1" aria-label="Scroll ${esc(title)} right">›</button></div>
    </div>
    <div class="mb-track" id="mb-track-${id}">${items.map((item, i) => render(item, i + 1)).join("")}</div>
  </section>`;
};

const mbPlaylists = () => {
  const cats = S.public.categories.slice(0, 10);
  if (!cats.length) return "";
  return `<section class="mb-section mb-playlist-section">
    <div class="mb-section-head"><div class="mb-section-title"><h2>Popular Playlist</h2><span>All collections come from the WATCH NEW library</span></div>
      <div class="mb-section-actions"><a href="/categories">All playlists</a></div></div>
    <div class="mb-playlist-grid">${cats.map((c) => {
      const items = S.public.movies.filter((m) => m.categoryId === c.id);
      const cover = items[0];
      return `<a class="mb-playlist" href="/category/${encodeURIComponent(c.id)}">
        <div class="mb-playlist-art"><img src="${img(cover?.backdropUrl || cover?.posterUrl)}" alt="" loading="lazy"><span>${items.length} title${items.length === 1 ? "" : "s"}</span></div>
        <div class="mb-playlist-copy"><b>${esc(c.name)}</b><small>By WATCH NEW</small></div>
      </a>`;
    }).join("")}</div>
  </section>`;
};

const mbHomeTabs = () => {
  const names = ["Action", "Drama", "Comedy", "Thriller"];
  const genres = names.map((name) => S.public.genres.find((g) => g.name === name)).filter(Boolean);
  return `<nav class="mb-tabs" aria-label="Homepage shortcuts">
    <a class="active" href="/">Home</a>
    <a href="/tv-shows">TV Shows</a>
    <a href="/series">Series</a>
    ${genres.map((g) => `<a href="/genre/${encodeURIComponent(g.id)}">${esc(g.name)}</a>`).join("")}
    <a href="/animations">Animations</a>
    <a href="/categories">Explore</a>
  </nav>`;
};

function publicHome() {
  const d = S.public;
  const slides = featuredMovies().slice(0, 8);
  const popular = [...d.movies].sort(byViews);
  const latestAdded = [...d.movies].sort(byNewest);
  const latestReleases = [...d.movies].sort(byRelease);
  const topRated = [...d.movies].sort(byRating);
  const historyGenres = new Set((S.library?.history || []).map((h) => d.movies.find((m) => m.id === h.movieId)?.genreId).filter(Boolean));
  const favoriteGenres = new Set((S.library?.favorites || []).map((f) => d.movies.find((m) => m.id === f.movieId)?.genreId).filter(Boolean));
  const tasteGenres = new Set([...historyGenres, ...favoriteGenres]);
  const recommended = [...d.movies].sort((a, b) =>
    (tasteGenres.has(b.genreId) ? 1 : 0) - (tasteGenres.has(a.genreId) ? 1 : 0) || byRating(a, b));
  const genreRails = d.genres.map((g) => ({ name: g.name, items: d.movies.filter((m) => m.genreId === g.id), more: `/genre/${encodeURIComponent(g.id)}`, id: `genre-${g.id}` }))
    .filter((g) => g.items.length >= 2).slice(0, 6);

  const hero = slides.length ? `<section class="cinematic-hero mb-hero" aria-label="Featured on WATCH NEW">
    <div class="mb-hero-label"><span>✦</span> Curated for you</div>
    <div class="hero-stage">${slides.map(heroSlide).join("")}</div>
    <button type="button" class="hero-arrow prev" data-slide-prev aria-label="Previous featured movie">‹</button>
    <button type="button" class="hero-arrow next" data-slide-next aria-label="Next featured movie">›</button>
    <div class="hero-dots">${slides.map((_, i) => `<button type="button" class="progress-dot ${i === 0 ? "is-active" : ""}" data-slide="${i}" aria-label="Show featured movie ${i + 1}"></button>`).join("")}</div>
  </section>` : `<section class="hero static-hero"><div>
    <h1>${esc(d.settings.siteName || "WATCH NEW")}</h1>
    <p>${esc(d.settings.siteDescription || "Rwandan films and stories, all in one place.")}</p>
    <a class="btn gold" href="/movies">Browse all movies →</a>
    <div class="stats"><span><b>${fmt(d.movies.length)}</b>Movies</span><span><b>${fmt(d.series.length)}</b>Series</span><span><b>${fmt(d.episodes.length)}</b>Episodes</span></div>
  </div></section>`;

  const continueSection = S.user ? `<section class="mb-section" id="mb-continue">
    <div class="mb-section-head"><div class="mb-section-title"><h2>Continue watching</h2><span>Pick up where you left off</span></div>
      <div class="mb-section-actions"><a href="/history">View history</a></div></div>
    <div class="mb-track" id="mb-continue-track"></div>
  </section>` : "";

  const content = `${mbHomeTabs()}${hero}
  <div class="home-sections mb-home">
    ${mbPlaylists()}
    ${mbRail({ title: "Trending Now", items: popular.slice(0, 20), more: "/movies", id: "trending", flame: true, note: "Most watched on WATCH NEW" })}
    ${mbRail({ title: "Most Popular", items: [...popular].sort(byRating).slice(0, 20), more: "/movies", id: "popular", note: "Loved by WATCH NEW viewers" })}
    ${mbRail({ title: "Latest Releases", items: latestReleases, more: "/movies", id: "releases", note: "The newest stories by year" })}
    ${mbRail({ title: "Recommended Movies", items: recommended.slice(0, 20), more: "/movies", id: "recommended", note: "Chosen from what you enjoy" })}
    ${continueSection}
    ${mbRail({ title: "Recently Added", items: latestAdded, more: "/movies", id: "latest" })}
    ${mbRail({ title: "Top Rated", items: topRated, more: "/movies", id: "rated", note: "Highest rated in the library" })}
    ${mbRail({ title: "Featured Series", items: d.series.filter((s) => s.featured), more: "/series", id: "featured-series", card: (s) => mbCard(s, 0, "series"), note: "Series selected by the WATCH NEW team" })}
    ${genreRails.map((g) => mbRail({ title: `${g.name} movies`, items: g.items, more: g.more, id: g.id })).join("")}
  </div>`;

  mount(siteHeader() + `<main class="home-main">${content}</main>` + footer(), () => {
    const heroRoot = document.querySelector(".cinematic-hero");
    if (heroRoot) startSlideshow(heroRoot);
    document.querySelectorAll("[data-mb-dir]").forEach((button) => button.addEventListener("click", () => {
      const track = document.getElementById(`mb-track-${button.dataset.mbRail}`);
      if (track) track.scrollBy({ left: Number(button.dataset.mbDir) * Math.max(280, track.clientWidth * 0.85), behavior: "smooth" });
    }));
    if (S.user) {
      const track = document.getElementById("mb-continue-track");
      if (track) {
        const items = (S.library?.history || []).slice(0, 12).map((h) => {
          const m = d.movies.find((x) => x.id === h.movieId);
          if (!m) return null;
          const total = Number(m.durationMinutes || 0) * 60;
          const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((Number(h.progressSeconds || 0) / total) * 100))) : 0;
          return `<a class="mb-card" href="/watch/${encodeURIComponent(m.slug)}">
            <div class="mb-poster"><img src="${img(m.backdropUrl || m.posterUrl)}" alt="${esc(m.title)}" loading="lazy" decoding="async"><span class="mb-score">${pct ? `${pct}%` : "Resume"}</span><span class="mb-play">▶</span></div>
            <h3>${esc(m.title)}</h3><p>${pct ? `${pct}% watched` : "Continue watching"}</p>
          </a>`;
        }).filter(Boolean);
        track.innerHTML = items.length ? items.join("") : `<div class="mb-empty-hint">Start watching a movie and it will appear here.</div>`;
      }
    }
  });
}

function publicMovies() {
  const d = S.public;
  const years = [...new Set(d.movies.map((m) => m.releaseYear).filter(Boolean))].sort((a, b) => b - a);
  const languages = [...new Set(d.movies.map((m) => m.language).filter(Boolean))].sort();
  const content = `<section class="page-hero"><div class="eyebrow">Movie library</div><h1>All movies <span>${d.movies.length}</span></h1>
    <p>Every published movie in the WATCH NEW database.</p></section>
  <div class="filters chip-filters" id="catalogFilters">
    <input id="catalogSearch" placeholder="Search by title..." aria-label="Search movies">
    <select id="catalogGenre" aria-label="Filter by genre"><option value="">All genres</option>${d.genres.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join("")}</select>
    <select id="catalogYear" aria-label="Filter by year"><option value="">All years</option>${years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join("")}</select>
    <select id="catalogLanguage" aria-label="Filter by language"><option value="">All languages</option>${languages.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("")}</select>
    <button type="button" class="btn ghost small" id="catalogReset">Reset</button>
  </div>
  <div class="result-count" id="catalogCount">${d.movies.length} titles</div>
  <div class="grid" id="catalogGrid">${d.movies.map(movieCard).join("")}</div>`;
  mount(siteHeader("movies") + `<main class="container">${content}</main>` + footer(), () => {
    const q = document.getElementById("catalogSearch");
    const g = document.getElementById("catalogGenre");
    const y = document.getElementById("catalogYear");
    const lang = document.getElementById("catalogLanguage");
    const grid = document.getElementById("catalogGrid");
    const count = document.getElementById("catalogCount");
    const apply = () => {
      const term = q.value.trim().toLowerCase();
      const list = d.movies.filter((m) => (!term || m.title.toLowerCase().includes(term))
        && (!g.value || m.genreId === g.value)
        && (!y.value || String(m.releaseYear) === y.value)
        && (!lang.value || m.language === lang.value));
      grid.innerHTML = list.map(movieCard).join("") || `<div class="empty">No movies found.</div>`;
      count.textContent = `${list.length} title${list.length === 1 ? "" : "s"}`;
    };
    q.addEventListener("input", apply);
    [g, y, lang].forEach((select) => select.addEventListener("change", apply));
    document.getElementById("catalogReset").addEventListener("click", () => {
      q.value = ""; g.value = ""; y.value = ""; lang.value = ""; apply();
    });
  });
}

function publicSeriesIndex() {
  const d = S.public;
  const seasonsOf = (s) => d.seasons.filter((x) => x.seriesId === s.id).length;
  const content = `<section class="page-hero"><div class="eyebrow">TV series</div><h1>Series <span>${d.series.length}</span></h1>
    <p>Seasons and episodes from the WATCH NEW database.</p></section>
  ${cardRail({ title: "Featured series", items: d.series.filter((s) => s.featured), more: "#/series", id: "featured-series", card: seriesCard })}
  <section class="rail-section"><div class="rail-head"><div><h2>All series</h2><span class="rail-note">Select a series to see its seasons</span></div></div>
    <div class="grid">${d.series.map((s) => `<a class="card poster-card" href="/series/${encodeURIComponent(s.slug)}">
      <div class="poster"><img src="${img(s.posterUrl)}" alt="${esc(s.title)}" loading="lazy"><span class="badge">${seasonsOf(s)} season${seasonsOf(s) === 1 ? "" : "s"}</span></div>
      <div class="body"><h3>${esc(s.title)}</h3><div class="meta">${esc(s.releaseYear || "")}</div></div></a>`).join("") || `<div class="empty">No series available.</div>`}</div>
  </section>`;
  mount(siteHeader("series") + `<main class="container">${content}</main>` + footer());
}

function publicMovie(slug) {
  const d = S.public;
  const m = d.movies.find((x) => x.slug === slug);
  if (!m) return mount(siteHeader() + `<main class="container"><div class="empty">Movie not found.</div></main>` + footer());
  const genre = d.genres.find((g) => g.id === m.genreId);
  const category = d.categories.find((c) => c.id === m.categoryId);
  const related = d.movies.filter((x) => x.id !== m.id && x.genreId === m.genreId).slice(0, 6);
  const tags = [m.releaseYear, m.language, m.durationMinutes ? `${m.durationMinutes} min` : "", m.rating, m.translatorName ? `Translator: ${m.translatorName}` : "", genre?.name, category?.name].filter(Boolean);
  const content = `<section class="detail-hero">
    <img class="detail-backdrop" src="${img(m.backdropUrl || m.posterUrl)}" alt="">
    <div class="detail-shade"></div>
    <div class="detail-grid">
      <div class="detail-poster"><img src="${img(m.posterUrl)}" alt="${esc(m.title)}"></div>
      <div class="detail-copy">
        <div class="eyebrow">Movie</div>
        <h1>${esc(m.title)}</h1>
        <div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
        <p class="synopsis">${esc(m.description)}</p>
        <div class="actions">
          ${videoSource(m) ? `<a class="btn gold" href="/watch/${encodeURIComponent(m.slug)}">▶ Watch movie</a>${downloadControl(videoSource(m).original)}` : `<span class="tag">Video unavailable</span>`}
          ${m.trailerUrl ? `<a class="btn secondary" href="/trailer/${encodeURIComponent(m.slug)}">▶ Trailer</a>` : ""}
          ${S.user ? collectButton("favorite", "movie", m.id) + collectButton("watchlist", "movie", m.id) : `<a class="btn secondary small" href="/login">Sign in to save</a>`}
        </div>
        ${movieParts(m).length ? `<div class="part-list"><b>Parts:</b> ${movieParts(m).map((p, i) => `<a href="/watch/${encodeURIComponent(m.slug)}?part=${i}">${esc(p.label || `Part ${i + 1}`)}</a>`).join(" · ")}</div>` : ""}
        <div class="detail-stats"><span><b>${fmt(m.views)}</b>views</span><span><b>${esc(m.releaseYear || "—")}</b>year</span><span><b>${esc(m.language || "—")}</b>language</span></div>
      </div>
    </div>
  </section>
  ${commentsSection(m.id)}
  ${related.length ? `<section class="rail-section"><div class="rail-head"><div><h2>Similar movies</h2><span class="rail-note">More from ${esc(genre?.name || "this collection")}</span></div><a href="/movies">More →</a></div><div class="rail-track">${related.map(movieCard).join("")}</div></section>` : ""}`;
  mount(siteHeader("movies") + `<main class="container">${content}</main>` + footer(), () => initComments(m.id));
  api("/api/view", { method: "POST", body: { id: m.id } }).catch(() => {});
}

function publicSeries(slug, seasonNumber) {
  const d = S.public;
  const s = d.series.find((x) => x.slug === slug);
  if (!s) return mount(siteHeader() + `<main class="container"><div class="empty">Series not found.</div></main>` + footer());
  const seasons = d.seasons.filter((x) => x.seriesId === s.id).sort((a, b) => a.number - b.number);
  if (seasonNumber) {
    const season = seasons.find((x) => String(x.number) === String(seasonNumber));
    if (!season) return publicSeries(slug);
    const episodes = d.episodes.filter((e) => e.seasonId === season.id).sort((a, b) => a.number - b.number);
    const backdrop = season.backdropUrl || s.backdropUrl || s.posterUrl;
    const content = `<section class="page-hero series-hero"><img src="${img(backdrop)}" alt=""><div class="page-hero-shade"></div>
      <div class="page-hero-copy"><div class="eyebrow"><a href="/series/${encodeURIComponent(slug)}">← ${esc(s.title)}</a></div>
        <h1>Season ${season.number}</h1><p>${esc(season.title || "")} ${esc(season.description || "")}</p></div></section>
      <div class="season-tabs">${seasons.map((sn) => `<a class="${sn.id === season.id ? "active" : ""}" href="/series/${encodeURIComponent(slug)}/${sn.number}">Season ${sn.number}</a>`).join("")}</div>
      <div class="episode-list">${episodes.map((e) => `<article class="episode-row">
        <div class="episode-thumb"><img src="${img(e.backdropUrl || season.backdropUrl || s.posterUrl)}" alt="" loading="lazy"><span>${e.number}</span></div>
        <div class="episode-copy"><h3>${esc(e.title)}</h3><p>${esc(e.description || "")}</p><div class="meta">${e.durationMinutes ? `${esc(e.durationMinutes)} min` : "Episode"}</div></div>
        ${videoSource(e) ? `<a class="btn gold small" href="/watch/episode/${esc(e.id)}">▶ Watch</a>` : `<span class="tag">No link</span>`}
      </article>`).join("") || `<div class="empty">No episodes.</div>`}</div>`;
    return mount(siteHeader("series") + `<main class="container">${content}</main>` + footer());
  }
  const content = `<section class="detail-hero">
    <img class="detail-backdrop" src="${img(s.backdropUrl || s.posterUrl)}" alt=""><div class="detail-shade"></div>
    <div class="detail-grid">
      <div class="detail-poster"><img src="${img(s.posterUrl)}" alt="${esc(s.title)}"></div>
      <div class="detail-copy"><div class="eyebrow">TV series</div><h1>${esc(s.title)}</h1>
        <div class="tags"><span class="tag">${esc(s.releaseYear || "")}</span><span class="tag">${seasons.length} season${seasons.length === 1 ? "" : "s"}</span><span class="tag">${d.episodes.filter((e) => seasons.some((sn) => sn.id === e.seasonId)).length} episodes</span></div>
        <p class="synopsis">${esc(s.description)}</p>
        <div class="actions">${S.user ? collectButton("favorite", "series", s.id) + collectButton("watchlist", "series", s.id) : `<a class="btn secondary small" href="/login">Sign in to save</a>`}</div>
        <h2 class="subhead">Seasons</h2>
        <div class="season-grid">${seasons.map((sn) => `<a class="season-card" href="/series/${encodeURIComponent(slug)}/${sn.number}">
          <img src="${img(sn.backdropUrl || s.posterUrl)}" alt="" loading="lazy"><span>Season ${sn.number}</span><small>${d.episodes.filter((e) => e.seasonId === sn.id).length} episodes</small></a>`).join("") || `<div class="empty">No seasons.</div>`}</div>
      </div>
    </div>
  </section>`;
  mount(siteHeader("series") + `<main class="container">${content}</main>` + footer());
}

function publicSearch() {
  const d = S.public;
  const content = `<section class="page-hero"><div class="eyebrow">Find something to watch</div><h1>Search</h1><p>Movies and series from the WATCH NEW library.</p></section>
    <div class="search-box"><input id="searchInput" placeholder="Search by title or description..." value="${esc(S.query)}" aria-label="Search movies and series" autofocus></div>
    <div class="result-count" id="searchCount"></div>
    <section class="rail-section"><div class="rail-head"><div><h2>Movies</h2></div></div><div class="grid" id="searchMovies"></div></section>
    <section class="rail-section"><div class="rail-head"><div><h2>Series</h2></div></div><div class="grid" id="searchSeries"></div></section>`;
  const apply = () => {
    const term = S.query.trim().toLowerCase();
    const movies = d.movies.filter((m) => !term || `${m.title} ${m.description || ""}`.toLowerCase().includes(term));
    const series = d.series.filter((s) => !term || `${s.title} ${s.description || ""}`.toLowerCase().includes(term));
    document.getElementById("searchMovies").innerHTML = movies.map(movieCard).join("") || `<div class="empty">No movies found.</div>`;
    document.getElementById("searchSeries").innerHTML = series.map(seriesCard).join("") || `<div class="empty">No series found.</div>`;
    document.getElementById("searchCount").textContent = `${movies.length + series.length} result${movies.length + series.length === 1 ? "" : "s"}`;
  };
  mount(siteHeader("search") + `<main class="container">${content}</main>` + footer(), () => {
    const input = document.getElementById("searchInput");
    input.addEventListener("input", () => { S.query = input.value; apply(); });
    apply();
  });
}

function publicAbout() {
  const content = `<div class="hero"><div><h1>About</h1><p>${esc(S.public.settings.siteDescription || "WATCH NEW is the new version of AGASOBANUYE NEW.")}</p></div></div>
    <div class="panel" style="margin-top:20px;padding:20px"><h2>How it works</h2>
      <p>All movies, series and episodes come from the original database. This version runs locally on this PC with a professional admin panel.</p>
      <p>To add a movie, click <a href="/admin" style="color:var(--brand-2)">Admin</a>. ${esc(S.public.settings.announcement || "")}</p>
      <p class="meta">Contact us: ${contactLinks()}${S.public.settings.contactEmail ? ` · Email ${esc(S.public.settings.contactEmail)}` : ""}</p></div>`;
  mount(siteHeader("about") + `<main class="container">${content}</main>` + footer());
}

function publicCategories() {
  const d = S.public;
  const groups = [
    ["Genres", d.genres, "genre", (i) => d.movies.filter((m) => m.genreId === i.id).length],
    ["Collections", d.categories, "category", (i) => d.movies.filter((m) => m.categoryId === i.id).length],
  ];
  const content = `<section class="page-hero"><div class="eyebrow">Browse by mood</div><h1>Categories</h1><p>Find your next favourite by genre or collection.</p></section>
    ${groups.map(([title, items, kind, count]) => `
      <section class="rail-section"><div class="rail-head"><div><h2>${title}</h2><span class="rail-note">${items.length} available</span></div></div>
        <div class="category-grid">${categoryTiles(items, kind, count)}</div></section>`).join("")}`;
  mount(siteHeader("categories") + `<main class="container">${content}</main>` + footer());
}

function publicFiltered(kind, id) {
  const d = S.public;
  const source = kind === "genre" ? d.genres : d.categories;
  const item = source.find((x) => x.id === id || x.slug === id);
  const list = d.movies.filter((m) => (kind === "genre" ? m.genreId : m.categoryId) === item?.id);
  const content = `<section class="page-hero"><div class="eyebrow"><a href="/categories">← All categories</a></div>
      <h1>${esc(item?.name || "Category")}</h1><p>${esc(item?.description || "Movies from this collection.")}</p></section>
    <div class="result-count">${list.length} title${list.length === 1 ? "" : "s"}</div>
    <div class="grid">${list.map(movieCard).join("") || `<div class="empty">No movies in this category yet.</div>`}</div>`;
  mount(siteHeader("categories") + `<main class="container">${content}</main>` + footer());
}

async function publicLibrary(mode = "all") {
  const active = mode === "favorites" ? "favorites" : mode === "history" ? "history" : "library";
  if (!S.user) return mount(siteHeader(active) + `<main class="container"><div class="empty">Please <a href="/login" style="color:var(--brand-2)">sign in</a> to see your library.</div></main>` + footer());
  let me;
  try { me = await api("/api/me"); S.user = me.user; S.library = me; }
  catch (err) { return mount(siteHeader(active) + `<main class="container"><div class="empty">${esc(err.message)}</div></main>` + footer()); }
  const d = S.public;
  const findMovie = (id) => d.movies.find((m) => m.id === id);
  const findSeries = (id) => d.series.find((s) => s.id === id);
  const favourites = me.favorites.map((f) => findMovie(f.movieId) ? movieCard(findMovie(f.movieId)) : (findSeries(f.seriesId) ? seriesCard(findSeries(f.seriesId)) : "")).filter(Boolean);
  const watchlist = me.watchlist.map((w) => findMovie(w.movieId) ? movieCard(findMovie(w.movieId)) : (findSeries(w.seriesId) ? seriesCard(findSeries(w.seriesId)) : "")).filter(Boolean);
  const history = me.history.map((h) => {
    const m = findMovie(h.movieId);
    const episode = d.episodes.find((e) => e.id === h.episodeId);
    const season = d.seasons.find((s) => s.id === episode?.seasonId);
    const series = d.series.find((s) => s.id === season?.seriesId);
    const type = h.episodeId && !h.movieId ? "episode" : "movie";
    const label = m?.title || (episode ? `${series?.title || "Series"} · S${season?.number || "?"} E${episode.number}` : (h.movieId ? "Movie unavailable" : "Item unavailable"));
    const href = m ? `/watch/${encodeURIComponent(m.slug)}` : (episode ? `/watch/episode/${encodeURIComponent(episode.id)}` : (h.movieId ? "/movies" : "/library"));
    return `<a class="row" data-history-type="${type}" href="${href}"><span><b>${esc(label)}</b><span class="meta">${type === "movie" ? "Movie" : "Episode"} · ${esc((h.watchedAt || "").slice(0, 16).replace("T", " "))}</span></span><span class="meta">${fmt(Math.round((h.progressSeconds || 0) / 60))} min →</span></a>`;
  });
  const sections = {
    all: `<div class="section-head"><h2>Favourites</h2></div>
    <div class="grid">${favourites.join("") || `<div class="empty">No favourites yet. Add one from a movie page.</div>`}</div>
    <div class="section-head"><h2>Watchlist</h2></div>
    <div class="grid">${watchlist.join("") || `<div class="empty">Your watchlist is empty.</div>`}</div>
    <div class="section-head"><h2>Continue watching</h2>
      <select id="historyFilter" aria-label="Filter watch history"><option value="all">All (${history.length})</option><option value="movie">Movies (${history.filter((r) => r.includes('data-history-type="movie"')).length})</option><option value="episode">Episodes (${history.filter((r) => r.includes('data-history-type="episode"')).length})</option></select></div>
    <div class="list" id="historyList">${history.join("") || `<div class="empty">Nothing watched yet.</div>`}</div>`,
    favorites: `<div class="section-head"><h2>Saved favourites</h2></div>
    <div class="grid">${favourites.join("") || `<div class="empty">No favourites yet. Add one from a movie page.</div>`}</div>`,
    history: `<div class="section-head"><h2>Continue watching</h2>
      <select id="historyFilter" aria-label="Filter watch history"><option value="all">All (${history.length})</option><option value="movie">Movies (${history.filter((r) => r.includes('data-history-type="movie"')).length})</option><option value="episode">Episodes (${history.filter((r) => r.includes('data-history-type="episode"')).length})</option></select></div>
    <div class="list" id="historyList">${history.join("") || `<div class="empty">Nothing watched yet.</div>`}</div>`,
  };
  const pageTitle = mode === "favorites" ? "Favourites" : mode === "history" ? "Watch history" : "My library";
  const content = `<div class="section-head"><h1>${pageTitle}</h1><a href="/profile">Manage profile →</a></div>
    <p class="meta">Hi ${esc(S.user.name.split(" ")[0])} — everything you saved and watched.</p>${sections[mode] || sections.all}`;
  mount(siteHeader(active) + `<main class="container">${content}</main>` + footer(), () => {
    const select = document.getElementById("historyFilter");
    select?.addEventListener("change", () => {
      document.querySelectorAll("#historyList .row").forEach((row) => {
        row.hidden = select.value !== "all" && row.dataset.historyType !== select.value;
      });
    });
  });
}

function publicWatch(slug) {
  const d = S.public;
  const m = d.movies.find((x) => x.slug === slug);
  if (!m) return mount(siteHeader() + `<main class="container"><div class="empty">Movie not found.</div></main>` + footer());
  const parts = movieParts(m);
  const requested = new URLSearchParams(location.search).get("part");
  const index = requested !== null && Number.isInteger(Number(requested)) && Number(requested) >= 0 && Number(requested) < parts.length ? Number(requested) : -1;
  const activePart = index >= 0 ? parts[index] : null;
  const source = activePart ? resolveVideo(activePart.videoUrl) : videoSource(m);
  const genre = d.genres.find((g) => g.id === m.genreId);
  const partTabs = parts.length ? `<div class="part-tabs">${parts.map((p, i) => `<a class="btn ${i === (index >= 0 ? index : 0) ? "gold" : "ghost"} small" href="/watch/${encodeURIComponent(m.slug)}?part=${i}">${esc(p.label || `Part ${i + 1}`)}</a>`).join("")}</div>` : "";
  const content = `<div class="section-head"><h1>${esc(m.title)}${activePart ? ` — ${esc(activePart.label || `Part ${index + 1}`)}` : ""}</h1><a href="/movie/${encodeURIComponent(m.slug)}">← Back to details</a></div>
    ${partTabs}<div class="player-wrap">${playerBox(source, m.backdropUrl || m.posterUrl, m.subtitleUrl)}</div>
    <div class="panel" style="margin-top:18px;padding:18px">
      <div class="tags">${[m.releaseYear, m.language, m.durationMinutes ? `${m.durationMinutes} min` : "", m.translatorName ? `Translator: ${m.translatorName}` : "", genre?.name].filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <p>${esc(m.description)}</p>
      <div class="actions">${S.user ? collectButton("favorite", "movie", m.id) + collectButton("watchlist", "movie", m.id) : `<a class="btn secondary small" href="/login">Sign in to save</a>`}</div>
    </div>
    ${commentsSection(m.id)}`;
  mount(siteHeader("movies") + `<main class="container">${content}</main>` + footer(), () => initComments(m.id));
  api("/api/view", { method: "POST", body: { id: m.id } }).catch(() => {});
  if (S.user) api("/api/history", { method: "POST", body: { movieId: m.id } }).catch(() => {});
}

function publicTrailer(slug) {
  const d = S.public;
  const m = d.movies.find((x) => x.slug === slug);
  if (!m) return mount(siteHeader() + `<main class="container"><div class="empty">Movie not found.</div></main>` + footer());
  const source = resolveVideo(m.trailerUrl);
  const content = `<div class="section-head"><h1>${esc(m.title)} — Trailer</h1><a href="/movie/${encodeURIComponent(m.slug)}">← Back to details</a></div>
    <div class="player-wrap">${playerBox(source, m.backdropUrl || m.posterUrl, m.subtitleUrl)}</div>
    <div class="panel" style="margin-top:18px;padding:18px">
      <p>${esc(m.description)}</p>
      <div class="actions">${videoSource(m) ? `<a class="btn gold" href="/watch/${encodeURIComponent(m.slug)}">▶ Watch movie</a>` : ""}<a class="btn secondary" href="/movie/${encodeURIComponent(m.slug)}">Movie details</a></div>
    </div>`;
  mount(siteHeader("movies") + `<main class="container">${content}</main>` + footer());
}

function publicWatchEpisode(id) {
  const d = S.public;
  const episode = d.episodes.find((e) => e.id === id);
  if (!episode) return mount(siteHeader() + `<main class="container"><div class="empty">Episode not found.</div></main>` + footer());
  const season = d.seasons.find((s) => s.id === episode.seasonId);
  const series = d.series.find((s) => s.id === season?.seriesId);
  const episodes = d.episodes.filter((e) => e.seasonId === episode.seasonId).sort((a, b) => a.number - b.number);
  const source = videoSource(episode);
  const content = `<div class="section-head"><h1>${esc(series?.title || "Series")} — S${season?.number || "?"} E${episode.number}</h1>
      <a href="/series/${encodeURIComponent(series?.slug || "")}/${season?.number || ""}">← Back to season</a></div>
    <div class="player-wrap">${playerBox(source, episode.backdropUrl || season?.backdropUrl || series?.posterUrl, episode.subtitleUrl)}</div>
    <div class="panel" style="margin-top:18px;padding:18px"><h2>${esc(episode.title)}</h2><p>${esc(episode.description)}</p></div>
    <div class="section-head"><h2>Episodes in this season</h2></div>
    <div class="list">${episodes.map((e) => `<a class="row ${e.id === episode.id ? "current" : ""}" href="/watch/episode/${esc(e.id)}"><span><b>${e.number}. ${esc(e.title)}</b></span><span class="meta">${videoSource(e) ? "▶ Watch →" : "No link"}</span></a>`).join("")}</div>`;
  mount(siteHeader("series") + `<main class="container">${content}</main>` + footer());
  if (S.user) api("/api/history", { method: "POST", body: { episodeId: episode.id } }).catch(() => {});
}

function publicHelp() {
  const d = S.public;
  const content = `<div class="hero"><div><h1>Help centre</h1><p>Everything you need to start watching on Watch New.</p></div></div>
    <div class="help-grid">
      <div class="panel" style="padding:20px"><h2>How to watch</h2>
        <p>Open <b>Movies</b> or <b>Series</b>, choose a title, then click <b>Watch</b>. Use fullscreen in the player for the best experience.</p></div>
      <div class="panel" style="padding:20px"><h2>Video sources</h2>
        <p>Google Drive, YouTube, Vimeo, Dailymotion, MEGA, and direct MP4/WebM links play inside the player. Use the <b>Download</b> button under the player to save a copy to your phone or computer: direct files and Google Drive start immediately, while MEGA and MediaFire open their own download buttons. Some providers do not allow downloads.</p></div>
      <div class="panel" style="padding:20px"><h2>Your account</h2>
        <p>Create an account to save favourites, build a watchlist and continue watching. Manage everything from <a href="/profile" style="color:var(--brand-2)">My profile</a>.</p></div>
      <div class="panel" style="padding:20px"><h2>Contact us</h2>
        <p>Questions or missing links? Reach us on ${contactLinks()} or email <b>${esc(d.settings.contactEmail || "hello@agasobanye.local")}</b>.</p>
        <p class="meta">${esc(d.settings.announcement || "")}</p></div>
    </div>`;
  mount(siteHeader("help") + `<main class="container">${content}</main>` + footer());
}

function publicProfile() {
  if (!S.user) return mount(siteHeader() + `<main class="container"><div class="empty">Please <a href="/login" style="color:var(--brand-2)">sign in</a> to manage your profile.</div></main>` + footer());
  const content = `<div class="section-head"><h1>My profile</h1><a href="/library">My library →</a></div>
    <div class="panel" style="padding:20px;max-width:640px">
      <div style="display:flex;gap:14px;align-items:center;margin-bottom:20px">
        <div class="avatar" style="width:48px;height:48px;font-size:18px">${esc((S.user.name || "U")[0].toUpperCase())}</div>
        <div><b>${esc(S.user.name)}</b><div class="meta">${esc(S.user.email)} · ${esc(S.user.role)}</div></div>
      </div>
      <form id="profileForm"><div class="form-grid">
        <div class="field full"><label>Name</label><input name="name" value="${esc(S.user.name)}" required></div>
        <div class="field full"><label>New password (leave blank to keep current)</label><input name="password" type="password" minlength="8"></div>
      </div><div style="margin-top:18px;display:flex;gap:10px"><button class="btn" type="submit">Save profile</button>
        <button class="btn ghost" type="button" data-act="logout">Sign out</button></div></form>
    </div>`;
  mount(siteHeader("account") + `<main class="container">${content}</main>` + footer(), () => {
    document.getElementById("profileForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      try {
        const data = await api("/api/profile", { method: "POST", body: { name: form.name.value, password: form.password.value } });
        S.user = data.user; toast("Profile saved."); render();
      } catch (err) { toast(err.message, true); }
    });
  });
}

function publicRegister() {
  const content = `<div class="login-wrap"><div class="login-card">
    <div class="brand">WATCH NEW<small>MEMBER ACCESS</small></div>
    <h1 style="margin-top:20px">Create an account</h1><p>Save favourites, build a watchlist and continue watching.</p>
    <form id="registerForm">
      <div class="field"><label>Name</label><input name="name" required></div>
      <div class="field"><label>Email</label><input name="email" type="email" required></div>
      <div class="field"><label>Password (at least 8 characters)</label><input name="password" type="password" minlength="8" required></div>
      <button class="btn" type="submit">Create account →</button></form>
    <a href="/login" style="display:block;text-align:center;margin-top:16px;color:var(--muted);font-size:13px">Already have an account? Sign in</a>
  </div></div>`;
  mount(content, () => {
    document.getElementById("registerForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      try {
        const data = await api("/api/register", { method: "POST", body: { name: form.name.value, email: form.email.value, password: form.password.value } });
        S.user = data.user; toast("Account created."); go("library");
      } catch (err) { toast(err.message, true); }
    });
  });
}

function publicTvShows() {
  const d = S.public;
  const content = `<section class="page-hero series-hero"><div class="page-hero-shade"></div><div class="page-hero-copy"><div class="eyebrow">TV shows</div><h1>Series <span>${d.series.length}</span></h1>
    <p>Season-by-season episodes from the WATCH NEW library.</p></div></section>
  <div class="grid">${d.series.map(seriesCard).join("") || `<div class="empty">No series available.</div>`}</div>`;
  mount(siteHeader("tv") + `<main class="container">${content}</main>` + footer());
}

function publicAnimations() {
  const d = S.public;
  const genreIds = new Set(d.genres.filter((g) => /anim|anime|cartoon/i.test(g.name)).map((g) => g.id));
  const categoryIds = new Set(d.categories.filter((c) => /anim|anime|cartoon/i.test(c.name)).map((c) => c.id));
  const list = d.movies.filter((m) => genreIds.has(m.genreId) || categoryIds.has(m.categoryId) || /anim|anime|cartoon/i.test(`${m.title} ${m.description || ""}`));
  const content = `<section class="page-hero"><div class="eyebrow">Animation</div><h1>Animations <span>${list.length}</span></h1><p>Animated stories and family favourites.</p></section>
    <div class="grid">${list.map(movieCard).join("") || `<div class="empty">No animation titles yet. Add an animation genre in the admin panel to populate this section.</div>`}</div>`;
  mount(siteHeader("animations") + `<main class="container">${content}</main>` + footer());
}

function renderPublic(parts) {
  const [head, slug, extra] = parts;
  if (!head) return publicHome();
  if (head === "movies") return publicMovies();
  if (head === "movie") return publicMovie(slug);
  if (head === "series") return slug ? publicSeries(slug, extra) : publicSeriesIndex();
  if (head === "tv-shows") return publicTvShows();
  if (head === "animations") return publicAnimations();
  if (head === "categories" || head === "explore") return publicCategories();
  if (head === "genre" || head === "category") return publicFiltered(head, slug);
  if (head === "library") return publicLibrary();
  if (head === "favorites") return publicLibrary("favorites");
  if (head === "history") return publicLibrary("history");
  if (head === "search") return publicSearch();
  if (head === "watch") return slug === "episode" ? publicWatchEpisode(extra) : publicWatch(slug);
  if (head === "trailer") return publicTrailer(slug);
  if (head === "help") return publicHelp();
  if (head === "about") return publicAbout();
  if (head === "profile") return publicProfile();
  if (head === "register") return publicRegister();
  if (head === "login") return renderLogin();
  return publicHome();
}

/* ------------------------------ Admin ------------------------------ */
const ADMIN_NAV = [
  ["dashboard", "📊", "Dashboard"], ["movies", "🎬", "Movies"], ["series", "📺", "Series"],
  ["episodes", "🎞", "Episodes"], ["taxonomy", "🏷", "Categories"], ["media", "🖼", "Images"],
  ["users", "👥", "Users"], ["history", "🕘", "History"], ["tools", "🧰", "Tools"], ["settings", "⚙", "Settings"],
];

function renderLogin(message) {
  mount(`<div class="login-wrap"><div class="login-card">
    <div class="brand">WATCH NEW<small>MEMBER &amp; ADMIN ACCESS</small></div>
    <h1 style="margin-top:20px">Sign in</h1><p>Use your Agasobanuye New account.</p>
    ${message ? `<p style="color:var(--brand-2)">${esc(message)}</p>` : ""}
    <form id="loginForm"><div class="field"><label>Email</label><input name="email" type="email" required value="tpledition@gmail.com"></div>
      <div class="field"><label>Password</label><input name="password" type="password" required></div>
      <button class="btn" type="submit">Sign in →</button></form>
    <a href="/register" style="display:block;text-align:center;margin-top:14px;color:var(--brand-2);font-size:13px">Create an account</a>
    <a href="/" style="display:block;text-align:center;margin-top:10px;color:var(--muted);font-size:13px">← Back to site</a>
  </div></div>`, () => {
    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      try {
        const data = await api("/api/login", { method: "POST", body: { email: form.email.value, password: form.password.value } });
        S.user = data.user;
        S.admin = null;
        go("admin");
      } catch (err) { toast(err.message, true); }
    });
  });
}

function adminShell(page, title, body) {
  const nav = ADMIN_NAV.map(([key, icon, label]) => `<a class="${page === key ? "active" : ""}" href="/admin/${key}"><span class="icon">${icon}</span>${label}</a>`).join("");
  return `<div class="admin">
    <aside class="sidebar"><div class="brand">WATCH NEW<small>ADMIN CONSOLE</small></div>
      <div class="group">MANAGE</div>${nav}
      <button class="btn ghost small logout" data-act="logout">↪ Sign out</button>
    </aside>
    <div class="admin-main"><div class="topbar"><h1>${esc(title)}</h1><div class="spacer"></div>
      <div class="topbar-actions">${themeToggleButton()}${page !== "dashboard" ? `<a class="btn ghost small" href="/admin">⌂ Dashboard</a>` : ""}<a class="btn secondary small" href="/">View site</a></div>
      <span class="meta">${esc(S.user?.name || "")}</span><div class="avatar">${esc((S.user?.name || "A")[0].toUpperCase())}</div></div>
      <div class="admin-body">${body}</div></div></div>`;
}

const statusBadge = (v) => `<span class="badge-status ${v !== false ? "on" : "off"}">${v !== false ? "Published" : "Hidden"}</span>`;
const featuredBadge = (v) => `<span class="badge-status ${v === true ? "gold" : "off"}">${v === true ? "Featured" : "Standard"}</span>`;

function table({ rows, columns, type }) {
  if (!rows.length) return `<div class="empty">No records in this table.</div>`;
  const editable = type !== "watchHistory";
  return `<div style="overflow:auto"><table><thead><tr>${columns.map((c) => `<th>${c.label}</th>`).join("")}${editable ? "<th>Actions</th>" : ""}</tr></thead><tbody>
    ${rows.map((row) => {
      const quick = type === "movie" ? `<button class="icon-btn" data-act="toggle-feature" data-type="movie" data-id="${esc(row.id)}">${row.featured === true ? "Unfeature" : "Feature"}</button>
        <button class="icon-btn" data-act="toggle-publish" data-type="movie" data-id="${esc(row.id)}">${row.published !== false ? "Hide" : "Publish"}</button>` : "";
      return `<tr>${columns.map((c) => `<td>${c.render(row)}</td>`).join("")}
      ${editable ? `<td><div class="actions-cell">${quick}<button class="icon-btn" data-act="edit" data-type="${type}" data-id="${esc(row.id)}">Edit</button>
      <button class="icon-btn del" data-act="delete" data-type="${type}" data-id="${esc(row.id)}">Delete</button></div></td>` : ""}</tr>`;
    }).join("")}
  </tbody></table></div>`;
}

function searchableTable({ rows, columns, type, id }) {
  return `<div class="panel"><div class="panel-head"><h2>${rows.length} records</h2><div class="spacer"></div>
    <input id="tableSearch-${id}" placeholder="Search here..."><button class="btn small" data-act="new" data-type="${type}">+ Add</button></div>
    <div id="tableWrap-${id}">${table({ rows, columns, type })}</div></div>`;
}

function bindTableSearch(id, rows, columns, type) {
  const input = document.getElementById(`tableSearch-${id}`);
  if (!input) return;
  input.addEventListener("input", () => {
    const term = input.value.toLowerCase();
    const filtered = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(term));
    document.getElementById(`tableWrap-${id}`).innerHTML = table({ rows: filtered, columns, type });
  });
}

function adminDashboard() {
  const d = S.admin;
  const totalViews = d.movies.reduce((sum, m) => sum + Number(m.views || 0), 0);
  const body = `<div class="kpis">
    ${[["Movies", d.movies.length], ["Series", d.series.length], ["Episodes", d.episodes.length], ["Images", d.images.length], ["Users", d.users.length], ["Views", totalViews]].map(([label, value]) => `<div class="kpi"><div class="label">${label}</div><div class="value">${fmt(value)}</div><div class="hint">Stored in the database</div></div>`).join("")}
  </div>
  <div class="panel"><div class="panel-head"><h2>Recent movies</h2><div class="spacer"></div><button class="btn small" data-act="new" data-type="movie">+ New movie</button></div>
    ${table({ rows: d.movies.slice(0, 8), type: "movie", columns: [
      { label: "Name", render: (m) => `<b>${esc(m.title)}</b>` },
      { label: "Year", render: (m) => esc(m.releaseYear || "") },
      { label: "Views", render: (m) => fmt(m.views) },
      { label: "Status", render: (m) => statusBadge(m.published) },
    ] })}</div>
  <div class="panel"><div class="panel-head"><h2>Quick actions</h2></div><div class="panel-body" style="padding:18px;display:flex;gap:10px;flex-wrap:wrap">
    <a class="btn" href="/admin/movies">Manage movies</a><a class="btn secondary" href="/admin/media">Add image</a><a class="btn secondary" href="/admin/settings">Settings</a>
  </div></div>`;
  mount(adminShell("dashboard", "Dashboard", body));
}

function adminMovies() {
  const d = S.admin;
  const columns = [
    { label: "Image", render: (m) => `<img class="thumb" src="${img(m.posterUrl)}" alt="">` },
    { label: "Name", render: (m) => `<b>${esc(m.title)}</b><div class="meta">/${esc(m.slug || "")}</div>` },
    { label: "Year", render: (m) => esc(m.releaseYear || "") },
    { label: "Translator", render: (m) => esc(m.translatorName || "") },
    { label: "Views", render: (m) => fmt(m.views) },
    { label: "Video", render: (m) => m.videoUrl ? `<span class="badge-status on">Available</span>` : `<span class="badge-status off">Missing</span>` },
    { label: "Slideshow", render: (m) => featuredBadge(m.featured) },
    { label: "Status", render: (m) => statusBadge(m.published) },
  ];
  const body = searchableTable({ rows: d.movies, columns, type: "movie", id: "movies" });
  mount(adminShell("movies", "Movies", body), () => bindTableSearch("movies", d.movies, columns, "movie"));
}

function adminSeries() {
  const d = S.admin;
  const columns = [
    { label: "Image", render: (s) => `<img class="thumb" src="${img(s.posterUrl)}" alt="">` },
    { label: "Name", render: (s) => `<b>${esc(s.title)}</b><div class="meta">/${esc(s.slug || "")}</div>` },
    { label: "Year", render: (s) => esc(s.releaseYear || "") },
    { label: "Seasons", render: (s) => d.seasons.filter((x) => x.seriesId === s.id).length },
    { label: "Status", render: (s) => statusBadge(s.published) },
  ];
  const body = searchableTable({ rows: d.series, columns, type: "series", id: "series" });
  mount(adminShell("series", "Series", body), () => bindTableSearch("series", d.series, columns, "series"));
}

function adminEpisodes() {
  const d = S.admin;
  const columns = [
    { label: "Season", render: (e) => { const sn = d.seasons.find((s) => s.id === e.seasonId); const se = d.series.find((s) => s.id === sn?.seriesId); return `${esc(se?.title || "")} · S${sn?.number || "?"}`; } },
    { label: "Episode", render: (e) => `<b>${e.number}. ${esc(e.title)}</b>` },
    { label: "Video", render: (e) => e.videoUrl ? `<span class="badge-status on">Available</span>` : `<span class="badge-status off">Missing</span>` },
    { label: "Status", render: (e) => statusBadge(e.published) },
  ];
  const body = searchableTable({ rows: d.episodes, columns, type: "episode", id: "episodes" });
  mount(adminShell("episodes", "Episodes", body), () => bindTableSearch("episodes", d.episodes, columns, "episode"));
}

function adminTaxonomy() {
  const d = S.admin;
  const body = `<div class="panel"><div class="panel-head"><h2>Genres</h2><div class="spacer"></div><button class="btn small" data-act="new" data-type="genre">+ Add</button></div>
    ${table({ rows: d.genres, type: "genre", columns: [
      { label: "Name", render: (g) => `<b>${esc(g.name)}</b>` },
      { label: "Slug", render: (g) => esc(g.slug) },
      { label: "Movies", render: (g) => d.movies.filter((m) => m.genreId === g.id).length },
    ] })}</div>
    <div class="panel"><div class="panel-head"><h2>Categories</h2><div class="spacer"></div><button class="btn small" data-act="new" data-type="category">+ Add</button></div>
    ${table({ rows: d.categories, type: "category", columns: [
      { label: "Name", render: (c) => `<b>${esc(c.name)}</b>` },
      { label: "Description", render: (c) => esc(c.description || "") },
      { label: "Movies", render: (c) => d.movies.filter((m) => m.categoryId === c.id).length },
    ] })}</div>`;
  mount(adminShell("taxonomy", "Categories", body));
}

function adminMedia() {
  const d = S.admin;
  const body = `<div class="panel"><div class="panel-head"><h2>All images (${d.images.length})</h2><div class="spacer"></div>
    <label class="btn small" style="cursor:pointer">+ Upload image<input id="mediaUpload" type="file" accept="image/*" hidden></label></div>
    <div style="padding:18px"><div class="media-grid">${d.images.map((i) => `<div class="media-item" data-act="copy-url" data-url="/api/uploads/${esc(i.id)}" title="Click to copy URL"><img src="/api/uploads/${esc(i.id)}" loading="lazy" alt=""><span>${esc(i.originalName || i.fileName)}</span></div>`).join("")}</div>
    <p class="hint" style="margin-top:14px">Upload images here, or use “Upload from PC” inside a movie form. Click an image only if you need to copy its URL.</p></div></div>`;
  mount(adminShell("media", "Images", body), () => {
    document.getElementById("mediaUpload").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const prepared = await prepareImageForUpload(file);
      const chosen = prepared.file;
      const base64 = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result.split(",")[1]); r.readAsDataURL(chosen); });
      try { await api("/api/admin/upload", { method: "POST", body: { fileName: chosen.name, mimeType: chosen.type, base64 } }); S.admin = null; render(); toast(prepared.resized ? "Large photo resized and added." : "Image added."); }
      catch (err) { toast(err.message, true); }
    });
  });
}

function adminUsers() {
  const d = S.admin;
  const body = searchableTable({ rows: d.users, type: "user", id: "users", columns: [
    { label: "Name", render: (u) => `<b>${esc(u.name)}</b><div class="meta">${esc(u.email)}</div>` },
    { label: "Role", render: (u) => esc(u.role) },
    { label: "Verified", render: (u) => u.emailVerifiedAt ? `<span class="badge-status on">Yes</span>` : `<span class="badge-status off">No</span>` },
    { label: "Sign in", render: (u) => esc((u.createdAt || "").slice(0, 10)) },
  ] });
  mount(adminShell("users", "Users", body), () => bindTableSearch("users", d.users, [
    { label: "Name", render: (u) => esc(u.name) }, { label: "Role", render: (u) => esc(u.role) },
  ], "user"));
}

function adminHistory() {
  const d = S.admin;
  const nameOf = (id, list) => list.find((x) => x.id === id)?.title || id || "—";
  const body = `<div class="panel"><div class="panel-head"><h2>Watch history (${d.watchHistory.length})</h2></div>
    ${table({ rows: d.watchHistory, type: "watchHistory", columns: [
      { label: "Viewer", render: (h) => esc(d.users.find((u) => u.id === h.userId)?.name || h.userId) },
      { label: "Movie / Episode", render: (h) => esc(nameOf(h.movieId, d.movies) !== "—" ? nameOf(h.movieId, d.movies) : nameOf(h.episodeId, d.episodes)) },
      { label: "Time", render: (h) => esc((h.watchedAt || "").slice(0, 16).replace("T", " ")) },
      { label: "Progress", render: (h) => `${fmt(Math.round((h.progressSeconds || 0) / 60))} min` },
    ] })}</div>`;
  mount(adminShell("history", "History", body));
}

function adminSettings() {
  const d = S.admin;
  const settings = d.settings;
  const body = `<div class="panel"><div class="panel-head"><h2>Site settings</h2></div>
    <form id="settingsForm" style="padding:20px"><div class="form-grid">
      <div class="field"><label>Site name</label><input name="siteName" value="${esc(settings.siteName || "")}"></div>
      <div class="field"><label>Email</label><input name="contactEmail" value="${esc(settings.contactEmail || "")}"></div>
      <div class="field"><label>Theme mode</label><select name="themeMode">
        <option value="dark" ${settings.themeMode !== "light" && settings.themeMode !== "auto" ? "selected" : ""}>Night (dark)</option>
        <option value="light" ${settings.themeMode === "light" ? "selected" : ""}>Day (light)</option>
        <option value="auto" ${settings.themeMode === "auto" ? "selected" : ""}>Auto (follow device)</option>
      </select><div class="field-hint">Default look for visitors. Choices saved on each device take priority.</div></div>
      <div class="field"><label>Theme button</label><select name="themeToggle">
        <option value="true" ${settings.themeToggle !== false && settings.themeToggle !== "false" ? "selected" : ""}>Enabled — visitors can switch</option>
        <option value="false" ${settings.themeToggle === false || settings.themeToggle === "false" ? "selected" : ""}>Disabled — force site default</option>
      </select><div class="field-hint">Show the day/night button in the site header and admin bar.</div></div>
      <div class="field full"><label>Description</label><textarea name="siteDescription">${esc(settings.siteDescription || "")}</textarea></div>
      <div class="field full"><label>Announcement</label><textarea name="announcement">${esc(settings.announcement || "")}</textarea></div>
    </div><div style="margin-top:18px"><button class="btn" type="submit">Save settings</button></div></form></div>`;
  mount(adminShell("settings", "Settings", body), () => {
    document.getElementById("settingsForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      try {
        for (const key of ["siteName", "contactEmail", "themeMode", "themeToggle", "siteDescription", "announcement"]) {
          const value = key === "themeToggle" ? form[key].value === "true" : form[key].value;
          await api("/api/admin/save", { method: "POST", body: { type: "setting", item: { key, value } } });
        }
        S.admin = null; S.public = await api("/api/public"); render(); toast("Settings saved.");
      } catch (err) { toast(err.message, true); }
    });
  });
}

function adminTools() {
  const body = `<div class="tool-grid">
    <div class="panel"><div class="panel-head"><h2>Bulk import video links</h2></div>
      <form id="toolsImportForm" style="padding:18px">
        <p class="hint" style="margin-bottom:12px">One row per line: <code>movie,slug,link</code> or <code>episode,episodeId,link</code>. A header row is optional.</p>
        <div class="field"><label>Links (CSV)</label><textarea name="csv" rows="8" required spellcheck="false" placeholder="type,key,link&#10;movie,umucyo-wa-mbere,https://drive.google.com/file/d/.../view&#10;episode,2f6c...,https://..."></textarea></div>
        <div style="margin-top:14px"><button class="btn" type="submit">Import links</button></div>
        <div id="importResult" class="tool-result"></div>
      </form></div>
    <div class="panel"><div class="panel-head"><h2>Storage cleanup</h2></div>
      <div style="padding:18px">
        <p class="hint">Find images that no movie, series, season, episode or profile references. Videos are never uploaded here — only images.</p>
        <div style="margin-top:14px"><button class="btn secondary" data-act="cleanup-scan">Scan for unused images</button></div>
        <div id="cleanupResult" class="tool-result"></div>
      </div></div>
  </div>`;
  mount(adminShell("tools", "Tools", body), () => {
    document.getElementById("toolsImportForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const csv = e.currentTarget.csv.value;
      const box = document.getElementById("importResult");
      box.textContent = "Importing...";
      try {
        const r = await api("/api/admin/tools/import", { method: "POST", body: { csv } });
        box.innerHTML = `<b>Updated ${r.movies} movie(s) and ${r.episodes} episode(s).</b>${r.errorCount ? `<br>${r.errorCount} row(s) skipped: ${r.errors.map((x) => esc(x)).join("; ")}` : ""}`;
        S.admin = null; toast("Video links imported.");
      } catch (err) { box.textContent = err.message; toast(err.message, true); }
    });
  });
}

async function renderAdmin(parts) {
  if (!S.user || S.user.role !== "ADMIN") return renderLogin();
  if (!S.admin) {
    try { S.admin = await api("/api/admin"); }
    catch (err) { return renderLogin(err.message); }
  }
  const page = parts[0] || "dashboard";
  const pages = {
    dashboard: adminDashboard, movies: adminMovies, series: adminSeries, episodes: adminEpisodes,
    taxonomy: adminTaxonomy, media: adminMedia, users: adminUsers, history: adminHistory, tools: adminTools, settings: adminSettings,
  };
  (pages[page] || adminDashboard)();
}

/* ------------------------------ Forms ------------------------------ */
const FIELDS = {
  movie: [
    { k: "title", l: "Name", req: true },
    { k: "description", l: "Description", type: "textarea", full: true },
    { k: "releaseYear", l: "Year", type: "number" }, { k: "durationMinutes", l: "Minutes", type: "number" },
    { k: "language", l: "Language" }, { k: "rating", l: "Rating" },
    { k: "translatorName", l: "Translator name", full: true, placeholder: "Name of the translator", hint: "Shown on the movie details and watch pages." },
    { k: "genreId", l: "Genre", type: "select", options: () => S.admin.genres.map((g) => [g.id, g.name]) },
    { k: "categoryId", l: "Category", type: "select", options: () => S.admin.categories.map((c) => [c.id, c.name]) },
    { k: "posterUrl", l: "Poster URL", type: "media", full: true },
    { k: "backdropUrl", l: "Backdrop URL", type: "media", full: true },
    { k: "videoUrl", l: "Movie link", full: true, placeholder: "Drive / YouTube / Vimeo / MEGA / direct MP4 link", hint: "Drive, YouTube, Vimeo and MEGA play inside the site. Paste the full MEGA link including its #key. MediaFire needs a direct .mp4." },
    { k: "partsText", l: "Parts (A / B)", type: "textarea", full: true, placeholder: "Part A|https://mega.nz/file/ID#KEY\nPart B|https://drive.google.com/file/d/ID/view", hint: "For films split into parts. One part per line: Label|link. All parts appear together on the Watch page. Leave the main Movie link as Part A." },
    { k: "trailerUrl", l: "Trailer link", full: true, placeholder: "https://youtube.com/watch?v=... or direct MP4", hint: "Trailer opens inside WATCH NEW on its own page." },
    { k: "featured", l: "Featured", type: "checkbox" }, { k: "published", l: "Published", type: "checkbox" },
  ],
  series: [
    { k: "title", l: "Name", req: true }, { k: "slug", l: "Slug (URL)", req: true },
    { k: "description", l: "Description", type: "textarea", full: true },
    { k: "releaseYear", l: "Year", type: "number" }, { k: "language", l: "Language" },
    { k: "genreId", l: "Genre", type: "select", options: () => S.admin.genres.map((g) => [g.id, g.name]) },
    { k: "posterUrl", l: "Poster URL", type: "media", full: true }, { k: "backdropUrl", l: "Backdrop URL", type: "media", full: true },
    { k: "featured", l: "Featured", type: "checkbox" }, { k: "published", l: "Published", type: "checkbox" },
  ],
  season: [
    { k: "seriesId", l: "Series", type: "select", options: () => S.admin.series.map((s) => [s.id, s.title]), req: true },
    { k: "number", l: "Season number", type: "number", req: true }, { k: "title", l: "Name" },
    { k: "year", l: "Year", type: "number" }, { k: "description", l: "Description", type: "textarea", full: true },
    { k: "backdropUrl", l: "Backdrop URL", type: "media", full: true }, { k: "published", l: "Published", type: "checkbox" },
  ],
  episode: [
    { k: "seasonId", l: "Season", type: "select", options: () => S.admin.seasons.map((s) => [`${s.id}`, `S${s.number} — ${S.admin.series.find((x) => x.id === s.seriesId)?.title || ""}`]), req: true },
    { k: "number", l: "Episode number", type: "number", req: true }, { k: "title", l: "Name", req: true },
    { k: "description", l: "Description", type: "textarea", full: true },
    { k: "videoUrl", l: "Episode link", full: true, placeholder: "Drive / YouTube / Vimeo / MEGA / direct MP4 link", hint: "MEGA plays here with the full #key. MediaFire needs a direct .mp4 file link." }, { k: "driveFileId", l: "Drive file ID" },
    { k: "durationMinutes", l: "Minutes", type: "number" }, { k: "backdropUrl", l: "Backdrop URL", type: "media", full: true },
    { k: "useSeasonBackdrop", l: "Use season backdrop", type: "checkbox" }, { k: "published", l: "Published", type: "checkbox" },
  ],
  genre: [{ k: "name", l: "Name", req: true }, { k: "slug", l: "Slug", req: true }],
  category: [{ k: "name", l: "Name", req: true }, { k: "slug", l: "Slug", req: true }, { k: "description", l: "Description", type: "textarea", full: true }],
  user: [
    { k: "name", l: "Name", req: true }, { k: "email", l: "Email", type: "email", req: true },
    { k: "password", l: "Password (leave blank to keep current)", type: "password", full: true },
    { k: "role", l: "Role", type: "select", options: () => [["USER", "USER"], ["ADMIN", "ADMIN"]] },
  ],
};

const TITLES = { movie: "Movies", series: "Series", season: "Season", episode: "Episode", genre: "Genre", category: "Category", user: "Users" };
const COLLECTION = { movie: "movies", series: "series", season: "seasons", episode: "episodes", genre: "genres", category: "categories", user: "users" };

function mediaName(url) {
  if (!url) return "No image selected";
  if (url.startsWith("/api/uploads/")) {
    const id = url.slice("/api/uploads/".length);
    return S.admin?.images.find((i) => i.id === id)?.originalName || url;
  }
  return url;
}

function setMediaValue(target, url) {
  const input = document.getElementById(`f_${target}`);
  if (!input) return;
  input.value = url;
  const box = document.querySelector(`[data-media-box="${target}"]`);
  if (!box) return;
  const preview = box.querySelector(".media-preview");
  if (preview) preview.innerHTML = url ? `<img src="${img(url)}" alt="">` : "";
  const name = box.querySelector(".media-name");
  if (name) name.textContent = mediaName(url);
}

function bindMediaFields(root) {
  root.querySelectorAll("[data-media-upload]").forEach((input) => {
    input.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const target = input.dataset.mediaUpload;
      const box = root.querySelector(`[data-media-box="${target}"]`);
      const name = box?.querySelector(".media-name");
      const previous = name?.textContent;
      if (name) name.textContent = "Uploading...";
      const prepared = await prepareImageForUpload(file);
      const chosen = prepared.file;
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] || null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(chosen);
      });
      if (!base64) {
        if (name) name.textContent = previous;
        toast("Could not read that image.", true);
        e.target.value = "";
        return;
      }
      try {
        const data = await api("/api/admin/upload", { method: "POST", body: { fileName: chosen.name, mimeType: chosen.type || "image/jpeg", base64 } });
        if (S.admin) S.admin.images.unshift(data.image);
        setMediaValue(target, `/api/uploads/${data.image.id}`);
        toast(prepared.resized ? "Large photo resized and uploaded." : "Image uploaded.");
      } catch (err) {
        if (name) name.textContent = previous;
        toast(err.message, true);
      } finally {
        e.target.value = "";
      }
    });
  });
}

function bindLinkHints(root) {
  root.querySelectorAll('[name="videoUrl"], [name="trailerUrl"]').forEach((input) => {
    const hint = input.closest(".field")?.querySelector(".field-hint");
    if (!hint) return;
    const normal = hint.textContent;
    const check = () => {
      const value = input.value;
      const megaValid = /^https?:\/\/(?:www\.)?mega\.nz\/(?:file|embed)\/[A-Za-z0-9_-]+#[A-Za-z0-9_-]+/i.test(value)
        || /^https?:\/\/(?:www\.)?mega\.nz\/(?:embed)?#![A-Za-z0-9_-]+![A-Za-z0-9_-]+/i.test(value);
      const mega = /mega\.nz/i.test(value);
      const mediafire = /mediafire\.com/i.test(value);
      const blocked = mediafire || (mega && !megaValid);
      hint.classList.toggle("warn", blocked);
      hint.textContent = megaValid
        ? "MEGA link will play in the embedded MEGA player. Keep the full #key."
        : mediafire
          ? "MediaFire share pages cannot play inside WATCH NEW. Paste a direct .mp4/.webm file link instead."
          : mega
            ? "Paste the full MEGA file link including the #key to play it here."
            : normal;
    };
    check();
    input.addEventListener("input", check);
  });
}

function fieldHTML(f, item) {
  const value = item?.[f.k] ?? "";
  const common = `id="f_${f.k}" name="${f.k}"`;
  let control;
  if (f.type === "textarea") control = `<textarea ${common}>${esc(value)}</textarea>`;
  else if (f.type === "checkbox") control = `<input ${common} type="checkbox" ${value ? "checked" : ""}>`;
  else if (f.type === "select") control = `<select ${common}><option value="">— Select —</option>${(f.options() || []).map(([v, l]) => `<option value="${esc(v)}" ${String(value) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  else if (f.type === "media") control = `<div class="media-field" data-media-box="${f.k}">
    <input ${common} type="hidden" value="${esc(value)}">
    <div class="media-preview">${value ? `<img src="${img(value)}" alt="">` : ""}</div>
    <div class="media-info"><span class="media-name">${esc(mediaName(value))}</span><small>Upload from your PC or pick from the library</small></div>
    <div class="media-actions"><label class="btn small" style="cursor:pointer">⬆ Upload from PC<input type="file" accept="image/*" data-media-upload="${f.k}" hidden></label>
      <button type="button" class="btn secondary small" data-act="pick-media" data-target="${f.k}">🖼 Library</button></div>
  </div>`;
  else control = `<input ${common} type="${f.type || "text"}" value="${esc(value)}" placeholder="${esc(f.placeholder || "")}" ${f.req ? "required" : ""}>`;
  return `<div class="field ${f.full ? "full" : ""}"><label for="f_${f.k}">${esc(f.l)} ${f.req ? "*" : ""}</label>${control}${f.hint ? `<small class="field-hint">${esc(f.hint)}</small>` : ""}</div>`;
}

function openForm(type, id) {
  const collection = COLLECTION[type];
  const item = id ? S.admin[collection].find((x) => x.id === id) : {};
  if (!item) return toast("Not found.", true);
  const formItem = { ...item };
  if (type === "movie") formItem.partsText = movieParts(item).map((p) => `${p.label || ""}|${p.videoUrl}`).join("\n");
  const root = document.createElement("div");
  root.className = "modal-backdrop";
  root.id = "modalRoot";
  root.innerHTML = `<div class="modal"><div class="modal-head"><h2>${id ? "Edit" : "Add"} ${TITLES[type] || type}</h2><div class="spacer"></div><button class="close-x" data-act="close-modal">×</button></div>
    <form id="editForm"><div class="modal-body"><div class="form-grid">${FIELDS[type].map((f) => fieldHTML(f, formItem)).join("")}</div></div>
    <div class="modal-foot"><button type="button" class="btn ghost" data-act="close-modal">Cancel</button><button type="submit" class="btn">Save</button></div></form></div>`;
  document.body.appendChild(root);
  bindMediaFields(root);
  bindLinkHints(root);
  root.querySelector("#editForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const record = item.id ? { ...item } : {};
    for (const f of FIELDS[type]) {
      const input = form.querySelector(`[name="${f.k}"]`);
      if (f.type === "checkbox") record[f.k] = input.checked;
      else if (f.type === "number") record[f.k] = input.value === "" ? null : Number(input.value);
      else if (f.type === "password") { if (input.value) record[f.k] = input.value; }
      else record[f.k] = input.value.trim();
    }
    if (type === "movie") {
      record.parts = (record.partsText || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line, i) => {
        const split = line.indexOf("|");
        const label = split >= 0 ? line.slice(0, split).trim() : "";
        const url = (split >= 0 ? line.slice(split + 1) : line).trim();
        return { label: label || `Part ${i + 1}`, videoUrl: url };
      }).filter((p) => safeSourceUrl(p.videoUrl));
      delete record.partsText;
      if (!record.parts.length) delete record.parts;
      if (!record.slug) record.slug = uniqueMovieSlug(record.title);
    }
    try {
      await api("/api/admin/save", { method: "POST", body: { type, item: record } });
      root.remove(); S.admin = null; render(); toast("Saved successfully.");
    } catch (err) { toast(err.message, true); }
  });
}

function openMediaPicker(target) {
  S.mediaTarget = target;
  const root = document.createElement("div");
  root.className = "modal-backdrop";
  root.id = "mediaPickerRoot";
  root.innerHTML = `<div class="modal"><div class="modal-head"><h2>Choose an image</h2><div class="spacer"></div><button class="close-x" data-act="close-modal">×</button></div>
    <div class="modal-body"><div class="media-grid">${S.admin.images.map((i) => `<div class="media-item" data-act="choose-media" data-url="/api/uploads/${esc(i.id)}"><img src="/api/uploads/${esc(i.id)}" loading="lazy"><span>${esc(i.originalName || i.fileName)}</span></div>`).join("")}</div>
    <div style="margin-top:18px"><label class="btn secondary small" style="cursor:pointer">+ Upload new image<input id="pickerUpload" type="file" accept="image/*" hidden></label></div></div></div>`;
  document.body.appendChild(root);
  root.querySelector("#pickerUpload").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const prepared = await prepareImageForUpload(file);
    const chosen = prepared.file;
    const base64 = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result.split(",")[1]); r.readAsDataURL(chosen); });
    try {
      const data = await api("/api/admin/upload", { method: "POST", body: { fileName: chosen.name, mimeType: chosen.type, base64 } });
      if (S.admin) S.admin.images.unshift(data.image);
      setMediaValue(target, `/api/uploads/${data.image.id}`);
      root.remove(); toast(prepared.resized ? "Large photo resized and uploaded." : "Image uploaded.");
    } catch (err) { toast(err.message, true); }
  });
}

/* ------------------------------ Events ------------------------------ */
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) {
    document.querySelectorAll(".notification-wrap.open").forEach((node) => node.classList.remove("open"));
    return;
  }
  const act = el.dataset.act;
  if (act === "sidebar-toggle") {
    document.body.classList.toggle("sidebar-open");
    return;
  }
  if (act === "notifications") {
    const wrap = el.closest(".notification-wrap");
    const wasOpen = wrap?.classList.contains("open");
    document.querySelectorAll(".notification-wrap.open").forEach((node) => node.classList.remove("open"));
    if (!wasOpen) wrap?.classList.add("open");
    return;
  }
  if (act === "theme") {
    storeThemeChoice(isLightMode() ? "dark" : "light");
    applyTheme();
    return;
  }
  if (act === "logout") {
    await api("/api/logout", { method: "POST" }); S.user = null; S.admin = null; go(""); toast("Signed out.");
  } else if (act === "new") openForm(el.dataset.type);
  else if (act === "edit") openForm(el.dataset.type, el.dataset.id);
  else if (act === "toggle-feature" || act === "toggle-publish") {
    const type = el.dataset.type;
    const item = S.admin?.[COLLECTION[type]]?.find((row) => row.id === el.dataset.id);
    if (!item) return;
    const key = act === "toggle-feature" ? "featured" : "published";
    const label = key === "featured" ? (item.featured === true ? "Slideshow disabled." : "Added to slideshow.") : (item.published !== false ? "Movie hidden." : "Movie published.");
    try {
      await api("/api/admin/save", { method: "POST", body: { type, item: { ...item, [key]: !item[key] } } });
      S.admin = null; render(); toast(label);
    } catch (err) { toast(err.message, true); }
  }
  else if (act === "delete") {
    if (!confirm("Delete this record? This cannot be undone.")) return;
    try { await api("/api/admin/delete", { method: "POST", body: { type: el.dataset.type, id: el.dataset.id } }); S.admin = null; render(); toast("Deleted."); }
    catch (err) { toast(err.message, true); }
  } else if (act === "collect") {
    if (!S.user) return go("login");
    try {
      const body = { kind: el.dataset.kind };
      if (el.dataset.type === "series") body.seriesId = el.dataset.id;
      else body.movieId = el.dataset.id;
      const r = await api("/api/collection", { method: "POST", body });
      try { S.library = await api("/api/me"); } catch { /* keep the visible state */ }
      const saved = isSaved(el.dataset.kind, el.dataset.type, el.dataset.id);
      const label = el.dataset.kind === "favorite"
        ? (saved ? "♥ Saved" : "♡ Favourite")
        : (saved ? "✓ In watchlist" : "＋ Watchlist");
      document.querySelectorAll(`[data-act="collect"][data-kind="${el.dataset.kind}"][data-type="${el.dataset.type}"][data-id="${el.dataset.id}"]`).forEach((button) => {
        if (button.classList.contains("round-btn")) {
          button.classList.toggle("saved", saved);
          button.textContent = saved ? "♥" : "♡";
        } else {
          button.textContent = label;
        }
      });
      toast(r.saved ? "Saved to your library." : "Removed from your library.");
    } catch (err) { toast(err.message, true); }
  } else if (act === "cleanup-scan") {
    const box = document.getElementById("cleanupResult");
    box.textContent = "Scanning...";
    try {
      const r = await api("/api/admin/tools/cleanup", { method: "POST", body: {} });
      box.innerHTML = r.unused
        ? `<b>${r.unused} unused image(s) found.</b><div class="hint">${r.files.map((f) => esc(f.name)).join(", ")}</div><div style="margin-top:12px"><button class="btn danger" data-act="cleanup-apply">Remove ${r.unused} image(s)</button></div>`
        : `<b>No unused images. All ${r.scanned} images are referenced.</b>`;
    } catch (err) { box.textContent = err.message; }
  } else if (act === "cleanup-apply") {
    if (!confirm("Remove unused images from storage? The backup copy is still available.")) return;
    const box = document.getElementById("cleanupResult");
    box.textContent = "Removing...";
    try {
      const r = await api("/api/admin/tools/cleanup", { method: "POST", body: { apply: true } });
      box.innerHTML = `<b>Removed ${r.removed} unused image(s). ${r.kept} images remain.</b>`;
      S.admin = null; toast("Cleanup complete.");
    } catch (err) { box.textContent = err.message; }
  } else if (act === "close-modal") el.closest(".modal-backdrop")?.remove();
  else if (act === "pick-media") openMediaPicker(el.dataset.target);
  else if (act === "choose-media") {
    setMediaValue(S.mediaTarget, el.dataset.url);
    document.getElementById("mediaPickerRoot")?.remove();
  } else if (act === "copy-url") {
    try { await navigator.clipboard.writeText(location.origin + el.dataset.url); toast("URL copied."); }
    catch { toast(el.dataset.url); }
  }
});

async function render() {
  showLoader();
  applyTheme();
  const parts = route();
  applySeo(parts);
  if (parts[0] === "admin") await renderAdmin(parts.slice(1));
  else renderPublic(parts);
  applyTheme();
}

window.addEventListener("hashchange", render);
window.addEventListener("popstate", render);
window.matchMedia?.("(prefers-color-scheme: light)").addEventListener?.("change", () => {
  const choice = readThemeChoice();
  if (siteTheme() === "auto" && choice !== "light" && choice !== "dark") applyTheme();
});

async function boot() {
  showLoader();
  try {
    S.user = (await api("/api/session")).user;
    if (S.user) {
      try { S.library = await api("/api/me"); } catch { /* public browsing still works */ }
    }
    S.public = await api("/api/public");
  } catch (err) {
    hideLoader();
    $app.innerHTML = `<main class="container"><div class="empty">Could not load data: ${esc(err.message)}</div></main>`;
    return;
  }
  render();
  if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

boot();
