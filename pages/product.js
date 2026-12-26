/* ---- pages/product.js ---- */
/* =====================================================================
   PRODUCT — the whole piece first, then the answer to "can I have it,
   by when, for how much", then everything else.
   ===================================================================== */
LHF.pages.product = function (params) {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, pick = (o) => LHF.i18n.pick(o), C = LHF.catalog, E = LHF.engine, fmt = LHF.i18n.fmtPrice;
  const p = C.bySlug(params.slug);
  if (!p) return LHF.pages.notfound();
  const mode = LHF.cards.mode(p), name = pick(p.name), lookKey = LHF.cards.pictureOf(p), pics = p.image ? (p.images || [p.image]) : lookKey ? [lookKey] : [];
  let qty = 1;

  /* pictures: the first is shown whole, never cropped */
  const big = h('div.pd-big'), stage = h('div.pd-pics', big);
  const show = (key) => { U.empty(big); if (key) { const pic = LHF.img.pic(key, { eager: true, ratio: String(LHF.img.ratio(key)), style: { '--ar': LHF.img.ratio(key) } }); big.appendChild(pic); } U.qsa('.pd-thumbs button', stage).forEach((b) => b.setAttribute('aria-pressed', b.dataset.key === key)); };
  if (pics.length > 1) stage.appendChild(h('div.pd-thumbs', pics.map((k, i) => h('button', { type: 'button', 'data-key': k, 'aria-label': t('product.photo', { i: i + 1, n: pics.length }), 'aria-pressed': i === 0, onClick: () => show(k) }, LHF.img.el(k, { alt: '' })))));
  show(pics[0]);
  if (mode === 'season') stage.appendChild(h('p.tone-cap', tr('โปสเตอร์ของเทศกาลปี 2569 ราคาในภาพสิ้นสุดแล้ว', 'Poster from the 2026 season. The prices in the picture have ended.')));
  if (LHF.cards.isIllustration(p)) stage.appendChild(h('p.tone-cap', tr('ภาพตัวอย่าง ไม่ใช่ผลงานจริงของร้าน ดูงานจริงได้ใน Instagram', 'Illustration, not a photo of the shop’s work. See real ones on Instagram.')));

  /* price, quantity, add */
  const settings = LHF.store.get('settings') || LHF.data.bookingDefaults, day = E.earliestDate(E.ctx(settings), { leadDays: p.leadDays || 1 });
  const priceBox = h('div.pd-price', { 'aria-live': p.tiers ? 'polite' : null }), stick = h('div.pd-stick');
  const unit = () => E.tierPrice(p, qty);
  const add = (from) => LHF.bag.add(p.id, qty, { from: big });
  const quoteHref = R.href('/custom', { product: p.id });
  const main = (cls) => (mode === 'buy' ? h('button.btn.btn-primary.btn-lg', { type: 'button', class: cls, onClick: () => add() }, ui.icon('bag', 20), t('product.reserve')) : ui.btn(mode === 'season' ? t('product.similar') : t('product.request'), { className: 'btn-primary btn-lg ' + (cls || ''), href: quoteHref }));
  const out = h('span', { 'aria-live': 'polite' }, '1');
  const minus = h('button', { type: 'button', 'aria-label': t('product.qtyDown'), onClick: () => setQty(qty - 1) }, ui.icon('minus', 18)), plus = h('button', { type: 'button', 'aria-label': t('product.qtyUp'), onClick: () => setQty(qty + 1) }, ui.icon('plus', 18));
  const tiers = p.tiers && mode === 'buy' ? h('ul.pd-tiers', p.tiers.map((x, i) => h('li', h('button', { type: 'button', 'data-min': x.min, onClick: () => setQty(x.min) }, h('span', (i < p.tiers.length - 1 ? x.min + '–' + (p.tiers[i + 1].min - 1) : x.min + '+') + tr(' ช่อ', '')), h('b.num', fmt(x.price)))))) : null;
  function setQty(n) { qty = U.clamp(n, 1, p.maxQty || 20); paint(); }
  function paint() {
    out.textContent = qty; minus.disabled = qty <= 1; plus.disabled = qty >= (p.maxQty || 20);
    U.empty(priceBox).append(...(mode === 'buy' ? [h('b.num', fmt(unit() * qty)), qty > 1 ? h('span.muted', qty + ' × ' + fmt(unit())) : null].filter(Boolean) : [LHF.cards.price(p)]));
    if (tiers) { const cur = p.tiers.filter((x) => qty >= x.min).pop(); tiers.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.min) === cur.min)); }
    U.empty(stick).append(h('div', h('span.pd-stick-n', name), h('b.num', mode === 'buy' ? fmt(unit() * qty) : LHF.cards.price(p).textContent)), main());
  }
  /* the day comes first with flowers: chosen here, it is already filled in when the order starts */
  const dayBox = h('div.pd-day');
  function drawDay() {
    const d = LHF.store.draft().date, okay = d && E.dateStatus(d, E.ctx(settings), null, { leadDays: p.leadDays || 1 }).ok;
    U.empty(dayBox).append(LHF.finder.askDate(okay ? d : '', (iso) => { LHF.store.setDraft({ date: iso || null, windowId: null, windowLabel: null }); drawDay(); dayBox.firstChild.focus({ preventScroll: true }); }, p.leadDays || 1, true));
  }
  if (mode === 'buy') drawDay();
  const buyRow = mode === 'buy' ? h('div.pd-buy', h('div.stepper.is-lg', { role: 'group', 'aria-label': t('product.qty') }, minus, out, plus), main()) : h('div.pd-buy', main());

  const facts = h('ul.pd-facts',
    h('li', ui.icon('calendar', 20), h('span', mode === 'season' ? tr('เปิดพรีออเดอร์ก่อนถึงเทศกาลทุกปี', 'Pre-orders open before the festival each year') : [tr('รับได้เร็วสุด ', 'Earliest day '), h('b', LHF.i18n.fmtDate(day, 'weekday')), h('small', p.leadDays >= 3 ? tr('สั่งล่วงหน้า ' + p.leadDays + ' วันขึ้นไป ร้านยืนยันคิวทาง LINE', 'Needs at least ' + p.leadDays + ' days. We confirm the day on LINE.') : tr('ร้านยืนยันคิวอีกครั้งทาง LINE', 'We confirm the day on LINE.'))])),
    h('li', ui.icon('track', 20), h('span', tr('ส่งในนนทบุรีและกรุงเทพฯ หรือมารับเอง', 'Delivery in Nonthaburi and Bangkok, or collect'), h('small', tr('ค่าส่งคิดตามระยะทาง แจ้งยอดก่อนชำระ', 'Delivery is by distance; you see the total before you pay.')))),
    C.customisable(p) ? h('li', ui.icon('mail', 20), h('span', tr('เขียนการ์ดให้ฟรี เปลี่ยนสีกระดาษและริบบิ้นได้', 'Free message card. Paper and ribbon colours can change.'))) : null);

  const info = h('div.pd-info',
    h('p.pd-cat', h('a', { href: R.href('/flowers', { type: p.category }) }, pick(C.category(p.category)))),
    h('h1.pd-t', ui.thaiWrap(name)), priceBox,
    mode === 'buy' && p.priceValidUntil ? h('p.small.muted', t('product.validTo', { date: LHF.i18n.fmtDate(p.priceValidUntil) })) : mode === 'quote' ? h('p.small.muted', tr('บอกงบกับวันที่ ร้านคิดราคาและตอบกลับทาง LINE', 'Tell us your budget and day. We reply with a price on LINE.')) : null,
    tiers, mode === 'buy' ? dayBox : null, buyRow,
    mode === 'buy' && C.customisable(p) ? h('a.tlink', { href: quoteHref }, tr('อยากเปลี่ยนสีหรือขนาด ขอราคาแบบนี้', 'Want another colour or size? Ask for a quote'), ui.icon('arrow', 16)) : null,
    facts, details());

  function details() {
    const row = (k, v) => (v ? [h('dt', k), h('dd', v)] : null), more = (title, open, ...body) => h('details', { open: open || null }, h('summary', title, ui.icon('down', 20)), h('div', body));
    /* the shop's own price list for this kind of piece; the one in the picture is marked */
    const sizes = () => h('div.pd-list', h('h3', pick(p.list.head)), h('ul', p.list.rows.map((r) => h('li', { class: r.price === p.price ? 'is-this' : '' }, h('span', pick(r), r.price === p.price ? h('em', tr('ในภาพ', 'pictured')) : null), h('b.num', fmt(r.price))))), h('p.small.muted', tr('อยากได้ขนาดอื่น กดขอราคาแล้วบอกขนาดที่ต้องการได้เลย', 'For another size, ask for a quote and tell us which one.')));
    return h('div.pd-more',
      p.list ? more(tr('ขนาดและราคา', 'Sizes and prices'), true, sizes()) : null,
      more(tr('ขนาดและดอกไม้', 'Size and flowers'), true, p.size ? scale(p.size) : null, h('dl.kv', row(t('product.flowers'), (p.flowers || []).map((f) => pick(C.flower(f) || {})).join(', ')), row(t('product.wrap'), p.wrap && pick(p.wrap)), row(t('product.variants'), p.variants && pick(p.variants)), row(t('product.colors'), (p.colors || []).map((c) => pick(C.color(c))).join(', ')), row(t('product.notes'), p.notes && !p.notesArePrices && pick(p.notes))), h('p.small.muted', tr('ดอกไม้สดแต่ละช่อต่างกันเล็กน้อยตามฤดูกาล ถ้าต้องเปลี่ยนชนิด ร้านถามคุณก่อน', 'Fresh flowers vary a little with the season. If a flower has to change, we ask you first.'))),
      p.meaning ? more(tr('ความหมายของดอกไม้', 'What the flowers say'), false, h('p', pick(p.meaning))) : null,
      more(tr('โอกาสที่เหมาะ', 'Good for'), false, h('div.row-acts', (p.occasions || []).map((o) => h('a.tlink', { href: R.href('/occasions/' + o) }, pick(C.occasion(o) || {}))))),
      p.source && p.source.date ? h('p.small', h('a.link', { href: p.source.url, target: '_blank', rel: 'noopener' }, t('product.source', { date: LHF.i18n.fmtDate(p.source.date) }))) : null);
  }
  /* the bouquet beside an A4 sheet, drawn to the same scale */
  function scale(size) {
    const k = 1.5, A = [21, 29.7], H = Math.max(size.h, 42) * k, W = (size.w + 14 + A[0]) * k, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-1 -1 ' + (W + 2) + ' ' + (H + 2)); svg.setAttribute('aria-hidden', 'true');
    const w = size.w * k, hh = size.h * k, y = H - hh, ax = (size.w + 14) * k;
    const X = (n) => (w * n).toFixed(1), Y = (n) => (y + hh * n).toFixed(1);
    svg.innerHTML = '<path class="s-f" d="M' + X(.12) + ' ' + Y(.42) + 'C' + X(.08) + ' ' + Y(.1) + ' ' + X(.3) + ' ' + Y(0) + ' ' + X(.5) + ' ' + Y(0) + 'S' + X(.92) + ' ' + Y(.1) + ' ' + X(.88) + ' ' + Y(.42) + 'Z"/><path class="s-w" d="M' + X(.02) + ' ' + Y(.3) + 'L' + X(.43) + ' ' + Y(.74) + 'L' + X(.33) + ' ' + Y(1) + 'H' + X(.67) + 'L' + X(.57) + ' ' + Y(.74) + 'L' + X(.98) + ' ' + Y(.3) + 'Q' + X(.74) + ' ' + Y(.52) + ' ' + X(.5) + ' ' + Y(.46) + 'Q' + X(.26) + ' ' + Y(.52) + ' ' + X(.02) + ' ' + Y(.3) + 'Z"/><path class="s-r" d="M' + X(.42) + ' ' + Y(.74) + 'H' + X(.58) + '"/><rect class="s-a" x="' + ax + '" y="' + (H - A[1] * k) + '" width="' + A[0] * k + '" height="' + A[1] * k + '" rx="1"/>';
    return h('figure.pd-scale', svg, h('figcaption', h('b', tr('กว้าง ', 'W ') + size.w + tr(' × สูง ', ' × H ') + size.h + ' ' + t('size.cm')), h('span.muted', tr('เทียบกับกระดาษ A4', 'next to a sheet of A4'))));
  }
  paint();
  const rel = C.related(p, 4);
  const page = h('div.page.page-enter.pd-page', h('div.wrap',
    h('nav.crumb', { 'aria-label': tr('ทางกลับ', 'Back') }, h('a.tlink', { href: R.href('/flowers'), onClick: (e) => { if (LHF.cameFromShop) { e.preventDefault(); history.back(); } } }, ui.icon('back', 16), t('product.back'))),
    h('div.pd', { style: { '--r': pics[0] ? LHF.img.ratio(pics[0]) : 1 } }, stage, info),
    rel.length ? h('section.band', h('div.sh', h('h2.sh-t', tr('ช่ออื่นที่ใกล้เคียง', 'Similar designs'))), LHF.cards.grid(rel, { eager: false })) : null), stick);
  /* the bar at the bottom of a phone shows only while the main button is out of sight */
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => stick.classList.toggle('is-on', !es[0].isIntersecting), { rootMargin: '-70px 0px 0px' }); io.observe(buyRow); R.onLeave(() => io.disconnect()); }
  return page;
};
/* Back from a product returns to the same filtered list, at the same place */
LHF.router.after((cur, prev) => { LHF.cameFromShop = !!prev && prev.path === '/flowers' && /^\/flowers\/./.test(cur.path); });
