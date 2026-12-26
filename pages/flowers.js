/* ---- pages/flowers.js ---- */
/* =====================================================================
   SHOP — every design, narrowed by the same questions as the home page.
   The address keeps the choices, so Back and a shared link both work.
   ===================================================================== */
LHF.pages.flowers = function (params, query) {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, C = LHF.catalog, F = LHF.finder, pick = (o) => LHF.i18n.pick(o);
  const KEYS = ['type', 'occasion', 'budget', 'colour', 'date', 'q', 'sort'];
  const s = {}; KEYS.forEach((k) => { s[k] = query[k] || ''; });
  /* links from before the redesign */
  s.type = s.type || query.category || ''; s.colour = s.colour || query.color || '';
  if (!C.category(s.type)) s.type = ''; if (!C.occasion(s.occasion)) s.occasion = ''; if (!C.color(s.colour)) s.colour = ''; { const b = F.budget(s.budget); s.budget = b ? F.budgetId(b.min, b.max) : ''; } if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date < LHF.time.today()) s.date = '';

  const types = h('div.types', { role: 'group', 'aria-label': tr('ประเภท', 'Type') }), bar = h('div.filters'), results = h('div'), count = h('p.count', { role: 'status' });
  /* one button for the life of the page, so focus has somewhere to come back to when the sheet closes */
  const more = h('b.num'), filterBtn = h('button.btn.filter-btn', { type: 'button', onClick: () => openSheet(filterBtn) }, ui.icon('filter', 18), tr('ตัวกรอง', 'Filters'), more);
  const page = h('div.page.page-enter', h('div.wrap.shop', h('div.shop-head', h('h1.sh-t', tr('เลือกดอกไม้', 'Shop flowers'))), types, bar, results));
  /* still: the questions stay as they are, because one of them is open and being answered (the budget's slider) */
  const set = (patch, still) => { Object.assign(s, patch); try { history.replaceState(history.state, '', R.href('/flowers', s)); } catch (e) { /* the page still filters */ } draw(still); };
  const chosen = () => ['occasion', 'budget', 'colour', 'date', 'q'].filter((k) => s[k]).length;
  const reset = () => set({ type: '', occasion: '', budget: '', colour: '', date: '', q: '' });
  const of = (k) => (v) => F.search(Object.assign({}, s, { [k]: v })).length;
  const asks = (fn, back, budget) => [F.askOccasion(s.occasion, (v) => fn({ occasion: v }), of('occasion')), F.askDate(s.date, (v) => fn({ date: v }), 0, false, back), (budget || F.askBudget)(s.budget, (v) => fn({ budget: v }, true), of('budget')), F.askColour(s.colour, (v) => fn({ colour: v }), of('colour'))];
  /* what is narrowing the list, each with its own way off; on a phone the questions themselves are in the sheet */
  const NAMES = { occasion: () => pick(C.occasion(s.occasion)), date: () => LHF.i18n.fmtDate(s.date, 'day'), budget: () => F.budgetText(s.budget), colour: () => pick(C.color(s.colour)), q: () => '“' + s.q + '”' };
  const applied = () => { const on = Object.keys(NAMES).filter((k) => s[k]); return on.length ? h('div.applied', on.map((k) => h('button.chip', { type: 'button', 'aria-label': tr('เอาออก: ', 'Remove: ') + NAMES[k](), onClick: () => { set({ [k]: '' }); (bar.querySelector('.applied .chip') || filterBtn).focus({ preventScroll: true }); } }, NAMES[k](), ui.icon('close', 16)))) : null; };
  const nOf = (n) => tr(n + ' แบบ', n + (n === 1 ? ' design' : ' designs'));

  function openSheet(trigger) {
    const box = h('div.asks.is-stacked'), done = h('button.btn.btn-primary.btn-lg.btn-block', { type: 'button', onClick: () => ui.closeSheet() });
    const redraw = (focusAt) => { U.empty(box).append(...asks((p, still) => { const i = Array.from(box.children).findIndex((x) => x.contains(document.activeElement)); set(p); if (still) { tell(); return; } if ('date' in p) { openSheet(trigger); return; } redraw(i); }, () => { if (R.parse(location.hash).path === '/flowers') openSheet(trigger); }, F.budgetRow)); tell(); if (focusAt > -1 && box.children[focusAt]) (box.children[focusAt]).focus(); };
    const tell = () => { done.textContent = tr('ดู ', 'Show ') + nOf(F.search(s).length); };
    redraw(-1);
    ui.sheet({ title: tr('ตัวกรอง', 'Filters'), trigger, content: h('div.stack', box, h('div.sheet-acts', ui.btn(tr('ล้างทั้งหมด', 'Clear all'), { onClick: () => { reset(); redraw(0); } }), done)) });
  }

  const PART = 24, open = {};
  let wide = null;
  function draw(still) {
    const inTypes = types.contains(document.activeElement);
    const items = F.search(s), had = document.activeElement && bar.contains(document.activeElement) ? Array.from(bar.querySelectorAll('button,input')).indexOf(document.activeElement) : -1;
    U.empty(types).append(...[{ id: '', th: 'ทั้งหมด', en: 'All' }].concat(C.categories.filter((c) => c.id !== 'garland' || s.occasion === 'mothers' || s.type === 'garland')).map((c) => h('button.type', { type: 'button', 'aria-pressed': s.type === c.id, onClick: () => set({ type: c.id }) }, pick(c))));
    /* the chosen type stays in view, and keeps the keyboard */
    requestAnimationFrame(() => { const on = types.querySelector('[aria-pressed="true"]'); if (!on) return; const a = on.getBoundingClientRect(), b = types.getBoundingClientRect(); types.scrollLeft += a.left - b.left - (b.width - a.width) / 2; if (inTypes) on.focus({ preventScroll: true }); });
    const n = chosen();
    if (still === true && wide) while (wide.nextSibling) wide.nextSibling.remove(); else U.empty(bar).append(wide = h('div.asks.only-wide', asks(set)));
    bar.append(filterBtn, n || s.type ? h('button.btn.btn-sm.clear', { type: 'button', onClick: reset }, ui.icon('close', 16), tr('ล้างตัวกรอง', 'Clear')) : '', count, applied() || '');
    more.textContent = n || ''; more.hidden = !n;
    if (had > -1) { const f = bar.querySelectorAll('button,input')[had]; if (f) f.focus({ preventScroll: true }); }
    count.textContent = nOf(items.length);
    U.empty(results);
    const buy = items.filter((p) => LHF.cards.mode(p) === 'buy').sort((a, b) => a.order - b.order), ask = items.filter((p) => LHF.cards.mode(p) !== 'buy').sort((a, b) => a.order - b.order);
    if (buy.length) results.appendChild(group('buy', tr('พร้อมสั่ง', 'Ready to order'), tr('มีราคาแล้ว ใส่ตะกร้าได้เลย', 'Priced. Add straight to your bag.'), buy, true));
    if (ask.length) results.appendChild(group('ask', tr('ขอราคา', 'Request a quote'), s.budget ? tr('บอกงบที่เลือกไว้ แล้วร้านจัดและคิดราคาให้', 'Tell us the budget you chose and we will design to it.') : tr('ราคาขึ้นกับแบบและดอกไม้ ร้านแจ้งให้ทาง LINE', 'The price depends on the design. We reply on LINE.'), ask, !buy.length));
    if (!items.length) results.appendChild(none());
    ui.reveal(results);
  }
  function group(id, title, sub, items, eager) {
    /* a long list opens in parts, so the page stays quick; the part already open stays open while filters change */
    const n = open[id] || PART, g = LHF.cards.grid(items.slice(0, n), eager ? {} : { eager: false });
    const more = items.length > n ? h('div.shop-more', h('button.btn.btn-lg', { type: 'button', onClick: () => { open[id] = n + PART * 2; const at = g.children.length; const fresh = group(id, title, sub, items, eager); sec.replaceWith(fresh); ui.reveal(fresh); const c = fresh.querySelectorAll('.fc .cover')[at]; if (c) c.focus({ preventScroll: true }); } }, tr('ดูเพิ่ม ', 'Show more '), h('span.num', '(' + (items.length - n) + ')'))) : null;
    const sec = h('section.shop-group', { 'aria-labelledby': 'g-' + id }, h('div.shop-group-h', h('h2', { id: 'g-' + id }, title), h('p', sub)), g, more);
    return sec;
  }
  /* nothing matches: say which choice to loosen, and offer to make it */
  function none() {
    const tries = ['date', 'budget', 'colour', 'occasion'].filter((k) => s[k]).map((k) => ({ k, n: F.search(Object.assign({}, s, { [k]: '' })).length })).filter((x) => x.n).slice(0, 2);
    const NAME = { date: tr('ไม่ระบุวัน', 'any day'), budget: tr('ทุกราคา', 'any price'), colour: tr('ทุกสี', 'any colour'), occasion: tr('ทุกโอกาส', 'any occasion') };
    return h('div.none', h('h2.sh-t', tr('ยังไม่มีแบบที่ตรงทุกข้อ', 'Nothing matches all of that')), h('p.sh-s', tr('ลองผ่อนสักข้อ หรือให้ร้านจัดให้ตามงบ', 'Loosen one choice, or let us make it to your budget.')), h('div.row-acts', tries.map((x) => ui.btn(NAME[x.k] + ' · ' + nOf(x.n), { onClick: () => set({ [x.k]: '' }) })), ui.btn(t('nav.custom'), { href: R.href('/custom', { occasion: s.occasion }), className: 'btn-primary' })));
  }
  draw();
  return page;
};
