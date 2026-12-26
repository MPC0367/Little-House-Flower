/* ---- components/figures.js ---- */
/* =====================================================================
   figures — thin line drawings that answer the pointer, used only where
   there is no photograph: the four steps of an order, an empty bag, the
   not-found page and "where is my order number".
     LHF.fig.make('bouquet' | 'line' | 'line-number' | 'day' | 'door' | 'door-bare' | 'wrap', host)
   host: the element whose pointer is followed (the drawing itself if none).
   Every shape is a solid seen from above at an angle; it is painted back to
   front, so a near one hides a far one. One stroke is burgundy at a time.
   Nothing loops: a drawing moves when it is pointed at, once when a phone
   scrolls to it, and sleeps the rest of the time.
   ===================================================================== */
LHF.fig = (function () {
  const U = LHF.util, NS = 'http://www.w3.org/2000/svg', Q = Math.SQRT1_2, TAU = Math.PI * 2;

  /* ---- geometry: x runs down to the right, y down to the left, z up ---- */
  const cam = (ox, oy, s) => { const p = (x, y, z) => [ox + s * (x - y) * Q, oy + s * ((x + y) * Q / 2 - z * .866)]; p.ground = (sx, sy, z) => { const X = (sx - ox) / s / Q, Y = ((sy - oy) / s + .866 * z) * 2 / Q; return [(X + Y) / 2, (Y - X) / 2]; }; return p; };
  const ring = (cx, cy, z, r, a0, a1, n) => { const o = []; n = n || 36; a0 = a0 || 0; a1 = a1 == null ? TAU : a1; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); } return o; };
  const slab = (cx, cy, z, w, d, r) => { const o = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, k]) => { for (let i = 0; i <= 5; i++) { const a = (k + i / 5) * Math.PI / 2; o.push([cx + sx * (w / 2 - r) + Math.cos(a) * r, cy + sy * (d / 2 - r) + Math.sin(a) * r, z]); } }); return o; };
  const at = (p, pts) => pts.map((v) => p(v[0], v[1], v[2]));
  function hull(pts) {
    const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; l.forEach((q) => { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }); h.pop(); return h; };
    return half(s).concat(half(s.reverse()));
  }
  const path = (pts, open) => 'M' + pts.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + (open ? '' : 'Z');
  /* a solid between two outlines: its silhouette, then one quiet edge */
  const solid = (p, low, high, cls) => [[path(hull(at(p, low).concat(at(p, high)))), 'sil ' + (cls || '')], [path(at(p, high)), 'lo nf']];
  const near = (d, r) => { const t = U.clamp(1 - d / r, 0, 1); return t * t * (3 - 2 * t); };

  /* ---- the bouquet, whole or as an empty wrap; also small, on the doorstep ---- */
  const HEADS = [[0, -21], [-19, -9], [19, -11], [-1, 0], [-18, 13], [19, 10], [1, 21]].map(([a, b]) => [(a + b) * Q, (b - a) * Q]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const REST = [5, 1, 3, 8, 0, 2, 1];
  function bouquet(p, bx, by, bz, k, lifts, lean, bright, small) {
    const g = (x, y, z) => p(bx + (x + lean * z / 60) * k, by + (y - lean * z / 60) * k, bz + z * k), out = [];
    /* the rim is cut paper: it dips and rises five times round */
    const rim = (a) => { const r = 35 + 2.6 * Math.cos(5 * a + .6); return [Math.cos(a) * r, Math.sin(a) * r, 59 + 5 * Math.cos(5 * a + .6)]; };
    const F0 = -Math.PI / 4, arc = (f, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => f(a0 + (a1 - a0) * i / n)), neck = (a) => [Math.cos(a) * 6.5, Math.sin(a) * 6.5, 19];
    const back = at(g, arc(rim, F0, F0 + TAU, 60));
    out.push([path(hull(at(g, ring(0, 0, 0, 15)).concat(at(g, ring(0, 0, 18.6, 6.3))))), 'sil'], [path(back), 'sil']);
    /* a rose from slightly above: five outer petals, two that wrap the heart, and the heart's own turn */
    if (lifts) HEADS.forEach(([x, y], i) => {
      const o = g(x, y, 58 + lifts[i]), R = 11.4 * k * p.s, turn = i * 1.9, dot = (a, r, dy) => [o[0] + Math.cos(a) * r * R, o[1] + (Math.sin(a) * r * .92 + (dy || 0)) * R], arc2 = (a0, a1, r0, r1, n, dy) => Array.from({ length: n + 1 }, (_, j) => dot(a0 + (a1 - a0) * j / n, r0 + (r1 - r0) * j / n, dy));
      out.push([path(Array.from({ length: 60 }, (_, j) => { const a = j * TAU / 60; return dot(a, .9 + .13 * Math.abs(Math.cos(2.5 * a + turn))); })), 'sil']);
      if (small) { out.push([path(arc2(turn, turn + 5, .5, .16, 14, -.06), true), 'nf']); return; }
      out.push([path(arc2(turn + .5, turn + 2.9, .93, .62, 14), true), 'nf'], [path(arc2(turn + 2.6, turn + 5, .93, .62, 14), true), 'nf'], [path(arc2(turn + 4.6, turn + 6.9, .93, .62, 14), true), 'nf']);
      out.push([path(arc2(turn, turn + 9.4, .56, .1, 40, -.05), true), 'nf']);
    });
    /* the near half of the paper stands in front of the flowers */
    out.push([path(at(g, arc(rim, F0, F0 + Math.PI, 34).concat(arc(neck, F0 + Math.PI, F0, 12)))), 'sil']);
    [.62, 1.5, 2.36].forEach((a) => out.push([path(at(g, [rim(F0 + a), neck(F0 + a * .8 + .3)]), true), 'lo nf']));
    /* ribbon: a band and a bow */
    const c = g(4.6, 4.6, 18), u = k * p.s, hi = bright ? 'hi' : 'sil', b = (x, y) => (c[0] + x * u).toFixed(1) + ' ' + (c[1] + y * u).toFixed(1);
    out.push([path(at(g, ring(0, 0, 18, 7, F0, F0 + Math.PI, 14)).concat(at(g, ring(0, 0, 21.5, 7, F0 + Math.PI, F0, 14)))), hi]);
    out.push(['M' + b(0, 0) + 'C' + b(-3, 6) + ' ' + b(-6, 13) + ' ' + b(-8, 19) + 'M' + b(0, 0) + 'C' + b(2, 7) + ' ' + b(4, 13) + ' ' + b(9, 17), hi + ' nf']);
    out.push(['M' + b(0, 0) + 'C' + b(-5, -8) + ' ' + b(-15, -8) + ' ' + b(-13, -1) + 'C' + b(-12, 4) + ' ' + b(-4, 3) + ' ' + b(0, 0) + 'C' + b(5, -7) + ' ' + b(15, -6) + ' ' + b(13, 1) + 'C' + b(11, 5) + ' ' + b(4, 3) + ' ' + b(0, 0) + 'Z', hi]);
    return out;
  }
  const view = (ox, oy, s) => { const p = cam(ox, oy, s); p.s = s; return p; };

  /* ---- each drawing: how it stands, what the pointer asks of it, how it is painted ---- */
  const FIGS = {
    bouquet() {
      const p = view(200, 276, 2.95), rest = REST.concat(0);
      return { rest, aim(x, y) { const d = HEADS.map(([a, b]) => { const q = p(a, b, 62); return Math.hypot(q[0] - x, q[1] - y); }); return REST.map((r, i) => r * .4 + 15 * near(d[i], 118)).concat(U.clamp((x - 200) / 40, -4, 4)); }, draw: (v) => bouquet(p, 0, 0, 0, 1, v, v[7], true) };
    },
    wrap() {
      const p = view(200, 272, 2.95);
      return { rest: [0], aim: (x) => [U.clamp((x - 200) / 26, -6, 6)], draw: (v) => bouquet(p, 0, 0, 0, 1, null, v[0], false) };
    },
    line(o) {
      const p = view(176, 198, 2.36), number = o && o.number, X = -4, Y = 6;
      return {
        rest: [.3], aim(x, y) { return [U.clamp(((x - 130) + (190 - y)) / 230, 0, 1)]; },
        draw(v) {
          const t = v[0], my = Y + 22 - t * 74, mz = 9 + t * 34, out = solid(p, slab(X, Y, 0, 66, 122, 10), slab(X, Y, 6, 66, 122, 10));
          out.push([path(at(p, slab(X, Y, 6, 57, 106, 6))), 'lo nf']);
          /* two messages already there, and the round key that sends */
          out.push([path(at(p, slab(X - 8, Y - 38, 6, 34, 13, 5))), 'lo nf'], [path(at(p, slab(X + 9, Y - 20, 6, 30, 13, 5))), 'lo nf']);
          out.push(...solid(p, ring(X + 18, Y + 44, 6, 6.5), ring(X + 18, Y + 44, 9, 6.5)));
          /* its place on the glass, then the message itself */
          out.push([path(at(p, slab(X, Y + 22, 6, 44, 24, 5))), 'lo nf dash']);
          out.push(...solid(p, slab(X, my, mz, 50, 31, 5), slab(X, my, mz + 3.4, 50, 31, 5), number ? '' : 'hi'));
          const row = (dy, a, b, cls) => out.push([path(at(p, [[X + a, my + dy, mz + 3.4], [X + b, my + dy, mz + 3.4]]), true), 'nf dots ' + (cls || '')]);
          row(-8, -18, 14); row(0, -18, 18);
          if (number) { row(8, -19, -15, 'hi'); row(8, -9, 4, 'hi'); row(8, 10, 19, 'hi'); } else row(8, -18, 4);
          return out;
        },
      };
    },
    day() {
      const p = view(200, 172, 2.24), cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) cells.push([(c - 3) * 17.4, (r - 1) * 17.4 + 5, c, r]);
      const rest = cells.map((q) => (q[3] === 1 && q[2] === 4 ? 11 : q[3] === 0 && q[2] < 2 ? -2 : 0));
      return {
        rest, bright: rest.map((r) => r > 9), aim(x, y) { const [gx, gy] = p.ground(x, y, 6), d = cells.map((q) => Math.hypot(q[0] - gx, q[1] - gy)), m = Math.min(...d); this.bright = m < 40 ? d.map((k) => k === m) : rest.map((r) => r > 9); return m < 40 ? d.map((k) => (k === m ? 12 : 4.5 * near(k, 30))) : rest; },
        draw(v) {
          const out = solid(p, slab(0, 0, 0, 130, 70, 7), slab(0, 0, 4, 130, 70, 7)), loop = (x) => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (i / 14) * 1.25 - .4; return [x, -31 - Math.cos(a) * 5, 5 + Math.sin(a) * 9]; });
          [-38, 38].forEach((x) => out.push([path(at(p, loop(x)), true), 'nf sil'], [path(at(p, loop(x + 5)), true), 'nf sil']));
          cells.map((q, i) => [q, i]).sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]).forEach(([q, i]) => { const top = 4 + Math.max(.6, 3 + v[i]); out.push(...solid(p, slab(q[0], q[1], 4, 13.4, 13.4, 2.6), slab(q[0], q[1], top, 13.4, 13.4, 2.6), this.bright[i] ? 'hi' : '')); });
          return out;
        },
      };
    },
    door(o) {
      const p = view(210, 236, 2.04), bare = o && o.bare, L = -20, R = 22, H = 82;
      return {
        rest: [.16], aim(x, y) { const q = p(1, 0, 40); return [.16 + .84 * near(Math.hypot(q[0] - x, (q[1] - y) * .8), 190)]; },
        draw(v) {
          const t = v[0], a = (12 + t * 70) * Math.PI / 180, w = R - L, box = (x0, x1, y0, y1, z0, z1, cls) => { const f = (y) => at(p, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]); return [[path(hull(f(y0).concat(f(y1)))), 'sil ' + (cls || '')], [path(f(y1)), 'lo nf']]; };
          const out = box(-46, 48, -7, 0, 0, 104);
          out.push([path(at(p, [[L, 0, 0], [R, 0, 0], [R, 0, H], [L, 0, H]])), 'sil']);
          /* the door opens inwards, seen through its own opening */
          const e = [L + Math.cos(a) * w, -Math.sin(a) * w], leaf = (z0, z1, k0, k1) => at(p, [[L + (e[0] - L) * k0, e[1] * k0, z0], [L + (e[0] - L) * k1, e[1] * k1, z0], [L + (e[0] - L) * k1, e[1] * k1, z1], [L + (e[0] - L) * k0, e[1] * k0, z1]]);
          out.push([path(leaf(0, H, 0, 1)), 'clip ' + (bare ? 'hi' : 'sil')], [path(leaf(12, 34, .2, .8)), 'clip lo nf'], [path(leaf(42, 72, .2, .8)), 'clip lo nf']);
          const kn = p(L + (e[0] - L) * .9, e[1] * .9, 38); out.push([path(Array.from({ length: 12 }, (_, i) => [kn[0] + Math.cos(i * TAU / 12) * 2.4, kn[1] + Math.sin(i * TAU / 12) * 2.8])), 'clip']);
          out.push(...solid(p, slab(1, 21, -9, 64, 42, 4), slab(1, 21, 0, 64, 42, 4)));
          if (!bare) out.push(...bouquet(p, 3, 27 - t * 14, 0, .5, REST, 0, true, true));
          return out;
        },
        clip: () => path(at(p, [[L, 0, 0], [R, 0, 0], [R, 0, H], [L, 0, H]])),
      };
    },
  };
  FIGS['line-number'] = () => FIGS.line({ number: true });
  FIGS['door-bare'] = () => FIGS.door({ bare: true });

  /* ---- one clock for every drawing: springs to where the pointer asks, then sleep ---- */
  const awake = new Set(); let raf = 0, last = 0, seq = 0;
  const wake = (f) => { awake.add(f); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  function tick(now) {
    const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60); last = now;
    awake.forEach((f) => { if (!f.el.isConnected || !f.step(dt)) awake.delete(f); });
    raf = awake.size ? requestAnimationFrame(tick) : 0;
  }

  function make(name, host) {
    const fig = FIGS[name](), svg = document.createElementNS(NS, 'svg'), el = U.h('span.fig', { 'aria-hidden': 'true' }), paths = [];
    svg.setAttribute('viewBox', '0 0 400 320'); svg.setAttribute('focusable', 'false');
    if (fig.clip) { const id = 'fig-clip-' + (++seq), c = document.createElementNS(NS, 'clipPath'), q = document.createElementNS(NS, 'path'); c.id = id; q.setAttribute('d', fig.clip()); c.appendChild(q); svg.appendChild(c); fig.id = id; }
    el.appendChild(svg);
    const v = fig.rest.slice(), vel = v.map(() => 0); let to = fig.rest.slice(), seen = false, timer;
    function paint() {
      fig.draw(v).forEach(([d, cls], i) => {
        let q = paths[i]; if (!q) { q = paths[i] = document.createElementNS(NS, 'path'); svg.appendChild(q); }
        q.setAttribute('d', d); if (q._c !== cls) { q._c = cls; q.setAttribute('class', cls.trim()); if (/\bclip\b/.test(cls)) q.setAttribute('clip-path', 'url(#' + fig.id + ')'); }
      });
    }
    const self = {
      el, step(dt) {
        let moving = false; const n = Math.max(1, Math.ceil(dt * 240)), k = dt / n;
        for (let s = 0; s < n; s++) for (let i = 0; i < v.length; i++) { vel[i] += (-110 * (v[i] - to[i]) - 17 * vel[i]) * k; v[i] += vel[i] * k; }
        for (let i = 0; i < v.length; i++) if (Math.abs(v[i] - to[i]) > .004 || Math.abs(vel[i]) > .02) moving = true;
        if (!moving) for (let i = 0; i < v.length; i++) { v[i] = to[i]; vel[i] = 0; }
        paint(); return moving;
      },
    };
    const go = (t) => { to = t; if (U.reducedMotion()) { t.forEach((x, i) => { v[i] = x; vel[i] = 0; }); paint(); } else wake(self); };
    const home = () => { fig.bright = fig.bright && fig.rest.map((r) => r > 9); go(fig.rest); };
    const point = (e) => { const r = svg.getBoundingClientRect(); if (r.width) go(fig.aim((e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320)); };
    const target = host || el;
    target.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') point(e); }, { passive: true });
    target.addEventListener('pointerleave', home);
    target.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { clearTimeout(timer); point(e); timer = setTimeout(home, 1400); } }, { passive: true });
    paint();
    /* on a phone it answers once, by itself, when it comes into view */
    if (U.isTouch() && !U.reducedMotion() && window.IntersectionObserver) U.onVisible(el, () => { if (seen) return; seen = true; timer = setTimeout(() => { go(fig.aim(name === 'day' ? 150 : 236, 130)); timer = setTimeout(home, 1500); }, 260); }, { threshold: .7, rootMargin: '0px' });
    return el;
  }
  return { make, names: Object.keys(FIGS) };
})();
