/* ---- components/bag.js ---- */
/* =====================================================================
   bag — the header button, the drawer, and the butterfly that carries a
   flower to it. The butterfly is the one in the shop's logo: the same
   traced wings the opening uses, folded in 3D by two mirrored pictures.
   ===================================================================== */
LHF.butterfly = (function () {
  const U = LHF.util, h = U.h, rad = Math.PI / 180;
  function make(size) {
    const wing = (side) => h('span.bf-w', { class: side }, h('img', { src: '/Little-House-Flower/img/butterfly-wing.webp', alt: '', width: 238, height: 323, draggable: 'false' }));
    return h('span.bf', { 'aria-hidden': 'true', style: { '--bf': (size || 56) + 'px' } }, h('span.bf-in', wing('is-l'), wing('is-r'), h('img.bf-b', { src: '/Little-House-Flower/img/butterfly-body.webp', alt: '', width: 136, height: 323, draggable: 'false' })));
  }
  /* fly from one element to another along a wandering curve; resolves on landing */
  function fly(from, to, opts) {
    opts = opts || {};
    if (U.reducedMotion() || !from || !to || !from.getBoundingClientRect) return Promise.resolve(false);
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!b.width) return Promise.resolve(false);
    const size = opts.size || 74, el = make(size), wings = el.querySelectorAll('.bf-w'), body = el.firstChild;
    const p0 = [a.left + a.width / 2, a.top + Math.min(a.height / 2, innerHeight * .4)], p3 = [b.left + b.width / 2, b.top + b.height / 2];
    const dist = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]), side = p3[0] >= p0[0] ? 1 : -1;
    const p1 = [p0[0] - side * Math.min(120, dist * .22), p0[1] - Math.min(190, dist * .34)], p2 = [p3[0] - side * Math.min(200, dist * .4), p3[1] + Math.min(150, dist * .26)];
    const ms = U.clamp(820 + dist * .5, 950, 1550);
    if (opts.carry) el.prepend(h('span.bf-load', { style: { backgroundImage: 'url("' + opts.carry + '")' } }));
    el.classList.add('is-flying'); document.body.appendChild(el);
    return new Promise((done) => {
      const t0 = performance.now(); let phase = .4, last = t0, px = p0[0], py = p0[1], turn = 0;
      const step = (now) => {
        const t = Math.min(1, (now - t0) / ms), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, q = 1 - e, dt = Math.min(.05, (now - last) / 1000); last = now;
        const at = (i) => q * q * q * p0[i] + 3 * q * q * e * p1[i] + 3 * q * e * e * p2[i] + e * e * e * p3[i];
        /* each wing stroke lifts the body a little, so the path bobs with the beat */
        const beat = 9 + 5 * Math.sin(t * 9), fade = Math.sin(Math.PI * Math.min(1, t * 1.08));
        phase += dt * beat * 6.283 * .5;
        const x = at(0) + Math.sin(t * 7.5) * 7 * fade, y = at(1) - Math.sin(phase) * 5 * fade;
        const want = Math.atan2(x - px, -(y - py)) / rad; let d = ((want - turn + 540) % 360) - 180; turn += U.clamp(d, -260 * dt, 260 * dt); px = x; py = y;
        const open = Math.sin(phase) * 36 + 30, scale = (.5 + .5 * Math.min(1, t * 6)) * (1 - .52 * Math.max(0, (t - .62) / .38));
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + scale.toFixed(3) + ')';
        el.style.opacity = t > .93 ? ((1 - t) / .07).toFixed(2) : 1;
        body.style.transform = 'rotateZ(' + (turn * .75).toFixed(1) + 'deg) rotateX(28deg)';
        wings[0].style.transform = 'scaleX(-1) rotateY(' + (-open).toFixed(1) + 'deg)'; wings[1].style.transform = 'rotateY(' + (-open).toFixed(1) + 'deg)';
        if (t < 1 && el.isConnected) requestAnimationFrame(step); else { el.remove(); done(true); }
      };
      requestAnimationFrame(step);
    });
  }
  return { make, fly };
})();

LHF.bag = (function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), pick = (o) => LHF.i18n.pick(o), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, E = LHF.engine, H = LHF.heart;
  const buttons = new Set();
  const settings = () => LHF.store.get('settings') || LHF.data.bookingDefaults;
  const count = () => { const d = LHF.store.draft(); return (d.items || []).reduce((a, i) => a + (Number(i.qty) || 1), 0) + (E.hasBrief(d) ? 1 : 0); };

  function button() {
    const el = h('button.bag-btn', { type: 'button', onClick: () => open(el) }, ui.icon('bag', 22), h('span.bag-word', t('nav.bag')), h('span.bag-n', { 'aria-hidden': 'true' }));
    buttons.forEach((b) => { if (!b.isConnected) buttons.delete(b); });
    buttons.add(el); paint(el);
    return el;
  }
  function paint(el) { const n = count(); el.querySelector('.bag-n').textContent = n || ''; el.classList.toggle('has-items', n > 0); el.setAttribute('aria-label', t('heart.reserved') + (n ? ' (' + n + ')' : '')); }
  const refresh = () => buttons.forEach(paint);
  LHF.store.subscribe('draft', refresh);

  function setQty(productId, qty) {
    const p = LHF.catalog.byId(productId), items = (LHF.store.draft().items || []).slice(), i = items.findIndex((x) => x.productId === productId);
    if (qty < 1) { if (i > -1) items.splice(i, 1); }
    else if (i > -1) items[i] = Object.assign({}, items[i], { qty: U.clamp(qty, 1, (p && p.maxQty) || 20) });
    LHF.store.setDraft({ items });
  }
  function dropBrief() { LHF.store.setDraft({ type: 'product', custom: null }); }

  /* put a product in the bag; the butterfly carries it there, then the drawer opens */
  function add(productId, qty, opts) {
    opts = opts || {};
    const d = LHF.store.draft(), items = (d.items || []).slice(), i = items.findIndex((x) => x.productId === productId), p = LHF.catalog.byId(productId), max = p.maxQty || 20;
    if (i > -1) items[i] = Object.assign({}, items[i], { qty: Math.min(max, (Number(items[i].qty) || 1) + (qty || 1)) });
    else items.push({ productId, qty: Math.min(max, qty || 1), options: {} });
    LHF.store.setDraft({ type: E.hasBrief(d) ? 'custom' : 'product', items });
    const target = Array.from(buttons).find((b) => b.isConnected && b.offsetParent !== null), m = p.image && LHF.img.meta(p.image);
    const finish = () => { if (target) { target.classList.remove('is-hit'); void target.offsetWidth; target.classList.add('is-hit'); } };
    LHF.butterfly.fly(opts.from, target, { carry: m ? (m.srcset ? m.srcset.split(' ')[0] : m.src) : '' }).then(finish);
    ui.toast(t('heart.added'), { onClick: () => open(target), label: t('heart.go') });
  }

  /* one line of the bag, shared by the drawer and the first step of the order */
  function lines(onChange) {
    const box = h('ul.bag-lines');
    function draw(focus) {
      U.empty(box);
      const d = LHF.store.draft(), sum = E.priceSummary(d);
      if (E.hasBrief(d)) {
        const c = d.custom, look = c.look && LHF.looks.byId(c.look), p = c.fromProduct && LHF.catalog.byId(c.fromProduct), key = (look && look.image) || (p && p.image);
        box.appendChild(h('li.bag-line', key ? LHF.img.el(key, { alt: '' }) : h('span.thumb-empty'), h('div.bag-line-main', h('div.bag-line-name', t('custom.summary')), h('div.bag-line-meta', LHF.sink.briefRows(c).slice(0, 1).map((r) => r[1]).concat(LHF.sink.budgetLabel(c)).filter(Boolean).join(' · ')), h('div.bag-line-foot', h('a.tlink', { href: LHF.router.href('/custom'), onClick: () => ui.closeSheet() }, t('book.edit')), h('span.bag-line-price.is-quote', t('price.quote')))),
          h('button.bag-x', { type: 'button', 'aria-label': t('book.remove') + ' ' + t('custom.summary'), onClick: () => { dropBrief(); draw(true); onChange && onChange(); } }, ui.icon('trash', 18))));
      }
      sum.items.forEach((it) => {
        const p = it.product, name = pick(p.name), max = p.maxQty || 20;
        const step = (n) => { setQty(p.id, n); draw(false); const b = box.querySelector('[data-q="' + p.id + (n >= it.qty ? '+' : '-') + '"]'); if (b) b.focus({ preventScroll: true }); onChange && onChange(); };
        box.appendChild(h('li.bag-line', p.image ? LHF.img.el(p.image, { alt: '' }) : h('span.thumb-empty'),
          h('div.bag-line-main', h('a.bag-line-name', { href: LHF.router.href('/flowers/' + p.slug), onClick: () => ui.closeSheet() }, name), h('div.bag-line-meta', [p.size ? ui.sizeLabel(p) : '', it.qty > 1 && it.kind !== 'quote' ? tr('ช่อละ ', '') + LHF.i18n.fmtPrice(it.unit) + tr('', ' each') : ''].filter(Boolean).join(' · ')),
            h('div.bag-line-foot', h('div.stepper', { role: 'group', 'aria-label': t('product.qty') + ' ' + name }, h('button', { type: 'button', 'data-q': p.id + '-', 'aria-label': t('product.qtyDown'), disabled: it.qty <= 1, onClick: () => step(it.qty - 1) }, ui.icon('minus', 16)), h('span', { 'aria-live': 'polite' }, String(it.qty)), h('button', { type: 'button', 'data-q': p.id + '+', 'aria-label': t('product.qtyUp'), disabled: it.qty >= max, onClick: () => step(it.qty + 1) }, ui.icon('plus', 16))),
              h('span.bag-line-price', { class: it.kind === 'quote' ? 'is-quote' : '' }, it.kind === 'quote' ? t('price.quote') : LHF.i18n.fmtPrice(it.line)))),
          h('button.bag-x', { type: 'button', 'aria-label': t('book.remove') + ' ' + name, onClick: () => { setQty(p.id, 0); draw(true); onChange && onChange(); } }, ui.icon('trash', 18))));
      });
      if (focus) { const n = box.querySelector('.bag-x'); if (n) n.focus({ preventScroll: true }); }
      box.hidden = !box.children.length;
    }
    draw();
    return box;
  }
  /* subtotal, what is not in it yet, and the earliest day for everything in the bag */
  function totals() {
    const d = LHF.store.draft(), s = E.priceSummary(d), lead = E.leadFor(d, settings()), day = E.earliestDate(E.ctx(settings()), { leadDays: lead });
    return h('dl.bag-sum',
      s.subtotal > 0 ? h('div', h('dt', t('book.review.subtotal')), h('dd.num', LHF.i18n.fmtPrice(s.subtotal))) : null,
      s.hasQuote ? h('div', h('dt', s.subtotal > 0 ? tr('รายการที่ขอราคา', 'Items to quote') : t('book.review.total')), h('dd', tr('ร้านแจ้งราคาทาง LINE', 'Priced for you on LINE'))) : null,
      h('div', h('dt', t('book.review.delivery')), h('dd', tr('ตามระยะทาง หรือมารับเองฟรี', 'By distance, or collect for free'))),
      d.date ? h('div', h('dt', t('book.step.when')), h('dd', LHF.i18n.fmtDate(d.date, 'weekday'))) : h('div', h('dt', tr('รับได้เร็วสุด', 'Earliest day')), h('dd', LHF.i18n.fmtDate(day, 'weekday'))));
  }
  const empty = () => h('div.bag-empty', h('span.bag-wrap', LHF.fig.make('wrap'), LHF.butterfly.make(56)), h('p', t('heart.empty')), h('div.row-acts', ui.btn(t('nav.flowers'), { href: LHF.router.href('/flowers'), className: 'btn-primary', onClick: () => ui.closeSheet() }), ui.btn(t('nav.custom'), { href: LHF.router.href('/custom'), onClick: () => ui.closeSheet() })));

  function open(trigger) {
    U.empty(document.getElementById('toasts'));   // “Added” has said its piece, and would cover the button
    const body = h('div.bag-body');
    const draw = () => {
      const had = body.contains(document.activeElement);
      U.empty(body);
      if (!count()) { body.appendChild(empty()); if (had) body.querySelector('a').focus({ preventScroll: true }); return; }
      const sum = h('div', totals()), dated = LHF.store.draft().date;
      body.append(lines(() => { if (!count()) return draw(); U.empty(sum).appendChild(totals()); }), h('div.bag-foot', sum, h('p.tiny', tr('ร้านยืนยันคิวและยอดรวมกับคุณทาง LINE ก่อนชำระเงิน', 'We confirm the day and the total with you on LINE before you pay.')), ui.btn(dated ? tr('ทำออเดอร์ต่อ', 'Continue your order') : tr('เลือกวันที่และสั่ง', 'Choose a day and order'), { href: LHF.router.href('/order', { step: dated ? 'review' : 'when' }), className: 'btn-primary btn-lg btn-block', onClick: () => ui.closeSheet() })));
    };
    draw();
    const s = ui.sheet({ title: t('heart.reserved'), content: body, trigger });
    s.overlay.classList.add('is-drawer');
  }

  /* older callers ask the heart */
  Object.assign(H, { add, count, refresh, badge: button, fly: (from) => LHF.butterfly.fly(from, Array.from(buttons).find((b) => b.isConnected)), remove: (id) => setQty(id, 0) });
  return { button, refresh, add, setQty, dropBrief, open, lines, totals, empty, count };
})();
