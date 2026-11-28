'use strict';
// Small web server with no outside packages, so `docker compose up` just works.

const http = require('http');
const fs = require('fs');
const path = require('path');
const engine = require('./src/engine');
const ai = require('./src/ai');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const LANGS = ['te', 'hi', 'en'];

// Each visitor gets their own ledger, so people trying the live link at the
// same time don't see or change each other's entries. Kept in memory only.
const sessions = new Map(); // id -> { db, seen }
const IDLE_MS = 3 * 60 * 60 * 1000;
const MAX_SESSIONS = 1000;

function sessionId(req) {
  const id = String(req.headers['x-session'] || '');
  return /^[A-Za-z0-9_-]{8,64}$/.test(id) ? id : 'default';
}

function dbFor(id) {
  const now = Date.now();
  for (const [key, s] of sessions) if (now - s.seen > IDLE_MS) sessions.delete(key);
  let s = sessions.get(id);
  if (!s) {
    if (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value); // drop the oldest
    s = { db: engine.createDb(), seen: now };
    sessions.set(id, s);
  }
  s.seen = now;
  return s.db;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, code, data) {
  res.writeHead(code, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100000) { reject(new Error('Body too large')); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(new Error('Bad JSON')); }
    });
    req.on('error', reject);
  });
}

const pickLang = (x) => (LANGS.includes(x) ? x : 'en');
const withState = (db, out, lang) => ({ ...out, state: engine.snapshot(db, lang) });

// Rules first. Only if they did not understand, and an AI key is set, ask the AI
// to rewrite the sentence into a simple command, then run that through the rules.
async function sayWithHelp(text, lang, id = 'default') {
  const db = dbFor(id);
  const before = JSON.stringify(db.session);
  const first = engine.say(db, text, lang);
  if (first.understood !== false || !ai.provider()) return first;
  const saved = JSON.parse(before);
  const help = await ai.rewrite(text, engine.aiContext({ ...db, session: saved }));
  if (!help.command) return help.error ? { ...first, aiError: help.error } : first;
  db.session = saved; // undo anything the first try changed, then use the AI's version
  const second = engine.say(db, help.command, lang);
  return { ...second, aiText: help.command };
}

async function handleApi(req, res, pathname) {
  const id = sessionId(req);
  const db = dbFor(id);
  if (req.method === 'GET' && pathname === '/api/health') return sendJson(res, 200, { ok: true, ai: ai.provider() });
  if (req.method === 'GET' && pathname === '/api/state') {
    const lang = pickLang(new URL(req.url, 'http://localhost').searchParams.get('lang'));
    return sendJson(res, 200, { state: engine.snapshot(db, lang) });
  }
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST' });

  const body = await readBody(req);
  const lang = pickLang(body.lang);
  switch (pathname) {
    case '/api/say':
      return sendJson(res, 200, withState(db, await sayWithHelp(String(body.text || '').slice(0, 500), lang, id), lang));
    case '/api/confirm':
      return sendJson(res, 200, withState(db, engine.confirm(db, Boolean(body.yes), lang), lang));
    case '/api/choose':
      return sendJson(res, 200, withState(db, engine.choose(db, String(body.customerId || ''), lang), lang));
    case '/api/reminder':
      return sendJson(res, 200, engine.reminder(db, String(body.customerId || '')));
    case '/api/reset': {
      const fresh = engine.createDb();
      sessions.set(id, { db: fresh, seen: Date.now() });
      return sendJson(res, 200, withState(fresh, { reply: null }, lang));
    }
    default:
      return sendJson(res, 404, { error: 'Not found' });
  }
}

function serveStatic(res, pathname) {
  const rel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);
    return serveStatic(res, pathname);
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => console.log(`Galla Vani running on http://localhost:${PORT} (AI helper: ${ai.provider() || 'off, no key set'})`));
}

module.exports = server;
module.exports.sayWithHelp = sayWithHelp;
module.exports.resetDb = (id = 'default') => { const fresh = engine.createDb(); sessions.set(id, { db: fresh, seen: Date.now() }); return fresh; };
