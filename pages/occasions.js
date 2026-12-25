/* ---- pages/occasions.js ---- */
/* =====================================================================
   OCCASIONS — a photograph for each, and one page per occasion
   ===================================================================== */
LHF.pages.occasions = function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), R = LHF.router, pick = (o) => LHF.i18n.pick(o), C = LHF.catalog;
  return h('div.page.page-enter', h('div.wrap.plain',
    h('div.shop-head', h('h1.sh-t', tr('ให้ในโอกาสไหน', 'What is the occasion?')), h('p.sh-s', tr('เลือกโอกาส แล้วดูแบบที่ลูกค้าสั่งบ่อย', 'Choose one to see what people order most for it.'))),
    h('div.oc-grid', { 'data-reveal-group': true }, C.occasions.map((o, i) => {
      const n = C.filter({ occasion: o.id, includeSeasonal: true }).length, key = LHF.cards.occasionPic(o), seasonal = o.seasonal || o.id === 'valentine';
      return h('article.oc', LHF.img.pic(key, { decorative: true, eager: i < 4, pos: LHF.cards.crop(key) }), h('div.oc-t', h('h2', pick(o)), h('p', seasonal ? tr('เปิดพรีออเดอร์ก่อนถึงวันทุกปี', 'Pre-orders open ahead of the day') : n ? t(n === 1 ? 'occ.count1' : 'occ.count', { n }) : tr('สั่งทำตามงบ', 'Made to your budget'))), h('a.cover', { href: R.href('/occasions/' + o.id), 'aria-label': pick(o) }));
    }))));
};
LHF.pages.occasion = function (params) {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, pick = (o) => LHF.i18n.pick(o), C = LHF.catalog;
  const o = C.occasion(params.id);
  if (!o) return LHF.pages.notfound();
  const key = LHF.cards.occasionPic(o), items = C.filter({ occasion: o.id, includeSeasonal: true }).sort((a, b) => (LHF.cards.mode(a) === 'buy' ? 0 : 1) - (LHF.cards.mode(b) === 'buy' ? 0 : 1) || a.order - b.order);
  const looks = LHF.looks.looks.filter((l) => !l.real && (o.id === 'wedding' ? l.shape === 'wedding' : o.id === 'sympathy' ? l.shape === 'wreath' : false));
  return h('div.page.page-enter', h('div.wrap.plain',
    h('nav.crumb', { 'aria-label': tr('ทางกลับ', 'Back') }, h('a.tlink', { href: R.href('/occasions') }, ui.icon('back', 16), tr('ทุกโอกาส', 'All occasions'))),
    h('div.oc-hero', h('div', h('h1.sh-t', pick(o)), h('p.sh-s', pick(o.blurb)), o.seasonal ? h('p.small.muted', t('occ.seasonalNote') + ' · ' + o.seasonal.split('-').reverse().join('/')) : null, h('div.row-acts', ui.btn(tr('ออกแบบตามงบ', 'Build one to your budget'), { className: 'btn-primary btn-lg', href: R.href('/custom', { occasion: o.id }) }), ui.btn(tr('ปรึกษาร้าน', 'Ask the shop'), { className: 'btn-lg', icon: 'line', href: LHF.data.shop.lineUrl, target: '_blank' }))), LHF.img.pic(key, { eager: true, decorative: true, pos: LHF.cards.crop(key) })),
    items.length ? h('section.band', h('div.sh', h('h2.sh-t', o.listTitle ? pick(o.listTitle) : tr('แบบที่ร้านจัดให้', 'Our designs'))), LHF.cards.grid(items)) : null));
};
