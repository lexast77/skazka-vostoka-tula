/* =========================================================================
   Сказка Востока — интерактив: меню, корзина, бронь, галерея
   Данные меню в одном месте — сюда же добавится модуль заказа/оплаты.
   ========================================================================= */

const PHONE = '+79056216277';

/* ---------------- мессенджер MAX ----------------
   Пока сайт на тестовом адресе, все заказы идут на тестовый номер.
   После переезда на платный хостинг и смены домена — поменять местами:
   MAX_PHONE = MAX_PHONE_CAFE. */
const MAX_PHONE_CAFE = '+7 905 621-62-77';   // номер кафе (включить после переезда)
const MAX_PHONE_TEST = '+7 920 792-05-04';   // тестовый номер (сейчас активен)
const MAX_PHONE = MAX_PHONE_TEST;
const PHONE_PRETTY = '+7 905 621-62-77';

/* ------------------------------ МЕНЮ ---------------------------------- */
const CATS = [
  { id: 'az',        label: 'Азербайджанская кухня' },
  { id: 'mangal',    label: 'Мангал' },
  { id: 'zak',       label: 'Закуски и салаты' },
  { id: 'sup',       label: 'Супы' },
  { id: 'breakfast', label: 'Завтрак' },
  { id: 'garnir',    label: 'Гарниры' },
  { id: 'chai',      label: 'Чай и напитки' },
  { id: 'sweet',     label: 'Десерты' }
];

const MENU = [
  { id:"cezar-s-kuricey", cat:"zak", name:"Цезарь с курицей", weight:"200 гр", price:500, img:"cezar-s-kuricey" },
  { id:"cezar-s-krevetkami", cat:"zak", name:"Цезарь с креветками", weight:"200 гр", price:650, desc:"Салат «Айсберг», креветки, белый хлеб, пармезан, чеснок, оливковое масло, лимонный сок", img:"cezar-s-krevetkami" },
  { id:"salat-vepaly", cat:"zak", name:"Салат вепалы", weight:"200 гр", price:500, desc:"Филе куриное, чернослив, огурцы, яйцо куриное, майонез, орех греческий", img:"salat-vepaly" },
  { id:"salat-stolichnyy", cat:"zak", name:"Салат столичный", weight:"200 гр", price:450, desc:"Филе куриное, яйцо, картошка, майонез, морковь, огурцы свежие, зеленый горошек", img:"salat-stolichnyy" },
  { id:"salat-yazykovyy", cat:"zak", name:"Салат языковый", weight:"200 гр", price:600, desc:"Яйцо, язык говяжий, зеленое яблоко, огурцы свежие, помидор черри, майонез", img:"salat-yazykovyy" },
  { id:"salat-choban", cat:"zak", name:"Салат чобан", weight:"100 / 200 гр", price:200, price2:400, desc:"Помидор, огурцы, лук красный, кинза, базилик, соль", img:"salat-choban" },
  { id:"salat-solya", cat:"zak", name:"Салат солья", weight:"200 гр", price:600, desc:"3 вида копченостей, чеснок, помидор, сыр Пармезан, сухарики «Кириешки»", img:"salat-solya" },
  { id:"salat-gruziya", cat:"zak", name:"Салат грузия", weight:"200 гр", price:600, desc:"Отварная говядина, фасоль красная, кинза, лук красный, орех греческий, огурцы свежие, перец болгарский, масло оливковое", img:"salat-gruziya" },
  { id:"mangal-salat", cat:"zak", name:"Мангал салат", weight:"300 гр", price:500, desc:"Баклажаны, перец чили, сладкий перец, помидоры, зел. лук, кинза", img:"mangal-salat" },
  { id:"assorti-iz-zeleni", cat:"zak", name:"Ассорти из зелени", weight:"150 гр", price:350, img:"zelen", desc:"Кинза, укроп, базилик, петрушка, тархун, лук зеленый" },
  { id:"myasnoe-assorti", cat:"zak", name:"Мясное ассорти", weight:"300 гр", price:800, desc:"Говядина, свиная шея, копченая колбаса, карбонад свиной", img:"myasnoe-assorti" },
  { id:"assorti-syrnoe", cat:"zak", name:"Ассорти сырное", weight:"200 гр", price:800, img:"syrnoe_assorti", desc:"Сыр Мааздам, Гауда, Чечел, сыр зеленый" },
  { id:"assorti-po-kavkazski", cat:"zak", name:"Ассорти по-кавказски", weight:"300 гр", price:600, desc:"Помидор, огурцы, перец острый, зелень, брынза", img:"assorti-po-kavkazski" },
  { id:"rybnoe-assorti", cat:"zak", name:"Рыбное ассорти", weight:"тарелка", price:1000, desc:"Семга, масляная рыба", img:"rybnoe-assorti" },
  { id:"assorti-iz-soleniy", cat:"zak", name:"Ассорти из солений", weight:"250 гр", price:300, img:"solenya", desc:"Огурцы соленые, помидоры соленые, соленый перец, чеснок, капуста, черемша" },
  { id:"yazyk-govyadina", cat:"zak", name:"Язык говядина", weight:"1 порция", price:400, img:"yazyk-govyadina" },
  { id:"seledka-po-russki", cat:"zak", name:"Селедка по-русски", weight:"200 гр", price:350, desc:"Селедка, картошка, укроп, масло подсолнечное", img:"seledka-po-russki" },
  { id:"ovoschnaya-narezka", cat:"zak", name:"Овощная нарезка", weight:"200 гр", price:350, img:"ovoshi_bakinskie", desc:"Помидор, огурцы, перец болгарский" },
  { id:"masliny-i-olivki", cat:"zak", name:"Маслины и оливки", weight:"150 гр", price:300, img:"masliny-i-olivki" },
  { id:"syr-brynza", cat:"zak", name:"Сыр брынза", weight:"100 гр", price:300, img:"syr-brynza" },
  { id:"narezka-limonnaya", cat:"zak", name:"Нарезка лимонная", weight:"150 гр", price:200, img:"narezka-limonnaya" },
  { id:"shor-po-azerbaydzhanski", cat:"zak", name:"Шор по-азербайджански", weight:"150 гр", price:300, desc:"Сузма, укроп, мята, соль", img:"shor-po-azerbaydzhanski" },
  { id:"baklazhannyy-rulet", cat:"zak", name:"Баклажанный рулет", weight:"200 гр", price:500, img:"baklazhany", desc:"Баклажан, орех греческий, кинза, майонез" },
  { id:"sup-piti", cat:"sup", name:"Суп пити", weight:"300 гр", price:700, img:"piti", desc:"Мясо баранины, алча сушеная, картошка, нут, лук, курдюк, соль" },
  { id:"bozbash-s-baraninoy", cat:"sup", name:"Бозбаш с бараниной", weight:"300 гр", price:600, desc:"Баранина, картошка, лук репчатый, томатная паста, нут, зелень по вкусу", img:"bozbash-s-baraninoy" },
  { id:"bozbash-s-govyadinoy", cat:"sup", name:"Бозбаш с говядиной", weight:"300 гр", price:600, desc:"Мясо говядины, картошка, лук репчатый, томатная паста, нут, зелень по вкусу", img:"bozbash-s-govyadinoy" },
  { id:"bozbash-kurinyy", cat:"sup", name:"Бозбаш куриный", weight:"300 гр", price:450, desc:"Мясо курицы, картошка, лук репчатый, томатная паста, нут, зелень по вкусу", img:"bozbash-kurinyy" },
  { id:"pelmeni-domashnie", cat:"sup", name:"Пельмени домашние", weight:"300 гр", price:450, img:"dyushbara", desc:"Фарш говяжий, тесто, соль, перец, бульон куриный или говяжий, сметана, зелень" },
  { id:"kyufta-bozbash", cat:"sup", name:"Кюфта-бозбаш", weight:"300 гр", price:550, img:"kyufta", desc:"Нежный фарш из говядины, лук, мята, нут, картошка, алча сухая, соль, перец по вкусу" },
  { id:"borsch", cat:"sup", name:"Борщ", weight:"300 гр", price:500, img:"borshch" },
  { id:"bozbash-polovinka", cat:"sup", name:"Бозбаш половинка", price:400, img:"bozbash-polovinka" },
  { id:"hashlama-baranina-tushenaya", cat:"az", name:"Хашлама баранина тушеная", weight:"400 гр", price:650, img:"buglama" },
  { id:"dolma-po-azerbaydzhanski", cat:"az", name:"Долма по-азербайджански", weight:"250 гр", price:700, img:"dolma", desc:"Нежный фарш из говядины и баранины, мята, рис круглый, лист винограда" },
  { id:"zharkoe-iz-baraniny", cat:"az", name:"Жаркое из баранины", weight:"300 гр", price:800, img:"zharkoe", desc:"Мясо барана, картошка, лук, перец болгарский, помидор, зелень" },
  { id:"zharkoe-iz-govyadiny", cat:"az", name:"Жаркое из говядины", weight:"300 гр", price:800, desc:"Сочная мякоть говядины, лук, перец болгарский, грибы, картошка, зелень, соль, перец черный, помидор", img:"zharkoe-iz-govyadiny" },
  { id:"zharkoe-iz-svininy", cat:"az", name:"Жаркое из свинины", weight:"300 гр", price:600, desc:"Свинина, картошка, лук, соль, перец болгарский, зелень", img:"zharkoe-iz-svininy" },
  { id:"zharkoe-iz-kuricy", cat:"az", name:"Жаркое из курицы", weight:"300 гр", price:600, desc:"Филе куриное, картошка, лук, соль, перец болгарский, зелень", img:"zharkoe-iz-kuricy" },
  { id:"golubcy", cat:"az", name:"Голубцы", weight:"3 шт", price:600, desc:"Фарш говяжий, зелень, рис, капуста, лук, перец черный молотый, соус томатный", img:"golubcy" },
  { id:"cyplenok-tabaka", cat:"az", name:"Цыпленок табака", weight:"1 шт", price:700, desc:"Молодой цыпленок, подается с картошкой по-деревенски", img:"cyplenok-tabaka" },
  { id:"tava-kebab", cat:"az", name:"Тава кебаб", weight:"350 гр", price:600, img:"tava-kebab" },
  { id:"hinkali-po-gruzinski", cat:"az", name:"Хинкали по-грузински", weight:"350 гр", price:600, img:"hinkali" },
  { id:"kurica-zharenaya-po-derevenski", cat:"az", name:"Курица жареная по-деревенски", weight:"350 гр", price:650, img:"kurica-zharenaya-po-derevenski" },
  { id:"plov-po-azerbaydzhanski", cat:"az", name:"Плов по-азербайджански", weight:"300 гр", price:600, img:"plov_az" },
  { id:"soyutma-iz-govyadiny-s-kartoshkoy", cat:"az", name:"Соютма из говядины с картошкой", weight:"300 гр", price:600, img:"soyutma-iz-govyadiny-s-kartoshkoy" },
  { id:"govurma-iz-govyadiny", cat:"az", name:"Говурма из говядины", weight:"300 гр", price:700, img:"govurma-iz-govyadiny" },
  { id:"yaichnica-glazunya", cat:"breakfast", name:"Яичница глазунья", price:300, img:"yaichnica-glazunya" },
  { id:"yaichnica-s-pomidorami", cat:"breakfast", name:"Яичница с помидорами", price:500, img:"yaichnica-s-pomidorami" },
  { id:"hinkali-po-azerbaydzhanski", cat:"az", name:"Хинкали по-азербайджански", price:600, img:"hinkali-po-azerbaydzhanski" },
  { id:"zharenaya-kartoshka-na-skovorode-na-sliv", cat:"garnir", name:"Жареная картошка на сковороде на сливочном масле", weight:"150 гр", price:300, img:"zharenaya-kartoshka-na-skovorode-na-slivochnom-masle" },
  { id:"kartoshka-fri", cat:"garnir", name:"Картошка фри", weight:"150 гр", price:200, img:"kartoshka-fri" },
  { id:"kartofel-pyure", cat:"garnir", name:"Картофель пюре", weight:"150 гр", price:200, img:"kartofel-pyure" },
  { id:"suluguni-zharenyy", cat:"zak", name:"Сулугуни жареный", weight:"150 гр", price:400, img:"suluguni-zharenyy" },
  { id:"kutab-s-myasom", cat:"zak", name:"Кутаб с мясом", weight:"1 шт", price:350, img:"kutab_myaso" },
  { id:"kutab-s-zelenyu", cat:"zak", name:"Кутаб с зеленью", weight:"1 шт", price:300, img:"kutab_zelen" },
  { id:"kutab-s-syrom", cat:"zak", name:"Кутаб с сыром", weight:"1 шт", price:300, img:"kutab-s-syrom" },
  { id:"hachapuri-imeretinskiy", cat:"zak", name:"Хачапури имеретинский", weight:"350 гр", price:650, img:"hachapuri" },
  { id:"hachapuri-po-adzharski", cat:"zak", name:"Хачапури по-аджарски", weight:"350 гр", price:650, img:"hachapuri-po-adzharski" },
  { id:"okroshka-na-ayrane", cat:"zak", name:"Окрошка на айране", price:100, img:"okroshka-na-ayrane" },
  { id:"maconi", cat:"zak", name:"Мацони", price:100, img:"maconi" },
  { id:"maconi-s-chesnokom", cat:"zak", name:"Мацони с чесноком", price:100, img:"maconi-s-chesnokom" },
  { id:"dovga", cat:"zak", name:"Довга", price:150, img:"dovga" },
  { id:"sous-1000-ostrovov", cat:"zak", name:"Соус 1000 островов", price:100, img:"sous-1000-ostrovov" },
  { id:"sous-syrnyy", cat:"zak", name:"Соус сырный", price:100, img:"sous-syrnyy" },
  { id:"sous-belyy-chesnochnyy", cat:"zak", name:"Соус белый чесночный", price:100, img:"sous-belyy-chesnochnyy" },
  { id:"nar-sharab", cat:"zak", name:"Нар шараб", price:100, img:"nar-sharab" },
  { id:"ketchup", cat:"zak", name:"Кетчуп", price:100, img:"ketchup" },
  { id:"fruktovaya-tarelka", cat:"sweet", name:"Фруктовая тарелка", weight:"1 шт", price:1000, desc:"Апельсин, яблоко, киви, виноград, груша, банан", img:"fruktovaya-tarelka" },
  { id:"arbuz", cat:"sweet", name:"Арбуз", weight:"тарелка", price:350, img:"arbuz" },
  { id:"dynya", cat:"sweet", name:"Дыня", weight:"тарелка", price:350, img:"dynya" },
  { id:"morozhenoe-plombir", cat:"sweet", name:"Мороженое пломбир", weight:"150 гр", price:400, img:"morozhenoe-plombir" },
  { id:"morozhenoe-fruktovoe", cat:"sweet", name:"Мороженое фруктовое", weight:"150 гр", price:400, img:"morozhenoe-fruktovoe" },
  { id:"pahlava-azerbaydzhanskaya", cat:"sweet", name:"Пахлава азербайджанская", weight:"1 шт", price:300, img:"sladosti" },
  { id:"shtrudel-yablochnyy", cat:"sweet", name:"Штрудель яблочный", weight:"1 шт", price:450, img:"shtrudel-yablochnyy" },
  { id:"varene-assorti", cat:"sweet", name:"Варенье ассорти", weight:"150 гр", price:350, img:"varene" },
  { id:"mors-klyukvennyy", cat:"chai", name:"Морс клюквенный", weight:"1 л", price:300, img:"mors-klyukvennyy" },
  { id:"sok-v-assortimente", cat:"chai", name:"Сок в ассортименте", weight:"1 л", price:350, img:"sok-v-assortimente" },
  { id:"sok-granatovyy", cat:"chai", name:"Сок гранатовый", weight:"1 л", price:400, img:"sok-granatovyy" },
  { id:"limonad-tarhun-dyushes", cat:"chai", name:"Лимонад тархун, дюшес", weight:"500 мл", price:200, img:"limonad-tarhun-dyushes" },
  { id:"mineralka-sirab", cat:"chai", name:"Минералка сираб", weight:"500 мл", price:200, img:"mineralnaya-sirab" },
  { id:"bonakva-s-gazombez-gaza", cat:"chai", name:"Бонаква с газом/без газа", weight:"500 мл", price:150, img:"bonakva" },
  { id:"fanta-kola", cat:"chai", name:"Фанта, кола", weight:"500 мл", price:200, img:"fanta-kola" },
  { id:"sok-fresh-granat", cat:"chai", name:"Сок фреш гранат", weight:"1 стакан", price:350, img:"sok-fresh-granat" },
  { id:"sok-fresh-apelsin", cat:"chai", name:"Сок фреш апельсин", weight:"1 стакан", price:350, img:"sok-fresh-apelsin" },
  { id:"chay-s-myatoy", cat:"chai", name:"Чай с мятой", weight:"1 л", price:250, img:"chay-s-myatoi" },
  { id:"chay-s-chabrecom", cat:"chai", name:"Чай с чабрецом", weight:"1 л", price:250, img:"chay-s-chabrecom" },
  { id:"chay-zelenyy", cat:"chai", name:"Чай зеленый", weight:"1 л", price:250, img:"chay-zelenyy" },
  { id:"chay", cat:"chai", name:"Чай", weight:"2 л", price:400, img:"chay" },
  { id:"kofe-espresso", cat:"chai", name:"Кофе эспрессо", price:100, img:"kofe-espresso" },
  { id:"sheyka-svinaya", cat:"mangal", name:"Шейка свиная", weight:"200 гр", price:550, img:"sheyka-svinaya" },
  { id:"lyulya-svinina", cat:"mangal", name:"Люля свинина", weight:"200 гр", price:500, img:"lyulya_telyatina" },
  { id:"svinina-karbonad", cat:"mangal", name:"Свинина карбонад", weight:"200 гр", price:500, img:"svinina-karbonad" },
  { id:"kurica", cat:"mangal", name:"Курица", weight:"200 гр", price:450, img:"shashlyk_kurica" },
  { id:"perepelka", cat:"mangal", name:"Перепелка", weight:"2 шт", price:700, img:"perepelka" },
  { id:"shashlyk-basturma", cat:"mangal", name:"Шашлык бастурма", weight:"200 гр", price:1000, img:"shashlyk_telyatina", desc:"Вырезка из говядины" },
  { id:"shashlyk-ot-shefa", cat:"mangal", name:"Шашлык от шефа", weight:"1 кг", price:3000, img:"assorti_hanski", desc:"Баранина, корейка, карбонат, курица, шейка, люля" },
  { id:"yabloko-baranina", cat:"mangal", name:"Яблоко баранина", weight:"200 гр", price:800, img:"shashlyk_baranina" },
  { id:"lyulya-baranina", cat:"mangal", name:"Люля баранина", weight:"200 гр", price:600, img:"lyulya_baranina" },
  { id:"baranini-rebra-semechki", cat:"mangal", name:"Бараньи ребра семечки", weight:"1 шампур", price:500, img:"barani-rebra-semechki" },
  { id:"koreyka-iz-baraniny", cat:"mangal", name:"Корейка из баранины", weight:"200 гр", price:900, img:"shashlyk_korejka" },
  { id:"pechen-obychnaya", cat:"mangal", name:"Печень обычная", weight:"200 гр", price:500, img:"pechen-obychnaya" },
  { id:"pechen-s-kurdyukom", cat:"mangal", name:"Печень с курдюком", weight:"200 гр", price:550, img:"pechen-s-kurdyukom" },
  { id:"serdce", cat:"mangal", name:"Сердце", weight:"200 гр", price:500, img:"serdce" },
  { id:"serdce-s-kurdyukom", cat:"mangal", name:"Сердце с курдюком", weight:"200 гр", price:550, img:"serdce-s-kurdyukom" },
  { id:"barani-pochki", cat:"mangal", name:"Бараньи почки", weight:"200 гр", price:500, img:"barani-pochki" },
  { id:"kartofelnye-lyulya", cat:"mangal", name:"Картофельные люля", weight:"200 гр", price:200, img:"kartofelnye-lyulya" },
  { id:"kartoshka-kulyama", cat:"mangal", name:"Картошка куляма", weight:"200 гр", price:200, img:"kartoshka-kulyama" },
  { id:"kartoshka-s-kurdyukom", cat:"mangal", name:"Картошка с курдюком", weight:"300 гр", price:400, img:"kartofel_kurdyuk" },
  { id:"semga", cat:"mangal", name:"Семга", weight:"200 гр", price:1100, img:"shashlyk_semga" },
  { id:"krevetki", cat:"mangal", name:"Креветки", weight:"10 шт", price:750, img:"krevetki" },
  { id:"pomidory", cat:"mangal", name:"Помидоры", weight:"1 шт", price:150, img:"pomidory" },
  { id:"baklazhany", cat:"mangal", name:"Баклажаны", weight:"1 шт", price:150, img:"baklazhany" },
  { id:"perec-struchkovyy", cat:"mangal", name:"Перец стручковый", weight:"1 шт", price:100, img:"perec-struchkovyy" },
  { id:"perec-bolgarskiy", cat:"mangal", name:"Перец болгарский", weight:"1 шт", price:150, img:"perec-bolgarskiy" },
  { id:"griby-shampinony", cat:"mangal", name:"Грибы шампиньоны", weight:"200 гр", price:250, img:"griby" },
  { id:"assorti-iz-ovoschey-na-mangale", cat:"mangal", name:"Ассорти из овощей на мангале", weight:"300 гр", price:400, img:"ovoshi_vertel" },
  { id:"sadzh-iz-baraniny", cat:"az", name:"Садж из баранины", weight:"4 персоны", price:3000, img:"sadzh_baranina", desc:"Баранина, картошка, лук, грибы, баклажан, помидор, соль, лаваш тонкий, перец болгарский" },
  { id:"sadzh-iz-govyadiny", cat:"az", name:"Садж из говядины", weight:"4 персоны", price:3000, img:"sadzh_telyatina", desc:"Говядина, картошка, лук, помидор, перец острый, грибы, перец болгарский, баклажан, лаваш тонкий" },
  { id:"sadzh-iz-svininy", cat:"az", name:"Садж из свинины", weight:"4 персоны", price:2500, desc:"Свинина, картошка, лук, помидор, грибы, перец болгарский, баклажан, лаваш тонкий", img:"sadzh-iz-svininy" },
  { id:"sadzh-iz-kuricy", cat:"az", name:"Садж из курицы", weight:"4 персоны", price:2500, desc:"Курица, картошка, лук, помидор, грибы, перец острый, перец болгарский, баклажан, лаваш тонкий", img:"sadzh-iz-kuricy" }
];

/* --------------------------- УТИЛИТЫ -------------------------------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => n.toLocaleString('ru-RU').replace(/\u00A0/g, ' ') + ' ₽';
const priceText = i => i.price2 ? `${i.price} / ${i.price2} ₽` : money(i.price);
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

function cardHTML(i) {
  return `
    <article class="card">
      <div class="card__img">
        <img src="assets/img/menu/${i.img}.webp" alt="${i.name}" loading="lazy" width="720" height="960">
        ${i.badge ? `<span class="card__badge">${i.badge}</span>` : ''}
        <button class="card__add" data-add="${i.id}" aria-label="Добавить «${i.name}» в заказ">
          <svg class="ic"><use href="#i-plus"/></svg>
        </button>
      </div>
      <h3 class="card__name">${i.name}</h3>
      <p class="card__desc">${i.desc || ''}</p>
      <div class="card__foot">
        <span class="card__price">${priceText(i)}</span>
        ${i.weight ? `<span class="card__weight">${i.weight}</span>` : ''}
      </div>
    </article>`;
}

function rowHTML(i) {
  return `
    <div class="m-row">
      <div class="m-row__main">
        <div class="m-row__name">${i.name}${i.desc ? `<span class="m-row__desc">${i.desc}</span>` : ''}</div>
      </div>
      <div class="m-row__meta">
        ${i.weight ? `<span class="m-row__weight">${i.weight}</span>` : ''}
        <b class="m-row__price">${priceText(i)}</b>
        <button class="m-row__add" data-add="${i.id}" aria-label="Добавить «${i.name}» в заказ">
          <svg class="ic"><use href="#i-plus"/></svg>
        </button>
      </div>
    </div>`;
}

function renderDishes() {
  const wrap = $('#dishes');
  const items = MENU.filter(i => i.cat === activeCat);
  let withPhoto = items.filter(i => i.img);
  let rest = items.filter(i => !i.img);

  // если фотографий в категории мало — не растягиваем одинокую карточку, показываем компактный список с миниатюрами
  if (withPhoto.length < 2) { rest = items; withPhoto = []; }

  let html = '';
  if (withPhoto.length) html += withPhoto.map(cardHTML).join('');
  if (rest.length) {
    const cap = withPhoto.length ? '<div class="menu-list__cap">Также в меню</div>' : '';
    html += `<div class="menu-list">${cap}${rest.map(rowHTML).join('')}</div>`;
  }
  wrap.innerHTML = html;
  wrap.classList.toggle('dishes--compact', !withPhoto.length);
  wrap.classList.toggle('dishes--few', withPhoto.length > 0 && withPhoto.length <= 3);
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
    const thumb = it.img
      ? `<img src="assets/img/menu/${it.img}.webp" alt="">`
      : `<span class="cart-item__ph">${it.name.trim()[0]}</span>`;
    return `<div class="cart-item">
      <div class="cart-item__img">${thumb}</div>
      <div class="cart-item__main">
        <div class="cart-item__name">${it.name}</div>
        <div class="cart-item__sub">${it.weight || ''}${it.weight ? ' · ' : ''}${priceText(it)}</div>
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
/* Заказ уходит С САЙТА: POST /api/order → сервер отправляет его боту MAX.
   Гостю не нужен мессенджер. Если сервер недоступен (например, статический
   хостинг без Node), показываем запасной вариант — телефон и копию заказа. */
async function apiPost(path, data) {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || json.ok === false) throw new Error(json.error || ('http_' + r.status));
  return json;
}

/* MAX не умеет открывать чат по номеру, как wa.me: используем экран «Отправить в MAX»
   и дублируем текст в буфер обмена, чтобы гость просто вставил его в чат. */
function maxLink(text) {
  return `https://max.ru/:share?text=${encodeURIComponent(text)}`;
}
function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(() => {});
  const ta = document.createElement('textarea');
  ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  ta.remove();
  return Promise.resolve();
}
function sendToMax(text, note) {
  copyText(text);
  window.open(maxLink(text), '_blank');
  toast(note || 'Текст скопирован — вставьте его в чат MAX');
}

$('#orderForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const phone = f.phone.value.trim();
  if (!name || phone.replace(/\D/g, '').length < 6) {
    toast('Укажите имя и телефон');
    (!name ? f.name : f.phone).focus();
    return;
  }

  const items = Object.entries(cart).map(([id, q]) => {
    const it = byId(id);
    return { name: it.name, qty: q, sum: it.price * q };
  });
  const payload = {
    items,
    total: cartSum(),
    name,
    phone,
    time: f.pickupTime.value,
    comment: f.note.value.trim(),
    page: location.href
  };

  const btn = f.querySelector('button[type="submit"]');
  const btnText = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

  try {
    const res = await apiPost('/api/order', payload);
    cart = {};
    const text = [
      'Заказ с сайта «Сказка Востока»',
      ...items.map(i => `• ${i.name} × ${i.qty} — ${i.sum} ₽`),
      `Итого: ${payload.total} ₽`,
      `Имя: ${name}`, `Телефон: ${phone}`,
      `Самовывоз: Льва Толстого, 82${payload.time ? ', в ' + payload.time : ''}`
    ].join('\n');
    copyText(text);
    saveCart();
    f.reset();
    closeDrawer();
    toast(res.delivered
      ? 'Заказ отправлен в кафе — мы свяжемся по телефону'
      : 'Заказ сохранён, но связь с кафе не настроена — позвоните ' + PHONE_PRETTY);
  } catch (err) {
    toast('Не удалось отправить — позвоните ' + PHONE_PRETTY);
    setTimeout(() => { window.location.href = 'tel:+79056216277'; }, 1200);
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = btnText; }
  }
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

$('#bookingForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const phone = f.phone.value.trim();
  if (!name || phone.replace(/\D/g, '').length < 6) {
    toast('Укажите имя и телефон');
    (!name ? f.name : f.phone).focus();
    return;
  }

  const payload = {
    name, phone,
    date: f.date.value,
    time: f.time.value,
    guests: f.guests.value,
    occasion: f.occ.value,
    seat: f.seat.value,
    comment: f.note.value.trim(),
    page: location.href
  };

  const btn = f.querySelector('button[type="submit"]');
  const btnText = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

  try {
    const res = await apiPost('/api/booking', payload);
    if (res.delivered) {
      modal.classList.add('is-sent');
    } else {
      toast('Заявка сохранена, но связь с кафе не настроена — позвоните ' + PHONE_PRETTY);
    }
  } catch (err) {
    toast('Не удалось отправить — позвоните ' + PHONE_PRETTY);
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = btnText; }
  }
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
