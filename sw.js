/* NylonGitarr Studio – service worker
   Höj VERSION när appen uppdateras, så hämtar telefonen den nya versionen. */
const VERSION = 'v197';
const CACHE = 'nylongitarr-' + VERSION;
// Handens klipp (hand/*.webm), de inspelade instrumenten (bas, kontrabas, flygel, upright, Rhodes, Wurli, orgel, clavinet, blås, sax)
// och trummorna/slagverket med velocity-lager (audio/trummor, audio/slagverk) sparas
// när de används första gången, i en egen cache som får ligga kvar när VERSION höjs
const MEDIA = 'nylongitarr-media-v1';
const INSTR = /\/audio\/(elbas|funkbas|kontrabas|flygel|upright|rhodes|wurli|orgel|b3|clav|trumpet|trombon|sax|barisax|tenorsax|trummor|slagverk)\/[^/]+\.mp3$/;
const SHELL = ['./', 'index.html', 'css/app.css', 'js/i18n-en.js',
  'js/base.js', 'js/data-chords.js', 'js/data-songs.js', 'js/data-bands.js', 'js/components/song-library.js', 'js/engine.js', 'js/components/ui.js', 'js/components/rhythm.js', 'js/data-course.js', 'js/components/practice.js', 'js/components/riffs.js', 'js/components/jam.js', 'js/data-grooves.js', 'js/groove-engine.js', 'js/components/beats.js', 'js/components/play-along.js', 'js/components/hand.js', 'js/components/mic.js', 'js/components/recordings.js', 'js/components/settings.js', 'js/components/new-song.js', 'js/components/latstegen.js', 'js/components/repertoar.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/brand-mark.png', 'icons/logo.png', 'icons/logo-dark.png',
  ...['clap','cowbell','crash','hat-semi','hat','kick-deep','kick-tight','kick','ohat','ride-bell','ride','rim','shaker','snare-brush','snare-tight','snare','tamb','tom-hi','tom-lo','wood-hi','wood-lo'].map((n) => 'audio/drums/' + n + '.mp3'),
  ...['A2','A3','A4','A5','As5','B1','B2','B3','B4','Cs3','Cs4','Cs5','D2','D3','D5','Ds4','E2','E3','E4','E5','Fs2','Fs3','Fs4','Fs5','G3','G5','Gs2','Gs4','Gs5'].map((n) => 'audio/nylon/' + n + '.mp3'),
  ...['A2','A3','A4','C3','C4','C5','Ds3','Ds4','F4','Fs3'].map((n) => 'audio/harmonium/' + n + '.mp3'),
  ...['A3','A4','A5','C4','C5','E4','E5','G3','G4','G5'].map((n) => 'audio/violin/' + n + '.mp3'),
  ...['A2','A3','C2','C3','C4','D2','D3','E2','E3','G2','G3'].map((n) => 'audio/cello/' + n + '.mp3'),
  ...['A2','A3','A4','C3','C4','C5','Ds3','Ds4','E2','Fs2','Fs3','Fs4'].map((n) => 'audio/elgitarr/' + n + '.mp3'),
  ...['G','C','D','Em','Am','E','A','Dm','F','Bm','Cadd9','Fmaj7'].flatMap((c) => ['mjuk','hard','upp','dampat'].map((t) => 'audio/strums/' + c + '-' + t + '.mp3'))];
const CDN = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== MEDIA).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Själva sidan: hämta ny version om nätet finns, annars den sparade
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html')));
    return;
  }

  // Appens kod (css/ och js/): som sidan, ny version om nätet finns, annars den sparade.
  // Då gäller en ändring nästa gång appen öppnas, precis som när allt låg i index.html.
  if (url.origin === self.location.origin && /\/(css|js)\/.+\.(css|js)$/.test(url.pathname)) {
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req)));
    return;
  }

  // React och typsnitt: använd sparad kopia direkt, uppdatera i bakgrunden
  if (CDN.includes(url.hostname)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }

  // Handens klipp och instrumentens toner: hämtas vid behov och sparas hela (videon frågar med Range, och 206-svar går inte att spara)
  if (url.origin === self.location.origin && (/\/hand\/[^/]+\.webm$/.test(url.pathname) || INSTR.test(url.pathname))) {
    e.respondWith(caches.open(MEDIA).then((c) => c.match(url.href).then((hit) => hit || fetch(url.href).then((res) => {
      if (res.ok && res.status === 200) c.put(url.href, res.clone());
      return res;
    }))));
    return;
  }

  // Egna filer: sparad kopia först
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  }
});
