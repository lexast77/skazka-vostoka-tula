/* =========================================================================
   Сказка Востока — интерактив: меню, корзина, бронь, галерея
   Данные меню в одном месте — сюда же добавится модуль заказа/оплаты.
   ========================================================================= */

const PHONE = '+79056216277';
const PHONE_PRETTY = '+7 905 621-62-77';

/* ------------------------------ МЕНЮ ---------------------------------- */
const CATS = [
  { id: 'az',    label: 'Азербайджанская кухня' },
  { id: 'mangal',label: 'Мангал' },
  { id: 'sup',   label: 'Супы' },
  { id: 'zak',   label: 'Закуски и салаты' },
  { id: 'chai',  label: 'Чай и сладости' }
];

const MENU = [
  /* ---- Азербайджанская кухня ---- */
  { id:'dolma', cat:'az', name:'Долма из виноградных листьев', weight:'250 г', price:460,
    desc:'Баранина, рис и травы в молодых виноградных листьях. Подаём со сметаной.' },
  { id:'kutab_myaso', cat:'az', name:'Кутаб с мясом', weight:'100 г', price:150,
    desc:'Тонкое тесто на садже, внутри — баранина с луком и гранатом.' },
  { id:'kutab_zelen', cat:'az', name:'Кутаб с зеленью и сыром', weight:'100 г', price:150,
    desc:'Зелень, сыр и капля масла. Съедается быстрее, чем успевают принести.' },
  { id:'plov_az', cat:'az', name:'Плов по-азербайджански', weight:'75/300 г', price:400,
    desc:'Рис, баранина, жёлтая морковь и целая головка чеснока.' },
  { id:'piti', cat:'az', name:'Пити', weight:'75/300 г', price:640, badge:'в горшочке',
    desc:'Баранина с нутом в глиняном горшке. Сначала бульон, потом мясо.' },
  { id:'hinkali', cat:'az', name:'Хинкали', weight:'400 г', price:460,
    desc:'Сочные, с бульоном внутри. Есть аккуратно — или как получится.' },
  { id:'syuzma', cat:'az', name:'Сюзьма-хингал', weight:'150/300 г', price:670,
    desc:'Тесто, сюзьма и жареный лук. Просто, сытно, по-домашнему.' },
  { id:'zharkoe', cat:'az', name:'Жаркое по-азербайджански', weight:'240 г', price:670,
    desc:'Мясо и овощи, томлённые в казане до мягкости.' },
  { id:'buglama', cat:'az', name:'Буглама из говядины', weight:'100/350 г', price:640,
    desc:'Мясо с луком и зеленью на пару — вкус без спешки.' },

{ id:'sadzh_telyatina', cat:'az', name:'Садж-кебаб из телятины', weight:'340/300 г', price:1850, badge:'на 2–3 персоны',
    desc:'Телятина, овощи и картофель на раскалённом садже. Ставим на стол целиком.' },
  { id:'sadzh_baranina', cat:'az', name:'Садж-кебаб из баранины', weight:'340/300 г', price:1430, badge:'на 2–3 персоны',
    desc:'Баранина с баклажанами и перцем — дым, сок и лепёшка рядом.' },
  { id:'sadzh_kurica', cat:'az', name:'Садж-кебаб из курицы', weight:'340/300 г', price:990,
    desc:'Курица, овощи и специи на садже — лёгкий вариант большого блюда.' },

  /* ---- Мангал ---- */
  { id:'shashlyk_baranina', cat:'mangal', name:'Шашлык из баранины', weight:'150 г', price:540,
    desc:'Мякоть молодого барашка, соль, зира и угли. Больше ничего не нужно.' },
  { id:'shashlyk_korejka', cat:'mangal', name:'Шашлык из бараньей корейки', weight:'180 г', price:610,
    desc:'Сочная корейка на кости, с луком и барбарисом.' },
  { id:'shashlyk_telyatina', cat:'mangal', name:'Шашлык из телятины', weight:'150 г', price:740,
    desc:'Маринад на кефире и луке делает своё дело: мясо тает.' },
  { id:'shashlyk_kurica', cat:'mangal', name:'Шашлык из курицы', weight:'200 г', price:340,
    desc:'Куриное бедро в пряном маринаде, с дымком.' },
  { id:'lyulya_baranina', cat:'mangal', name:'Люля-кебаб из баранины', weight:'180 г', price:530,
    desc:'Рубленая баранина с луком, вручную, на шампуре.' },
  { id:'lyulya_telyatina', cat:'mangal', name:'Люля-кебаб из телятины', weight:'180 г', price:660,
    desc:'Нежнее баранины, с зеленью и лепёшкой.' },
  { id:'shashlyk_semga', cat:'mangal', name:'Шашлык из семги', weight:'200 г', price:1180,
    desc:'Лосось на углях, с лимоном и свежей зеленью.' },
  { id:'ovoshi_vertel', cat:'mangal', name:'Овощи на вертеле', weight:'200 г', price:330,
    desc:'Баклажан, перец и помидор, обожжённые на огне.' },
  { id:'assorti_hanski', cat:'mangal', name:'Ассорти шашлыков «по-Хански»', weight:'1000 г', price:3160, badge:'на компанию',
    desc:'Всё лучшее с мангала на одной доске — на большую компанию.' },
  { id:'kartofel_kurdyuk', cat:'mangal', name:'Картофель с курдюком', weight:'150 г', price:250,
    desc:'Запечён в углях вместе с курдюком — золотистый и ароматный.' },
  { id:'griby', cat:'mangal', name:'Грибы с курдюком', weight:'120 г', price:260,
    desc:'Шампиньоны, запечённые с курдюком на огне.' },

  /* ---- Супы ---- */
  { id:'kyufta', cat:'sup', name:'Кюфта-бозбаш', weight:'150/250 г', price:560,
    desc:'Большая тефтелина с рисом внутри, бульон с шафраном.' },
  { id:'dyushbara', cat:'sup', name:'Дюшбара', weight:'250 г', price:290,
    desc:'Мелкие пельмешки в крепком бульоне — согревают лучше всего.' },
  { id:'dovga', cat:'sup', name:'Довга', weight:'250 г', price:290,
    desc:'Кисломолочный суп с рисом и зеленью — летний и освежающий.' },
  { id:'harcho', cat:'sup', name:'Харчо', weight:'300 г', price:300,
    desc:'Острый суп с говядиной, рисом и грецким орехом.' },

  /* ---- Закуски ---- */
  { id:'dachnyj_buket', cat:'zak', name:'Азербайджанский дачный букет', weight:'600 г', price:810,
    desc:'Овощи, зелень и редис — как на даче под Баку.' },
  { id:'ovoshi_bakinskie', cat:'zak', name:'Овощи бакинские', weight:'250 г', price:380,
    desc:'Свежие овощи с зеленью и луком.' },
  { id:'baklazhany', cat:'zak', name:'Баклажаны с фетой и орехами', weight:'120 г', price:340,
    desc:'Рулетики из баклажана с сыром и грецким орехом.' },
  { id:'syrnoe_assorti', cat:'zak', name:'Кавказское сырное ассорти', weight:'200/40 г', price:580,
    desc:'Сулугуни, брынза, чанах — с зеленью и лавашом.' },
  { id:'solenya', cat:'zak', name:'Азербайджанские соленья', weight:'350 г', price:450,
    desc:'Своя закрутка от шеф-повара: помидоры, огурцы, капуста.' },
  { id:'hachapuri', cat:'zak', name:'Хачапури по-мегрельски', weight:'500 г', price:440,
    desc:'Лепёшка с сыром внутри и снаружи — на двоих, если хватит сил.' },
  { id:'zelen', cat:'zak', name:'Букет зелени', weight:'80 г', price:230,
    desc:'Кинза, петрушка, тархун, базилик — к шашлыку и салатам.' },

  /* ---- Чай и сладости ---- */
  { id:'chaj_nabor', cat:'chai', name:'Чайный набор на 4 персоны', weight:'', price:750, badge:'по-бакински',
    desc:'Армуды, чай с чабрецом и варенье из белой черешни.' },
  { id:'varene', cat:'chai', name:'Варенье ассорти', weight:'100 г', price:200,
    desc:'Белая черешня, грецкий орех, айва, кизил — к чаю.' },
  { id:'sladosti', cat:'chai', name:'Азербайджанские сладости', weight:'60 г', price:170,
    desc:'Пахлава, шекербура и мутаки — по кусочку к каждому чаю.' }
];

/* --------------------------- УТИЛИТЫ -------------------------------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => n.toLocaleString('ru-RU').replace(/\u00A0/g, ' ') + ' ₽';
const byId = id => MENU.find(i => i.id === id);

function toast(text) {
  const t = $('#toast');
  $('#toastText').textContent = text;
  t.classList.add('is-visible');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('is-visible'), 2600);
}

/* ------------------------------ МЕНЮ UI ----------------------------- */
let activeCat = 'az';

function renderTabs() {
  const wrap = $('#tabs');
  wrap.innerHTML = CATS.map(c =>
    `<button class="tab${c.id === activeCat ? ' is-active' : ''}" role="tab" aria-selected="${c.id === activeCat}" data-cat="${c.id}">${c.label}</button>`
  ).join('');
}

function renderDishes() {
  const wrap = $('#dishes');
  const items = MENU.filter(i => i.cat === activeCat);
  wrap.innerHTML = items.map(i => `
    <article class="card">
      <div class="card__img">
        <img src="assets/img/menu/${i.id}.webp" alt="${i.name}" loading="lazy" width="720" height="960">
        ${i.badge ? `<span class="card__badge">${i.badge}</span>` : ''}
        <button class="card__add" data-add="${i.id}" aria-label="Добавить «${i.name}» в заказ">
          <svg class="ic"><use href="#i-plus"/></svg>
        </button>
      </div>
      <h3 class="card__name">${i.name}</h3>
      <p class="card__desc">${i.desc}</p>
      <div class="card__foot">
        <span class="card__price">${money(i.price)}</span>
        ${i.weight ? `<span class="card__weight">${i.weight}</span>` : ''}
      </div>
    </article>`).join('');
}

$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  activeCat = b.dataset.cat;
  renderTabs(); renderDishes();
  // фокусируем первую карточку для доступности
  const first = $('#dishes .card__add');
  if (first) first.focus({ preventScroll: true });
});

/* ------------------------------ КОРЗИНА ------------------------------ */
const CART_KEY = 'sv_cart_v1';
let cart = {};
try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}') || {}; } catch (e) { cart = {}; }

const cartCount = () => Object.values(cart).reduce((s, q) => s + q, 0);
const cartSum   = () => Object.entries(cart).reduce((s, [id, q]) => s + (byId(id)?.price || 0) * q, 0);

function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  renderCart();
}

function addToCart(id, silent) {
  if (!byId(id)) return;
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  if (!silent) {
    toast(`«${byId(id).name}» — в заказе`);
    const fab = $('#cartFab');
    fab.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
  }
}

function renderCart() {
  const count = cartCount();
  const fab = $('#cartFab'), badge = $('#cartCount');
  badge.textContent = count;
  badge.hidden = count === 0;
  fab.classList.toggle('is-visible', count > 0);

  const body = $('#cartBody'), foot = $('#cartFoot');
  const entries = Object.entries(cart).filter(([id]) => byId(id));

  if (!entries.length) {
    body.innerHTML = '<p class="cart-empty">Пока пусто. Загляните в меню — садж и шашлык уже ждут.</p>';
    foot.hidden = true;
    return;
  }

  body.innerHTML = entries.map(([id, q]) => {
    const it = byId(id);
    return `<div class="cart-item">
      <div class="cart-item__img"><img src="assets/img/menu/${it.id}.webp" alt=""></div>
      <div class="cart-item__main">
        <div class="cart-item__name">${it.name}</div>
        <div class="cart-item__sub">${it.weight || ''}${it.weight ? ' · ' : ''}${money(it.price)}</div>
        <div class="cart-item__row">
          <div class="qty">
            <button data-dec="${id}" aria-label="Убрать одну порцию">−</button>
            <span>${q}</span>
            <button data-inc="${id}" aria-label="Добавить порцию">+</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <span class="cart-item__price">${money(it.price * q)}</span>
            <button class="cart-item__del" data-del="${id}">убрать</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');

  $('#cartTotal').textContent = money(cartSum());
  foot.hidden = false;
}

document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) { addToCart(add.dataset.add); return; }

  const inc = e.target.closest('[data-inc]');
  if (inc) { cart[inc.dataset.inc]++; saveCart(); return; }

  const dec = e.target.closest('[data-dec]');
  if (dec) {
    const id = dec.dataset.dec;
    cart[id] = (cart[id] || 0) - 1;
    if (cart[id] <= 0) delete cart[id];
    saveCart(); return;
  }

  const del = e.target.closest('[data-del]');
  if (del) { delete cart[del.dataset.del]; saveCart(); return; }
});

/* --------------------------- КОРЗИНА: панель ------------------------- */
const drawer = $('#drawer');
function openDrawer() {
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeDrawer() {
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
$('#cartFab').addEventListener('click', openDrawer);
$$('[data-close-drawer]').forEach(b => b.addEventListener('click', closeDrawer));

/* --------------------------- ОФОРМЛЕНИЕ ЗАКАЗА ----------------------- */
function waLink(text) {
  return `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;
}

$('#orderForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const phone = f.phone.value.trim();
  if (!name || phone.replace(/\D/g, '').length < 6) {
    toast('Укажите имя и телефон');
    (!name ? f.name : f.phone).focus();
    return;
  }
  const lines = Object.entries(cart).map(([id, q]) => `• ${byId(id).name} × ${q} — ${money(byId(id).price * q)}`);
  const time = f.pickupTime.value;
  const note = f.note.value.trim();

  const text =
    `Здравствуйте! Заказ с сайта «Сказка Востока» (самовывоз).\n\n` +
    lines.join('\n') + `\n\nИтого: ${money(cartSum())}\n\n` +
    `Имя: ${name}\nТелефон: ${phone}\n` +
    `Заберу: Льва Толстого, 82${time ? ', в ' + time : ''}` +
    (note ? `\nКомментарий: ${note}` : '');

  window.open(waLink(text), '_blank');
  toast('Заказ сформирован — отправьте его в WhatsApp');
});


/* ------------------------------ БРОНЬ ------------------------------- */
const modal = $('#booking');
function openBooking(mode = 'table') {
  modal.classList.remove('is-sent');
  const isBanquet = mode === 'banquet';
  $('#bookingEyebrow').textContent = isBanquet ? 'Банкет' : 'Бронирование';
  $('#bookingTitle').textContent = isBanquet ? 'Обсудить банкет' : 'Забронировать стол';
  $('#bookingSub').textContent = isBanquet
    ? 'Оставьте контакты — соберём меню, посчитаем смету и предложим зал.'
    : 'Оставьте имя и телефон — перезвоним, подтвердим время и подскажем по меню.';
  if (isBanquet) $('#b-occ').value = 'Банкет';
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#b-name').focus(), 120);
}
function closeBooking() {
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
$$('[data-open-booking]').forEach(b => b.addEventListener('click', () => openBooking(b.dataset.mode || 'table')));
$$('[data-close-modal]').forEach(b => b.addEventListener('click', closeBooking));

$('#bookingForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const phone = f.phone.value.trim();
  if (!name || phone.replace(/\D/g, '').length < 6) {
    toast('Укажите имя и телефон');
    (!name ? f.name : f.phone).focus();
    return;
  }
  const text =
    `Заявка с сайта «Сказка Востока»\n\n` +
    `Имя: ${name}\nТелефон: ${phone}\n` +
    (f.date.value ? `Дата: ${f.date.value.split('-').reverse().join('.')}\n` : '') +
    `Время: ${f.time.value || '—'}\nГостей: ${f.guests.value}\nПовод: ${f.occ.value}\nПосадка: ${f.seat.value}` +
    (f.note.value.trim() ? `\nПожелания: ${f.note.value.trim()}` : '');
  window.open(waLink(text), '_blank');
  modal.classList.add('is-sent');
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  closeBooking(); closeDrawer();
});

/* ------------------------------ ШАПКА ------------------------------- */
const header = $('#header');
const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const mnav = $('#mnav'), burger = $('#burger');
function toggleMnav(open) {
  mnav.classList.toggle('is-open', open);
  mnav.setAttribute('aria-hidden', String(!open));
  burger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => toggleMnav(true));
$('#mnavClose').addEventListener('click', () => toggleMnav(false));
$$('#mnav a').forEach(a => a.addEventListener('click', () => toggleMnav(false)));

/* --------------------------- ПОЯВЛЕНИЕ ------------------------------ */
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
$$('[data-reveal]').forEach(el => io.observe(el));

/* ------------------------------ СТАРТ ------------------------------- */
renderTabs();
renderDishes();
renderCart();
