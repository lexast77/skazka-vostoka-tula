/**
 * Настройка уведомлений о заказах во ВКонтакте.
 *
 * 1. Создайте сообщество (vk.com/groups → Создать сообщество).
 * 2. Управление → Сообщения → включите «Сообщения сообщества».
 * 3. Управление → Работа с API → «Создать ключ» с правом «Сообщения сообщества».
 * 4. Впишите в .env:  VK_TOKEN=<ключ>   VK_GROUP_ID=<числовой id сообщества>
 * 5. Напишите сообществу любое сообщение с аккаунта, который должен получать заказы.
 * 6. Запустите:  node tools/vk-setup.js
 *
 * Скрипт покажет список диалогов сообщества и готовую строку VK_PEER_ID=...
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

const TOKEN = (process.env.VK_TOKEN || '').trim();
const GROUP = (process.env.VK_GROUP_ID || '').trim();
if (!TOKEN) {
  console.error('Нет VK_TOKEN. Управление сообществом → Работа с API → Создать ключ (право «Сообщения сообщества»).');
  process.exit(1);
}

function vk(method, params) {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams(Object.assign({ access_token: TOKEN, v: '5.199' }, params));
    const req = https.request({
      hostname: 'api.vk.ru', path: `/method/${method}?${qs}`, method: 'GET', timeout: 20000
    }, res => {
      const c = [];
      res.on('data', d => c.push(d));
      res.on('end', () => {
        try { resolve(JSON.parse(Buffer.concat(c).toString('utf8'))); }
        catch (e) { reject(new Error('bad json')); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end();
  });
}

(async () => {
  if (GROUP) {
    const g = await vk('groups.getById', { group_id: GROUP });
    if (g.error) console.log('Сообщество:', g.error.error_msg);
    else console.log('Сообщество:', JSON.stringify(g.response).slice(0, 200));
  }

  const r = await vk('messages.getConversations', Object.assign(
    { count: 20, extended: 1 }, GROUP ? { group_id: GROUP } : {}));
  if (r.error) {
    console.error('Ошибка API:', r.error.error_code, r.error.error_msg);
    console.error('Проверьте, что включены «Сообщения сообщества» и у ключа есть это право.');
    process.exit(1);
  }

  const conv = (r.response && r.response.items) || [];
  const profiles = {};
  ((r.response && r.response.profiles) || []).forEach(p => { profiles[p.id] = `${p.first_name} ${p.last_name}`; });
  if (!conv.length) {
    console.log('Диалогов нет. Напишите сообществу с нужного аккаунта и запустите скрипт снова.');
    return;
  }
  console.log('\nДиалоги сообщества:');
  for (const c of conv) {
    const peer = c.conversation.peer.id;
    console.log(`  peer_id=${peer}  ${profiles[peer] || ''}  (последнее: ${(c.last_message && c.last_message.text || '').slice(0, 40)})`);
  }
  const ids = conv.map(c => c.conversation.peer.id).join(',');
  console.log(`\nВпишите в .env:\n  VK_PEER_ID=${ids}`);
})().catch(e => { console.error('Ошибка:', e.message); process.exit(1); });
