// Alles beim ersten Besuch laden, danach immer aus dem Speicher. Bei jeder Änderung an der App FASSUNG erhöhen.
const FASSUNG = 'mondkrug-202612251223';
const bilder = Array.from({ length: 30 }, (_, i) => String(i).padStart(2, '0')).flatMap(n => [`bilder/${n}.webp`, `bilder/${n}g.webp`]);
const DATEIEN = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css',
  ...['abgleich', 'app', 'aufgaben', 'feier', 'fortschritt', 'konto', 'raetsel', 'speicher', 'spiel', 'sudoku', 'techniken', 'tipps', 'ton'].map(n => `js/${n}.js`),
  'bilder/icon-180.png', 'bilder/icon-192.png', 'bilder/icon-512.png', ...bilder];

const fuelle = () => caches.open(FASSUNG).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' }))));
self.addEventListener('install', e => e.waitUntil(fuelle().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('mondkrug-') && k !== FASSUNG).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Andere Apps unter derselben Adresse können diesen Speicher leeren. Dann beim nächsten Öffnen neu füllen.
  if (e.request.mode === 'navigate') e.waitUntil(caches.has(FASSUNG).then(da => da || fuelle()).catch(() => {}));
  e.respondWith(caches.match(e.request, { ignoreSearch: true })
    .then(t => t || (e.request.mode === 'navigate' ? caches.match('index.html') : null) || fetch(e.request)));
});
