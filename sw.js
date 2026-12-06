/* IRON 2.0.3 — refresh application files without touching training data. */
'use strict';
const VERSION = '2.0.3';
const SCOPE = new URL(self.registration.scope);
const CACHE_PREFIX = 'iron-shell:' + encodeURIComponent(SCOPE.pathname) + ':';
const CACHE = CACHE_PREFIX + VERSION;
const absolute = path => new URL(path, SCOPE).href;
const INDEX = absolute('index.html');
const UPDATE = absolute('update.html');
const VERSION_URL = absolute('version.json');
const WORKER_URL = absolute('sw.js');
const CORE = [
  'index.html', 'update.html', 'updater.js?v=' + VERSION,
  'styles.css?v=' + VERSION, 'app.js?v=' + VERSION,
  'catalog.js?v=' + VERSION, 'core.js?v=' + VERSION,
  'anatomy.js?v=' + VERSION, 'machines.js?v=' + VERSION, 'technique.js?v=' + VERSION,
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png'
].map(absolute);
const OPTIONAL = [
  'assets/machines/lf-legcurl.png', 'assets/machines/lf-legpress.png',
  'assets/machines/lf-chest.png', 'assets/machines/lf-cable.png',
  'assets/machines/lf-seatedcurl.png', 'assets/machines/lf-assisted.png',
  'assets/machines/lf-shoulder.png', 'assets/machines/lf-smith.png',
  'assets/machines/lf-pulldown.png', 'assets/machines/lf-fly.png',
  'assets/machines/lf-row.png'
].map(absolute).concat([
  'https://www.lifefitness.com/Kentico13CoreBase/media/LFMedia/LifeFitnessImages/MediaSync/42-794-insignia-series-leg-extension-1-.jpg?h=630&w=1200'
]);
const CACHEABLE = new Set([...CORE, ...OPTIONAL]);

function htmlVersion(html) {
  const meta = html.match(/<meta\b(?=[^>]*\bname\s*=\s*["']iron-version["'])[^>]*>/i);
  return meta?.[0].match(/\bcontent\s*=\s*["'](\d+\.\d+\.\d+)["']/i)?.[1] || null;
}
async function timedFetch(request, milliseconds = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), milliseconds);
  try { return await fetch(new Request(request, { signal: controller.signal })); }
  finally { clearTimeout(timer); }
}
async function installCore() {
  // Download and validate all required resources before writing the ready shell.
  const resources = await Promise.all(CORE.map(async url => {
    const response = await timedFetch(new Request(url, { cache: 'no-store' }), 12000);
    if (!response.ok) throw new Error('IRON: required resource unavailable: ' + url);
    if (url === INDEX && htmlVersion(await response.clone().text()) !== VERSION) {
      throw new Error('IRON: publication is not ready yet; previous version remains active.');
    }
    return [url, response];
  }));
  const cache = await caches.open(CACHE);
  for (const [url, response] of resources) await cache.put(url, response);
}
async function cacheOptional() {
  const cache = await caches.open(CACHE);
  await Promise.allSettled(OPTIONAL.map(async url => {
    const remote = new URL(url).origin !== SCOPE.origin;
    const response = await timedFetch(new Request(url, {
      cache: 'no-store', mode: remote ? 'no-cors' : 'same-origin'
    }), 5000);
    if (response.ok || response.type === 'opaque') await cache.put(url, response);
  }));
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    await installCore();
    // An absent manufacturer image must never make the application update fail.
    await cacheOptional().catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Retain the latest previous shell, and never remove legacy or foreign caches.
    const own = (await caches.keys()).filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE);
    const retain = own.at(-1);
    await Promise.all(own.filter(name => name !== retain).map(name => caches.delete(name)));
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (client.url && new URL(client.url).origin === SCOPE.origin && new URL(client.url).pathname.startsWith(SCOPE.pathname)) {
        client.postMessage({ type: 'IRON_UPDATE_READY', version: VERSION });
      }
    }
    // Existing windows decide when to reload; an unfinished field is never interrupted.
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'IRON_GET_VERSION') {
    const reply = { type: 'IRON_VERSION', version: VERSION };
    if (event.ports?.[0]) event.ports[0].postMessage(reply);
    else event.source?.postMessage(reply);
  } else if (event.data?.type === 'IRON_SKIP_WAITING' || event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});
function unavailable() {
  return new Response('IRON недоступен без сохранённой версии. Подключись к интернету и открой приложение снова.', {
    status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
async function navigation(request, key) {
  const cache = await caches.open(CACHE);
  try {
    const response = await timedFetch(new Request(request, { cache: 'no-store' }));
    if (!response.ok) throw new Error('HTTP ' + response.status);
    if (key === INDEX) {
      const version = htmlVersion(await response.clone().text());
      if (!version) throw new Error('IRON: invalid application document');
      // A newer document may run online, but must not poison this version's offline shell.
      if (version === VERSION) await cache.put(INDEX, response.clone()).catch(() => {});
    } else {
      await cache.put(key, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return (await cache.match(key)) || unavailable();
  }
}
async function cachedAsset(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') await cache.put(request, response.clone()).catch(() => {});
  return response;
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameScope = url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
  // Network-only checks are explicit, even if an older response happens to be cached.
  if ((sameScope && (url.pathname === new URL(VERSION_URL).pathname || url.pathname === new URL(WORKER_URL).pathname)) || request.cache === 'no-store') {
    event.respondWith(fetch(new Request(request, { cache: 'no-store' })));
    return;
  }
  if (request.mode === 'navigate' && sameScope) {
    const isApp = url.pathname === SCOPE.pathname || url.pathname === new URL(INDEX).pathname;
    if (isApp) event.respondWith(navigation(request, INDEX));
    else if (url.pathname === new URL(UPDATE).pathname) event.respondWith(navigation(request, UPDATE));
    // Other documents are not cached as index.html and receive no application fallback.
    return;
  }
  if (CACHEABLE.has(url.href)) event.respondWith(cachedAsset(request));
});
