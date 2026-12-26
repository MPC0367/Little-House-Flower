/* ---- components/finder.js ---- */
/* =====================================================================
   finder — occasion, day, budget. The same three questions sit under the
   first photograph on the home page and at the top of the shop.
   ===================================================================== */
LHF.finder = (function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), pick = (o) => LHF.i18n.pick(o), ui = LHF.ui, E = LHF.engine, C = LHF.catalog;
  const settings = () => LHF.store.get('settings') || LHF.data.bookingDefaults;
  const BUDGETS = [{ id: 'u1000', min: 0, max: 1000 }, { id: 'u1500', min: 1000, max: 1500 }, { id: 'u2500', min: 1500, max: 2500 }, { id: 'o2500', min: 2500, max: Infinity }];
  const budgetLabel = (b) => { const f = LHF.i18n.fmtPrice; return b.min === 0 ? tr('ไม่เกิน ', 'Up to ') + f(b.max) : b.max === Infinity ? f(b.min) + tr(' ขึ้นไป', ' and over') : f(b.min).replace(/\.-$/, '') + '–' + f(b.max).replace(/^฿/, ''); };
  /* seasonal occasions show only while they can be ordered for, unless one is already chosen */
  const occasions = (keep) => C.occasions.filter((o) => o.id === keep || !(o.seasonal || o.id === 'valentine') || C.filter({ occasion: o.id }).some((p) => p.availability !== 'seasonal'));
  const earliest = (lead) => E.earliestDate(E.ctx(settings()), { leadDays: lead || 1 });
  const okOn = (p, date) => !date || E.dateStatus(date, E.ctx(settings()), null, { leadDays: p.leadDays || 1 }).ok;
  const inBudget = (p, b) => { if (!b || LHF.cards.mode(p) !== 'buy') return true; const lo = p.tiers ? Math.min.apply(null, p.tiers.map((x) => x.price)) : p.price; return p.price > b.min && p.price <= b.max || (p.tiers && lo > b.min && lo <= b.max); };
  const range = (x) => (x.max ? LHF.i18n.fmtPrice(x.min).replace(/\.-$/, '') + '–' + LHF.i18n.fmtPrice(x.max).replace(/^฿/, '') : LHF.i18n.fmtPrice(x.min) + tr(' ขึ้นไป', '+'));
  function search(q) {
    const b = BUDGETS.find((x) => x.id === q.budget), words = String(q.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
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
  const askBudget = (v, fn, n) => ask(tr('งบ', 'Budget'), v || '', [['', tr('ทุกราคา', 'Any price')]].concat(BUDGETS.map((b) => [b.id, budgetLabel(b)])), fn, n);
  const askColour = (v, fn, n) => ask(tr('โทนสี', 'Colour'), v || '', [['', tr('ทุกสี', 'Any colour')]].concat(C.colors.map((c) => [c.id, pick(c)])), fn, n);
  return { BUDGETS, budgetLabel, range, search, earliest, ask, askDate, askOccasion, askBudget, askColour, pickDate };
})();
