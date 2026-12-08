/**
 * Настройка доставки заказов в MAX.
 *
 * Использование:
 *   node tools/max-setup.js            — показать бота и ждать сообщение от кафе
 *   node tools/max-setup.js --whoami   — только /me
 *
 * Токен берётся из .env (MAX_BOT_TOKEN) или MAX_BOT_TOKEN=... в окружении.
 * Кафе (или вы) должно НАПИСАТЬ БОТУ любое сообщение — после этого скрипт
 * покажет user_id и chat_id, которые надо вписать в .env.
 */
'use strict';
const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TOKEN = (process.env.MAX_BOT_TOKEN || '').trim();
if (!TOKEN) {
  console.error('Нет MAX_BOT_TOKEN. Создайте бота: business.max.ru → Чат-боты → ⋮ → Настройки → токен.\nВпишите токен в .env: MAX_BOT_TOKEN=...');
  process.exit(1);
}

const caPath = process.env.MAX_ROOT_CA || path.join(ROOT, 'certs', 'russian_trusted_root_ca.pem');
const CA = fs.existsSync(caPath) ? fs.readFileSync(caPath) : undefined;

function api(method, p, body) {
  return new Promise((resolve, reject) => {
    const url = new URL('https://platform-api2.max.ru' + p);
    const buf = body ? Buffer.from(JSON.stringify(body)) : null;
    const req = https.request({
      method, hostname: url.hostname, path: url.pathname + url.search,
      headers: Object.assign({ Authorization: TOKEN }, buf ? { 'Content-Type': 'application/json', 'Content-Length': buf.length } : {}),
      ca: CA, timeout: 40000
    }, res => {
      const c = [];
      res.on('data', d => c.push(d));
      res.on('end', () => {
        const text = Buffer.concat(c).toString('utf8');
        let json = {};
        try { json = JSON.parse(text); } catch (e) { json = { raw: text }; }
        resolve({ status: res.statusCode, json });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    if (buf) req.write(buf);
    req.end();
  });
}

(async () => {
  const me = await api('GET', '/me');
  console.log('Бот:', JSON.stringify(me.json));
  if (process.argv.includes('--whoami')) return;

  console.log('\nТеперь напишите боту в MAX любое сообщение (например «start») — жду 90 секунд…\n');
  let marker;
  const until = Date.now() + 90000;
  while (Date.now() < until) {
    const r = await api('GET', `/updates?timeout=20${marker ? '&marker=' + marker : ''}`);
    const list = r.json.updates || [];
    if (r.json.marker) marker = r.json.marker;
    for (const u of list) {
      const msg = u.message;
      if (msg) {
        console.log('Тип:', u.update_type, '| текст:', (msg.body && msg.body.text) || '—');
        console.log('  user_id:', msg.sender && msg.sender.user_id);
        console.log('  chat_id:', msg.recipient && msg.recipient.chat_id);
        console.log('\nВпишите в .env:\n  MAX_USER_ID=' + (msg.sender && msg.sender.user_id) + '\n  MAX_CHAT_ID=' + (msg.recipient && msg.recipient.chat_id));
        return;
      }
      if (u.update_type) console.log('Апдейт:', u.update_type, JSON.stringify(u).slice(0, 300));
    }
  }
  console.log('Сообщений не было. Напишите боту в MAX и запустите скрипт снова.');
})().catch(e => { console.error('Ошибка:', e.message); process.exit(1); });
