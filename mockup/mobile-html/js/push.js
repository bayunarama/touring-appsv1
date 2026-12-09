(function () {
  'use strict';
  var cfg = window.RIDEMATE_PUSH || {};

  function toUint8(base64String) {
    var padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(base64);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  async function enable() {
    if (!supported()) throw new Error('Browser tidak mendukung Web Push');
    if (!cfg.publicKey) throw new Error('VAPID public key belum diisi');
    var reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
    try { reg = await navigator.serviceWorker.ready; } catch (e) { /* keep registration */ }
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Izin notifikasi ditolak');
    var sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toUint8(cfg.publicKey)
      });
    }
    var res = await fetch(cfg.server + '/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub)
    });
    if (!res.ok) throw new Error('Gagal menyimpan subscription');
    localStorage.setItem('rt_push', '1');
    return sub;
  }

  async function test() {
    var res = await fetch(cfg.server + '/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'RideMate',
        body: 'Notifikasi tes · grup Sunrise Run',
        url: 'mobile-ridetogether.html?screen=map'
      })
    });
    if (!res.ok) throw new Error('Gagal mengirim notifikasi');
    return res.json();
  }

  window.RTPush = {
    supported: supported,
    enable: enable,
    test: test,
    enabled: function () { return localStorage.getItem('rt_push') === '1'; }
  };
})();
