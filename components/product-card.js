/* ---- components/product-card.js ---- */
/* =====================================================================
   product card — one shape for every flower, so rows line up. The price
   line says at once whether it can be bought now or needs a quote.
   ===================================================================== */
LHF.cards = (function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, pick = (o) => LHF.i18n.pick(o), E = LHF.engine;
  const CROP = { white_rose: '58% 62%', lily_lisianthus: '42% 48%', kitty: '52% 45%', box_congrats: '58% 58%', basket_boxset: '46% 50%', wreath: '50% 42%', mothers_blue: '50% 60%', single_rose: '46% 55%' };
  /* 'buy': a price today and it can go in the bag. 'quote': the florist prices it. 'season': shown out of season */
  const mode = (p) => (p.availability === 'seasonal' ? 'season' : E.priceKind(p) === 'quote' || p.availability !== 'available' ? 'quote' : 'buy');
  const pictureOf = (p) => { if (p.image) return p.image; const l = LHF.looks.forProduct(p.id); return l ? l.image : null; };
  const isIllustration = (p) => !p.image && !!LHF.looks.forProduct(p.id);
  const OCC = { wedding: 'look_bridal', congratulations: 'white_rose', love: 'red_crown', graduation: 'single_rose', mothers: 'look_garland', valentine: 'red_black' };
  const occasionPic = (o) => OCC[o.id] || o.image;
  const crop = (key) => CROP[key] || '50% 45%';
  function flowersLine(p) { return (p.flowers || []).slice(0, 3).map((f) => pick(LHF.catalog.flower(f) || {})).filter(Boolean).join('\u00a0· '); }
  function price(p) {
    const m = mode(p);
    if (m === 'buy') return h('span.fc-price', p.pricing === 'tiers' ? [LHF.i18n.fmtPrice(p.price), h('small', tr(' ต่อช่อ · ซื้อเยอะถูกลง', ' each · less for more'))] : LHF.i18n.fmtPrice(p.price));
    return h('span.fc-price.is-quote', m === 'season' ? tr('พรีออเดอร์ตามเทศกาล', 'Seasonal pre-order') : t('price.quote'));
  }
  function card(p, opts) {
    opts = opts || {};
    const key = pictureOf(p), name = pick(p.name);
    const media = h('div.fc-media', key ? ui.mediaStatus(LHF.img.pic(key, { eager: opts.eager, pos: crop(key) }), { nestedControl: true }) : null, isIllustration(p) ? h('span.fc-note', tr('ภาพตัวอย่าง', 'Illustration')) : null);
    return h('article.fc', { 'data-id': p.id }, media,
      mode(p) === 'buy' ? h('button.fc-add', { type: 'button', 'aria-label': t('product.reserve') + ': ' + name, title: t('product.reserve'), onClick: () => LHF.bag.add(p.id, 1, { from: media }) }, ui.icon('plus', 20)) : null,
      h('div.fc-body', h('h3.fc-name', name), h('p.fc-meta', [p.size ? ui.sizeLabel(p) : '', flowersLine(p)].filter(Boolean).join('\u00a0· ')), price(p)),
      h('a.cover', { href: R.href('/flowers/' + p.slug), 'aria-label': name }));
  }
  const grid = (products, opts) => h('div.fc-grid', { 'data-reveal-group': true }, products.map((p, i) => card(p, Object.assign({ eager: i < 2 }, opts))));
  return { card, grid, mode, pictureOf, isIllustration, crop, flowersLine, price, occasionPic };
})();
