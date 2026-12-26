/* ---- pages/account.js ---- */
/* =====================================================================
   ACCOUNT — logged in with LINE: the name and phone the next order starts
   with, and the orders made on this device.
   ===================================================================== */
LHF.pages.account = function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), tr = (th, en) => (LHF.i18n.lang === 'th' ? th : en), ui = LHF.ui, R = LHF.router, L = LHF.line;
  const card = h('div.ac-card'), orders = h('div'), page = h('div.page.page-enter', h('div.wrap.ac', h('h1.sh-t', t('nav.account')), h('div.ac-cols', card, orders)));
  function draw(focus) {
    const m = L.me(); U.empty(card); if (focus) LHF.nav.mountAll();
    if (!m) {
      card.append(h('p.sh-s', tr('ล็อกอินครั้งเดียว ออเดอร์ครั้งต่อไปไม่ต้องกรอกชื่อและเบอร์โทรใหม่', 'Log in once and your next order starts with your name and phone number filled in.')), L.button(() => draw(true)), h('p.small.muted', L.what() + ' ', h('a.link', { href: R.href('/privacy') }, t('book.privacyLink'))));
    } else {
      const name = h('input.input', { maxlength: 120, autocomplete: 'name', value: m.orderName || m.name }), phone = h('input.input', { type: 'tel', inputmode: 'tel', maxlength: 24, autocomplete: 'tel', placeholder: '08x xxx xxxx', value: m.phone || '', 'aria-describedby': 'ac-err' });
      const err = h('p.field-err', { id: 'ac-err', role: 'alert', hidden: true });
      card.append(L.person(() => draw(true)), h('form.ac-form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault(); const bad = phone.value.trim() && !LHF.engine.isCustomerPhone(phone.value); err.hidden = !bad; phone.removeAttribute('aria-invalid');
        if (bad) { phone.setAttribute('aria-invalid', 'true'); err.textContent = t('book.err.phone'); phone.focus(); return; }
        L.remember({ orderName: L.clean(name.value) || m.name, phone: phone.value.trim() }); ui.toast(tr('บันทึกแล้ว', 'Saved'));
      } }, h('h2.h3', tr('ใช้กับออเดอร์ครั้งต่อไป', 'For your next order')), h('label.field', h('span.label', t('book.who.name')), name), h('label.field', h('span.label', t('book.who.phone')), phone), err, h('button.btn', { type: 'submit' }, tr('บันทึก', 'Save'))),
      h('p.small.muted', tr('เก็บไว้ในเครื่องนี้เท่านั้น 90 วันหลังเข้าใช้ครั้งล่าสุด และลบเมื่อออกจากระบบ', 'Kept on this device only, for 90 days after your last visit, and deleted when you log out.')));
    }
    if (focus) { const f = card.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
  }
  draw(); LHF.nav.mountAll();
  LHF.orders.list().then((rows) => {
    orders.appendChild(rows.length ? LHF.orderList(rows, (b) => R.navigate('/track', { ref: b.ref })) : h('section.ac-none', h('h2.h3', tr('ออเดอร์ในเครื่องนี้', 'Orders on this device')), h('p.muted', tr('ยังไม่มีออเดอร์ในเครื่องนี้', 'No orders on this device yet.')), ui.btn(t('nav.flowers'), { href: R.href('/flowers'), iconRight: 'arrow' })));
  });
  return page;
};
