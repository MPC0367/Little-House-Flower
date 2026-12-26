/* ---- components/finder.js ---- */
/* =====================================================================
   finder — occasion, day, budget. The same three questions sit under the
   first photograph on the home page and at the top of the shop.
   ===================================================================== */
LHF.finder = (function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), pick = (o) => LHF.i18n.pick(o), ui = LHF.ui, E = LHF.engine, C = LHF.catalog;
  const settings = () => LHF.store.get('settings') || LHF.data.bookingDefaults;
  /* the budget is a from–to on one scale. In the address: 500-1500, -1000 (up to), 2500- (and over) */
  const SCALE = { min: 0, max: 3000, step: 100 }, OLD = { u1000: '-1000', u1500: '1000-1500', u2500: '1500-2500', o2500: '2500-' };
  function budget(id) {
    const m = /^(\d{0,5})-(\d{0,5})$/.exec(OLD[id] || id || ''); if (!m) return null;
    const near = (v) => Math.round(v / SCALE.step) * SCALE.step, min = m[1] ? near(m[1]) : 0, max = m[2] && near(m[2]) < SCALE.max ? near(m[2]) : Infinity;
    return min >= max || min >= SCALE.max || (min === 0 && max === Infinity) ? null : { min, max };
  }
  const budgetId = (min, max) => (min <= SCALE.min && max >= SCALE.max ? '' : (min > SCALE.min ? min : '') + '-' + (max < SCALE.max ? max : ''));
  const budgetLabel = (b) => { const f = LHF.i18n.fmtPrice; return b.min === 0 ? tr('ไม่เกิน ', 'Up to ') + f(b.max) : b.max === Infinity ? f(b.min) + tr(' ขึ้นไป', ' and over') : f(b.min).replace(/\.-$/, '') + '–' + f(b.max).replace(/^฿/, ''); };
  /* seasonal occasions show only while they can be ordered for, unless one is already chosen */
  const occasions = (keep) => C.occasions.filter((o) => o.id === keep || !(o.seasonal || o.id === 'valentine') || C.filter({ occasion: o.id }).some((p) => p.availability !== 'seasonal'));
  const earliest = (lead) => E.earliestDate(E.ctx(settings()), { leadDays: lead || 1 });
  const okOn = (p, date) => !date || E.dateStatus(date, E.ctx(settings()), null, { leadDays: p.leadDays || 1 }).ok;
  const inBudget = (p, b) => { if (!b || LHF.cards.mode(p) !== 'buy') return true; const lo = p.tiers ? Math.min.apply(null, p.tiers.map((x) => x.price)) : p.price; return p.price >= b.min && p.price <= b.max || (p.tiers && lo >= b.min && lo <= b.max); };
  const range = (x) => (x.max ? LHF.i18n.fmtPrice(x.min).replace(/\.-$/, '') + '–' + LHF.i18n.fmtPrice(x.max).replace(/^฿/, '') : LHF.i18n.fmtPrice(x.min) + tr(' ขึ้นไป', '+'));
  function search(q) {
    const b = budget(q.budget), words = String(q.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    return C.filter({ occasion: q.occasion || '', category: q.type || '', color: q.colour || '' }).filter((p) => (p.availability !== 'seasonal' || q.occasion === p.season) && okOn(p, q.date) && inBudget(p, b) && words.every((w) => hay(p).includes(w)));
  }
  const hays = new Map();
  function hay(p) { if (!hays.has(p.id)) hays.set(p.id, [p.name.th, p.name.en, ...(p.flowers || []).flatMap((f) => { const x = C.flower(f) || {}; return [x.th, x.en]; }), ...(p.colors || []).flatMap((c) => { const x = C.color(c) || {}; return [x.th, x.en]; })].join(' ').toLowerCase()); return hays.get(p.id); }

  /* one of the three questions: its name above, the answer below, and the shop's own list */
  function ask(label, value, options, onPick, count) {
    const name = h('span.ask-k', { 'aria-hidden': 'true' }, label);
    return LHF.choose({ value, options, onPick, count, label: name, cls: 'ask' + (value ? ' is-set' : ''), build: (text) => [name, h('span.ask-v', text, ui.icon('down', 18))] });
  }
  /* back: what to do when the calendar is closed without a choice (the phone's filters open again) */
  function askDate(value, onPick, lead, full, back) {
    const btn = h('button.ask', { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', class: value ? 'is-set' : '', onClick: () => pickDate(value, onPick, btn, lead, back) }, h('span.ask-k', tr('ต้องการวันที่', 'Needed on')), h('span.ask-v', h('span', value ? LHF.i18n.fmtDate(value, full ? 'weekday' : 'day') : tr('วันไหนก็ได้', 'Any day')), ui.icon('calendar', 18)));
    return btn;
  }
  /* the calendar opens under its question, like the lists beside it; on a phone it is a sheet */
  const roomy = () => window.innerWidth >= 1024;
  function pickDate(value, onPick, trigger, lead, back) {
    let picked = false, shut = () => { picked = true; ui.closeSheet(); };
    const note = h('p.small.muted', { 'aria-live': 'polite' }, tr('รับได้เร็วสุด ', 'Earliest day: ') + LHF.i18n.fmtDate(earliest(lead), 'weekday') + tr(' ร้านยืนยันคิวอีกครั้งทาง LINE', '. We confirm the day on LINE.'));
    const cal = LHF.calendar.create({ settings: settings(), loadMap: {}, value: value || null, type: 'product', leadDays: lead || 1, showLoad: false, onSelect: (iso) => { shut(); onPick(iso); }, onBlocked: (iso, st) => { note.textContent = st.reason === 'today' ? t('book.when.today') : st.reason === 'past' ? t('cal.past') : st.reason === 'horizon' ? t('cal.horizon') : tr('วันนั้นเตรียมไม่ทัน เร็วสุดคือ ', 'Too soon to prepare. The earliest is ') + LHF.i18n.fmtDate(earliest(lead), 'weekday'); } });
    const title = tr('ต้องการดอกไม้วันไหน', 'When do you need them?'), content = h('div.stack', cal.el, note, value ? ui.btn(tr('ไม่ระบุวัน', 'Any day'), { className: 'btn-sm', onClick: () => { shut(); onPick(''); } }) : null);
    if (roomy() && trigger && !trigger.closest('.sheet-overlay')) { const pop = LHF.choose.panel(trigger, content, { label: title }); shut = () => pop.close(); return; }
    ui.sheet({ title, trigger, content, onClose: () => { if (!picked && back) back(); } });
  }
  const askOccasion = (v, fn, n) => ask(tr('โอกาส', 'Occasion'), v || '', [['', tr('ทุกโอกาส', 'Any occasion')]].concat(occasions(v).map((o) => [o.id, pick(o)])), fn, n);
  /* the budget: the same question, answered with a slider. The answer counts as soon as a handle rests,
     so the page behind follows; fn must leave the question itself in place. */
  const anyPrice = () => tr('ทุกราคา', 'Any price'), budgetText = (id) => { const b = budget(id); return b ? budgetLabel(b) : anyPrice(); };
  function budgetSlider(v, fn, n, onText) {
    const b = budget(v) || { min: SCALE.min, max: SCALE.max }, f = LHF.i18n.fmtPrice, found = h('span.rng-n', { role: 'status' });
    let id = budgetId(b.min, Math.min(b.max, SCALE.max));
    const tell = () => { const k = n(id); found.textContent = tr(k + ' แบบ', k + (k === 1 ? ' design' : ' designs')); onText(budgetText(id), id); };
    const r = LHF.range(Object.assign({ lo: b.min, hi: Math.min(b.max, SCALE.max), labels: [tr('ราคาต่ำสุด', 'Lowest price'), tr('ราคาสูงสุด', 'Highest price')],
      text: (x, i) => (i && x >= SCALE.max ? tr('ไม่จำกัด', 'No limit') : f(x)), onMove: (lo, hi) => { id = budgetId(lo, hi); tell(); }, onPick: () => fn(id) }, SCALE));
    const ends = h('div.rng-ends', { 'aria-hidden': 'true' }, h('span', f(SCALE.min)), h('span', f(SCALE.max).replace(/\.-$/, '') + '+'));
    return { el: [r.el, ends], found, tell, clear: () => r.set(SCALE.min, SCALE.max) };
  }
  function askBudget(v, fn, n) {
    const text = h('span', budgetText(v)), btn = h('button.ask', { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', class: budget(v) ? 'is-set' : '', onClick: open }, h('span.ask-k', tr('งบ', 'Budget')), h('span.ask-v', text, ui.icon('down', 18)));
    function open() {
      const shown = h('b.rng-v'), any = ui.btn(anyPrice(), { className: 'btn-sm', onClick: () => s.clear() });
      const s = budgetSlider(v, (id) => { v = id; fn(id); }, n, (words, id) => { shown.textContent = text.textContent = words; btn.classList.toggle('is-set', !!id); any.disabled = !id; });
      s.tell();
      const pop = LHF.choose.panel(btn, h('div.rng-box', h('div.rng-top', shown, s.found), s.el, h('div.rng-acts', any, ui.btn(tr('ตกลง', 'Done'), { className: 'btn-sm btn-primary', onClick: () => pop.close() }))), { label: tr('งบ', 'Budget') });
    }
    return btn;
  }
  /* in the phone's filters there is room for the slider itself */
  function budgetRow(v, fn, n) {
    const shown = h('b.rng-v'), s = budgetSlider(v, fn, n, (words) => { shown.textContent = words; });
    s.tell();
    return h('div.ask.is-range', { role: 'group', 'aria-label': tr('งบ', 'Budget') }, h('span.ask-k', { 'aria-hidden': 'true' }, tr('งบ', 'Budget')), h('div.rng-top', shown, s.found), s.el);
  }
  const askColour = (v, fn, n) => ask(tr('โทนสี', 'Colour'), v || '', [['', tr('ทุกสี', 'Any colour')]].concat(C.colors.map((c) => [c.id, pick(c)])), fn, n);
  return { budget, budgetId, budgetText, budgetLabel, range, search, earliest, ask, askDate, askOccasion, askBudget, budgetRow, askColour, pickDate };
})();
