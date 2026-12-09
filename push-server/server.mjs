import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webpush from 'web-push';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(DIR, '.env');
const SUBS_PATH = path.join(DIR, '.subscriptions.json');

function loadEnv() {
  const out = {};
  if (fs.existsSync(ENV_PATH)) {
    for (const line of fs.readFileSync(ENV_PATH, 'utf8').split('\n')) {
      const s = line.trim();
      if (!s || s.startsWith('#') || !s.includes('=')) continue;
      const i = s.indexOf('=');
      out[s.slice(0, i).trim()] = s.slice(i + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return out;
}

const env = loadEnv();
const PORT = Number(env.PORT || 8788);
if (!env.VAPID_PUBLIC || !env.VAPID_PRIVATE) {
  console.error('VAPID keys missing in push-server/.env');
  process.exit(1);
}
webpush.setVapidDetails(env.VAPID_SUBJECT || 'mailto:hello@ridemate.app', env.VAPID_PUBLIC, env.VAPID_PRIVATE);

function readSubs() {
  try { return JSON.parse(fs.readFileSync(SUBS_PATH, 'utf8')); } catch (e) { return []; }
}
function writeSubs(list) { fs.writeFileSync(SUBS_PATH, JSON.stringify(list, null, 2)); }
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function json(res, status, payload) {
  cors(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
  });
}

const server = http.createServer(async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/vapid') {
    return json(res, 200, { publicKey: env.VAPID_PUBLIC });
  }
  if (req.method === 'GET' && url.pathname === '/status') {
    return json(res, 200, { subscriptions: readSubs().length });
  }
  if (req.method === 'POST' && url.pathname === '/subscribe') {
    try {
      const sub = await readBody(req);
      if (!sub || !sub.endpoint) return json(res, 400, { error: 'invalid subscription' });
      const subs = readSubs();
      const i = subs.findIndex((s) => s.endpoint === sub.endpoint);
      if (i >= 0) subs[i] = sub; else subs.push(sub);
      writeSubs(subs);
      return json(res, 200, { ok: true, subscriptions: subs.length });
    } catch (e) {
      return json(res, 400, { error: e.message });
    }
  }
  if (req.method === 'POST' && url.pathname === '/test') {
    const payload = await readBody(req).catch(() => ({}));
    const message = JSON.stringify({
      title: payload.title || 'RideMate',
      body: payload.body || 'Notifikasi tes dari grup touringmu',
      url: payload.url || 'mobile-ridetogether.html'
    });
    const subs = readSubs();
    const kept = [];
    const results = [];
    for (const sub of subs) {
      try {
        await webpush.sendNotification(sub, message);
        kept.push(sub);
        results.push({ ok: true });
      } catch (e) {
        if (e.statusCode !== 404 && e.statusCode !== 410) kept.push(sub);
        results.push({ ok: false, status: e.statusCode || 0 });
      }
    }
    writeSubs(kept);
    return json(res, 200, { sent: kept.length, results });
  }

  json(res, 404, { error: 'not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('RideMate push server on http://0.0.0.0:' + PORT);
  console.log('subscriptions file:', SUBS_PATH);
});
