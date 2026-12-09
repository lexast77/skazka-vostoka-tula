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

  /* ------------------- ёлочная гирлянда и шары ------------------------ */
  /* Гирлянда из еловых лап с золотыми звёздочками и стеклянными шарами —
     по мотивам оформления lanset.ru, нарисована своим SVG в палитре бренда. */
  function ornaments() {
    var host = document.getElementById('ornaments');
    if (!host) return;

    var seed = 20261209;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    function rr(a, b) { return a + rnd() * (b - a); }
    function ri(a, b) { return Math.round(rr(a, b)); }

    var GREENS = ['#0F3A2C', '#14503F', '#1B6249', '#0C2E24', '#226E52'];

    function starPath(r) {
      var p = [], inner = r * 0.42;
      for (var i = 0; i < 10; i++) {
        var rad = (Math.PI / 5) * i - Math.PI / 2;
        var rad2 = i % 2 ? inner : r;
        p.push((Math.cos(rad) * rad2).toFixed(2) + ',' + (Math.sin(rad) * rad2).toFixed(2));
      }
      return 'M' + p.join('L') + 'Z';
    }

    /* еловая лапа: изогнутая ветка с иголками по обе стороны */
    function sprig(x0, y0, len, angle, sag, scale) {
      var out = [], steps = 22;
      var a = angle * Math.PI / 180;
      var dx = Math.cos(a), dy = Math.sin(a);
      var pts = [];
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        pts.push([x0 + dx * len * t, y0 + dy * len * t + Math.sin(t * Math.PI * 0.9) * sag]);
      }
      /* осевая линия */
      var spine = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var k = 1; k < pts.length; k++) spine += ' L' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1);
      out.push('<path d="' + spine + '" stroke="#0B2A21" stroke-width="' + (1.6 * scale).toFixed(1) + '" fill="none" stroke-linecap="round"/>');

      /* иголки */
      for (var j = 1; j < pts.length - 1; j++) {
        var t2 = j / (pts.length - 1);
        var base = 1 - Math.pow(t2, 1.5);              /* к концу короче */
        var nl = (16 + 10 * Math.sin(Math.PI * t2)) * base * scale * rr(0.8, 1.15);
        if (nl < 4) continue;
        var px = pts[j][0], py = pts[j][1];
        for (var side = -1; side <= 1; side += 2) {
          var na = a + side * (0.95 + rr(-0.12, 0.12)) - side * 0.12;  /* отклонение от оси */
          var ex = px + Math.cos(na) * nl, ey = py + Math.sin(na) * nl;
          out.push('<path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + ' Q' +
            ((px + ex) / 2 + rr(-1.5, 1.5)).toFixed(1) + ' ' + ((py + ey) / 2).toFixed(1) + ' ' +
            ex.toFixed(1) + ' ' + ey.toFixed(1) + '" stroke="' + GREENS[ri(0, GREENS.length - 1)] +
            '" stroke-width="' + rr(1.5, 2.6).toFixed(1) + '" stroke-linecap="round" fill="none"/>');
        }
        /* мелкие иголки ближе к оси для плотности */
        if (j % 2 === 0) {
          var na2 = a + (j % 4 === 0 ? 1 : -1) * 0.35;
          var ex2 = px + Math.cos(na2) * nl * 0.55, ey2 = py + Math.sin(na2) * nl * 0.55;
          out.push('<path d="M' + px.toFixed(1) + ' ' + py.toFixed(1) + ' L' + ex2.toFixed(1) + ' ' + ey2.toFixed(1) +
            '" stroke="' + GREENS[ri(0, GREENS.length - 1)] + '" stroke-width="' + rr(1.2, 1.8).toFixed(1) +
            '" stroke-linecap="round"/>');
        }
      }
      return out.join('');
    }

    function star(x, yTop, drop, size) {
      var cy = yTop + drop;
      return '<line x1="' + x + '" y1="' + yTop + '" x2="' + x + '" y2="' + cy.toFixed(1) + '" stroke="#D8BC7E" stroke-width="1"/>' +
        '<path transform="translate(' + x + ',' + cy.toFixed(1) + ')" d="' + starPath(size) +
        '" fill="#E9CE8F" stroke="#C29B43" stroke-width=".8"/>';
    }

    function ball(x, yTop, size, c1, c2, id) {
      var cx = x, thread = 10, cy = yTop + thread + size / 2, r = size / 2 - 0.5;
      return '<defs><radialGradient id="' + id + '" cx="34%" cy="30%" r="76%">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity=".9"/>' +
          '<stop offset="22%" stop-color="' + c1 + '"/>' +
          '<stop offset="100%" stop-color="' + c2 + '"/></radialGradient></defs>' +
        '<line x1="' + cx + '" y1="' + yTop + '" x2="' + cx + '" y2="' + (yTop + 7) + '" stroke="#D8BC7E" stroke-width="1"/>' +
        '<path d="M' + (cx - 7) + ' ' + (yTop + 10) + ' q-6 -5 -1 -8 q5 -2 7 4" fill="#D9AF4E" stroke="#B9922F" stroke-width=".6"/>' +
        '<path d="M' + (cx + 7) + ' ' + (yTop + 10) + ' q6 -5 1 -8 q-5 -2 -7 4" fill="#D9AF4E" stroke="#B9922F" stroke-width=".6"/>' +
        '<circle cx="' + cx + '" cy="' + (yTop + 7.5) + '" r="2.1" fill="#C29B43"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + id + ')"/>' +
        '<path d="M' + (cx - r * 0.9) + ' ' + (cy - r * 0.5) + ' q' + (r * 0.3).toFixed(1) + ' -3.2 ' + (r * 0.45).toFixed(1) +
          ' 0 q' + (r * 0.15).toFixed(1) + ' 3 ' + (r * 0.45).toFixed(1) + ' 0" stroke="#E4C583" stroke-width="1.5" fill="none" opacity=".95"/>' +
        '<path d="M' + (cx - r * 0.9) + ' ' + (cy + r * 0.52) + ' q' + (r * 0.3).toFixed(1) + ' 3.2 ' + (r * 0.45).toFixed(1) +
          ' 0 q' + (r * 0.15).toFixed(1) + ' -3 ' + (r * 0.45).toFixed(1) + ' 0" stroke="#E4C583" stroke-width="1.5" fill="none" opacity=".95"/>' +
        '<ellipse cx="' + (cx - size * 0.17) + '" cy="' + (cy - size * 0.2) + '" rx="' + (size * 0.15) + '" ry="' + (size * 0.1) + '" fill="#fff" opacity=".5"/>';
    }

    function build() {
      host.innerHTML = '';
      var width = document.documentElement.clientWidth || window.innerWidth;
      if (width < 1160) return;

      var header = document.querySelector('.header');
      var hh = header ? Math.round(header.getBoundingClientRect().height) : 91;

      /* если до первого блока героя мало места — уменьшаем гирлянду, а если
         совсем тесно, не показываем вовсе */
      var first = document.querySelector('.hero .eyebrow, .hero__eyebrow, .eyebrow, .hero h1');
      var limit = first ? Math.round(first.getBoundingClientRect().top) - 10 : hh + 96;
      var scale = Math.min(1, (limit - hh) / 75);
      if (scale < 0.72) return;

      var band = document.createElement('div');
      band.className = 'garland';
      band.style.top = hh + 'px';
      if (scale < 1) band.style.transform = 'scale(' + scale.toFixed(2) + ')';
      host.appendChild(band);
    }

    build();
    var t2;
    window.addEventListener('resize', function () { clearTimeout(t2); t2 = setTimeout(build, 250); }, { passive: true });

    var onScroll = function () { host.classList.toggle('is-hidden', window.scrollY > 24); };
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

      var target = Math.max(16, Math.min(70, Math.round(w / 26)));
      flakes.length = 0;
      for (var i = 0; i < target; i++) flakes.push(make(true));
    }

    function make(anywhere) {
      var r = 2.2 + Math.random() * 5.2;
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
