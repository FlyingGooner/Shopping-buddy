// Service worker: cache-first för appens egna filer (offline + installation). Anrop till andra origins passerar orörda.
// Raderar bara egna 'sb-'-cacher: apparna delar origin på GitHub Pages.
importScripts('version.js');
const CACHE_VERSION = 'sb-' + self.APP_VERSION;
const ASSETS = ['./', 'apps.js', 'index.html', 'styles.css', 'motion.css', 'polish.css', 'motion.js', 'polish.js', 'app.js', 'store.js', 'ui.js', 'nav.js', 'qr.js', 'boot-guard.js', 'views/lists.js', 'views/list.js', 'views/shop.js', 'views/history.js', 'views/settings.js', 'views/data.js', 'views/trash.js',
  'version.js', 'i18n.js', 'i18n-en.js', 'install.js', 'backup.js', 'data/items.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'docs/manual/install-android.png', 'docs/manual/install-ios.png', 'docs/manual/install-android-en.png', 'docs/manual/install-ios-en.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(ASSETS.map((a) => new Request(a, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('sb-') && k !== CACHE_VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
