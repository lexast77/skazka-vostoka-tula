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
  /* Гирлянда под шапкой: тонкая золотая нить по всей ширине и равномерно
     подвешенные шары. Так они читаются как украшение, а не как случайные точки. */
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

    function ball(size, thread, pair, idx) {
      var wrap = document.createElement('div');
      wrap.className = 'ornament';
      wrap.style.setProperty('--d', (5.5 + Math.random() * 3).toFixed(2) + 's');
      wrap.style.setProperty('--dl', (-Math.random() * 6).toFixed(2) + 's');

      var svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('width', size);
      svg.setAttribute('height', thread + size + 6);
      svg.setAttribute('viewBox', '0 0 ' + size + ' ' + (thread + size + 6));
      svg.setAttribute('aria-hidden', 'true');

      var gid = 'og' + idx;
      svg.innerHTML =
        '<defs><radialGradient id="' + gid + '" cx="35%" cy="28%" r="78%">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity=".8"/>' +
          '<stop offset="26%" stop-color="' + pair[0] + '"/>' +
          '<stop offset="100%" stop-color="' + pair[1] + '"/>' +
        '</radialGradient></defs>' +
        '<line x1="' + size / 2 + '" y1="0" x2="' + size / 2 + '" y2="' + (thread + 4) + '" stroke="#C9B48B" stroke-width="1"/>' +
        '<rect x="' + (size / 2 - 3) + '" y="' + (thread + 2) + '" width="6" height="4.5" rx="1.4" fill="#C29B43"/>' +
        '<circle cx="' + size / 2 + '" cy="' + (thread + size / 2 + 4) + '" r="' + (size / 2 - 1) + '" fill="url(#' + gid + ')"/>' +
        '<ellipse cx="' + (size / 2 - size * 0.16) + '" cy="' + (thread + size * 0.36) + '" rx="' + (size * 0.16) + '" ry="' + (size * 0.1) + '" fill="#fff" opacity=".45"/>';
      wrap.appendChild(svg);
      return wrap;
    }

    function build() {
      host.innerHTML = '';
      var width = window.innerWidth;
      if (width < 900) return;

      var header = document.querySelector('.header');
      var hh = header ? Math.round(header.getBoundingClientRect().height) : 90;

      var line = document.createElement('i');
      line.className = 'ornaments__thread';
      line.style.top = (hh - 1) + 'px';
      host.appendChild(line);

      /* не залезаем на первый блок героя: считаем, сколько места есть под шапкой */
      var first = document.querySelector('.hero .eyebrow, .hero__eyebrow, .eyebrow, .hero h1');
      var limit = first ? Math.round(first.getBoundingClientRect().top) - 13 : hh + 34;

      var count = Math.max(6, Math.min(12, Math.round(width / 150)));
      var step = width / count;
      for (var i = 0; i < count; i++) {
        /* держим гирлянду в пределах ~30 px под шапкой, чтобы не задевать
           контент героя на узких экранах */
        var size = 13 + Math.round(Math.random() * 7);
        var room = Math.max(0, limit - hh - size - 6);          /* сколько можно провисеть */
        var thread = Math.min(3 + Math.round(Math.random() * 9), room);
        var b = ball(size, thread, palette[i % palette.length], i);
        b.style.left = Math.round(step * (i + 0.5) - size / 2) + 'px';
        b.style.top = hh + 'px';
        host.appendChild(b);
      }
    }

    build();
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(build, 250); }, { passive: true });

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
