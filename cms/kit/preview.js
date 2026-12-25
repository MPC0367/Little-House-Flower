/* O2: SPINE's preview of this page. Loaded only when the page is opened as ?spine-preview=1, inside SPINE's Website >
   Texts and Pictures. SPINE sends the drafts and the text being typed; they are shown here, in this frame only, and
   nothing is saved or sent anywhere. What this website needs is said by cms/spine-preview.js (window.SPINE_SITE):
     kinds    { text: 'data-i18n', alt: [attribute with the key, attribute with the words], ... }
     dict     the name of the other language's list on window (its name there, such as TH), or null
     keeps    { text: '__en', ... } where the page's own language switch keeps the English of each element
     setLang  function (lang): the page's own language switch, which writes every text again
     hide     what stays out of the way (an opening film, a cookie question), as a selector */
(function () {
  'use strict';
  var ORIGINS = ['https://spine.o2-designstudio.com', 'http://127.0.0.1:4400', 'http://localhost:4400', 'http://127.0.0.1:4410', 'http://localhost:4410'];
  var site = window.SPINE_SITE || {}, d = document, lang = null, from = null, words = {}, was = {};
  if (window.parent === window) return;
  var st = d.createElement('style');
  st.textContent = (site.hide ? site.hide + '{display:none!important}' : '') + '[data-spine-focus]{outline:3px solid #e0262b!important;outline-offset:3px!important;border-radius:2px}';
  (d.head || d.documentElement).appendChild(st);

  function each(key, fn) {
    var n = 0;
    Object.keys(site.kinds || {}).forEach(function (kind) {
      var by = site.kinds[kind], list = d.querySelectorAll('[' + (by[0]) + '="' + key + '"]');
      for (var i = 0; i < list.length; i++) { fn(list[i], kind, by[1]); n++; }
    });
    return n;
  }
  var get = function (el, real) { return real ? el.getAttribute(real) || '' : el.textContent; };
  var put = function (el, real, v) { if (real) el.setAttribute(real, v); else el.textContent = v; };
  /* a text's words in both languages: the English kept by each element, the other language in the page's list */
  function show(key, w) {
    var dict = site.dict ? window[site.dict] : null;
    if (!(key in was)) was[key] = { th: dict && Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : undefined, en: null };
    each(key, function (el, kind, real) {
      var keep = site.keeps[kind];
      if (el[keep] === undefined) el[keep] = get(el, real);              /* the switch has not run yet: this is the English */
      if (was[key].en === null) was[key].en = el[keep];
      if (typeof w.en === 'string') el[keep] = w.en;
    });
    if (dict && typeof w.th === 'string') dict[key] = w.th;
    words[key] = w;
  }
  function restore(key) {
    var dict = site.dict ? window[site.dict] : null, o = was[key];
    each(key, function (el, kind) { if (o.en !== null) el[site.keeps[kind]] = o.en; });
    if (dict) { if (o.th === undefined) delete dict[key]; else dict[key] = o.th; }
    delete words[key]; delete was[key];
  }
  /* A photograph: every <img data-pic="pic.<id>"> shows the draft picture SPINE sends (a Blob), here only. */
  var pics = {};
  function showPictures(sent) {
    var want = {}, k;
    for (k in sent) if (/^pic\.[a-z0-9-]{1,100}$/.test(k) && sent[k] instanceof Blob && /^image\/(jpeg|png|webp)$/.test(sent[k].type) && sent[k].size < 20e6) want[k] = sent[k];
    for (k in pics) {
      if (want[k] === pics[k].blob) continue;
      pics[k].els.forEach(function (x) { if (x[0].getAttribute('src') === pics[k].url) x[0].setAttribute('src', x[1]); });
      URL.revokeObjectURL(pics[k].url); delete pics[k];
    }
    for (k in want) {
      if (pics[k]) continue;
      var url = URL.createObjectURL(want[k]), els = [], found = d.querySelectorAll('img[data-pic="' + k + '"]');
      for (var i = 0; i < found.length; i++) { els.push([found[i], found[i].getAttribute('src')]); found[i].setAttribute('src', url); }
      pics[k] = { blob: want[k], url: url, els: els };
    }
  }
  function visible(el) {
    var b = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return b.width > 2 && b.height > 2 && cs.visibility !== 'hidden' && !el.closest('[hidden],dialog:not([open])');
  }
  function focusOn(key) {
    var old = d.querySelectorAll('[data-spine-focus]'), all = [], el = null;
    for (var i = 0; i < old.length; i++) old[i].removeAttribute('data-spine-focus');
    if (!key) return;
    each(key, function (x) { all.push(x); });
    var img = d.querySelectorAll('img[data-pic="' + key + '"]');
    for (var j = 0; j < img.length; j++) all.push(img[j]);
    for (var n = 0; n < all.length && !el; n++) if (visible(all[n])) el = all[n];
    var shown = !!el;
    el = el || all[0] || null;
    if (el) { el.setAttribute('data-spine-focus', ''); if (shown) el.scrollIntoView({ block: 'center', behavior: 'instant' }); }
    if (from) parent.postMessage({ type: 'spine:focus', key: key, found: !!el, shown: shown }, from);
  }
  window.addEventListener('message', function (e) {
    if (e.source !== parent || ORIGINS.indexOf(e.origin) < 0) return;
    var m = e.data || {}, content = m.content || {}, k, moved = false;
    if (m.type !== 'spine:preview') return;
    from = e.origin;
    for (k in words) if (!(k in content)) { restore(k); moved = true; }
    for (k in content) {
      var w = content[k];
      if (!/^[A-Za-z0-9._-]{1,120}$/.test(k) || !w || typeof w !== 'object') continue;
      if (words[k] && words[k].en === w.en && words[k].th === w.th) continue;
      show(k, { en: w.en, th: w.th }); moved = true;
    }
    var to = m.lang === 'th' ? 'th' : 'en';
    if (moved || to !== lang) { lang = to; site.setLang(to); }
    if (m.pictures && typeof m.pictures === 'object') showPictures(m.pictures);
    focusOn(typeof m.focus === 'string' ? m.focus : null);
  });
  /* after the page's own scripts (deferred ones run before this event) */
  function ready() { parent.postMessage({ type: 'spine:ready' }, '*'); }
  if (d.readyState === 'complete') ready(); else d.addEventListener('DOMContentLoaded', ready);
})();
