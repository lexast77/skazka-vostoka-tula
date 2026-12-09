/* Зимнее оформление: падающий снег (canvas) + еловые шары на нитях.
   Снег включается сам с ноября по февраль; шары — вместе с ним.
   Уважаем prefers-reduced-motion и не жжём батарею, когда вкладка скрыта. */
(function () {
  'use strict';

  var month = new Date().getMonth();               /* 0..11 */
  var seasonal = month >= 10 || month <= 1;        /* ноябрь — февраль */
  var forced = document.documentElement.dataset.snow === 'always';
  var off = document.documentElement.dataset.snow === 'off';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (off || (!seasonal && !forced) || reduce) return;

  /* ------------------------------- шары ------------------------------- */
  /* Шары вешаем только в свободные промежутки шапки: считаем реальные
     прямоугольники ссылок и кнопок, чтобы не перекрывать логотип и меню. */
  function ornaments() {
    var host = document.getElementById('ornaments');
    if (!host) return;

    var palette = [
      ['#A6182F', '#7E0F22'],   /* гранат */
      ['#14503F', '#0B3027'],   /* изумруд */
      ['#C29B43', '#8E6C25'],   /* золото */
      ['#EFE3C8', '#C9B48B']    /* крем */
    ];
    var svgNS = 'http://www.w3.org/2000/svg';

    function occupied() {
      var header = document.querySelector('.header');
      if (!header) return [];
      var rects = [];
      header.querySelectorAll('a, button').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4 && r.top < 140) rects.push([r.left - 14, r.right + 14, el.textContent.trim().slice(0, 12)]);
      });
      return rects;
    }

    function gaps(width, busy) {
      busy = busy.slice().sort(function (a, b) { return a[0] - b[0]; });
      var out = [], x = 0;
      busy.forEach(function (b) {
        if (b[0] > x) out.push([x, b[0]]);
        x = Math.max(x, b[1]);
      });
      if (x < width) out.push([x, width]);
      return out.filter(function (g) { return g[1] - g[0] > 46; });
    }

    function build() {
      host.innerHTML = '';
      var width = window.innerWidth;
      var busy = occupied();
      var list = gaps(width, busy);
      var max = width < 720 ? 2 : 6;
      var placed = 0;

      list.forEach(function (g) {
        var span = g[1] - g[0];
        var count = span > 320 ? 3 : (span > 150 ? 2 : 1);
        count = Math.min(count, max - placed);
        for (var k = 0; k < count; k++) {
          var size = 26 + Math.round(Math.random() * 18);
          var thread = 26 + Math.round(Math.random() * 46);
          var center = g[0] + span * (count === 1 ? 0.5 : (k + 0.5) / count);
          var pair = palette[(placed + k) % palette.length];

          var wrap = document.createElement('div');
          wrap.className = 'ornament';
          wrap.style.left = Math.round(center - size / 2) + 'px';
          wrap.style.setProperty('--d', (5.5 + Math.random() * 3.5).toFixed(2) + 's');
          wrap.style.setProperty('--dl', (-Math.random() * 6).toFixed(2) + 's');

          var svg = document.createElementNS(svgNS, 'svg');
          svg.setAttribute('width', size);
          svg.setAttribute('height', thread + size + 8);
          svg.setAttribute('viewBox', '0 0 ' + size + ' ' + (thread + size + 8));
          svg.setAttribute('aria-hidden', 'true');

          var gid = 'og' + placed + '_' + k;
          svg.innerHTML =
            '<defs><radialGradient id="' + gid + '" cx="35%" cy="28%" r="78%">' +
              '<stop offset="0%" stop-color="#ffffff" stop-opacity=".8"/>' +
              '<stop offset="26%" stop-color="' + pair[0] + '"/>' +
              '<stop offset="100%" stop-color="' + pair[1] + '"/>' +
            '</radialGradient></defs>' +
            '<line x1="' + size / 2 + '" y1="0" x2="' + size / 2 + '" y2="' + (thread + 4) + '" stroke="#C9B48B" stroke-width="1"/>' +
            '<rect x="' + (size / 2 - 3) + '" y="' + (thread + 2) + '" width="6" height="5" rx="1.5" fill="#C29B43"/>' +
            '<circle cx="' + size / 2 + '" cy="' + (thread + size / 2 + 4) + '" r="' + (size / 2 - 1) + '" fill="url(#' + gid + ')"/>' +
            '<ellipse cx="' + (size / 2 - size * 0.16) + '" cy="' + (thread + size * 0.36) + '" rx="' + (size * 0.16) + '" ry="' + (size * 0.1) + '" fill="#fff" opacity=".45"/>';

          wrap.appendChild(svg);
          host.appendChild(wrap);
          placed++;
          if (placed >= max) break;
        }
      });
    }

    build();
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(build, 250); }, { passive: true });

    /* при прокрутке шапка становится плотной — убираем шары, чтобы не мешали */
    var onScroll = function () { host.classList.toggle('is-hidden', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------- снег ------------------------------- */
  function snow() {
    var canvas = document.getElementById('snow');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0;
    var flakes = [];
    var running = true;
    var last = 0;

    function resize() {
      w = document.documentElement.clientWidth || window.innerWidth;
      h = document.documentElement.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var target = Math.max(18, Math.min(90, Math.round(w / 22)));
      flakes.length = 0;
      for (var i = 0; i < target; i++) flakes.push(make(true));
    }

    function make(anywhere) {
      var r = 1.1 + Math.random() * 2.6;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: r,
        vy: 14 + r * 9 + Math.random() * 16,        /* px/сек */
        sway: 6 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.7,
        a: 0.35 + Math.random() * 0.55
      };
    }

    function frame(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
      last = ts;
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.phase += dt * f.speed;
        f.y += f.vy * dt;
        var x = f.x + Math.sin(f.phase) * f.sway;
        if (f.y - f.r > h) { flakes[i] = make(false); continue; }

        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.shadowColor = 'rgba(96,74,42,' + (0.4 * f.a).toFixed(2) + ')';
        ctx.shadowBlur = 3.5;
        ctx.fillStyle = 'rgba(255,255,255,' + f.a.toFixed(2) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(140,112,66,' + (0.22 * f.a).toFixed(2) + ')';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', function () {
      clearTimeout(canvas._t);
      canvas._t = setTimeout(resize, 180);
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
      if (running) { last = performance.now(); requestAnimationFrame(frame); }
    });

    last = performance.now();
    requestAnimationFrame(frame);
  }

  function init() { ornaments(); snow(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
