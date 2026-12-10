/*
 * E-Mock Analysis — application shell service worker.
 *
 * Strategy
 *  • Precache the offline shell, icon and manifest at install time.
 *  • Navigations: network-first with a short timeout, fall back to the cached
 *    copy of the same page (so previously visited screens open offline), and
 *    finally to /offline.
 *  • Static build output (/_next/static, fonts, images): cache-first.
 *  • Never touch API routes, auth callbacks, Supabase or RSC payload requests —
 *    stale auth or stale component payloads would be worse than an error.
 */

const VERSION = "emock-v1";
const SHELL_CACHE = `${VERSION}-shell`;
const PAGE_CACHE = `${VERSION}-pages`;
const ASSET_CACHE = `${VERSION}-assets`;

const PRECACHE = ["/offline", "/icon.svg", "/manifest.webmanifest", "/manifest.json"];

const NETWORK_TIMEOUT = 4000;
const MAX_PAGES = 40;
const MAX_ASSETS = 120;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await Promise.all(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isCacheableAsset(url) {
  if (url.pathname.startsWith("/_next/static/")) return true;
  return /\.(?:css|js|woff2?|ttf|png|jpe?g|svg|gif|webp|avif|ico)$/i.test(url.pathname);
}

function isExcluded(request, url) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  if (url.pathname.startsWith("/api/")) return true;
  if (url.pathname.startsWith("/auth/")) return true;
  if (url.searchParams.has("_rsc")) return true;
  if (request.headers.get("RSC") === "1") return true;
  if (request.headers.get("Next-Router-Prefetch") === "1") return true;
  if (request.headers.get("Next-Router-State-Tree")) return true;
  return false;
}

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length <= max) return;
  await Promise.all(keys.slice(0, keys.length - max).map((key) => cache.delete(key)));
}

async function networkWithTimeout(request, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handleNavigation(request, url) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await networkWithTimeout(request, NETWORK_TIMEOUT);
    if (response && response.ok && response.type === "basic") {
      cache.put(url.pathname + url.search, response.clone()).then(() => trimCache(PAGE_CACHE, MAX_PAGES));
    }
    return response;
  } catch {
    const cached = (await cache.match(url.pathname + url.search)) || (await cache.match(url.pathname));
    if (cached) return cached;
    return (await caches.match("/offline")) || Response.error();
  }
}

async function handleAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    cache.put(request, response.clone()).then(() => trimCache(ASSET_CACHE, MAX_ASSETS));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (isExcluded(request, url)) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request, url));
    return;
  }

  if (isCacheableAsset(url)) {
    event.respondWith(handleAsset(request));
  }
});
