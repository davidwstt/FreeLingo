// Cache pra funcionar offline. Troque a versão quando atualizar os arquivos.
const CACHE = 'freelingo-v1';
const FILES = [
  './', './index.html', './css/style.css', './manifest.webmanifest',
  './js/data/kana.js', './js/data/course.js', './js/store.js', './js/speech.js',
  './js/ai.js', './js/exercises.js', './js/lesson.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Rede primeiro (pega atualização), cache se estiver offline
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request))
  );
});
