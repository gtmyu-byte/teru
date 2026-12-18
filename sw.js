/* Dusk Raid: keeps the game in the browser so it opens without a connection.
   Other apps on the same site have their own caches; only caches named duskraid-* are touched here. */
var CACHE = 'duskraid-v4';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('duskraid-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  if (r.mode === 'navigate') {
    /* show the saved page at once; when online, fetch the newest index.html behind the scenes for next time */
    var net = caches.open(CACHE).then(function (c) {
      return fetch('./index.html', { cache: 'no-cache' }).then(function (res) {
        if (res.ok && res.type === 'basic') return c.put('./index.html', res.clone()).then(function () { return res; });
        return res;
      });
    });
    e.waitUntil(net.catch(function () { }));
    e.respondWith(caches.match('./index.html').then(function (hit) { return hit || net; }).catch(function () { return fetch(r); }));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || fetch(r); }));
});
