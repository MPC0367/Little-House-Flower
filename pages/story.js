/* ---- pages/story.js ---- */
/* =====================================================================
   STORY — only what is verified: the little studio, the card, the voice
   ===================================================================== */
LHF.pages.story = function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router;
  const quotes = LHF.posts.posts.filter((p) => p.type === 'reel' && !p.caption.startsWith('#') && /[ก-๙]/.test(p.caption.split('\n')[0])).slice(0, 3);
  return h('div.page.page-enter',
    h('div.wrap.plain', h('div.oc-hero.is-tall',
      h('div', h('h1.sh-t', t('story.title')), h('p.sh-s', t('story.p1')), h('p.sh-s', t('story.p2')), h('div.row-acts', ui.btn(t('nav.flowers'), { className: 'btn-primary btn-lg', href: R.href('/flowers') }), ui.btn(t('nav.instagram'), { className: 'btn-lg', href: R.href('/instagram') }))),
      LHF.img.pic('red_crown', { eager: true, pos: '50% 40%' })),
    h('section.band', h('div.sh', h('h2.sh-t', t('story.materials'))), h('ul.with', [['red_black', 'story.m1'], ['kitty', 'story.m2'], ['box_congrats', 'story.m3'], ['promo_bouquets', 'story.m4']].map(([k, s]) => h('li', LHF.img.pic(k, { decorative: true, pos: LHF.cards.crop(k) }), h('p', t(s)))))),
    h('section.band', h('div.sh', h('h2.sh-t', t('story.voice'))), h('div.voices', quotes.map((q) => h('a', { href: q.url, target: '_blank', rel: 'noopener' }, h('span', q.caption.split('\n')[0]), h('small', LHF.i18n.fmtDate(q.date, 'short') + ' · Instagram')))))));
};
