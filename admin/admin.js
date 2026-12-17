(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var state = { cats: [], items: [] };
  var active = localStorage.getItem('sv_admin_cat') || null;
  var dirty = false;
  var savedLabel = '';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function api(path, opts) {
    return fetch(path, Object.assign({ headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' }, opts || {}))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || ('http_' + r.status)); e.status = r.status; e.code = j.error; throw e; }
          return j;
        });
      });
  }

  /* ------------------------------ вход/выход ---------------------------- */
  function showLogin() {
    $('#appView').hidden = true;
    $('#loginView').hidden = false;
    var p = $('#pw'); if (p) { p.value = ''; p.focus(); }
  }
  function showApp() {
    $('#loginView').hidden = true;
    $('#appView').hidden = false;
  }

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = $('#pw').value;
    var err = $('#loginErr'); err.hidden = true;
    if (!pw) { err.textContent = 'Введите пароль'; err.hidden = false; return; }
    $('#loginBtn').disabled = true;
    api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: pw }) })
      .then(function () { $('#pw').value = ''; showApp(); return loadMenu(); })
      .catch(function (e) {
        var msg = 'Неверный пароль';
        if (e.status === 429) msg = 'Слишком много попыток. Попробуйте через 15 минут.';
        else if (e.code === 'not_configured') msg = 'Пароль ещё не задан на сервере.';
        err.textContent = msg; err.hidden = false;
      })
      .then(function () { $('#loginBtn').disabled = false; });
  });

  $('#logoutBtn').addEventListener('click', function () {
    if (dirty && !confirm('Есть несохранённые изменения. Выйти без сохранения?')) return;
    api('/api/admin/logout', { method: 'POST', body: '{}' }).catch(function () {}).then(function () {
      dirty = false; showLogin();
    });
  });

  /* ------------------------------ загрузка ------------------------------ */
  function loadMenu() {
    return api('/api/admin/menu').then(function (j) {
      state.cats = j.cats || [];
      state.items = j.items || [];
      if (!active || !state.cats.some(function (c) { return c.id === active; })) active = state.cats.length ? state.cats[0].id : null;
      dirty = false;
      savedLabel = j.updatedAt ? formatWhen(j.updatedAt) : '';
      renderAll();
      setStatus(savedLabel ? ('Сохранено: ' + savedLabel) : '');
    });
  }

  function formatWhen(iso) {
    try {
      var d = new Date(iso);
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }

  /* ------------------------------ статус -------------------------------- */
  function setStatus(text, kind) {
    var el = $('#status');
    el.textContent = text || '';
    el.className = 'status' + (kind ? ' status--' + kind : '');
    $('#saveBtn').disabled = !dirty;
  }
  function markDirty() {
    dirty = true;
    setStatus('● Есть несохранённые изменения', 'dirty');
  }

  /* ------------------------------ отрисовка ------------------------------ */
  function renderTabs() {
    var wrap = $('#cats');
    wrap.innerHTML = state.cats.map(function (c) {
      var n = state.items.filter(function (i) { return i.cat === c.id; }).length;
      return '<button type="button" class="cat' + (c.id === active ? ' is-active' : '') + '" data-cat="' + esc(c.id) + '">'
        + esc(c.label) + '<small>' + n + '</small></button>';
    }).join('');
  }

  function catLabel(id) {
    var c = state.cats.filter(function (c) { return c.id === id; })[0];
    return c ? c.label : id;
  }

  function itemHTML(it, i) {
    return '<article class="item' + (it.hidden ? ' is-off' : '') + '" data-i="' + i + '">'
      + '<div class="item__top">'
      +   '<input class="in in--name" data-f="name" value="' + esc(it.name) + '" placeholder="Название блюда" aria-label="Название">'
      + '</div>'
      + '<div class="item__row">'
      +   '<label class="fld fld--price"><span>Цена, ₽</span><input class="in" data-f="price" type="number" inputmode="numeric" min="0" step="1" value="' + (it.price == null ? 0 : it.price) + '"></label>'
      +   '<label class="fld fld--w"><span>Вес / выход</span><input class="in" data-f="weight" value="' + esc(it.weight || '') + '" placeholder="напр. 200 гр"></label>'
      +   '<label class="sw"><input type="checkbox" data-f="on"' + (it.hidden ? '' : ' checked') + '><span>В продаже</span></label>'
      + '</div>'
      + '<div class="item__foot">'
      +   '<details class="more"><summary>Описание' + (it.price2 ? ' · есть вторая цена' : '') + '</summary>'
      +     '<textarea class="in" data-f="desc" rows="2" placeholder="Состав, краткое описание…">' + esc(it.desc || '') + '</textarea>'
      +     '<label class="fld"><span>Цена второй порции, ₽ (если есть)</span><input class="in" data-f="price2" type="number" inputmode="numeric" min="0" step="1" value="' + (it.price2 || '') + '"></label>'
      +   '</details>'
      +   '<div class="item__tools">'
      +     '<button type="button" class="tbtn" data-act="up" title="Выше" aria-label="Поднять выше">↑</button>'
      +     '<button type="button" class="tbtn" data-act="down" title="Ниже" aria-label="Опустить ниже">↓</button>'
      +     '<button type="button" class="tbtn tbtn--del" data-act="del" title="Удалить" aria-label="Удалить">✕</button>'
      +   '</div>'
      + '</div>'
      + '</article>';
  }

  function renderList() {
    var wrap = $('#list');
    var rows = state.items.map(function (it, i) { return { it: it, i: i }; })
      .filter(function (x) { return x.it.cat === active; });
    wrap.innerHTML = rows.map(function (x) { return itemHTML(x.it, x.i); }).join('')
      + '<button type="button" class="add" id="addItem">＋ Добавить блюдо в «' + esc(catLabel(active)) + '»</button>';
  }

  function renderAll() { renderTabs(); renderList(); }

  /* ------------------------------ события списка ------------------------- */
  $('#cats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    active = b.getAttribute('data-cat');
    localStorage.setItem('sv_admin_cat', active);
    renderTabs(); renderList();
  });

  $('#list').addEventListener('input', function (e) {
    var inp = e.target.closest('[data-f]');
    if (!inp) return;
    var art = inp.closest('.item');
    var it = state.items[+art.getAttribute('data-i')];
    if (!it) return;
    var f = inp.getAttribute('data-f');
    if (f === 'price' || f === 'price2') {
      var num = Math.max(0, Math.round(Number(inp.value) || 0));
      if (f === 'price') { it.price = num; }
      else if (inp.value === '' || num === 0) { delete it.price2; }
      else { it.price2 = num; }
    } else if (f === 'on') {
      if (inp.checked) { delete it.hidden; } else { it.hidden = true; }
      art.classList.toggle('is-off', !!it.hidden);
    } else if (f === 'name') {
      it.name = inp.value;
    } else if (f === 'weight') {
      if (inp.value.trim()) it.weight = inp.value; else delete it.weight;
    } else if (f === 'desc') {
      if (inp.value.trim()) it.desc = inp.value; else delete it.desc;
    }
    markDirty();
  });

  $('#list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (b) {
      var art = b.closest('.item');
      var i = +art.getAttribute('data-i');
      var act = b.getAttribute('data-act');
      if (act === 'del') {
        var nm = (state.items[i].name || 'без названия');
        if (!confirm('Удалить «' + nm + '» из меню? Это действие нельзя отменить.')) return;
        state.items.splice(i, 1);
        markDirty(); renderTabs(); renderList();
      } else {
        moveItem(i, act === 'up' ? -1 : 1);
      }
      return;
    }
    if (e.target.id === 'addItem') addItem();
  });

  function moveItem(i, dir) {
    var cat = state.items[i].cat;
    var j = i + dir;
    while (j >= 0 && j < state.items.length && state.items[j].cat !== cat) j += dir;
    if (j < 0 || j >= state.items.length) return;
    var t = state.items[i]; state.items[i] = state.items[j]; state.items[j] = t;
    markDirty(); renderList();
  }

  function addItem() {
    var it = { id: 'new-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), cat: active, name: '', price: 0 };
    var last = -1;
    state.items.forEach(function (x, k) { if (x.cat === active) last = k; });
    if (last < 0) state.items.push(it); else state.items.splice(last + 1, 0, it);
    markDirty(); renderTabs(); renderList();
    var idx = state.items.indexOf(it);
    var el = document.querySelector('.item[data-i="' + idx + '"] .in--name');
    if (el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  /* ------------------------------ сохранение ---------------------------- */
  function save() {
    if (!dirty) return;
    var bad = null;
    state.items.forEach(function (it) { if (!String(it.name || '').trim()) bad = it; });
    if (bad) { alert('У одной из позиций пустое название. Заполните его или удалите позицию (✕).'); return; }

    var items = state.items.map(function (it) {
      var o = { id: it.id, cat: it.cat, name: String(it.name || '').trim(), price: Number(it.price) || 0 };
      if (it.price2) o.price2 = Number(it.price2) || 0;
      if (it.weight && String(it.weight).trim()) o.weight = String(it.weight).trim();
      if (it.desc && String(it.desc).trim()) o.desc = String(it.desc).trim();
      if (it.hidden) o.hidden = true;
      return o;
    });

    $('#saveBtn').disabled = true;
    setStatus('Сохраняем…');
    api('/api/admin/menu', { method: 'PUT', body: JSON.stringify({ items: items }) })
      .then(function (r) {
        dirty = false;
        savedLabel = formatWhen(r.updatedAt || new Date().toISOString());
        return loadMenu(); // синхронизирует id и картинки с сервером
      })
      .then(function () { setStatus('Сохранено: ' + savedLabel, 'saved'); })
      .catch(function (e) {
        if (e.code === 'name_required') alert('Пустое название у одной из позиций.');
        setStatus('Не удалось сохранить — попробуйте ещё раз', 'err');
        $('#saveBtn').disabled = !dirty;
      });
  }

  $('#saveBtn').addEventListener('click', save);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  });
  window.addEventListener('beforeunload', function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ------------------------------ смена пароля --------------------------- */
  $('#pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var cur = $('#pwCur').value, nw = $('#pwNew').value, nw2 = $('#pwNew2').value;
    var msg = $('#pwMsg');
    msg.textContent = '';
    if (nw.length < 10) { msg.textContent = 'Пароль должен быть не короче 10 символов.'; return; }
    if (nw !== nw2) { msg.textContent = 'Новый пароль и повтор не совпадают.'; return; }
    api('/api/admin/password', { method: 'POST', body: JSON.stringify({ current: cur, next: nw }) })
      .then(function () {
        msg.textContent = 'Пароль изменён. Он действует сразу; запомните его.';
        $('#pwCur').value = $('#pwNew').value = $('#pwNew2').value = '';
      })
      .catch(function (err) {
        if (err.code === 'bad_current') msg.textContent = 'Текущий пароль неверный.';
        else if (err.code === 'too_short') msg.textContent = 'Пароль должен быть не короче 10 символов.';
        else msg.textContent = 'Не удалось изменить пароль.';
      });
  });

  /* ------------------------------ старт --------------------------------- */
  api('/api/admin/session')
    .then(function (j) {
      if (j && j.authed) { showApp(); return loadMenu(); }
      showLogin();
    })
    .catch(function () { showLogin(); });
})();
