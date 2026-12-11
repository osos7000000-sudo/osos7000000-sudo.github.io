/* Osama Gamal — offline shell for the tasbih page.
   Pages and Quran data go to the network first: a stale page is worse than a slow one. */
const CACHE = 'osama-v4';
const SHELL = '/tools/tasbih/';
const CORE = [
  '/tools/tasbih/',
  '/assets/site.css',
  '/assets/site.js',
  '/assets/fonts/arabic-400.woff2',
  '/assets/fonts/arabic-700.woff2',
  '/manifest.webmanifest',
  '/assets/icons/icon-192.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function timeoutFetch(req, ms) {
  return new Promise(function (resolve, reject) {
    var t = setTimeout(function () { reject(new Error('sw-timeout')); }, ms);
    fetch(req).then(function (r) { clearTimeout(t); resolve(r); },
                    function (e) { clearTimeout(t); reject(e); });
  });
}

function keep(req, res) {
  if (!res || !res.ok) return;
  const copy = res.clone();
  caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api')) return;

  const isPage = req.mode === 'navigate';
  const isData = url.pathname.startsWith('/quran/data/');

  if (isPage || isData) {
    e.respondWith(
      timeoutFetch(req, 8000).then(res => { keep(req, res); return res; })
        .catch(() => caches.match(req).then(hit => hit || (isPage ? caches.match(SHELL) : Response.error())))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || timeoutFetch(req, 8000).then(res => { keep(req, res); return res; }))
  );
});
