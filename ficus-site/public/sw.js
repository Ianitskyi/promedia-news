// Щоб сторінка відкривалася без інтернету: спершу мережа, без неї — збережена копія. API і вхід (/auth/) не кешуємо ніколи.
const C = 'ficus-v20', SHELL = ['/', '/en/', '/style.css', '/app.js', '/favicon.svg', '/img/s1.webp'];
addEventListener('install', (e) => { skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(SHELL))); });
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/auth/')) return;
  const net = () => fetch(e.request).then((r) => { if (r.ok && !r.redirected) { const x = r.clone(); caches.open(C).then((c) => c.put(u.pathname, x)); } return r; });
  e.respondWith(u.pathname.startsWith('/img/') ? caches.match(u.pathname).then((r) => r || net()) : net().catch(async () => (await caches.match(u.pathname)) || Response.error()));
});
addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((w) => (w[0] ? w[0].focus() : clients.openWindow(e.notification.data || '/'))));
});
