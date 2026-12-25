/* ---- core/orders.js ---- */
/* =====================================================================
   orders — where an order goes, and the private words for where it is.
   mode 'device' (now): the order is kept in this browser and reaches the
   shop when the customer sends the prepared message on LINE. The page
   never says the shop has seen it. When the shop's system (SPINE) offers
   an address for orders, a second mode sends there and reads statuses
   back; the pages below only use this file, so nothing else changes.
   ===================================================================== */
LHF.orders = (function () {
  const U = LHF.util, KEY = 'lhf.orders.v1';
  const L = (th, en) => ({ th, en });
  const STATUS = {
    placed: [L('ส่งออเดอร์แล้ว', 'Order placed'), L('ข้อความออเดอร์อยู่ในแชต LINE กับร้านแล้ว', 'Your order message is in the LINE chat with the shop.')],
    seen: [L('ร้านเห็นออเดอร์แล้ว', 'Seen by the florist'), L('ร้านกำลังเช็กคิวและดอกไม้ให้', 'We are checking the day and the flowers.')],
    confirmed: [L('ยืนยันออเดอร์แล้ว', 'Order confirmed'), L('วัน ยอดรวม และค่าส่งตกลงกันเรียบร้อย', 'The day, total and delivery fee are agreed.')],
    arranging: [L('กำลังจัดดอกไม้', 'Being arranged'), L('ช่างดอกไม้กำลังจัดให้', 'Your flowers are being arranged by hand.')],
    dispatch: [L('พร้อมส่ง', 'Ready for dispatch'), L('จัดเสร็จแล้ว รอคนขับมารับ', 'Finished and waiting for the rider.')],
    out: [L('กำลังไปส่ง', 'Out for delivery'), L('คนขับกำลังเดินทางไปหาผู้รับ', 'The rider is on the way to the recipient.')],
    delivered: [L('ส่งถึงแล้ว', 'Delivered'), L('ถึงมือผู้รับเรียบร้อย', 'Handed to the recipient.')],
    ready: [L('พร้อมให้มารับ', 'Ready for pickup'), L('มารับได้ตามเวลาที่เลือกไว้', 'Come by in the time you chose.')],
    collected: [L('รับดอกไม้แล้ว', 'Collected'), L('ขอบคุณที่แวะมานะคะ', 'Thank you for coming by.')],
    requested: [L('ส่งคำขอราคาแล้ว', 'Request sent'), L('รายละเอียดอยู่ในแชต LINE กับร้านแล้ว', 'Your request is in the LINE chat with the shop.')],
    quoted: [L('ร้านส่งราคาให้แล้ว', 'Quote ready'), L('ดูราคาและตอบกลับในแชต', 'See the price and reply in the chat.')],
    accepted: [L('ตกลงราคาแล้ว', 'Accepted'), L('ร้านเริ่มเตรียมออเดอร์ให้', 'We start preparing your order.')],
    expired: [L('ราคาหมดอายุ', 'Expired'), L('ขอราคาใหม่ได้ทุกเมื่อ', 'Ask for a new quote any time.')],
  };
  const FLOW = {
    delivery: ['placed', 'seen', 'confirmed', 'arranging', 'dispatch', 'out', 'delivered'],
    pickup: ['placed', 'seen', 'confirmed', 'arranging', 'ready', 'collected'],
    quote: ['requested', 'quoted', 'accepted'],
  };
  const marks = () => U.storage.get(KEY, {}) || {};
  const mark = (id) => marks()[id] || {};
  function setMark(id, patch) { const all = marks(); all[id] = Object.assign({}, all[id], patch); U.storage.set(KEY, all); }
  /* the whole message, names and address included, waits on this device until it is sent (at most 36 hours) */
  const keepMessage = (id, text) => setMark(id, { text, at: Date.now() });
  const message = (b) => mark(b.id).text || LHF.sink.summary(b);
  function prune() { const all = marks(); let n = 0; Object.values(all).forEach((m) => { if (m.text && Date.now() - (m.at || 0) > 36 * 36e5) { delete m.text; n++; } }); if (n) U.storage.set(KEY, all); }
  const markSent = (id) => { if (!mark(id).sentAt) setMark(id, { sentAt: new Date().toISOString() }); };
  const kind = (b) => (b.hasQuote ? 'quote' : b.fulfil === 'pickup' ? 'pickup' : 'delivery');
  const label = (s) => LHF.i18n.pick(STATUS[s][0]);
  const about = (s) => LHF.i18n.pick(STATUS[s][1]);
  /* where this order is, as far as this device can honestly tell */
  const stage = (b) => (b.status && STATUS[b.status] ? b.status : mark(b.id).sentAt ? FLOW[kind(b)][0] : null);
  async function list() {
    const now = Date.now(), rows = await LHF.db.listBookings(20);
    const keep = new Set(rows.map((b) => b.id)), all = marks();
    let tidy = false;
    Object.keys(all).forEach((id) => { if (!keep.has(id) && now - (all[id].at || 0) > 31 * 864e5) { delete all[id]; tidy = true; } });
    if (tidy) U.storage.set(KEY, all);
    return rows;
  }
  const normRef = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(LH\d{6})([A-Z0-9]{4})$/, '$1-$2');
  async function find(ref) { const want = normRef(ref); return (await list()).find((b) => normRef(b.ref) === want) || null; }
  return { mode: 'device', FLOW, label, about, kind, stage, mark, markSent, keepMessage, message, prune, list, find, normRef };
})();
