// Bewaart de app en de lettertypes op het toestel, zodat hij ook zonder internet opent.
const CACHE = 'sportschema-06afbf53c6', LETTERS = 'sportschema-letters', CSS = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Gabarito:wght@700;800&display=swap';
const FILES = ['./', 'app.css', 'app.js', 'store.js', 'manifest.webmanifest', 'gym-blauw-180.png', 'gym-blauw-192.png', 'gym-blauw-512.png'];
const letters = async () => {
  const c = await caches.open(LETTERS); if (await c.match(CSS)) return;
  const r = await fetch(CSS), t = await r.clone().text();
  await c.addAll([...new Set(t.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || [])]); await c.put(CSS, r);
};
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => letters().catch(() => {})).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('sportschema-') && k !== CACHE && k !== LETTERS).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(caches.open(LETTERS).then(c => c.match(r.url)).then(hit => hit || fetch(r)));
  if (u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(r.mode === 'navigate' ? './' : r, {ignoreSearch: true})).then(hit => hit || fetch(r)));
});
