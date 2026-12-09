#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Генератор рождественской гирлянды (SVG) для сайта «Сказка Востока».

Рисует еловые ветки (заливные «иглы»-треугольники), стеклянные шары с блеском
и золотые звёздочки. Результат — assets/img/garland-tile.svg, дальше он
растеризуется в webp (см. make_garland.py).
"""
import math
import random

W, H = 640, 92
random.seed(20261209)

GREENS = ["#0A241C", "#0F3A2C", "#14503F", "#1B6249", "#247A59", "#2E8A66"]


def spine(x0, y0, length, angle_deg, sag, steps=26):
    a = math.radians(angle_deg)
    dx, dy = math.cos(a), math.sin(a)
    pts = []
    for i in range(steps + 1):
        t = i / steps
        pts.append((x0 + dx * length * t, y0 + dy * length * t + math.sin(t * math.pi) * sag))
    return pts


def sprig(x0, y0, length, angle_deg, sag, scale, color="#123F2F", width=1.15):
    """Тонкая графичная веточка: линия-ось и короткие иглы по обе стороны."""
    a = math.radians(angle_deg)
    pts = spine(x0, y0, length, angle_deg, sag, steps=max(8, int(length / 4)))
    out = []
    d = "M" + " L".join("%.1f %.1f" % q for q in pts)
    out.append('<path d="%s" stroke="%s" stroke-width="%.2f" fill="none" stroke-linecap="round"/>'
               % (d, color, width * scale))
    n = len(pts)
    for i in range(1, n - 1):
        t = i / (n - 1)
        taper = math.sin(math.pi * (0.12 + 0.88 * t)) ** 0.6
        px, py = pts[i]
        for side in (-1, 1):
            ln = (11 + 5 * math.sin(math.pi * t)) * taper * scale * random.uniform(0.75, 1.15)
            if ln < 3:
                continue
            na = a + side * math.radians(46 + random.uniform(-8, 8))
            tx, ty = px + math.cos(na) * ln, py + math.sin(na) * ln
            out.append('<path d="M%.1f %.1f L%.1f %.1f" stroke="%s" stroke-width="%.2f" '
                       'stroke-linecap="round" opacity=".85"/>'
                       % (px, py, tx, ty, color, max(0.55, width * 0.62) * scale))
    return "".join(out)


def star(cx, cy, r):
    pts = []
    for i in range(10):
        ang = math.pi / 5 * i - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.42
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    d = "M" + " L".join("%.2f %.2f" % p for p in pts) + " Z"
    return ('<path d="%s" fill="url(#gold)" stroke="#B98F2E" stroke-width=".7"/>'
            % d)


def ball(x, ytop, size, c1, c2, idx):
    """Стеклянный шар: кольцо, колпачок, блик, контактная тень."""
    r = size / 2.0
    cy = ytop + 8 + r
    gid = "bg%d" % idx
    return """
<g>
  <line x1="%.1f" y1="0" x2="%.1f" y2="%.1f" stroke="#CDB27A" stroke-width=".9"/>
  <circle cx="%.1f" cy="%.1f" r="2.6" fill="none" stroke="#C9A24A" stroke-width="1.1"/>
  <rect x="%.1f" y="%.1f" width="5.2" height="4.2" rx="1.2" fill="#C9A24A"/>
  <defs>
    <radialGradient id="%s" cx="32%%" cy="26%%" r="82%%">
      <stop offset="0%%" stop-color="#ffffff" stop-opacity=".92"/>
      <stop offset="13%%" stop-color="%s" stop-opacity=".96"/>
      <stop offset="52%%" stop-color="%s"/>
      <stop offset="100%%" stop-color="%s"/>
    </radialGradient>
  </defs>
  <ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#3A2A12" opacity=".16"/>
  <circle cx="%.1f" cy="%.1f" r="%.2f" fill="url(#%s)"/>
  <circle cx="%.1f" cy="%.1f" r="%.2f" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="1.1"/>
  <ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#000" opacity=".16"/>
  <ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#fff" opacity=".5" transform="rotate(-30 %.1f %.1f)"/>
</g>""" % (
        x, x, ytop + 4,
        x, ytop + 6,
        x - 2.6, ytop + 8,
        gid, c1, c1, c2,
        x, cy + r * 0.95, r * 0.9, r * 0.28,
        x, cy, r - 0.6, gid,
        x, cy, r - 0.6,
        x, cy + r * 0.5, r * 0.92, r * 0.42,
        x - r * 0.32, cy - r * 0.34, r * 0.26, r * 0.14, x, cy,
    )


def build():
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">' % (W, H, W, H)]
    out.append("""<defs>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F6E4B4"/><stop offset="55%" stop-color="#E3C078"/>
    <stop offset="100%" stop-color="#B98F2E"/>
  </linearGradient>
</defs>""")

    parts = []          # (anchor_x, svg)

    def add(x, markup):
        parts.append((x, markup))

    # золотая нить с лёгким провисом
    add(0, '<path d="M0 7 Q 160 14 320 7 T 640 7" stroke="#D9BE84" stroke-width="1.6" fill="none" opacity=".95"/>')

    # редкие тонкие веточки, свисающие с нити
    # веточки — по желанию: сейчас отключены, оставлены для варианта с хвоей
    for x, ln, ang, sag in []:
        add(x, sprig(x, 9, ln, ang, sag, 1.2, width=1.4))

    # звёздочки
    for x, drop, r in [(170, 40, 7.0), (300, 50, 6.0), (452, 38, 7.4), (566, 48, 6.2)]:
        add(x, '<line x1="%.1f" y1="7" x2="%.1f" y2="%.1f" stroke="#D9BE84" stroke-width=".9"/>' % (x, x, drop)
            + star(x, drop + r, r))

    # шары — плотный ряд
    balls = [
        (26, 10, 40, "#A6182F", "#5E0814"),
        (84, 22, 34, "#14503F", "#06201A"),
        (140, 12, 46, "#E9DCBE", "#A98F63"),
        (200, 24, 36, "#C9A24A", "#7E5E1B"),
        (256, 10, 42, "#A6182F", "#5E0814"),
        (314, 22, 34, "#14503F", "#06201A"),
        (368, 12, 44, "#E9DCBE", "#A98F63"),
        (426, 24, 36, "#C9A24A", "#7E5E1B"),
        (480, 10, 42, "#14503F", "#06201A"),
        (536, 22, 34, "#A6182F", "#5E0814"),
        (588, 12, 44, "#E9DCBE", "#A98F63"),
        (632, 24, 34, "#C9A24A", "#7E5E1B"),
    ]
    for i, (x, y, sz, c1, c2) in enumerate(balls):
        add(x, ball(x, y, sz, c1, c2, i))

    # бесшовность: элементы у краёв дублируем со сдвигом на ширину плитки
    for x, markup in parts:
        out.append('<g transform="translate(%.1f,0)">%s</g>' % (0, markup) if False else markup)
        if x < 130:
            out.append('<g transform="translate(%d,0)">%s</g>' % (W, markup))
        if x > W - 130:
            out.append('<g transform="translate(%d,0)">%s</g>' % (-W, markup))

    out.append("</svg>")
    return "".join(out)


if __name__ == "__main__":
    import sys
    svg = build()
    path = sys.argv[1] if len(sys.argv) > 1 else "garland-tile.svg"
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)
    print("written", path, len(svg), "bytes")
