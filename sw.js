/* Mode hors ligne : les fichiers du jeu sont gardés sur l'appareil.
   La copie gardée s'affiche tout de suite, et se met à jour en arrière-plan quand il y a du réseau
   (une nouvelle version apparaît donc à l'ouverture suivante). */
const CACHE = 'zap321-v2';
const ROOT = new URL('./', self.location).href;
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map(f => new URL(f, ROOT).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(url => new Request(url, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

// Les autres applis du même site ont leurs propres caches : on ne touche qu'aux nôtres
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('zap321-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  const key = url === ROOT + 'index.html' ? ROOT : url;
  if (e.request.method !== 'GET' || !FILES.includes(key)) return;
  const opened = caches.open(CACHE);
  const fresh = opened.then(cache => fetch(key, {cache: 'no-cache'}).then(res => {
    if (!res.ok || res.redirected) return res;
    return cache.put(key, res.clone()).then(() => res);
  }));
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(opened.then(cache => cache.match(key)).then(hit => hit || fresh));
});
