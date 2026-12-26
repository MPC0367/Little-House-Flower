/* ---- pages/home.js ---- */
/* =====================================================================
   HOME — one photograph, three questions, then flowers.
   ===================================================================== */
LHF.pages = LHF.pages || {};
LHF.pages.home = function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, C = LHF.catalog, F = LHF.finder, S = LHF.data.shop, pick = (o) => LHF.i18n.pick(o);
  const head = (title, sub, link) => h('div.sh', { 'data-reveal': true }, h('div', h('h2.sh-t', ui.phrases ? ui.phrases(title) : title), sub ? h('p.sh-s', sub) : null), link || null);

  /* ---- the first screen ---- */
  const lead = C.byId('red-black'), q = { occasion: '', date: '', budget: '' };
  const go = h('a.btn.btn-primary.btn-lg', { href: '#/flowers' });
  const asks = h('div.asks');
  const of = (k) => (v) => F.search(Object.assign({}, q, { [k]: v })).length;
  const pickOne = (patch, i) => { Object.assign(q, patch); drawFinder(); asks.children[i].focus({ preventScroll: true }); };
  function drawFinder() {
    U.empty(asks).append(F.askOccasion(q.occasion, (v) => pickOne({ occasion: v }, 0), of('occasion')), F.askDate(q.date, (v) => pickOne({ date: v }, 1)), F.askBudget(q.budget, (v) => { q.budget = v; drawGo(); }, of('budget')));
    drawGo();
  }
  function drawGo() {
    const n = F.search(q).length;
    go.href = R.href('/flowers', { occasion: q.occasion, date: q.date, budget: q.budget });
    U.empty(go).append(n ? tr('ดูดอกไม้ ' + n + ' แบบ', 'See ' + n + (n === 1 ? ' design' : ' designs')) : tr('ดูตัวเลือกอื่น', 'See other options'), ui.icon('arrow', 18));
  }
  drawFinder();
  const heroPic = LHF.img.pic('red_black', { eager: true, pos: '50% 42%' });
  const hero = h('section.hero2',
    h('div.hero2-text',
      h('h1.hero2-t', { 'data-autofocus': null }, tr([h('span.phrase', 'ดอกไม้สดจัดมือ'), ' ', h('span.phrase', 'ส่งถึงคนที่คุณนึกถึง')], ['Fresh flowers, made by hand', ' ', h('em', 'for someone you’re thinking of')])),
      h('p.hero2-s', tr('ร้านดอกไม้ย่านรัตนาธิเบศร์ นนทบุรี ส่งในนนทบุรีและกรุงเทพฯ หรือแวะมารับที่ร้าน เขียนการ์ดให้ฟรี', 'A florist in Rattanathibet, Nonthaburi. We deliver in Nonthaburi and Bangkok, or you can collect. The message card is free.')),
      h('div.row-acts', ui.btn(t('nav.flowers'), { href: R.href('/flowers'), className: 'btn-primary btn-lg' }), ui.btn(t('nav.custom'), { href: R.href('/custom'), className: 'btn-lg' }))),
    h('div.hero2-pic', heroPic, h('a.hero2-tag.glass', { href: R.href('/flowers/' + lead.slug) }, h('span', pick(lead.name)), LHF.cards.price(lead), ui.icon('arrow', 18))),
    h('div.finder', { role: 'group', 'aria-label': tr('หาดอกไม้', 'Find flowers') }, asks, go));
  const soonest = h('p.hero2-soon', ui.icon('calendar', 18), h('span', tr('สั่งตอนนี้ รับได้เร็วสุด ', 'Order now for '), h('b', LHF.i18n.fmtDate(F.earliest(), 'weekday')), tr(' ร้านยืนยันคิวอีกครั้งทาง LINE', ' at the earliest. We confirm the day on LINE.')));

  /* ---- flowers that can be ordered now ---- */
  const ready = C.products.filter((p) => LHF.cards.mode(p) === 'buy').sort((a, b) => a.order - b.order);
  const shown = ready.length ? ready : C.featured();
  const rest = C.filter({}).length - ready.length;
  const products = LHF.cards.grid(shown);
  if (ready.length && rest > 0) products.appendChild(h('a.fc-more', { href: R.href('/flowers') }, h('b', '+' + rest), h('span', tr('แบบที่ร้านคิดราคาให้ เช่น กระเช้า พวงหรีด ช่อเจ้าสาว', 'more designs priced for you: baskets, wreaths, bridal bouquets')), h('span.tlink', tr('ดูทั้งหมด', 'See them all'), ui.icon('arrow', 16))));

  /* ---- occasions: the name you point at brings its photograph ---- */
  const occ = F.search ? C.occasions.filter((o) => !['valentine', 'mothers'].includes(o.id)) : [];
  const stage = h('div.occ-stage', { 'aria-hidden': 'true' }, occ.map((o, i) => { const key = LHF.cards.occasionPic(o); const p = LHF.img.pic(key, { decorative: true, pos: LHF.cards.crop(key) }); p.classList.toggle('is-on', i === 0); return p; }));
  const list = h('ul.occ-names', occ.map((o, i) => { const key = LHF.cards.occasionPic(o); const show = () => { Array.from(stage.children).forEach((x, k) => x.classList.toggle('is-on', k === i)); Array.from(list.children).forEach((x, k) => x.classList.toggle('is-on', k === i)); }; return h('li', { class: i === 0 ? 'is-on' : '' }, h('a', { href: R.href('/occasions/' + o.id), onPointerenter: show, onFocus: show }, h('span.occ-thumb', LHF.img.pic(key, { decorative: true, pos: LHF.cards.crop(key) })), h('span.occ-n', pick(o)), ui.icon('arrow', 22))); }));

  /* ---- build your own: a tone brings a finished bouquet ---- */
  const TONES = ['pink', 'white-rose', 'box-blue', 'pastel', 'box-sun', 'red-cream'].map(LHF.looks.byId);
  let tone = TONES[0];
  const tonePic = h('div.tone-pic'), toneCap = h('p.tone-cap', { 'aria-live': 'polite' }), toneGo = ui.btn(tr('ออกแบบต่อจากภาพนี้', 'Start from this one'), { href: '#/custom', className: 'btn-primary btn-lg', iconRight: 'arrow' });
  const toneRow = h('div.tones', { role: 'group', 'aria-label': tr('เลือกโทนสี', 'Choose a tone') }, TONES.map((l) => h('button.tone', { type: 'button', 'aria-pressed': l === tone, 'data-id': l.id, onClick: () => showTone(l) }, h('i', { style: { background: 'linear-gradient(135deg,' + l.swatch[0] + ' 0 50%,' + l.swatch[1] + ' 50%)' } }), h('span', pick(l)))));
  function showTone(l) {
    tone = l; const next = LHF.img.pic(l.image, { pos: LHF.cards.crop(l.image), eager: tonePic.children.length > 0 }), old = Array.from(tonePic.children);
    tonePic.appendChild(next); if (old.length) next.classList.add('pic-in'); setTimeout(() => old.forEach((x) => x.remove()), 520);
    U.qsa('.tone', toneRow).forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === l.id));
    toneCap.textContent = l.real ? tr('ผลงานจริงของร้าน', 'A real bouquet from the shop') : tr('ภาพตัวอย่าง ร้านยืนยันดอกไม้จริงให้ก่อนจัด', 'Illustration. We confirm the real flowers before arranging.');
    toneGo.href = R.href('/custom', { look: l.id });
  }
  showTone(tone);

  /* ---- how an order goes ---- */
  const steps = [
    [tr('เลือกดอกไม้และวันที่', 'Choose flowers and a day'), tr('แก้ตะกร้าได้จนกว่าจะพอใจ แล้วค่อยกรอกชื่อผู้รับ', 'Change the bag as much as you like before filling anything in.')],
    [tr('ส่งออเดอร์ทาง LINE', 'Send it on LINE'), tr('ระบบพิมพ์รายละเอียดไว้ให้ครบ คุณแค่กดส่ง', 'The message is written for you. Tap send.')],
    [tr('ร้านยืนยันคิวและยอดรวม', 'We confirm the day and the total'), tr('รวมค่าส่งตามระยะทาง แล้วค่อยชำระเงิน', 'Including delivery by distance. You pay after that.')],
    [tr('จัดเสร็จ ส่งถึงมือหรือมารับ', 'Made, then delivered or collected'), tr('เปิดหมายเลขออเดอร์ดูขั้นตอนได้ในหน้าติดตาม', 'Look up your order number any time on the tracking page.')],
  ];

  /* the shop's own reels, opened in the same viewer as the work page */
  const reels = LHF.posts.posts.filter((p) => ['file', 'embed'].includes(LHF.posts.clip(p))), work = ['reel_couple', 'reel_10k', 'reel_safe', 'reel_3k', 'reel_51k', 'reel_grad', 'reel_19k', 'reel_love', 'reel_200roses'].map((k) => reels.find((p) => p.images[0] === k)).filter(Boolean).slice(0, 6);
  const page = h('div.home',
    h('div.wrap.hero2-wrap', hero, soonest),
    h('section.wrap.band', head(ready.length ? tr('พร้อมสั่ง ราคาชัดเจน', 'Ready to order, price included') : tr('แบบของร้าน', 'Our designs'), ready.length ? tr('ราคานี้ถึง ', 'Prices valid until ') + LHF.i18n.fmtDate(LHF.data.policies.priceValidUntil) + tr(' ยังไม่รวมค่าส่ง', ', delivery not included') : tr('บอกงบกับวันที่ แล้วร้านคิดราคาให้', 'Tell us your budget and day, and we will price it.')), products),
    h('section.wrap.band', head(tr('ให้ในโอกาสไหน', 'What is the occasion?')), h('div.occ-pick', list, stage)),
    h('section.band.build', h('div.wrap.build-in', h('div.build-text', h('h2.sh-t', tr([h('span.phrase', 'มีโทนในใจ'), ' ', h('span.phrase', 'ให้ร้านจัดให้')], 'Have a tone in mind? We’ll make it.')), h('p.sh-s', tr('เลือกภาพที่ใกล้เคียง บอกงบ แล้วร้านเสนอราคากลับทาง LINE เปลี่ยนสีกระดาษและริบบิ้นได้', 'Pick the picture closest to it and tell us your budget. We reply with a price on LINE. Paper and ribbon colours can change.')), toneRow, h('div.row-acts', toneGo)), h('div.build-pic', tonePic, toneCap))),
    h('section.wrap.band', head(tr('สั่งแล้วเป็นยังไงต่อ', 'What happens after you order')), h('ol.how', { 'data-reveal-group': true }, steps.map(([a, b], i) => { const li = h('li', h('h3', a), h('p', b)); li.prepend(LHF.fig.make(['bouquet', 'line', 'day', 'door'][i], li)); return li; }))),
    h('section.band', h('div.wrap', head(tr('จากมือร้านถึงมือผู้รับ', 'Made here, held there'), null, ui.link(R.href('/instagram'), tr('ดูผลงานทั้งหมด', 'See all our work')))), h('div.work', { role: 'group', 'aria-label': tr('คลิปผลงานของร้าน', 'Clips of our work') }, work.map((p, i) => h('button.work-i', { type: 'button', 'aria-label': tr('ดูคลิป: ', 'Watch: ') + pick(p.label), onClick: (e) => LHF.viewer.open(work, i, e.currentTarget) }, LHF.img.pic(p.images[0], { ratio: '3/4', decorative: true }), h('span.clip-play', { 'aria-hidden': 'true' }, ui.icon('play')))))),
    h('section.wrap.band', h('div.visit', h('div', h('h2.sh-t', tr('แวะมาที่ร้าน', 'Come by the shop')), h('p.sh-s', pick(S.address)), h('p.visit-open', ui.openBadge(), h('span', t('strip.hours'))), h('div.row-acts', ui.btn(tr('เปิดแผนที่', 'Open the map'), { href: S.mapsUrl, target: '_blank', icon: 'map', className: 'btn-primary' }), ui.btn(tr('ทัก LINE', 'Message on LINE'), { href: S.lineUrl, target: '_blank', icon: 'line' }))),
      h('dl.visit-facts', h('div', h('dt', tr('มารับเอง', 'Collect')), h('dd', tr('ไม่มีค่าส่ง เลือกช่วงเวลาได้ตอนสั่ง', 'No fee. Choose a time when you order.'))), h('div', h('dt', tr('ให้ร้านส่ง', 'Delivery')), h('dd', tr('นนทบุรีและกรุงเทพฯ ด้วย Lalamove คิดตามระยะทาง', 'Nonthaburi and Bangkok by Lalamove, charged by distance.'))), h('div', h('dt', tr('ด่วนวันนี้', 'Needed today')), h('dd', tr('ทัก LINE หรือโทรถามคิวก่อน ใช้เวลา 3–4 ชั่วโมง', 'Ask on LINE or call first. Allow 3–4 hours.')))))));
  return page;
};
