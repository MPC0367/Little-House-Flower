/* What SPINE's preview needs to know about this website (cms/preview-words.js). Both are loaded only for ?spine-preview=1, before
   everything else of the page, and do nothing outside SPINE's frame. */
(function () {
  'use strict';
  if (window.parent === window) return;
  var d = document, lang = /[?&]lang=th(&|$)/.test(location.search) ? 'th' : 'en';
  /* SPINE names Thai only; the website by itself would start in Thai */
  d.documentElement.lang = lang;
  history.replaceState(history.state, '', location.pathname + '?spine-preview=1&lang=' + lang + location.hash);
  /* what is typed or chosen in the frame is forgotten with it: a visitor's own bag on this computer is neither read nor changed */
  var kept = new WeakMap(), mine = function (s) { if (!kept.has(s)) kept.set(s, {}); return kept.get(s); }, S = Storage.prototype;
  S.getItem = function (k) { var m = mine(this); return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; };
  S.setItem = function (k, v) { mine(this)[k] = String(v); };
  S.removeItem = function (k) { delete mine(this)[k]; };
  /* no opening film and nothing that glides: the words are there at once */
  var ask = window.matchMedia;
  window.matchMedia = function (q) { return /prefers-reduced-motion: *reduce/.test(q) ? { matches: true, media: q, addEventListener: function () {}, removeEventListener: function () {}, addListener: function () {}, removeListener: function () {} } : ask.call(window, q); };

  /* cms/preview-words.js begins once the page's own program has drawn: it looks for this sign on <main> */
  var drawn = function () { var m = d.getElementById('main'); if (m && m.children.length) { m.__reactDrawn = true; return true; } return false; };
  var wait = setInterval(function () { if (drawn()) clearInterval(wait); }, 30);

  /* the program writes some lines from several texts, "Red Rose · Eucalyptus": each gets a piece of its own here, so each can be found. It looks the same */
  var LINES = '.fc-meta,.kv dd,.book-summary .row > span,.bag-line-meta,.mtile small,.lookup-row .tiny';
  var part = function (n) { for (var m; n && (m = /( · |, | × |: | \()/.exec(n.nodeValue));) { var at = m.index; n = n.splitText(at || m[0].length); if (at) n = n.splitText(m[0].length); } };
  var parts = function (el) { if (el.nodeType !== 1) return; [].concat(el.matches(LINES) ? [el] : [], [].slice.call(el.querySelectorAll(LINES))).forEach(function (x) { [].slice.call(x.childNodes).forEach(function (n) { if (n.nodeType === 3) part(n); }); }); };
  new MutationObserver(function (list) { list.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) parts(n); else if (n.nodeType === 3 && !m.previousSibling && !m.nextSibling) parts(m.target); }); }); }).observe(d.documentElement, { childList: true, subtree: true });

  /* where each text shows: its page is in the list SPINE reads (link); what needs more than its page is said here */
  var links = {};
  fetch(new URL('registry.json', d.currentScript.src), { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) { j.fields.forEach(function (f) { links[f.key] = f.link; }); }).catch(function () {});
  var ready = function () { return typeof LHF !== 'undefined' && !!LHF.ui && !!LHF.router; };
  var one = function (s) { return d.querySelector(s); }, press = function (s) { var b = typeof s === 'string' ? one(s) : s; if (b) b.click(); return !!b; };
  var go = function (hash) { if (ready()) LHF.ui.closeSheet(); if (location.hash === hash) return false; location.hash = hash; return true; };
  var then = function (hash, fn) { go(hash); setTimeout(fn, 160); return true; };
  var sample = function (more) {
    var day = LHF.finder.earliest(3), b = { type: 'product', items: [{ productId: 'white-rose', qty: 2 }], date: day, windowId: 'd2', windowLabel: '12:00–15:00', fulfil: 'delivery', address: { line: '1 Sample Road', district: 'Sample', province: 'bangkok', note: '' }, customer: { name: 'Sample', phone: '0810000000' }, recipient: { name: 'Sample', phone: '0820000000' }, card: { message: 'Sample' }, custom: null };
    for (var k in more) b[k] = more[k];
    LHF.store.setDraft(b);
  };
  var step = function (name, more, fn) { sample(more); go('#/404'); return then('#/order?step=' + name, fn || function () {}); };
  var next = function () { press('#main .book-nav .btn-primary'); };
  var product = function (test) { var p = LHF.catalog.products.filter(test)[0]; return p ? '#/flowers/' + p.slug : null; };
  var post = function (test) { var p = LHF.posts.posts.filter(test)[0]; return p ? '#/instagram?post=' + p.id : null; };
  var written = function () { return step('review', {}, function () { var c = one('#main .check input[type=checkbox]'); if (c) { c.checked = true; next(); } }); };
  /* a choice of the finder that no design fits */
  var none = function () { var c = LHF.catalog, b = LHF.finder.BUDGETS, i, j, k; for (i = 0; i < c.occasions.length; i++) for (j = 0; j < b.length; j++) for (k = 0; k < c.categories.length; k++) { var q = { occasion: c.occasions[i].id, budget: b[j].id, type: c.categories[k].id }; if (!LHF.finder.search(q).length) return '#/flowers?type=' + q.type + '&occasion=' + q.occasion + '&budget=' + q.budget; } return null; };
  var BRIEF = { style: 'bouquet', look: 'pink', budgetTier: 'b2', feel: '', flowers: ['lily'], notes: '', occasion: 'love', hasReference: true };
  /* [key, what shows it]: a page's address, or something to do; the first that fits counts */
  var WAYS = [
    [/^post\.(.+)$/, function (m) { return post(function (p) { return p.id === m[1]; }); }], [/^ig\.(views|likes)$/, function (m) { return post(function (p) { return p[m[1]]; }); }],
    [/^ig\.(open|reelOpen)$/, function (m) { return post(function (p) { return (p.type === 'reel') === (m[1] === 'reelOpen'); }); }], [/^ig\.similar$/, function () { return post(function (p) { return !p.productId; }); }],
    [/^ig\.order$/, function () { return post(function (p) { var x = p.productId && LHF.catalog.byId(p.productId); return x && x.availability === 'available'; }); }],
    [/^ig\.less$/, function () { return then(post(function (p) { return p.caption.length > 300; }), function () { press('.cap-toggle'); }); }],
    [/^home\.meaning\./, '#/meanings'], [/^home\.held\./, '#/instagram'], [/^(home\.dist\.map|nav\.reserve)$/, '#/contact'], [/^done\.call$/, '#/order/done/none'],
    [/^page\.flowers\.(nothing-matches|loosen)/, none], [/^(product\.similar$|page\.product-card\.seasonal)/, '#/flowers/mothers-day-garland'], [/^product\.(photo|request)$/, '#/flowers/flower-bouquet-50'],
    [/^(nav\.close|more)$/, function () { return then(location.hash || '#/', function () { if (!one('.menu-sheet')) press('.menu-btn'); }); }],
    [/^page\.finder\.any-day-2$/, function () { return then('#/flowers?date=' + LHF.finder.earliest(3), function () { press('.asks button.ask'); }); }],
    [/^page\.design\.add-to-bag/, function () { LHF.store.clearDraft(); go('#/404'); return then('#/custom', function () {}); }],
    [/^book\.err\.(window|check)$/, function () { return step('how', { windowId: null, address: {} }, next); }], [/^book\.when\.window$/, function () { return step('how'); }], [/^book\.review\.address$/, function () { return written(); }],
    [/^design\.([^.]+)\./, function (m) { return product(function (p) { return p.id === m[1]; }); }],
    [/^flower\.([^.]+)$/, function (m) { return links['flower.' + m[1] + '.meaning'] ? '#/meanings' : product(function (p) { return (p.flowers || []).indexOf(m[1]) >= 0; }) || '#/custom'; }],
    [/^occasion\.([^.]+)\.(about|list)$/, function (m) { return '#/occasions/' + m[1]; }],
    [/^occ\.seasonalNote$/, '#/occasions/mothers'], [/^page\.occasions\.(all-occasions|build-one|ask-the-shop|our-designs)/, '#/occasions/love'],
    [/^look\.(.+)$/, function (m) { return '#/custom?look=' + m[1]; }],
    [/^page\.product\.poster/, '#/flowers/mothers-day-garland'], [/^page\.product\.pre-orders/, function () { return product(function (p) { return p.availability === 'seasonal'; }); }],
    [/^page\.product\.(tell-us|illustration)/, function () { return product(function (p) { return p.id === 'money-bouquet'; }); }], [/^page\.product\.(days-notice)|^product\.(notes)$/, function () { return product(function (p) { return p.leadDays >= 3; }); }],
    [/^product\.(variants|qty)/, function () { return product(function (p) { return p.id === 'single-rose'; }); }], [/^(page\.)?product\./, '#/flowers/white-rose'],
    [/^page\.finder\.(when-do-you|earliest|any-day$)|^(cal|avail)\./, function () { return then('#/', function () { press('.asks button.ask'); }); }],
    [/^page\.(home\.see-other|flowers\.(nothing-matches|loosen|any-|clear$))/, '#/flowers?occasion=wedding&budget=u1000'], [/^page\.flowers\.tell-us/, '#/flowers?budget=u1500'],
    [/^page\.flowers\.(filters|clear-all)/, function () { return then('#/flowers', function () { var b = [].filter.call(d.querySelectorAll('#main button'), function (x) { return /Filters|ตัวกรอง/.test(x.textContent); })[0]; press(b); }); }],
    [/^mean\.(found|match)$|^page\.misc\.(suggestions|clear)/, function () { return then('#/meanings', function () { type('#meaning-message', lang === 'th' ? 'ขอบคุณ' : 'thank you'); }); }],
    [/^mean\.noMatch$|^page\.misc\.no-suggestions/, function () { return then('#/meanings', function () { type('#meaning-message', 'zzz'); }); }],
    [/^card\.sheet\./, function () { return then('#/meanings', function () { LHF.heart.cardSheet(); }); }],
    [/^page\.bag\.|^heart\.go$/, function () { sample({ items: [{ productId: 'white-rose', qty: 2 }, { productId: 'wreath', qty: 1 }] }); return then('#/flowers', function () { LHF.bag.open(); }); }],
    [/^heart\.added$/, function () { return then('#/flowers/white-rose', function () { press('#main .btn-primary'); }); }], [/^heart\./, function () { LHF.store.clearDraft(); go('#/404'); return then('#/order', function () {}); }],
    [/^page\.design\.save-changes$/, function () { sample({ type: 'custom', items: [], custom: BRIEF }); return '#/custom?edit=1'; }], [/^page\.design\.choose-a-budget/, function () { LHF.store.clearDraft(); go('#/404'); return then('#/custom', function () { press('#main .btn-primary'); }); }],
    [/^page\.design\.name-of/, '#/custom?look=wreath-soft'], [/^custom\.(summary|step\.budget)$/, function () { return step('review', { type: 'custom', items: [], custom: BRIEF }); }],
    [/^book\.(what|step\.what)|^book\.remove$/, function () { return step('what'); }], [/^book\.restore/, function () { sample({}); go('#/404'); return then('#/order', function () {}); }],
    [/^book\.err\.(day|window|first)$/, function (m) { return step('when', { date: m[1] === 'day' ? null : LHF.finder.earliest(3), windowId: null }, next); }], [/^book\.when/, function () { return step('when'); }],
    [/^book\.err\.(address|province|district)$/, function () { return step('how', { windowId: null, address: {} }, next); }], [/^book\.how/, function () { return step('how'); }],
    [/^book\.err\.(required|phone|mobile)$/, function (m) { return step('who', m[1] === 'required' ? { customer: {}, recipient: {} } : { customer: { name: 'Sample', phone: '12' }, recipient: { name: 'Sample', phone: '021234567' }, sameAsMe: false }, next); }], [/^book\.who/, function () { return step('who', { sameAsMe: false }); }],
    [/^book\.err\.long$/, function () { return step('card', { card: { message: new Array(212).join('x') } }, next); }], [/^book\.card/, function () { return step('card'); }],
    [/^book\.err\.consent$/, function () { return step('review', {}, next); }], [/^book\.review\.(quoteNote|photo)$/, function () { return step('review', { type: 'custom', items: [], custom: BRIEF }); }], [/^book\.review\.pickupNote$/, function () { return step('review', { fulfil: 'pickup', windowId: 'p2' }); }], [/^book\.(review|privacyLink|edit|sum)/, function () { return step('review'); }],
    [/^book\.(next|back|progress)/, function () { return step('when'); }],
    [/^done\.elsewhere/, '#/order/done/none'], [/^(done|page\.confirm)\./, function () { return written(); }],
    [/^page\.track\.(this-order-isnt|if-you-ordered|ask-the-shop)/, '#/track?ref=LH000000-NONE'], [/^page\.track\.(that-number|order-numbers)/, '#/track?ref=1'],
    [/^page\.orders\.(ready-for-pickup|come-by|collected|thank-you)/, function () { return then('#/track', function () { press('#main [data-k="pickup"]'); }); }], [/^page\.orders\.(request|your-request|quote|see-the-price|accepted|we-start|expired|ask-for)/, function () { return then('#/track', function () { press('#main [data-k="quote"]'); }); }],
    [/^page\.track\.(sample-data|the-shop-tells|open-the-chat)/, '#/track?sample=out'], [/^page\.track\.collect-here/, '#/track?sample=ready_pickup'],
    [/^ig\.(open|reelOpen|caption|more|less|prev|next|close|order|similar|views|likes)$|^page\.lightbox\.(previous|next)/, function () { return then('#/instagram', function () { press('#main .mtile, #main [data-post], #main button:has(img)'); }); }],
    [/^notfound\./, '#/404']
  ];
  function type(box, words) { var b = one(box); if (b) { b.value = words; b.dispatchEvent(new Event('input', { bubbles: true })); } }

  window.SPINE_SITE = {
    hide: '.lhf-cover',
    fills: { price: '(?:฿ ?)?\\d[\\d,–.฿-]*', hours: '.*?\\d.*?', name: '.+?', w: '\\d+', h: '\\d.*?', line: '@\\S+', i: '\\d+' },
    find: function (key) {
      if (!ready()) return false;
      for (var i = 0; i < WAYS.length; i++) {
        var m = WAYS[i][0].exec(key), w = m && WAYS[i][1];
        if (!m) continue;
        if (typeof w === 'function') w = w(m);
        return w === true || (!!w && go(w));
      }
      return !!links[key] && go(links[key]);
    },
    /* a part that is folded in is opened; a window that is no longer needed is closed */
    show: function (el) {
      for (var x = el.closest('details:not([open])'); x; x = x.parentElement && x.parentElement.closest('details:not([open])')) x.open = true;
      if (one('#sheets > *') && !el.closest('#sheets')) LHF.ui.closeSheet();
      if (one('.viewer') && !el.closest('.viewer')) LHF.viewer.close();
      if (one('.menu-sheet') && !el.closest('.menu-sheet')) LHF.nav.closeMenu();
    }
  };
})();
