// Copy to push-config.js (gitignored) and fill with your VAPID public key.
window.RIDEMATE_PUSH = {
  server: 'http://' + (window.location.hostname || 'localhost') + ':8788',
  publicKey: 'YOUR-VAPID-PUBLIC-KEY'
};
