/* Зимнее оформление: падающие снежинки (canvas, без библиотек).
   Включается с ноября по февраль, уважает prefers-reduced-motion,
   останавливается, когда вкладка скрыта. */
(function () {
  'use strict';

  var month = new Date().getMonth();
  var seasonal = month >= 10 || month <= 1;
  var forced = document.documentElement.dataset.snow === 'always';
  var off = document.documentElement.dataset.snow === 'off';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (off || (!seasonal && !forced) || reduce) return;

  var canvas = document.getElementById('snow');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0;
  var flakes = [];
  var running = true;
  var last = 0;

  /* ---- спрайты снежинок: рисуем 4 варианта один раз ---- */
  var SPRITE = 96;
  var sprites = [];

  function makeSprite(arms, branch, thick, opacity) {
    var c = document.createElement('canvas');
    c.width = c.height = SPRITE;
    var g = c.getContext('2d');
    var R = SPRITE / 2 - 5;

    g.translate(SPRITE / 2, SPRITE / 2);
    g.lineCap = 'round';
    g.lineJoin = 'round';

    var outline = 'rgba(138,110,70,.30)';
    var white = 'rgba(255,255,255,' + opacity + ')';

    /* прорисовка: сначала тёплый контур, затем белая игла —
       так снежинка читается и на кремовом фоне, и на фото */
    function arm(x1, y1, x2, y2) {
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
      g.strokeStyle = outline; g.lineWidth = thick * 1.9; g.stroke();
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
      g.strokeStyle = white; g.lineWidth = thick; g.stroke();
    }

    for (var i = 0; i < arms; i++) {
      g.save();
      g.rotate((Math.PI * 2 / arms) * i);
      arm(0, 0, 0, -R);
      if (branch) {
        [0.5, 0.76].forEach(function (t, k) {
          var len = R * (k === 0 ? 0.32 : 0.21);
          var y = -R * t;
          arm(0, y, len, y - len * 0.72);
          arm(0, y, -len, y - len * 0.72);
        });
      }
      g.restore();
    }

    g.beginPath(); g.arc(0, 0, SPRITE * 0.045, 0, Math.PI * 2);
    g.fillStyle = white; g.fill();
    g.lineWidth = thick * 1.2; g.strokeStyle = outline; g.stroke();

    return c;
  }

  sprites.push(makeSprite(6, true, SPRITE * 0.055, 0.96));
  sprites.push(makeSprite(6, false, SPRITE * 0.05, 0.9));
  sprites.push(makeSprite(8, true, SPRITE * 0.045, 0.86));
  sprites.push(makeSprite(6, true, SPRITE * 0.075, 1));

  function resize() {
    w = document.documentElement.clientWidth || window.innerWidth;
    h = document.documentElement.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var target = Math.max(10, Math.min(40, Math.round(w / 38)));
    flakes.length = 0;
    for (var i = 0; i < target; i++) flakes.push(make(true));
  }

  function make(anywhere) {
    var r = 5 + Math.random() * 7;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -20,
      r: r,
      vy: 12 + r * 6 + Math.random() * 14,
      sway: 5 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.6,
      spin: Math.random() * Math.PI * 2,
      spinV: (Math.random() - 0.5) * 0.9,
      sprite: sprites[(Math.random() * sprites.length) | 0],
      alpha: 0.55 + Math.random() * 0.4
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
      f.spin += f.spinV * dt;

      if (f.y - f.r * 2 > h) { flakes[i] = make(false); continue; }

      var x = f.x + Math.sin(f.phase) * f.sway;
      var size = f.r * 2;

      ctx.globalAlpha = f.alpha;
      ctx.save();
      ctx.translate(x, f.y);
      ctx.rotate(f.spin);
      ctx.drawImage(f.sprite, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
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
})();
