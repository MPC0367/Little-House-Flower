/* ---- pages/track.js ---- */
/* =====================================================================
   TRACK — an order by its number, and its steps. The page only shows what
   it knows: until the shop's system is connected that is "sent", and the
   shop tells the rest on LINE.
   ===================================================================== */
LHF.trackSteps = function (b, opts) {
  opts = opts || {};
  const h = LHF.util.h, tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), O = LHF.orders, kind = O.kind(b), stage = opts.stage !== undefined ? opts.stage : O.stage(b), flow = O.FLOW[kind], at = stage ? flow.indexOf(stage) : -1;
  return h('ol.steps2', { class: at < 0 ? 'is-unsent' : '' }, flow.map((s, i) => h('li', { class: i < at ? 'is-done' : i === at ? 'is-now' : '', 'aria-current': i === at ? 'step' : null },
    i === at ? LHF.butterfly.make(44) : h('i.steps2-dot'), h('div', h('b', O.label(s)), i < at ? h('span.sr-only', tr(' เสร็จแล้ว', ' done')) : null, h('p', i === at || opts.all ? O.about(s) : i === at + 1 && at > -1 ? O.about(s) : '')))));
};
/* the orders kept on this device, as a list that opens one */
LHF.orderList = function (rows, open) {
  const h = LHF.util.h, tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), O = LHF.orders;
  return h('section.tk-recent', h('h2.h3', tr('ออเดอร์ในเครื่องนี้', 'Orders on this device')), h('ul', rows.map((b) => h('li', h('button', { type: 'button', onClick: () => open(b) }, h('b.num', b.ref), h('span', LHF.i18n.fmtDate(b.date, 'weekday')), h('span.muted', O.stage(b) ? O.label(O.stage(b)) : tr('ยังไม่ได้ส่ง', 'Not sent yet')), LHF.ui.icon('chevR', 18))))));
};
LHF.pages.track = function (params, query) {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, S = LHF.data.shop, O = LHF.orders;
  const out = h('div.tk-out'), recent = h('div');
  const input = h('input.input', { name: 'ref', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'LH261226-ABCD', value: query.ref || '', 'aria-describedby': 'tk-hint' });
  /* a number that cannot be right is answered at the field, not in a card elsewhere */
  const bad = h('p.field-err', { id: 'tk-err', role: 'alert', hidden: true });
  const field = h('label.field', h('span.label', t('done.ref')), input, h('span.hint', { id: 'tk-hint' }, tr('หมายเลขอยู่ในข้อความที่คุณส่งให้ร้านทาง LINE', 'The number is in the message you sent us on LINE.')));
  const fail = (m) => { bad.hidden = !m; bad.textContent = m || ''; field.classList.toggle('is-error', !!m); if (m) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); };
  input.setAttribute('aria-describedby', 'tk-hint tk-err'); input.addEventListener('input', () => fail(''));
  const form = h('form.tk-form', { novalidate: true, onSubmit: (e) => { e.preventDefault(); look(input.value); } }, field, bad, h('button.btn.btn-primary.btn-lg', { type: 'submit' }, tr('ดูออเดอร์', 'Find order')));
  /* where the number is: the last line of the message sent on LINE */
  const where = h('div.tk-where', LHF.fig.make('line-number', form));
  const page = h('div.page.page-enter', h('div.wrap.tk', h('div.tk-head', h('h1.sh-t', t('nav.track')), form, where), h('div', out, recent)));

  async function look(ref) {
    ref = String(ref || '').trim(); U.empty(out); fail('');
    if (!ref) { fail(t('book.err.required')); input.focus(); return; }
    const b = await O.find(ref);
    if (!b && !/^LH\d{6}-?[A-Z0-9]{4}$/i.test(ref.replace(/\s/g, ''))) { recent.hidden = false; where.hidden = false; fail(tr('หมายเลขออเดอร์ขึ้นต้นด้วย LH ตามด้วยตัวเลข 6 หลัก และตัวอักษรอีก 4 ตัว', 'Order numbers start with LH, then 6 digits and 4 more characters.')); input.focus(); return; }
    U.empty(out).appendChild(b ? order(b) : missing(ref));
    recent.hidden = !!b; where.hidden = !!b;
    const f = out.querySelector('h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: false }); }
  }
  function order(b, sample) {
    const sent = sample || O.mark(b.id).sentAt, when = [LHF.i18n.fmtDate(b.date, 'weekday'), b.windowLabel ? h('span.nb', ' · ' + b.windowLabel) : ''], pickup = b.fulfil === 'pickup';
    return h('article.tk-card',
      sample ? h('p.sample', tr('ข้อมูลตัวอย่าง', 'Sample data')) : null,
      h('div.tk-top', h('div', h('p.small.muted', t('done.ref')), h('h2.num', b.ref)), h('div.tk-when', h('p.small.muted', pickup ? tr('มารับ', 'Collect') : tr('ให้ร้านส่ง', 'Delivery')), h('b', when))),
      LHF.trackSteps(b, sample ? { stage: sample } : {}),
      !sent ? h('div.tk-send', h('p', tr('ออเดอร์นี้ยังไม่ได้ส่งให้ร้าน', 'This order hasn’t been sent to the shop yet.')), ui.btn(tr('ส่งให้ร้านทาง LINE', 'Send to the shop on LINE'), { href: LHF.sink.lineUrl(O.message(b)), target: '_blank', icon: 'line', className: 'btn-primary btn-lg', onClick: () => { O.markSent(b.id); setTimeout(() => look(b.ref), 400); } }))
        : h('div.tk-note', h('p', tr('ร้านแจ้งความคืบหน้าของออเดอร์ให้ทางแชต LINE', 'The shop tells you about each step in your LINE chat.')), ui.btn(tr('เปิดแชตกับร้าน', 'Open the chat'), { href: LHF.sink.lineUrl(t('done.ref') + ' ' + b.ref), target: '_blank', icon: 'line' })),
      pickup ? h('div.tk-pick', h('b', LHF.i18n.pick(S.address)), h('p.small.muted', t('strip.hours') + tr(' แจ้งหมายเลขออเดอร์ตอนรับ', '. Give your order number when you collect.')), ui.btn(tr('เปิดแผนที่', 'Open the map'), { href: S.mapsUrl, target: '_blank', icon: 'map', className: 'btn-sm' })) : null,
      sample ? null : h('p', h('a.tlink', { href: R.href('/order/done/' + b.id) }, tr('ดูรายละเอียดออเดอร์', 'See the order details'), ui.icon('arrow', 16))));
  }
  function missing(ref) {
    const ok = /^LH\d{6}-?[A-Z0-9]{4}$/i.test(ref.replace(/\s/g, ''));
    return h('div.tk-card', h('h2.h3', ok ? tr('ไม่พบออเดอร์นี้ในเครื่องนี้', 'This order isn’t on this device') : tr('หมายเลขนี้ไม่ครบ', 'That number looks incomplete')), h('p', ok ? tr('ถ้าสั่งจากเครื่องอื่น ถามร้านด้วยหมายเลขนี้ได้เลยค่ะ', 'If you ordered on another phone, ask the shop with this number.') : tr('หมายเลขออเดอร์ขึ้นต้นด้วย LH ตามด้วยตัวเลข 6 หลัก และตัวอักษรอีก 4 ตัว', 'Order numbers start with LH, then 6 digits and 4 more characters.')), ok ? ui.btn(tr('ถามร้านทาง LINE', 'Ask the shop on LINE'), { href: LHF.sink.lineUrl(t('done.ref') + ' ' + ref.toUpperCase()), target: '_blank', icon: 'line', className: 'btn-primary' }) : null);
  }
  function guide() {
    let kind = 'delivery'; const box = h('div'), tabs = h('div.types', { role: 'group', 'aria-label': tr('แบบออเดอร์', 'Kind of order') });
    const draw = () => { U.empty(tabs).append(...[['delivery', tr('ให้ร้านส่ง', 'Delivery')], ['pickup', tr('มารับเอง', 'Collect')], ['quote', tr('ขอราคา', 'Quote')]].map(([k, l]) => h('button.type', { type: 'button', 'aria-pressed': k === kind, 'data-k': k, onClick: () => { kind = k; draw(); tabs.querySelector('[data-k="' + k + '"]').focus({ preventScroll: true }); } }, l))); U.empty(box).appendChild(LHF.trackSteps({ id: '-', fulfil: kind, hasQuote: kind === 'quote' }, { stage: null, all: true })); };
    draw();
    return h('section.tk-guide', h('h2.h3', tr('ขั้นตอนของออเดอร์', 'The steps of an order')), tabs, box);
  }
  O.list().then((rows) => {
    if (rows.length) recent.appendChild(LHF.orderList(rows, (b) => { input.value = b.ref; look(b.ref); }));
    recent.appendChild(guide());
    if (query.ref) look(query.ref);
  });
  /* a labelled example of any step, for checking the page: #/track?sample=out */
  if (query.sample) { const flow = Object.keys(O.FLOW).find((k) => O.FLOW[k].includes(query.sample) && (k === query.kind || !query.kind)) || 'delivery'; out.appendChild(order({ id: '-', ref: 'LH000000-DEMO', date: LHF.finder.earliest(), windowLabel: '12:00–15:00', fulfil: flow === 'pickup' ? 'pickup' : 'delivery', hasQuote: flow === 'quote' }, query.sample)); }
  return page;
};
