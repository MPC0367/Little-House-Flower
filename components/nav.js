/* ---- components/nav.js ---- */
/* =====================================================================
   nav — four ways in (shop, build, occasions, track), the bag, the
   language switch; everything else sits in the menu and the footer.
   ===================================================================== */
LHF.nav = (function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), ui = LHF.ui, R = LHF.router, S = LHF.data.shop;
  const LINKS = [
    { key: 'nav.flowers', path: '/flowers', icon: 'flower' },
    { key: 'nav.custom', path: '/custom', icon: 'compose' },
    { key: 'nav.occasions', path: '/occasions', icon: 'heart' },
    { key: 'nav.track', path: '/track', icon: 'track' },
  ];
  const MORE = [
    { key: 'nav.meanings', path: '/meanings' }, { key: 'nav.instagram', path: '/instagram' }, { key: 'nav.story', path: '/story' }, { key: 'nav.visit', path: '/contact' }, { key: 'privacy.link', path: '/privacy' },
  ];
  const section = () => '/' + (((R.current && R.current.path) || '/').split('/')[1] || '');
  const mark = (l) => (section() === l.path ? 'page' : null);

  function langSwitch() {
    const mk = (lang) => h('button', { type: 'button', 'aria-pressed': LHF.i18n.lang === lang, lang, onClick: () => { if (LHF.i18n.lang !== lang) LHF.i18n.setLang(lang); } }, t('lang.' + lang));
    return h('div.lang-switch', { role: 'group', 'aria-label': t('lang.switch') }, mk('th'), mk('en'));
  }
  const logo = (onClick) => h('a.logo', { href: R.href('/'), 'aria-label': t('nav.home'), onClick }, h('img', { src: '/Little-House-Flower/img/logo-mark-192.webp', alt: '', width: 228, height: 192, draggable: 'false' }), h('span.word', { lang: 'en' }, 'Little House Flower'));

  /* on a computer there is no menu: the account sits beside the bag, with the LINE picture once logged in */
  function account() {
    if (!LHF.line.on()) return null;
    const m = LHF.line.me(), a = h('a.acct', { href: R.href('/account'), 'aria-label': t('nav.account'), title: t('nav.account') }, m && m.picture ? h('img', { src: m.picture, alt: '', width: 40, height: 40, referrerpolicy: 'no-referrer' }) : ui.icon('person', 22));
    const i = a.querySelector('img'); if (i) i.addEventListener('error', () => i.replaceWith(ui.icon('person', 22)));
    return a;
  }
  function header() {
    return h('div.wrap', h('div.header-in', logo(),
      h('nav.nav-main', { 'aria-label': t('nav.main') }, LINKS.map((l) => h('a', { href: R.href(l.path), 'aria-current': mark(l) }, t(l.key)))),
      h('div.header-right', langSwitch(), account(), LHF.bag.button(),
        h('button.menu-btn', { type: 'button', 'aria-label': t('nav.menu'), 'aria-expanded': 'false', onClick: openMenu }, ui.icon('menu', 22)))));
  }

  let menu = null;
  function menuContent() {
    const row = (l) => h('a', { href: R.href(l.path), 'aria-current': mark(l), onClick: () => closeMenu() }, l.icon ? ui.icon(l.icon, 24) : null, h('span', t(l.key)));
    return [
      h('div.top', logo(() => closeMenu()), h('div.center', langSwitch(), h('button.close-x', { type: 'button', 'aria-label': t('nav.close'), onClick: () => closeMenu() }, ui.icon('close')))),
      h('nav.menu-main', { 'aria-label': t('nav.main') }, LINKS.concat(LHF.line.on() ? { key: 'nav.account', path: '/account', icon: 'person' } : []).map(row)),
      h('nav.menu-more', { 'aria-label': t('more') }, MORE.map(row)),
      h('div.menu-foot', h('div', ui.openBadge(), h('span.muted', ' · ' + t('strip.hours'))),
        h('div.row-acts', ui.btn('LINE ' + S.lineId, { href: S.lineUrl, target: '_blank', icon: 'line', className: 'btn-primary' }), ui.btn(LHF.i18n.lang === 'en' ? S.phoneIntl : S.phoneDisplay, { href: 'tel:' + S.phoneTel, icon: 'phone' })),
        h('div.socials', social('ig'), social('fb')))];
  }
  function openMenu(event) {
    if (menu) return closeMenu();
    const prev = event && event.currentTarget || document.activeElement;
    const background = [...document.body.children].map((node) => [node, node.inert]), overflow = document.body.style.overflow;
    background.forEach(([node]) => (node.inert = true));
    menu = h('div.menu-sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t('nav.menu') }, menuContent());
    document.body.appendChild(menu); document.body.style.overflow = 'hidden';
    U.qsa('.menu-btn').forEach((b) => b.setAttribute('aria-expanded', 'true'));
    const onKey = (e) => { if (e.key === 'Escape') closeMenu(); };
    document.addEventListener('keydown', onKey);
    Object.assign(menu, { _background: background, _overflow: overflow, _untrap: U.trapFocus(menu), _onKey: onKey, _prev: prev });
    requestAnimationFrame(() => { const x = menu && menu.querySelector('.close-x'); if (x) x.focus(); });
  }
  /* switching language inside the open menu redraws it in place, focus back on the switch */
  LHF.i18n.onChange(() => {
    if (!menu) return;
    U.append(U.empty(menu), menuContent()); menu.setAttribute('aria-label', t('nav.menu'));
    const on = menu.querySelector('.lang-switch [aria-pressed="true"]'); if (on) on.focus();
  });
  function closeMenu() {
    if (!menu) return;
    document.removeEventListener('keydown', menu._onKey); menu._untrap(); menu.remove();
    document.body.style.overflow = menu._overflow; menu._background.forEach(([node, inert]) => (node.inert = inert));
    U.qsa('.menu-btn').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    const p = menu._prev; menu = null;
    if (p && p.isConnected && p.focus) p.focus({ preventScroll: true });
  }

  function social(kind) {
    const [href, label, ic] = { ig: [S.instagram, 'Instagram', 'ig'], fb: [S.facebook, 'Facebook', 'fb'], line: [S.lineUrl, 'LINE ' + S.lineId, 'line'] }[kind];
    return h('a', { href, target: '_blank', rel: 'noopener', 'aria-label': label, title: label }, ui.icon(ic));
  }

  /* phones: the same three places plus the shop's LINE, under the thumb */
  function doorstep() {
    const item = (href, ic, label, cur, out) => h('a', { href, 'aria-current': cur, target: out ? '_blank' : null, rel: out ? 'noopener' : null }, ui.icon(ic, 22), h('span', label));
    const l = (i, th, en) => item(R.href(LINKS[i].path), LINKS[i].icon, LHF.i18n.lang === 'th' ? th : en, mark(LINKS[i]));
    return h('div.door-in', l(0, 'ดอกไม้', 'Shop'), l(1, 'ออกแบบเอง', 'Build'), l(3, 'ติดตาม', 'Track'), item(S.lineUrl, 'line', 'LINE', null, true));
  }

  function current() { U.qsa('.nav-main a, .door-in a').forEach((a) => { const on = (a.getAttribute('href') || '').replace('#', '') === section() && section() !== '/'; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

  function mountAll() {
    const head = U.qs('#header'), door = U.qs('#doorstep'), a = document.activeElement;
    const keepLang = a && a.closest && a.closest('#header .lang-switch') ? a.getAttribute('lang') : null;
    U.empty(head).append(header());
    U.empty(door).appendChild(doorstep()); door.setAttribute('aria-label', t('door.label'));
    const skip = U.qs('#skiplink'); if (skip) skip.setAttribute('href', '#main');
    if (menu) U.qsa('.menu-btn').forEach((b) => b.setAttribute('aria-expanded', 'true'));
    if (keepLang) { const b = U.qs('#header .lang-switch [lang="' + keepLang + '"]'); if (b) b.focus(); }
  }
  R.after(current);

  /* the header is clear at the top of a page and turns to glass once the page moves under it;
     a soft light follows the pointer across it, and nowhere else */
  const onScroll = () => { const head = U.qs('#header'); if (head) head.classList.toggle('is-glass', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll, { passive: true }); R.after(() => requestAnimationFrame(onScroll));
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const g = e.target.closest && e.target.closest('.glass, #header'); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); g.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px'); }, { passive: true });
  return { mountAll, LINKS, MORE, social, closeMenu };
})();
