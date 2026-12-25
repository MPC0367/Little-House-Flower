/* Orders stay on the customer's device and travel to the shop as a LINE message (core/orders.js).
   This file writes that message. It calls no server. */
LHF.sink=(function(){
  const T=(k,p)=>LHF.i18n.t(k,p),pick=(o)=>LHF.i18n.pick(o||{}),tr=(th,en)=>LHF.i18n.lang==='th'?th:en;
  const priceOf=(i)=>i.kind==='quote'?T('price.quote'):i.kind==='from'?T('price.from',{price:LHF.i18n.fmtPrice(i.line)}):LHF.i18n.fmtPrice(i.line);
  function budgetLabel(c){
    const I=LHF.i18n;
    if(Number(c.budgetCustom)>0)return I.fmtPrice(c.budgetCustom);
    const x=LHF.data.bookingDefaults.budgetTiers.find((b)=>b.id===c.budgetTier);
    return x?LHF.finder.range(x):'';
  }
  /* a brief as rows of label and value: the page, the receipt and the message all read this */
  function briefRows(c){
    if(!c)return [];
    const look=c.look&&LHF.looks.byId(c.look),p=c.fromProduct&&LHF.catalog.byId(c.fromProduct),shape=LHF.looks.shape(c.style);
    return [
      [tr('แบบ','Design'),[p?pick(p.name):'',!p&&shape?pick(shape):'',look&&!p?pick(look):''].filter(Boolean).join(' · ')],
      [T('book.sum.colour'),c.feel],
      [tr('ดอกไม้ที่อยากได้','Flowers wanted'),(c.flowers||[]).map((f)=>pick(LHF.catalog.flower(f))).filter(Boolean).join(', ')],
      [tr('โอกาส','Occasion'),c.occasion?pick(LHF.catalog.occasion(c.occasion)):''],
      [tr('งบ','Budget'),budgetLabel(c)],
      [tr('ถึงร้าน','Note to the shop'),c.notes],
    ].filter((r)=>r[1]);
  }
  function summary(b){
    const I=LHF.i18n,E=LHF.engine,c=b.custom||null,a=b.address,lines=[(b.hasQuote?tr('ขอราคา','Quote request'):tr('ออเดอร์','Order'))+' '+b.ref+' · Little House Flower',''];
    (b.items||[]).forEach((i)=>lines.push('• '+(pick(LHF.catalog.byId(i.productId)&&LHF.catalog.byId(i.productId).name)||i.name)+(i.qty>1?' × '+i.qty:'')+' — '+priceOf(i)));
    if(c){lines.push('• '+T('custom.summary'));briefRows(c).forEach(([k,v])=>lines.push('   '+k+': '+v));}
    if(b.colourNote)lines.push(T('book.sum.colour')+': '+b.colourNote);
    lines.push('',T('book.step.when')+': '+I.fmtDate(b.date,'weekday')+(b.windowLabel?' · '+b.windowLabel:''));
    lines.push(T('book.step.how')+': '+(b.fulfil?T('book.how.'+b.fulfil):'')+(b.fulfil==='delivery'&&a?' — '+[a.line,a.district,pick((LHF.data.delivery.provinces||[]).find((p)=>p.id===a.province)),a.note].filter(Boolean).join(' '):''));
    if(b.customer&&b.customer.name)lines.push(T('book.who.you')+': '+b.customer.name+' · '+E.fmtPhone(b.customer.phone)+(b.customer.line?' · LINE '+b.customer.line:''));
    if(b.fulfil==='delivery'&&b.recipient&&b.recipient.name)lines.push(T('book.who.recipient')+': '+b.recipient.name+' · '+E.fmtPhone(b.recipient.phone||(b.customer||{}).phone)+(b.anonymous?' · '+T('book.who.anon'):''));
    if(b.card&&b.card.message)lines.push(T('book.step.card')+': '+b.card.message);
    lines.push(T('book.review.total')+': '+totalLabel(b));
    if(c&&c.hasReference)lines.push(T('done.photo.line'));
    return lines.join('\n');
  }
  /* the total as the customer may be told it: exact, "from", or confirmed on LINE */
  function totalLabel(b){
    const I=LHF.i18n,delivery=b.fulfil==='delivery'?' + '+T('book.review.delivery').toLowerCase():'';
    /* part priced, part to be quoted: say both, so the known part is never lost */
    if(b.hasQuote&&b.subtotal>0)return I.fmtPrice(b.subtotal)+tr(' + รายการที่ร้านแจ้งราคาทาง LINE',' + the items we price on LINE')+delivery;
    if(b.hasQuote||(b.quoteOnly&&!b.priceFrom))return T('book.review.quoteNote');
    if(b.priceFrom)return T('book.review.fromTotal',{price:I.fmtPrice(b.subtotal)})+delivery;
    return I.fmtPrice(b.subtotal)+delivery;
  }
  /* LINE's own "message this account" link, with the text already typed in */
  const lineUrl=(text)=>'https://line.me/R/oaMessage/'+encodeURIComponent(LHF.data.shop.lineId)+'/?'+encodeURIComponent(text||'');
  return {summary,briefRows,totalLabel,budgetLabel,lineUrl,start(){},send(){}};
})();
/* the picture and rows of a design, for the review step and the receipt */
LHF.designSnapshot=function(c){
  if(!c)return null;const h=LHF.util.h,look=c.look&&LHF.looks.byId(c.look),p=c.fromProduct&&LHF.catalog.byId(c.fromProduct),key=(look&&look.image)||(p&&p.image);
  return h('section.design-snap',key?LHF.img.pic(key,{decorative:true}):null,h('div',h('h3.h4',LHF.i18n.t('custom.summary')),h('dl.kv',LHF.sink.briefRows(c).map(([k,v])=>[h('dt',k),h('dd',v)]))));
};
