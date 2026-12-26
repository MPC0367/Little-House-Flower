/* ---- core/line-login.js ---- */
/* =====================================================================
   Log in with LINE — LINE's own login (LIFF), for a site with no server.
   It is off until data/settings.js names the shop's LIFF app: then the
   button shows on the order page and in the account page.

   What it takes: the LINE name and picture. What it keeps, on this device
   only: those two, and the name and phone typed in the order, for 90 days
   after the last visit. LINE's own keys are thrown away as soon as the name
   is read; no LINE user id is kept. A name read here fills in a form. It
   proves nothing to the shop: SPINE must check LINE's token itself before
   it trusts who somebody is.
   ===================================================================== */
LHF.line = (function () {
  const U = LHF.util, h = U.h, S = U.storage, cfg = LHF.data.lineLogin, tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en);
  const ME = 'lhf.line.v1', BACK = 'lhf.line.back.v1', KEEP = 90 * 864e5, WAIT = 12000;
  const on = () => !!cfg.liffId && location.href.startsWith(cfg.site);

  /* ---- who is logged in on this device ---- */
  function me() {
    const m = S.get(ME, null);
    if (!m) return null;
    if (!on() || typeof m.name !== 'string' || !m.name || Date.now() - (m.at || 0) > KEEP) { S.del(ME); return null; }
    if (Date.now() - m.at > 864e5) S.set(ME, Object.assign(m, { at: Date.now() }));
    return m;
  }
  const remember = (patch) => { const m = me(); if (m) S.set(ME, Object.assign(m, patch, { at: Date.now() })); };
  const clean = (s) => String(s || '').replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, 60);
  const picture = (u) => (/^https:\/\/[a-z0-9.-]+\.line-scdn\.net\/[^\s"'<>]*$/i.test(u || '') ? u : '');

  /* ---- LINE's program, asked for only when somebody logs in ---- */
  const late = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('LINE did not answer')), WAIT))]);
  let sdk = null;
  function ready() {
    if (sdk) return sdk;
    const load = new Promise((yes, no) => { if (window.liff) return yes(); const s = h('script', { src: cfg.sdk }); s.onload = yes; s.onerror = () => { s.remove(); no(new Error('LINE could not be loaded')); }; document.head.appendChild(s); });
    sdk = late(load.then(() => window.liff.init({ liffId: cfg.liffId })));
    sdk.catch(() => { sdk = null; });
    return sdk;
  }
  async function take() {
    const liff = window.liff, id = liff.getDecodedIDToken && liff.getDecodedIDToken();
    let p = id && id.name ? { name: id.name, picture: id.picture } : null;
    if (!p) { const x = await late(liff.getProfile()); p = { name: x.displayName, picture: x.pictureUrl }; }
    const name = clean(p.name);
    if (!name) throw new Error('no name');
    S.set(ME, Object.assign({}, me(), { name, picture: picture(p.picture), at: Date.now() }));
    if (!liff.isInClient()) liff.logout();
  }

  /* true: logged in without leaving the page (inside LINE). Otherwise LINE's own page opens. */
  async function login() {
    S.set(BACK, { hash: location.hash || '#/', at: Date.now() });
    await ready();
    if (window.liff.isLoggedIn()) { S.del(BACK); await take(); return true; }
    window.liff.login({ redirectUri: cfg.site });
    return false;
  }
  function logout() {
    const m = me(), d = LHF.store.get('draft');
    S.del(ME);
    /* what the login filled in goes with it */
    if (m && d && d.customer) LHF.store.setDraft({ customer: null, recipient: d.sameAsMe === false ? d.recipient : null });
  }

  /* ---- back from LINE: finish before the first page is drawn, then open the page the person left ---- */
  const returning = () => on() && (/[?&](liff\.\w+|liffClientId|code|error)=/.test(location.search) || /^#(access_token|context_token|feature_token|id_token)=/.test(location.hash));
  async function resume() {
    const b = S.get(BACK, null), to = b && Date.now() - b.at < 30 * 6e4 && /^#\//.test(b.hash) ? b.hash : '#/account';
    let ok = false;
    S.del(BACK);
    try { await ready(); if (window.liff.isLoggedIn()) { await take(); ok = true; } } catch (e) { console.warn('LINE login: ' + (e && e.message)); }
    /* LINE's one-time codes leave the address before anything else reads it */
    const hash = /^#\//.test(location.hash) ? location.hash : to;
    try { history.replaceState(null, '', location.pathname + hash); } catch (e) { location.hash = hash; }
    return ok;
  }
  const failed = () => LHF.ui.toast(tr('ล็อกอินด้วย LINE ไม่สำเร็จ ลองอีกครั้ง หรือกรอกเองได้เลยค่ะ', 'LINE login didn’t finish. Try again, or fill it in yourself.'));
  const waiting = () => h('div.wrap.line-wait', { role: 'status' }, h('i.line-spin', { 'aria-hidden': 'true' }), h('p', tr('กำลังล็อกอินด้วย LINE', 'Logging you in with LINE')));

  /* ---- what the pages show ---- */
  /* LINE's button: its green, its icon, its words. The icon and colours are LINE's and must not be changed. */
  const ICON = 'M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314';
  function mark() {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', 26); s.setAttribute('height', 26); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON); p.setAttribute('fill', 'currentColor'); s.appendChild(p);
    return s;
  }
  function button(done) {
    const err = h('p.field-err', { role: 'alert', hidden: true }), words = h('span', tr('ล็อกอินด้วย LINE', 'Log in with LINE'));
    const b = h('button.line-btn', { type: 'button', onClick: go }, h('i', mark()), words);
    const idle = () => { b.disabled = false; b.removeAttribute('aria-busy'); };
    async function go() {
      err.hidden = true; b.disabled = true; b.setAttribute('aria-busy', 'true');
      try { if (await login()) done(); } catch (e) { console.warn('LINE login: ' + (e && e.message)); idle(); err.hidden = false; err.textContent = tr('เปิด LINE ไม่ได้ ลองอีกครั้ง หรือกรอกเองได้เลยค่ะ', 'LINE didn’t open. Try again, or fill it in yourself.'); }
    }
    /* Back from LINE's page brings this one out of memory, still waiting */
    const again = (e) => { if (e.persisted) idle(); };
    window.addEventListener('pageshow', again); LHF.router.onLeave(() => window.removeEventListener('pageshow', again));
    return h('div.line-go', b, err);
  }
  function person(done) {
    const m = me(), face = m.picture ? h('img', { src: m.picture, alt: '', width: 48, height: 48, referrerpolicy: 'no-referrer' }) : null;
    if (face) face.addEventListener('error', () => face.replaceWith(blank()));
    function blank() { return h('span.line-blank', { 'aria-hidden': 'true' }, Array.from(m.name)[0]); }
    return h('div.line-me', face || blank(), h('div', h('b', m.name), h('span', tr('ล็อกอินด้วย LINE แล้ว', 'Logged in with LINE'))), h('button.tlink', { type: 'button', onClick: () => { logout(); done(); } }, tr('ออกจากระบบ', 'Log out')));
  }
  const what = () => tr('ร้านเห็นเฉพาะชื่อและรูปโปรไฟล์ LINE ไม่เห็นแชตหรือรายชื่อเพื่อน', 'We only get your LINE name and picture. We can’t see your chats or friends.');
  return { on, me, remember, login, logout, returning, resume, failed, waiting, button, person, what, clean };
})();
