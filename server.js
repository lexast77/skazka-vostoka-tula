/**
 * «Сказка Востока» — сервер сайта кафе (Тула, Льва Толстого, 82).
 *
 * Что делает:
 *   • отдаёт статику сайта (index.html + assets), главную — с внедрённым меню
 *     из data/menu.json (window.__MENU_DATA__ + JSON-LD hasMenu);
 *   • публичное API меню: GET /api/menu;
 *   • админка /admin (admin/index.html): вход по паролю ≥ 10 символов, сессия
 *     в подписанной cookie sv_admin (12 ч), правка меню и цен (PUT /api/admin/menu),
 *     смена пароля (POST /api/admin/password). Пароль — scrypt-хеш в data/admin.json;
 *   • заказы и бронь с сайта идут ТОЛЬКО по телефону — /api/order и /api/booking
 *     оставлены как запасной канал (уведомления в MAX/ВК/SMS/TG), со страницы
 *     не вызываются.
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
const MENU_FILE = path.join(DATA_DIR, 'menu.json');          // редактируемое меню (админка)
const MENU_BACKUP = path.join(DATA_DIR, 'menu.backup.json'); // копия перед каждым сохранением
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');        // хеш пароля админки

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

/* Что вообще можно отдавать наружу (белый список). Всё остальное — 404:
   data/ (меню, заказы, хеш пароля), server.js, .env, tools/, deploy/, README и т.п. */
const PUBLIC_FILES = new Set([
  '/index.html', '/robots.txt', '/sitemap.xml', '/site.webmanifest',
  '/yandex_32ad5865fa5c9aa7.html'
]);

/* Путь запроса → канонический путь (схлопывает //, ./ и .., режет %00 и обратные слэши) */
function publicPath(rawUrl) {
  let rel;
  try { rel = decodeURIComponent(String(rawUrl).split('?')[0]); } catch (e) { return null; }
  if (rel.indexOf('\0') !== -1) return null;
  rel = rel.replace(/\\/g, '/');
  rel = path.posix.normalize(rel);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (rel === '/admin' || rel === '/admin/') rel = '/admin/index.html';
  return rel;
}

function isPublic(rel) {
  if (!rel) return false;
  if (PUBLIC_FILES.has(rel)) return true;
  return rel.startsWith('/assets/') || rel.startsWith('/admin/');
}

function serveStatic(req, res, urlPath) {
  const rel = publicPath(urlPath);
  if (!isPublic(rel)) return send(res, 404, 'Not found');

  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) return send(res, 404, 'Not found');

  /* главная отдаётся с внедрённым меню (JSON-LD + /api/menu.js) */
  if (rel === '/index.html') return serveIndex(res, file);

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const cache = /\.(webp|png|jpg|jpeg|svg|css|js|woff2)$/.test(ext)
      ? 'public, max-age=604800'
      : 'no-cache';
    const headers = { 'Content-Type': type, 'Cache-Control': cache, 'Content-Length': st.size };
    if (rel.startsWith('/admin')) headers['X-Robots-Tag'] = 'noindex, nofollow';
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  });
}

/* ============================ МЕНЮ + АДМИНКА ============================ */
/*
   Меню хранится в data/menu.json и правится со страницы /admin.
   Вход по паролю (≥ 10 символов). Пароль не хранится в открытом виде:
   в data/admin.json лежит scrypt-хеш. Сессия — подписанная HMAC cookie
   на 12 часов, ключ подписи выводится из хеша пароля, поэтому смена
   пароля сразу обнуляет все входы.
*/

const COOKIE_NAME = 'sv_admin';
const SESSION_TTL_MIN = 12 * 60;
const PW_MIN = 10;

let ADMIN_PW_HASH = '';
(() => {
  try {
    const a = JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8'));
    if (a && typeof a.passwordHash === 'string' && a.passwordHash.startsWith('scrypt$')) ADMIN_PW_HASH = a.passwordHash;
  } catch (e) {}
  if (!ADMIN_PW_HASH) console.warn('[admin] пароль не задан — сделайте data/admin.json (см. README)');
})();

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 64);
  return 'scrypt$' + salt.toString('hex') + '$' + hash.toString('hex');
}

function verifyPassword(pw) {
  if (!ADMIN_PW_HASH) return false;
  const parts = ADMIN_PW_HASH.split('$');
  if (parts.length !== 3) return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expect = Buffer.from(parts[2], 'hex');
  let got;
  try { got = crypto.scryptSync(String(pw), salt, expect.length); } catch (e) { return false; }
  return got.length === expect.length && crypto.timingSafeEqual(got, expect);
}

function savePassword(pw) {
  ADMIN_PW_HASH = hashPassword(pw);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = ADMIN_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ passwordHash: ADMIN_PW_HASH, updatedAt: new Date().toISOString() }, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, ADMIN_FILE);
}

function sessionKey() {
  return crypto.createHash('sha256').update(ADMIN_PW_HASH + '|sv-admin-session').digest();
}

function makeToken() {
  const exp = String(Date.now() + SESSION_TTL_MIN * 60 * 1000);
  const sig = crypto.createHmac('sha256', sessionKey()).update(exp).digest('hex');
  return exp + '.' + sig;
}

function cookieHeader(value, maxAge) {
  return COOKIE_NAME + '=' + value + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' + maxAge;
}

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) {
      try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch (e) {}
    }
  });
  return out;
}

function isAdmin(req) {
  if (!ADMIN_PW_HASH) return false;
  const c = parseCookies(req)[COOKIE_NAME];
  if (!c) return false;
  const dot = c.lastIndexOf('.');
  if (dot < 1) return false;
  const exp = c.slice(0, dot), sig = c.slice(dot + 1);
  const want = crypto.createHmac('sha256', sessionKey()).update(exp).digest('hex');
  if (sig.length !== want.length) return false;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return false;
  } catch (e) { return false; }
  return Number(exp) > Date.now();
}

function clientIp(req) {
  /* X-Real-IP всегда ставит наш nginx ($remote_addr); X-Forwarded-For от клиента подделывается,
     поэтому из него берём ПОСЛЕДНИЙ адрес (его дописала прокси), а не первый */
  const real = String(req.headers['x-real-ip'] || '').trim();
  if (real) return real;
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : ((req.socket && req.socket.remoteAddress) || '');
}

/* защита от перебора пароля: 8 попыток за 10 минут → пауза 15 минут */
const loginFails = new Map();
function tooManyAttempts(ip) {
  const r = loginFails.get(ip);
  if (!r) return false;
  if (r.until < Date.now()) { loginFails.delete(ip); return false; }
  return r.n >= 8;
}
function noteFail(ip) {
  const now = Date.now();
  const r = loginFails.get(ip) || { n: 0, until: now + 10 * 60 * 1000 };
  r.n += 1;
  if (r.n >= 8) r.until = now + 15 * 60 * 1000;
  loginFails.set(ip, r);
  if (loginFails.size > 5000) loginFails.clear();
}

/* ---------------------------- меню: чтение/запись ----------------------- */

function loadMenu() {
  try {
    const m = JSON.parse(fs.readFileSync(MENU_FILE, 'utf8'));
    if (m && Array.isArray(m.cats) && Array.isArray(m.items)) return m;
  } catch (e) {}
  return null;
}

function publicMenu(menu) {
  return { cats: menu.cats, items: menu.items.filter(i => !i.hidden) };
}

/* Проверка и нормализация позиций, пришедших из админки.
   Картинки и бейджи из запроса не принимаем — только берём из прежней версии по id. */
function sanitizeItems(input, cats, prevItems) {
  if (!Array.isArray(input)) throw new Error('items');
  if (!input.length) throw new Error('empty');
  if (input.length > 400) throw new Error('too_many');
  const catIds = new Set(cats.map(c => c.id));
  const prev = new Map((prevItems || []).map(i => [i.id, i]));
  const seen = new Set();
  const out = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    let id = String(raw.id == null ? '' : raw.id).toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 60);
    if (!id || seen.has(id)) id = 'd-' + crypto.randomBytes(4).toString('hex');
    seen.add(id);
    const name = clean(raw.name, 120);
    if (!name) throw new Error('name_required');
    const price = Math.max(0, Math.min(100000, Math.round(Number(raw.price) || 0)));
    const item = { id, cat: catIds.has(raw.cat) ? raw.cat : cats[0].id, name, price };
    const w = clean(raw.weight, 40);
    if (w) item.weight = w;
    const d = clean(raw.desc, 500);
    if (d) item.desc = d;
    const p2 = Math.round(Number(raw.price2) || 0);
    if (p2 > 0) item.price2 = Math.min(100000, p2);
    const old = prev.get(id);
    if (old && old.img && /^[a-zA-Z0-9_-]+$/.test(old.img)) item.img = old.img;
    if (old && old.badge) item.badge = clean(old.badge, 24);
    if (raw.hidden === true) item.hidden = true;
    out.push(item);
  }
  if (!out.length) throw new Error('empty');
  return out;
}

function saveMenu(items) {
  const cur = loadMenu();
  if (!cur) throw new Error('no_menu');
  const next = { cats: cur.cats, items, updatedAt: new Date().toISOString() };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  try { fs.copyFileSync(MENU_FILE, MENU_BACKUP); } catch (e) {}
  const tmp = MENU_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, MENU_FILE);
  return next;
}

/* JSON-LD: берём статический блок из index.html и подменяем hasMenu свежим меню */
function applyMenuLd(html, menu) {
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!m) return html;
  try {
    const ld = JSON.parse(m[1]);
    ld.hasMenu = ld.hasMenu || { '@type': 'Menu', name: 'Меню кафе «Сказка Востока»', url: 'https://skazka-vostoka.bar/#menu', inLanguage: 'ru' };
    ld.hasMenu.hasMenuSection = menu.cats.map(c => ({
      '@type': 'MenuSection',
      name: c.label,
      hasMenuItem: menu.items.filter(i => i.cat === c.id && !i.hidden).map(i => ({
        '@type': 'MenuItem',
        name: i.name,
        offers: { '@type': 'Offer', price: String(i.price), priceCurrency: 'RUB' }
      }))
    }));
    return html.replace(m[0], () => '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>');
  } catch (e) { return html; }
}

/* index.html отдаём с внедрённым меню: окно __MENU_DATA__ + свежий JSON-LD */
function serveIndex(res, file) {
  let html;
  try { html = fs.readFileSync(file, 'utf8'); } catch (e) { return send(res, 500, 'index read error'); }
  const menu = loadMenu();
  if (menu) {
    html = html.replace('<script src="assets/js/app.js', () => '<script src="/api/menu.js"></script>\n<script src="assets/js/app.js');
    html = applyMenuLd(html, menu);
  }
  const buf = Buffer.from(html, 'utf8');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Length': buf.length });
  res.end(buf);
}

/* ------------------------------ обработчики ----------------------------- */

async function adminLogin(req, res) {
  const ip = clientIp(req);
  if (tooManyAttempts(ip)) return send(res, 429, { ok: false, error: 'too_many' });
  let body;
  try { body = await readBody(req, 4 * 1024); } catch (e) { return send(res, 400, { ok: false }); }
  if (!ADMIN_PW_HASH) return send(res, 503, { ok: false, error: 'not_configured' });
  const pw = String(body.password == null ? '' : body.password);
  if (!pw || !verifyPassword(pw)) {
    noteFail(ip);
    await new Promise(r => setTimeout(r, 350));
    return send(res, 401, { ok: false, error: 'bad_password' });
  }
  loginFails.delete(ip);
  return send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(makeToken(), SESSION_TTL_MIN * 60) });
}

async function adminSaveMenu(req, res) {
  if (!isAdmin(req)) return send(res, 401, { ok: false, error: 'auth' });
  let body;
  try { body = await readBody(req, 512 * 1024); } catch (e) { return send(res, 400, { ok: false, error: e.message }); }
  const cur = loadMenu();
  if (!cur) return send(res, 500, { ok: false, error: 'no_menu' });
  let items;
  try { items = sanitizeItems(body.items, cur.cats, cur.items); }
  catch (e) { return send(res, 400, { ok: false, error: e.message }); }
  try { const next = saveMenu(items); return send(res, 200, { ok: true, updatedAt: next.updatedAt, count: next.items.length }); }
  catch (e) { console.error('[menu save]', e.message); return send(res, 500, { ok: false, error: 'write_failed' }); }
}

async function adminChangePassword(req, res) {
  if (!isAdmin(req)) return send(res, 401, { ok: false });
  let body;
  try { body = await readBody(req, 4 * 1024); } catch (e) { return send(res, 400, { ok: false }); }
  const cur = String(body.current == null ? '' : body.current);
  const next = String(body.next == null ? '' : body.next);
  if (!verifyPassword(cur)) return send(res, 403, { ok: false, error: 'bad_current' });
  if (next.length < PW_MIN) return send(res, 400, { ok: false, error: 'too_short', min: PW_MIN });
  if (next.length > 128) return send(res, 400, { ok: false, error: 'too_long' });
  savePassword(next);
  return send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(makeToken(), SESSION_TTL_MIN * 60) });
}

/* ------------------------------- сервер -------------------------------- */

const server = http.createServer((req, res) => {
  const url = req.url || '/';

  const path0 = url.split('?')[0];

  /* заказы и бронь теперь только по телефону: старые POST-эндпоинты выключены,
     пока в окружении явно не включён флаг ENABLE_LEGACY_ORDER_API=1 */
  if (req.method === 'POST' && (url === '/api/order' || url === '/api/booking')) {
    if (process.env.ENABLE_LEGACY_ORDER_API !== '1') return send(res, 410, { ok: false, error: 'gone' });
    return url === '/api/order' ? handleOrder(req, res) : handleBooking(req, res);
  }

  /* меню для главной: отдаётся отдельным скриптом, чтобы в HTML не было inline-JS
     (нужно для строгого CSP script-src 'self') */
  if (req.method === 'GET' && path0 === '/api/menu.js') {
    const m = loadMenu();
    const payload = 'window.__MENU_DATA__=' + (m ? JSON.stringify(publicMenu(m)).replace(/</g, '\\u003c') : 'null') + ';';
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(payload)
    });
    return res.end(payload);
  }

  /* ---- публичное меню ---- */
  if (req.method === 'GET' && path0 === '/api/menu') {
    const m = loadMenu();
    if (!m) return send(res, 404, { ok: false, error: 'no_menu' });
    return send(res, 200, Object.assign({ ok: true }, publicMenu(m), { updatedAt: m.updatedAt || null }));
  }

  /* ---- админка (пароль ≥ 10 символов) ---- */
  if (path0 === '/api/admin/login' && req.method === 'POST') return adminLogin(req, res);
  if (path0 === '/api/admin/logout' && req.method === 'POST') {
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader('', 0) });
  }
  if (path0 === '/api/admin/session' && req.method === 'GET') {
    return send(res, 200, { ok: true, authed: isAdmin(req), configured: Boolean(ADMIN_PW_HASH) });
  }
  if (path0 === '/api/admin/menu' && req.method === 'GET') {
    if (!isAdmin(req)) return send(res, 401, { ok: false, error: 'auth' });
    const m = loadMenu();
    if (!m) return send(res, 500, { ok: false, error: 'no_menu' });
    return send(res, 200, { ok: true, cats: m.cats, items: m.items, updatedAt: m.updatedAt || null });
  }
  if (path0 === '/api/admin/menu' && req.method === 'PUT') return adminSaveMenu(req, res);
  if (path0 === '/api/admin/password' && req.method === 'POST') return adminChangePassword(req, res);

  /* подробности о каналах (MAX/VK/SMS/TG) наружу не отдаём — только «жив ли сервер» */
  if (req.method === 'GET' && url === '/api/health') return send(res, 200, { ok: true });

  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, url);
  send(res, 405, 'Method not allowed');
});

/* анти-слоулорис и защита от «зависших» соединений */
server.headersTimeout = 30 * 1000;
server.requestTimeout = 60 * 1000;
server.keepAliveTimeout = 65 * 1000;

server.listen(PORT, HOST, () => {
  console.log(`Сказка Востока: http://localhost:${PORT}`);
  console.log(`MAX: ${MAX_TOKEN ? 'токен задан' : 'токен НЕ задан'} · получатель: ${MAX_CHAT_ID ? 'chat ' + MAX_CHAT_ID : (MAX_USER_ID ? 'user ' + MAX_USER_ID : 'не задан')}`);
  const list = channels().map(([n]) => n);
  console.log('Каналы уведомлений: ' + (list.length ? list.join(', ') : 'нет — заказы только в data/orders.jsonl'));
});
