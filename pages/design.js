/* ---- pages/design.js ---- */
/* =====================================================================
   BUILD YOUR OWN — pick a finished picture, say what should change, set a
   budget. The picture is always one whole image (data/looks.js); what is
   typed becomes a request for the florist and never edits the picture.
   ===================================================================== */
LHF.pages.custom = function (params, query) {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, pick = (o) => LHF.i18n.pick(o), C = LHF.catalog, K = LHF.looks, fmt = LHF.i18n.fmtPrice;
  const saved = LHF.store.draft().custom || {}, asked = query.product && C.byId(query.product);
  let c = { style: 'bouquet', look: 'pink', fromProduct: '', occasion: '', budgetTier: '', budgetCustom: '', feel: '', flowers: [], notes: '', hasReference: false };
  Object.keys(c).forEach((k) => { if (saved[k] != null) c[k] = saved[k]; });
  if (!K.shape(c.style)) c.style = 'bouquet';
  if (query.look && K.byId(query.look)) { const l = K.byId(query.look); c.look = l.id; c.style = l.shape; c.fromProduct = ''; }
  if (asked) { const l = K.forProduct(asked.id); c.fromProduct = asked.id; c.style = K.shape(asked.category) ? asked.category : 'bouquet'; const past = LHF.cards.mode(asked) === 'season' && K.forShape(c.style); /* last season's poster has old prices on it: open on a clean picture */
    c.look = l ? l.id : past ? (past.find((x) => (asked.colors || []).includes(x.tone)) || past[0]).id : ''; }
  if (query.occasion && C.occasion(query.occasion)) { c.occasion = query.occasion; if (query.occasion === 'sympathy' && !saved.look && !asked) { c.style = 'wreath'; c.look = 'wreath-soft'; } if (query.occasion === 'wedding' && !saved.look && !asked) { c.style = 'wedding'; c.look = 'bridal-white'; } }
  if (!c.fromProduct && !K.byId(c.look)) c.look = K.forShape(c.style)[0].id;
  if (K.byId(c.look) && K.byId(c.look).shape !== c.style && !c.fromProduct) c.look = K.forShape(c.style)[0].id;

  /* choices are remembered as they are made; it joins the bag only on "put it in the bag" */
  const keep = (patch) => { Object.assign(c, patch); const d = LHF.store.draft(); LHF.store.setDraft({ custom: Object.assign({}, c, { ready: !!(d.custom && d.custom.ready) }) }); };
  const inBag = () => { const d = LHF.store.draft(); return LHF.engine.hasBrief(d); };

  const pic = h('div.ds-pic'), cap = h('p.tone-cap', { 'aria-live': 'polite' }), shapes = h('div.types'), tones = h('div.ds-looks', { role: 'group', 'aria-label': tr('ภาพให้เลือก', 'Pictures to choose from') });
  let shown = '';
  function showPic() {
    const l = K.byId(c.look), p = c.fromProduct && C.byId(c.fromProduct), key = (l && l.image) || (p && p.image);
    if (key !== shown) { const old = Array.from(pic.children), next = key ? LHF.img.pic(key, { eager: true, pos: LHF.cards.crop(key) }) : h('div.pic'); pic.appendChild(next); if (old.length) next.classList.add('pic-in'); setTimeout(() => old.forEach((x) => x.remove()), 520); shown = key; }
    const real = l ? l.real : true, src = l && l.product ? C.byId(l.product) : p, buy = src && real && LHF.cards.mode(src) === 'buy';
    U.empty(cap).append(real ? tr('ผลงานจริงของร้าน', 'A real piece from the shop') : tr('ภาพตัวอย่าง ร้านยืนยันดอกไม้จริงก่อนจัด', 'Illustration. We confirm the real flowers before arranging.'), ...(buy ? [' ', tr('ช่อในภาพ ', 'As pictured: '), h('a.link', { href: R.href('/flowers/' + src.slug) }, LHF.ui.priceLabel(src))] : []));
  }
  function drawShapes() { U.empty(shapes).append(...K.shapes.map((x) => h('button.type', { type: 'button', 'aria-pressed': c.style === x.id, onClick: () => { keep({ style: x.id, look: K.forShape(x.id)[0].id, fromProduct: '' }); drawAll(); const b = U.qsa('.type', shapes).find((y) => y.getAttribute('aria-pressed') === 'true'); if (b) b.focus({ preventScroll: true }); } }, pick(x)))); }
  function drawLooks() {
    const list = K.forShape(c.style), p = c.fromProduct && C.byId(c.fromProduct);
    U.empty(tones).append(...(p && !K.forProduct(p.id) && p.image && LHF.cards.mode(p) !== 'season' ? [tile({ id: '', image: p.image, th: p.name.th, en: p.name.en, real: true }, true)] : []), ...list.map((l) => tile(l, c.look === l.id)));
  }
  function tile(l, on) { return h('button.ds-look', { type: 'button', 'aria-pressed': on, onClick: (e) => { if (l.id) { keep({ look: l.id, fromProduct: '' }); } drawLooks(); showPic(); const b = U.qs('.ds-look[aria-pressed="true"]', tones); if (b) b.focus({ preventScroll: true }); } }, LHF.img.el(l.image, { alt: '' }), h('span', pick(l))); }

  const flowers = Object.entries(C.flowers).filter(([id, f]) => !f.more && !['banknotes', 'soap_rose'].includes(id));
  const chips = h('div.ds-chips', { role: 'group', 'aria-label': tr('ดอกไม้ที่อยากได้', 'Flowers you would like') });
  function drawChips() { U.empty(chips).append(...flowers.map(([id, f]) => { const on = c.flowers.includes(id); return h('button.chip2', { type: 'button', 'aria-pressed': on, disabled: !on && c.flowers.length >= 4, onClick: (e) => { keep({ flowers: on ? c.flowers.filter((x) => x !== id) : c.flowers.concat(id) }); const i = Array.from(chips.children).indexOf(e.currentTarget); drawChips(); chips.children[i].focus({ preventScroll: true }); } }, pick(f)); })); }

  const tiers = LHF.data.bookingDefaults.budgetTiers, budget = h('div.ds-budget', { role: 'radiogroup', 'aria-labelledby': 'ds-b' }), err = h('p.field-err', { role: 'alert', hidden: true });
  function drawBudget() { U.empty(budget).append(...tiers.map((x) => { const on = c.budgetTier === x.id; return h('label.pick', { class: on ? 'is-on' : '' }, h('input', { type: 'radio', name: 'budget', value: x.id, checked: on, onChange: () => { keep({ budgetTier: x.id, budgetCustom: '' }); err.hidden = true; budget.classList.remove('is-error'); budget.removeAttribute('aria-invalid'); U.qsa('.pick', budget).forEach((y) => y.classList.toggle('is-on', y.querySelector('input').checked)); } }), LHF.finder.range(x)); })); }
  const feel = h('input.input', { maxlength: 120, value: c.feel, placeholder: tr('เช่น กระดาษขาว ริบบิ้นแดงเข้ม', 'e.g. white paper, dark red ribbon'), onInput: (e) => keep({ feel: e.target.value }) });
  const notes = h('textarea.textarea', { rows: 3, maxlength: 400, placeholder: c.style === 'wreath' ? tr('ชื่อผู้วายชนม์ วัด ศาลา เวลาสวด และข้อความบนป้าย', 'Name of the deceased, temple, sala, prayer time and the ribbon wording') : tr('เช่น ช่อสูงไม่เกิน 60 ซม. ไม่เอาดอกไม้กลิ่นแรง', 'e.g. no taller than 60 cm, nothing strongly scented'), onInput: (e) => keep({ notes: e.target.value }) });
  notes.value = c.notes;
  const occ = LHF.choose({ value: c.occasion, label: tr('โอกาส', 'Occasion'), options: [['', tr('ไม่ระบุ', 'Not sure yet')]].concat(C.occasions.map((o) => [o.id, pick(o)])), onPick: (v) => keep({ occasion: v }) });
  const ref = h('label.check', h('input', { type: 'checkbox', checked: c.hasReference, onChange: (e) => keep({ hasReference: e.target.checked }) }), h('span.box', ui.icon('check')), h('span', tr('มีรูปตัวอย่าง จะส่งให้ร้านในแชต LINE', 'I have a reference photo and will send it in the LINE chat')));

  const submit = h('button.btn.btn-primary.btn-lg', { type: 'button', onClick: done }, ui.icon('bag', 20), inBag() ? tr('บันทึกการแก้ไข', 'Save changes') : tr('ใส่ตะกร้าเพื่อขอราคา', 'Add to bag for a quote'));
  function done() {
    if (!c.budgetTier) { err.hidden = false; err.textContent = tr('เลือกงบก่อนนะคะ ร้านจะได้จัดให้พอดี', 'Choose a budget so we can design to it.'); budget.classList.add('is-error'); budget.setAttribute('aria-invalid', 'true'); const f = budget.querySelector('input'); f.focus(); budget.scrollIntoView({ block: 'center', behavior: U.reducedMotion() ? 'auto' : 'smooth' }); return; }
    const d = LHF.store.draft();
    LHF.store.setDraft({ type: 'custom', items: d.items || [], custom: Object.assign({}, c, { ready: true }) });
    const btn = Array.from(U.qsa('.bag-btn')).find((b) => b.offsetParent !== null), look = K.byId(c.look), m = look && LHF.img.meta(look.image);
    LHF.butterfly.fly(pic, btn, { carry: m ? (m.srcset ? m.srcset.split(' ')[0] : m.src) : '' }).then(() => { if (btn && btn.isConnected) btn.classList.add('is-hit'); });
    setTimeout(() => R.navigate('/order', { step: 'when' }), U.reducedMotion() ? 0 : 1100);
    submit.disabled = true;
  }
  function drawAll() { drawShapes(); drawLooks(); showPic(); }
  drawAll(); drawChips(); drawBudget();
  const part = (id, title, ...body) => h('section.ds-part', { 'aria-labelledby': id }, h('h2', { id }, title), body);
  return h('div.page.page-enter', h('div.wrap.ds',
    h('div.ds-side', h('div.ds-stage', pic, cap)),
    h('div.ds-form',
      h('div', h('h1.sh-t', t('nav.custom')), h('p.sh-s', tr('เลือกภาพที่ใกล้ใจ บอกงบ แล้วร้านเสนอราคาทาง LINE ยังไม่มีค่าใช้จ่าย', 'Choose the picture closest to what you want and set a budget. We send a price on LINE. Nothing to pay yet.'))),
      part('ds-a', tr('เลือกแบบ', 'Choose a design'), shapes, tones),
      part('ds-b', tr('งบต่อชิ้น', 'Budget for each piece'), budget, err),
      part('ds-c', tr('อยากให้ปรับตรงไหน', 'What should we change?'), h('p.small.muted', tr('ไม่บังคับ ภาพด้านบนไม่เปลี่ยนตาม แต่ร้านอ่านทุกข้อ', 'Optional. The picture won’t change, but the florist reads everything.')), h('label.field', h('span.label', tr('สีกระดาษ ริบบิ้น หรือดอกไม้', 'Paper, ribbon or flower colours')), feel), h('div.field', h('span.label', tr('ดอกไม้ที่อยากได้ (เลือกได้ 4 ชนิด)', 'Flowers you would like (up to 4)')), chips), h('div.field-row', h('div.field', h('span.label', { 'aria-hidden': 'true' }, tr('โอกาส', 'Occasion')), occ)), h('label.field', h('span.label', tr('ถึงร้าน', 'Note to the florist')), notes), ref),
      h('div.ds-go', submit, h('a.tlink', { href: LHF.data.shop.lineUrl, target: '_blank', rel: 'noopener' }, ui.icon('line', 18), tr('คุยกับร้านก่อน', 'Talk to the shop first'))))));
};
