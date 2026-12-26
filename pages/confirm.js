/* ---- pages/confirm.js ---- */
/* =====================================================================
   YOUR ORDER — one thing to do: send it to the shop on LINE. Until the
   customer has opened LINE with the message, this page says the order has
   not been sent; it never says the shop has seen it.
   ===================================================================== */
LHF.pages.confirm = function (params) {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), ui = LHF.ui, R = LHF.router, pick = (o) => LHF.i18n.pick(o), S = LHF.data.shop, phone = LHF.i18n.lang === 'en' ? S.phoneIntl : S.phoneDisplay, E = LHF.engine, I = LHF.i18n, O = LHF.orders, tr = (th, en) => (I.lang === 'th' ? th : en);
  const page = h('div.page.page-enter', h('div.wrap.done-wrap'));
  const wrap = page.firstChild;
  const holder = h('div.done', h('p.muted', '…'));
  wrap.appendChild(holder);
  const q = (R.current && R.current.query) || {};
  // the shop's references (LH…) and the demo server's (DEMO-…)
  const refHint = /^(?:LH\d{6}-[A-Z0-9]{4}|DEMO-\d{6}-[A-F0-9]{6})$/.test(q.ref || '') ? q.ref : '';
  const cached = LHF.store.get('lastOrder');
  (cached && cached.id === params.id ? Promise.resolve(cached) : LHF.db.getBooking(params.id)).then(render).catch(() => render(null));
  return page;

  function render(b, focus) {
    U.empty(holder);
    if (!b) { elsewhere(); return; }
    O.prune();
    const text = O.message(b), sent = !!O.mark(b.id).sentAt, quote = b.hasQuote;
    const when = I.fmtDate(b.date, 'weekday') + (b.windowLabel ? ' · ' + b.windowLabel : '');
    const open = () => { O.markSent(b.id); setTimeout(() => render(b, true), 500); };
    holder.append(h('div.done-main',
      LHF.butterfly.make(sent ? 64 : 84),
      h('h1.sh-t', { tabindex: -1 }, sent ? (quote ? tr('ส่งคำขอราคาแล้ว', 'Quote request sent') : tr('ส่งออเดอร์แล้ว', 'Order placed')) : tr([h('span.phrase', 'อีกขั้นเดียว'), ' ', h('span.phrase', 'ส่งให้ร้านทาง LINE')], 'One more step: send it on LINE')),
      h('p.sh-s', sent ? tr('ร้านจะตอบกลับในแชต LINE เพื่อยืนยันคิวและยอดรวมก่อนชำระเงิน', 'The shop replies in your LINE chat to confirm the day and the total before you pay.') : tr('ข้อความพิมพ์ไว้ครบแล้ว กดปุ่มด้านล่าง แล้วกดส่งในแชต ร้านจะยังไม่เห็นออเดอร์จนกว่าคุณจะส่ง', 'The message is ready. Tap the button, then tap send in the chat. The shop won’t see your order until you do.')),
      h('p.done-ref', h('span', t('done.ref')), h('b.num', b.ref)),
      h('div.done-go', ui.btn(sent ? tr('เปิดแชตอีกครั้ง', 'Open the chat again') : quote ? tr('ส่งคำขอราคาทาง LINE', 'Send the request on LINE') : tr('ส่งออเดอร์ทาง LINE', 'Send the order on LINE'), { className: sent ? 'btn-lg' : 'btn-primary btn-lg', icon: 'line', href: LHF.sink.lineUrl(text), target: '_blank', onClick: open }),
        ui.btn(t('done.copy'), { icon: 'copy', className: 'btn-lg', onClick: () => copy(text) })),
      sent ? h('p.small.muted', tr('ถ้ายังไม่ได้กดส่งใน LINE เปิดแชตแล้วกดส่งอีกครั้งได้เลย', 'If you didn’t tap send in LINE, open the chat again and send it.')) : h('p.small.muted', tr('ไม่มี LINE ในเครื่องนี้ คัดลอกข้อความ หรือโทร ', 'No LINE on this device? Copy the message, or call '), h('a.link', { href: 'tel:' + S.phoneTel }, S.phoneDisplay)),
      LHF.trackSteps(b)),
      h('div.done-side', receipt(b, when), b.custom ? LHF.designSnapshot(b.custom) : null,
        h('div.row-acts', ui.btn(t('done.calendar'), { icon: 'calendar', onClick: () => ics(b) }), ui.btn(t('done.again'), { href: R.href('/flowers') }))));
    if (focus) { const x = holder.querySelector('h1'); if (x) x.focus({ preventScroll: true }); }
  }

  function receipt(b, when) {
    const fmt = I.fmtPrice;
    const cu = b.customer || null, a = b.address || null, c = b.custom || null;
    const items = (b.items || []).map((i) => (i.qty > 1 ? i.qty + ' × ' : '') + (pick((LHF.catalog.byId(i.productId) || {}).name) || i.name) + (i.kind === 'quote' ? ' (' + t('price.quote') + ')' : ''));
    const briefText = c ? t('custom.summary') : '';
    const firm = !b.hasQuote && !b.priceFrom && !(b.quoteOnly && !b.priceFrom);
    return h('div.receipt',
      h('div.receipt-head', 'Little House Flower ', h('span.nowrap', '· ' + b.ref)),
      h('div.book-summary',
        h('div.row', h('span.k', t('book.step.what')), h('span', [briefText].concat(items).filter(Boolean).join(', ') || '—')),
        b.colourNote ? h('div.row', h('span.k', t('book.sum.colour')), h('span', b.colourNote)) : null,
        h('div.row', h('span.k', t('book.step.when')), h('span', I.fmtDate(b.date, 'weekday'), b.windowLabel ? h('span.nb', ' · ' + b.windowLabel) : '')),
        h('div.row', h('span.k', t('book.step.how')), h('span', b.fulfil ? t('book.how.' + b.fulfil) : '—')),
        b.fulfil === 'delivery' && a ? h('div.row', h('span.k', t('book.review.address')), h('span', [a.line, a.district, pick(LHF.data.delivery.provinces.find((p) => p.id === a.province) || {})].filter(Boolean).join(' ') + (a.note ? ' (' + a.note + ')' : ''))) : null,
        cu && cu.name ? h('div.row', h('span.k', t('book.who.you')), h('span', cu.name + ' · ' + E.fmtPhone(cu.phone))) : null,
        cu && b.recipient && b.recipient.name && b.recipient.name !== cu.name ? h('div.row', h('span.k', t('book.who.recipient')), h('span', b.recipient.name + ' · ' + E.fmtPhone(b.recipient.phone))) : null,
        h('div.row.total', h('span.k', t('book.review.total')), h(firm || b.priceFrom ? 'span.price.price-md' : 'span.small', LHF.sink.totalLabel(b))),
        h('div.row', h('span.k', t('book.review.delivery')), h('span.small', b.fulfil === 'delivery' ? t('book.review.deliveryNote') : t('book.review.pickupNote')))),
      b.card && b.card.message ? h('div', { style: { marginTop: '14px' } }, h('div.tiny', t('done.card')), h('div.hand', { style: { fontSize: '22px' } }, b.card.message)) : null,
      /* on paper the footer is gone: the receipt carries the way back to the shop */
      h('p.tiny.receipt-contact', 'LINE ' + S.lineId + ' · ' + phone));
  }

  /* A confirmation link opened on another phone (or after 30 days): the details
     live only on the phone that ordered, so say that, and give the way in. */
  function elsewhere() {
    holder.append(h('div.done-main',
      LHF.butterfly.make(84),
      h('h1.sh-t', t('done.elsewhere.title')),
      h('p.sh-s', t('done.elsewhere.sub')),
      refHint ? h('p.done-ref', h('span', t('done.ref')), h('b.num', refHint)) : null,
      h('div.done-go',
        ui.btn(t('done.elsewhere.line'), { className: 'btn-primary btn-lg', icon: 'line', href: refHint ? LHF.sink.lineUrl(t('done.ref') + ' ' + refHint) : S.lineUrl, target: '_blank' }),
        ui.btn(phone, { icon: 'phone', className: 'btn-lg', href: 'tel:' + S.phoneTel, attrs: { 'aria-label': t('done.call', { phone }) } }))));
  }

  /* Copy for real: the clipboard API, else a selected textarea — and the toast
     only when something was copied. Otherwise the text opens to copy by hand. */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); ui.toast(t('done.copied')); return; } catch (e) { /* fall through */ }
    const ta = h('textarea', { readonly: true, 'aria-hidden': 'true', style: { position: 'fixed', top: '0', left: '0', width: '1px', height: '1px', opacity: '0' } });
    ta.value = text;
    holder.appendChild(ta);
    ta.focus({ preventScroll: true }); ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) { /* not every engine */ }
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    if (ok) { ui.toast(t('done.copied')); return; }
    const box = h('textarea.textarea', { readonly: true, rows: 9, 'aria-label': t('done.copy'), 'data-autofocus': true });
    box.value = text;
    ui.sheet({ title: t('done.copy'), sub: t('done.copyByHand'), content: h('div.stack', box) });
    requestAnimationFrame(() => { try { box.select(); } catch (e) { /* fine */ } });
  }

  /* A real calendar file, with times as UTC instants (Bangkok 12:00 is 05:00Z),
     so the reminder lands at the right hour on a phone in any time zone. */
  async function ics(b) {
    const [sh, eh] = String(b.windowLabel || '09:00–12:00').split('–').map((s) => s.trim());
    const start = LHF.time.toUTC(b.date, sh || '09:00'), end = LHF.time.toUTC(b.date, eh || '12:00');
    const stamp = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const title = 'Little House Flower · ' + b.ref;
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Little House Flower//Reservation//TH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + b.id + '@littlehouseflower', 'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(start), 'DTEND:' + stamp(end), 'SUMMARY:' + esc(title), 'DESCRIPTION:' + esc(t('done.ref') + ' ' + b.ref + ' · LINE ' + S.lineId), b.fulfil === 'pickup' ? 'LOCATION:' + esc(pick(S.address)) : null, 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).map(fold).join('\r\n') + '\r\n';
    const filename = 'little-house-flower-' + b.ref + '.ics';
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename, data: text }); return; }
    } catch (e) { if (e && e.code === 'declined') return; }
    /* LINE's in-app browser drops downloads: hand it to Google Calendar instead,
       with the reference and the time only — no names or numbers in a link */
    if (/\bLine\//i.test(navigator.userAgent || '')) {
      window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + stamp(start) + '/' + stamp(end) + '&ctz=Asia%2FBangkok&details=' + encodeURIComponent(t('done.ref') + ' ' + b.ref + ' · LINE ' + S.lineId), '_blank', 'noopener');
      return;
    }
    if (typeof Blob === 'function' && window.URL && typeof URL.createObjectURL === 'function' && 'download' in HTMLAnchorElement.prototype) {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = h('a', { href: url, download: filename, hidden: true });
      holder.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      ui.toast(t('done.calendarSaved'));
      return;
    }
    await copy(text);
  }
  /* RFC 5545: lines longer than 75 octets continue on the next line after a space */
  function fold(line) {
    if (typeof TextEncoder !== 'function') return line;
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = [];
    let cur = '', bytes = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (bytes + n > 75) { out.push(cur); cur = ' '; bytes = 1; }
      cur += ch; bytes += n;
    }
    out.push(cur);
    return out.join('\r\n');
  }
};
