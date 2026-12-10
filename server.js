/**
 * «Сказка Востока» — сервер сайта и приём заказов в MAX.
 *
 * Что делает:
 *   • отдаёт статику сайта (index.html + assets);
 *   • принимает POST /api/order и /api/booking и отправляет их боту MAX
 *     (https://platform-api2.max.ru/messages?user_id=...), то есть заказ уходит
 *     с сервера, а не через мессенджер гостя;
 *   • каждую заявку пишет в data/orders.jsonl — на случай, если MAX недоступен.
 *
 * Запуск:  node server.js        (порт по умолчанию 8080)
 * Переменные окружения — см. .env.example
 */

'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/* ------------------------- .env без зависимостей ------------------------ */
(function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    const key = m[1];
    let val = m[2].replace(/^["']|["']$/g, '');
    if (process.env[key] === undefined) process.env[key] = val;
  }
})();

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';

const MAX_API = 'https://platform-api2.max.ru';

/* platform-api2.max.ru подписан корневым сертификатом Минцифры, которого нет
   в стандартном хранилище Node. Грузим его вручную — иначе TLS-ошибка. */
const CA_PATH = process.env.MAX_ROOT_CA || path.join(__dirname, 'certs', 'russian_trusted_root_ca.pem');
let MAX_CA = null;
try { MAX_CA = fs.readFileSync(CA_PATH); } catch (e) { console.warn('[max] CA не найден:', CA_PATH); }
const MAX_TOKEN = (process.env.MAX_BOT_TOKEN || '').trim();
const MAX_USER_ID = (process.env.MAX_USER_ID || '').trim();   // кому отправляем (диалог)
const MAX_CHAT_ID = (process.env.MAX_CHAT_ID || '').trim();   // либо групповой чат/канал
const ADMIN_TOKEN = (process.env.ADMIN_TOKEN || '').trim();
const MAX_TEST_MODE = process.env.MAX_TEST_MODE === '1';

/* Дополнительные каналы уведомлений (любой можно включить отдельно). */
const VK_TOKEN = (process.env.VK_TOKEN || '').trim();          // ключ сообщества ВК
const VK_PEER_IDS = (process.env.VK_PEER_ID || '').split(',').map(v => v.trim()).filter(Boolean);
const VK_GROUP_ID = (process.env.VK_GROUP_ID || '').trim();
const SMSRU_API_ID = (process.env.SMSRU_API_ID || '').trim();   // sms.ru
const SMSRU_TO = (process.env.SMSRU_TO || '').split(',').map(v => onlyDigitsStr(v)).filter(Boolean);
const TG_TOKEN = (process.env.TG_BOT_TOKEN || '').trim();
const TG_CHAT = (process.env.TG_CHAT_ID || '').trim();

const DATA_DIR = path.join(ROOT, 'data');
const LOG_FILE = path.join(DATA_DIR, 'orders.jsonl');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

/* ------------------------------- утилиты ------------------------------- */

function send(res, code, body, headers = {}) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(code, Object.assign({
    'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  }, headers));
  res.end(payload);
}

function readBody(req, limit = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (e) { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

function appendLog(entry) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n', 'utf8');
  } catch (e) {
    console.error('[log]', e.message);
  }
}

const onlyDigits = s => String(s || '').replace(/\D/g, '');
function onlyDigitsStr(v) { return String(v || '').replace(/[^0-9]/g, ''); }
const clean = (s, max = 400) => String(s == null ? '' : s).trim().slice(0, max);

function isPhone(v) {
  const d = onlyDigits(v);
  return d.length >= 6 && d.length <= 15;
}

/* ------------------------------ отправка в MAX ------------------------- */

function maxRequest(method, pathAndQuery, payload) {
  return new Promise((resolve, reject) => {
    const url = new URL(MAX_API + pathAndQuery);
    const body = payload === undefined ? null : Buffer.from(JSON.stringify(payload), 'utf8');
    const req = https.request({
      method,
      hostname: url.hostname,
      path: url.pathname + url.search,
      headers: Object.assign({
        'Authorization': MAX_TOKEN
      }, body ? { 'Content-Type': 'application/json', 'Content-Length': body.length } : {}),
      ca: MAX_CA || undefined,
      timeout: 15000
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function sendToMax(text) {
  if (!MAX_TOKEN) return { ok: false, reason: 'no_token' };
  if (!MAX_USER_ID && !MAX_CHAT_ID) return { ok: false, reason: 'no_recipient' };

  const qs = MAX_CHAT_ID
    ? `?chat_id=${encodeURIComponent(MAX_CHAT_ID)}`
    : `?user_id=${encodeURIComponent(MAX_USER_ID)}`;

  try {
    const r = await maxRequest('POST', '/messages' + qs, { text });
    if (r.status !== 200) {
      console.error('[max] http', r.status, r.body.slice(0, 300));
      return { ok: false, reason: `http_${r.status}`, details: r.body.slice(0, 300) };
    }
    return { ok: true };
  } catch (e) {
    console.error('[max] error', e.message);
    return { ok: false, reason: 'network', details: e.message };
  }
}

/* -------------------- другие каналы уведомлений ------------------------ */

function httpJson(method, urlString, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlString);
    const buf = body ? Buffer.from(typeof body === 'string' ? body : new URLSearchParams(body).toString()) : null;
    const req = https.request({
      method, hostname: url.hostname, path: url.pathname + url.search,
      headers: Object.assign({
        'Accept': 'application/json'
      }, buf ? {
        'Content-Type': typeof body === 'string' ? 'application/json' : 'application/x-www-form-urlencoded',
        'Content-Length': buf.length
      } : {}),
      timeout: 15000
    }, res => {
      const c = [];
      res.on('data', d => c.push(d));
      res.on('end', () => {
        const text = Buffer.concat(c).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch (e) {}
        resolve({ status: res.statusCode, json, text });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    if (buf) req.write(buf);
    req.end();
  });
}

/* ВКонтакте: сообщество + ключ доступа с правом «Сообщения сообщества» */
async function sendToVk(text) {
  if (!VK_TOKEN || !VK_PEER_IDS.length) return { ok: false, reason: 'vk_not_configured' };
  const errors = [];
  let sent = 0;
  for (const peer of VK_PEER_IDS) {
    const params = new URLSearchParams({
      access_token: VK_TOKEN,
      v: '5.199',
      peer_id: peer,
      random_id: String(Math.floor(Math.random() * 2 ** 31)),
      message: text
    });
    if (VK_GROUP_ID) params.set('group_id', VK_GROUP_ID);
    try {
      const r = await httpJson('POST', 'https://api.vk.ru/method/messages.send', params);
      if (r.json && r.json.error) {
        errors.push(`${peer}: ${r.json.error.error_code} ${r.json.error.error_msg}`);
      } else sent++;
    } catch (e) { errors.push(`${peer}: ${e.message}`); }
  }
  return sent ? { ok: true, sent } : { ok: false, reason: 'vk_error', details: errors.join('; ').slice(0, 300) };
}

/* SMS через sms.ru — работает даже без интернета на телефоне получателя */
async function sendSms(text) {
  if (!SMSRU_API_ID || !SMSRU_TO.length) return { ok: false, reason: 'sms_not_configured' };
  const params = new URLSearchParams({
    api_id: SMSRU_API_ID,
    to: SMSRU_TO.join(','),
    msg: text.length > 600 ? text.slice(0, 597) + '...' : text,
    json: '1'
  });
  try {
    const r = await httpJson('GET', 'https://sms.ru/sms/send?' + params.toString());
    const ok = r.json && r.json.status === 'OK';
    return ok ? { ok: true } : { ok: false, reason: 'sms_error', details: (r.json && r.json.status_text) || r.text.slice(0, 200) };
  } catch (e) { return { ok: false, reason: 'sms_network', details: e.message }; }
}

/* Telegram — оставлен как необязательный канал (в РФ работает через прокси) */
async function sendTg(text) {
  if (!TG_TOKEN || !TG_CHAT) return { ok: false, reason: 'tg_not_configured' };
  try {
    const r = await httpJson('POST', `https://api.telegram.org/bot${TG_TOKEN}/sendMessage`,
      { chat_id: TG_CHAT, text, disable_web_page_preview: true });
    return r.json && r.json.ok ? { ok: true } : { ok: false, reason: 'tg_error', details: r.text.slice(0, 200) };
  } catch (e) { return { ok: false, reason: 'tg_network', details: e.message }; }
}

/* Сколько каналов настроено и куда реально ушло сообщение */
function channels() {
  const list = [];
  if (MAX_TOKEN && (MAX_USER_ID || MAX_CHAT_ID)) list.push(['max', sendToMax]);
  if (VK_TOKEN && VK_PEER_IDS.length) list.push(['vk', sendToVk]);
  if (SMSRU_API_ID && SMSRU_TO.length) list.push(['sms', sendSms]);
  if (TG_TOKEN && TG_CHAT) list.push(['tg', sendTg]);
  return list;
}

async function notifyAll(text) {
  const list = channels();
  if (!list.length) return { delivered: false, results: {}, reason: 'no_channels' };
  const results = {};
  await Promise.all(list.map(async ([name, fn]) => {
    try { results[name] = await fn(text); }
    catch (e) { results[name] = { ok: false, reason: 'exception', details: e.message }; }
  }));
  const delivered = Object.values(results).some(r => r.ok);
  return { delivered, results };
}

/* -------------------------------- заказы ------------------------------- */

function formatOrder(o) {
  const lines = [];
  lines.push('🧾 НОВЫЙ ЗАКАЗ С САЙТА');
  lines.push('');
  (o.items || []).forEach(it => {
    lines.push(`• ${clean(it.name, 120)} × ${Number(it.qty) || 1} — ${Number(it.sum) || 0} ₽`);
  });
  lines.push('');
  lines.push(`Итого: ${Number(o.total) || 0} ₽`);
  lines.push('');
  lines.push(`Имя: ${clean(o.name, 80)}`);
  lines.push(`Телефон: ${clean(o.phone, 30)}`);
  lines.push(`Самовывоз: Льва Толстого, 82${o.time ? ', в ' + clean(o.time, 10) : ''}`);
  if (o.comment) lines.push(`Комментарий: ${clean(o.comment, 500)}`);
  lines.push('');
  lines.push(`Заявка ${o.id}`);
  return lines.join('\n');
}

function formatBooking(b) {
  const lines = [];
  lines.push('📅 ЗАЯВКА НА БРОНЬ');
  lines.push('');
  lines.push(`Имя: ${clean(b.name, 80)}`);
  lines.push(`Телефон: ${clean(b.phone, 30)}`);
  if (b.date) lines.push(`Дата: ${clean(b.date, 20)}`);
  lines.push(`Время: ${clean(b.time, 10) || '—'}`);
  lines.push(`Гостей: ${clean(b.guests, 20)}`);
  lines.push(`Повод: ${clean(b.occasion, 40) || '—'}`);
  lines.push(`Посадка: ${clean(b.seat, 60) || '—'}`);
  if (b.comment) lines.push(`Пожелания: ${clean(b.comment, 500)}`);
  lines.push('');
  lines.push(`Заявка ${b.id}`);
  return lines.join('\n');
}

async function handleOrder(req, res) {
  let o;
  try { o = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: e.message }); }

  const items = Array.isArray(o.items) ? o.items.filter(i => i && i.name).slice(0, 60) : [];
  if (!items.length) return send(res, 400, { ok: false, error: 'empty_cart' });
  if (!clean(o.name) || !isPhone(o.phone)) return send(res, 400, { ok: false, error: 'name_phone_required' });

  const order = {
    id: 'SV-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase(),
    type: 'order',
    createdAt: new Date().toISOString(),
    name: clean(o.name, 80),
    phone: clean(o.phone, 30),
    items: items.map(i => ({ name: clean(i.name, 120), qty: Math.max(1, Math.min(99, Number(i.qty) || 1)), sum: Number(i.sum) || 0 })),
    total: Number(o.total) || 0,
    time: clean(o.time, 10),
    comment: clean(o.comment, 500),
    page: clean(o.page, 200)
  };

  const text = formatOrder(order);
  const n = await notifyAll(text);
  appendLog(Object.assign({}, order, { notify: n, text }));

  if (n.delivered) return send(res, 200, { ok: true, delivered: true, id: order.id, channels: Object.keys(n.results) });

  // заявка сохранена на сервере, но ни один канал не сработал — предлагаем позвонить
  return send(res, 200, {
    ok: true,
    delivered: false,
    id: order.id,
    reason: n.reason || Object.values(n.results).map(r => r.reason).join(',') || 'not_delivered'
  });
}

async function handleBooking(req, res) {
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: e.message }); }
  if (!clean(b.name) || !isPhone(b.phone)) return send(res, 400, { ok: false, error: 'name_phone_required' });

  const booking = {
    id: 'BK-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase(),
    type: 'booking',
    createdAt: new Date().toISOString(),
    name: clean(b.name, 80),
    phone: clean(b.phone, 30),
    date: clean(b.date, 20),
    time: clean(b.time, 10),
    guests: clean(b.guests, 20),
    occasion: clean(b.occasion, 40),
    seat: clean(b.seat, 60),
    comment: clean(b.comment, 500),
    page: clean(b.page, 200)
  };

  const text = formatBooking(booking);
  const n = await notifyAll(text);
  appendLog(Object.assign({}, booking, { notify: n, text }));
  if (n.delivered) return send(res, 200, { ok: true, delivered: true, id: booking.id, channels: Object.keys(n.results) });
  return send(res, 200, {
    ok: true, delivered: false, id: booking.id,
    reason: n.reason || Object.values(n.results).map(r => r.reason).join(',') || 'not_delivered'
  });
}

/* ------------------------------ статика -------------------------------- */

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden');

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      // SPA-фолбэк для красивых адресов
      if (!path.extname(file)) return serveStatic(req, res, '/index.html');
      return send(res, 404, 'Not found');
    }
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const cache = /\.(webp|png|jpg|jpeg|svg|css|js|woff2)$/.test(ext)
      ? 'public, max-age=604800'
      : 'no-cache';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': cache, 'Content-Length': st.size });
    fs.createReadStream(file).pipe(res);
  });
}

/* ------------------------------- сервер -------------------------------- */

const server = http.createServer((req, res) => {
  const url = req.url || '/';

  if (req.method === 'POST' && url === '/api/order') return handleOrder(req, res);
  if (req.method === 'POST' && url === '/api/booking') return handleBooking(req, res);

  if (req.method === 'GET' && url === '/api/health') {
    return send(res, 200, {
      ok: true,
      channels: channels().map(([name]) => name),
      max: {
        token: Boolean(MAX_TOKEN),
        recipient: MAX_CHAT_ID ? 'chat' : (MAX_USER_ID ? 'user' : null),
        configured: Boolean(MAX_TOKEN && (MAX_USER_ID || MAX_CHAT_ID))
      },
      vk: { configured: Boolean(VK_TOKEN && VK_PEER_IDS.length), peers: VK_PEER_IDS.length },
      sms: { configured: Boolean(SMSRU_API_ID && SMSRU_TO.length), recipients: SMSRU_TO.length },
      tg: { configured: Boolean(TG_TOKEN && TG_CHAT) },
      testMode: MAX_TEST_MODE
    });
  }

  if (req.method === 'GET' && url.startsWith('/api/orders')) {
    if (!ADMIN_TOKEN) return send(res, 404, { ok: false });
    const token = new URL(req.url, 'http://x').searchParams.get('token');
    if (token !== ADMIN_TOKEN) return send(res, 403, { ok: false });
    try {
      const raw = fs.readFileSync(LOG_FILE, 'utf8').trim().split('\n').filter(Boolean);
      const last = raw.slice(-50).map(l => JSON.parse(l));
      return send(res, 200, { ok: true, count: raw.length, last });
    } catch (e) { return send(res, 200, { ok: true, count: 0, last: [] }); }
  }

  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, url);
  send(res, 405, 'Method not allowed');
});

server.listen(PORT, HOST, () => {
  console.log(`Сказка Востока: http://localhost:${PORT}`);
  console.log(`MAX: ${MAX_TOKEN ? 'токен задан' : 'токен НЕ задан'} · получатель: ${MAX_CHAT_ID ? 'chat ' + MAX_CHAT_ID : (MAX_USER_ID ? 'user ' + MAX_USER_ID : 'не задан')}`);
  const list = channels().map(([n]) => n);
  console.log('Каналы уведомлений: ' + (list.length ? list.join(', ') : 'нет — заказы только в data/orders.jsonl'));
});
