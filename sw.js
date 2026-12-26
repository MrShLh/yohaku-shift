/* YOHAKU offline copy, for the installed web page. The network comes first, so a new version shows with the next reload; without a connection, or when it takes
   too long, the last copy opens. Only the files listed here are touched, and nothing is ever asked of another site. */
const CACHE = 'yohaku-1.6.0', PAGE = ['./', './index.html'], FILES = [...PAGE, './manifest.json', './icon-192.png', './icon-512.png'];
const full = file => new URL(file, registration.scope).href;

addEventListener('install', e => {
  skipWaiting();
  e.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(full(file), { cache: 'reload' })))));
});
/* Other projects can share this origin: only older copies of this app are cleared away. */
addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('yohaku-') && key !== CACHE) await caches.delete(key);
  await clients.claim();
})()));

addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0], page = PAGE.some(file => full(file) === url);
  if (e.request.method !== 'GET' || !FILES.some(file => full(file) === url)) return;
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async res => {
    if (res.ok) { const cache = await caches.open(CACHE); await Promise.all((page ? PAGE.map(full) : [url]).map(key => cache.put(key, res.clone()))); }  // both addresses are the same page
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const res = await Promise.race([fresh.catch(() => null), new Promise(done => setTimeout(done, 4000))]);
    return res?.ok ? res : await caches.match(url, { cacheName: CACHE }) || fresh;
  })());
});
