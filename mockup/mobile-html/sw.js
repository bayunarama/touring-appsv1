self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (err) { data = {}; }
  var title = data.title || 'RideMate';
  var options = {
    body: data.body || 'Ada update dari grup touringmu',
    icon: 'assets/icon-192.png',
    badge: 'assets/icon-192.png',
    vibrate: [80, 40, 80],
    data: { url: data.url || 'mobile-ridetogether.html' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || 'mobile-ridetogether.html';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(target) !== -1) return list[i].focus();
    }
    return clients.openWindow(target);
  }));
});
