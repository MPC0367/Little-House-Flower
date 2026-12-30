/* ---- components/lightbox.js ---- */
/* =====================================================================
   lightbox / story viewer — keyboard, swipe, focus trap, verbatim captions
   ===================================================================== */
LHF.viewer = (function () {
  const U = LHF.util, h = U.h, t = (k, p) => LHF.i18n.t(k, p), ui = LHF.ui, R = LHF.router, pick = (o) => LHF.i18n.pick(o);
  let state = null, silent = false;

  function open(posts, index, trigger) {
    close();
    if(!Array.isArray(posts)||!posts.length)return;
    const prevFocus = trigger || document.activeElement;
    state = { posts, i: Math.max(0,Math.min(posts.length-1,index||0)), slide: 0, scrollY:window.scrollY, overflow:document.body.style.overflow, background:[...document.body.children].map(node=>[node,node.inert]) };
    state.background.forEach(([node])=>node.inert=true);
    const root = h('div.viewer', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t('ig.title'), tabindex: -1 });
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); };
    document.addEventListener('keydown', onKey);
    state.root = root; state.onKey = onKey; state.prevFocus = prevFocus; state.untrap = U.trapFocus(root);
    render();
    requestAnimationFrame(() => { const c = root.querySelector('.close-x'); if (c) c.focus(); });
  }
  function close() {
    if (!state) return;
    document.removeEventListener('keydown', state.onKey); if (state.video) { state.video.pause(); state.video.removeAttribute('src'); state.video.load(); } state.untrap(); state.root.remove(); document.body.style.overflow = state.overflow;
    state.background.forEach(([node,inert])=>node.inert=inert);
    if(Math.abs(window.scrollY-state.scrollY)>1){const html=document.documentElement,behavior=html.style.scrollBehavior;html.style.scrollBehavior='auto';window.scrollTo({top:state.scrollY,behavior:'instant'});html.style.scrollBehavior=behavior;}
    if (state.prevFocus?.isConnected && state.prevFocus.focus) state.prevFocus.focus({ preventScroll: true });
    state = null;
  }
  /* below 900px the arrow buttons are hidden, so focus stays on the dialog itself
     rather than falling out to the page */
  function refocus(sel) { if (!state) return; const el = state.root.querySelector(sel); (el && el.offsetParent !== null ? el : state.root).focus({ preventScroll: true }); }
  function next() { if (!state) return; const p = state.posts[state.i]; if (p.images.length > 1 && state.slide < p.images.length - 1) { state.slide++; } else { state.i = (state.i + 1) % state.posts.length; state.slide = 0; } render(); refocus('.viewer-nav.next'); }
  function prev() { if (!state) return; const p = state.posts[state.i]; if (state.slide > 0) { state.slide--; } else { state.i = (state.i - 1 + state.posts.length) % state.posts.length; const q = state.posts[state.i]; state.slide = q.images.length - 1; } render(); refocus('.viewer-nav.prev'); }

  /* the clip itself, from the shop's own file: a tap plays or pauses, one line to move through it, one button for the sound.
     One <video> serves the whole viewer, so a phone that allowed the first clip to play with sound allows the next ones. */
  function player(p, clip) {
    const th = LHF.i18n.lang === 'th', v = state.video || (state.video = document.createElement('video'));
    const tap = h('button.clip-tap', { type: 'button' }, h('i', ui.icon('play')));
    const seek = h('input.clip-seek', { type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': th ? 'ตำแหน่งในคลิป' : 'Position in the clip' });
    const sound = h('button.clip-sound', { type: 'button', onClick: () => { silent = v.muted = !v.muted; } });
    const bar = h('div.clip-bar', seek, sound), box = h('div.clip-box.is-wait', v, h('i.line-spin', { 'aria-hidden': 'true' }), tap, bar);
    let held = false;
    const paint = () => {
      const on = !v.paused, at = v.duration ? v.currentTime / v.duration : 0;
      box.classList.toggle('is-paused', !on);
      tap.setAttribute('aria-label', on ? (th ? 'หยุดคลิป' : 'Pause the clip') : (th ? 'เล่นคลิป' : 'Play the clip'));
      if (!held) seek.value = at * 1000;
      seek.style.setProperty('--at', seek.value / 10 + '%');
      seek.setAttribute('aria-valuetext', Math.round(v.currentTime) + ' / ' + Math.round(v.duration || 0) + (th ? ' วินาที' : ' seconds'));
    };
    const hear = () => { U.empty(sound); sound.appendChild(ui.icon(v.muted ? 'mute' : 'sound', 22)); sound.setAttribute('aria-label', v.muted ? (th ? 'เปิดเสียง' : 'Turn the sound on') : (th ? 'ปิดเสียง' : 'Turn the sound off')); };
    const run = () => { if (!box.isConnected) return; paint(); if (!v.paused) requestAnimationFrame(run); };
    /* a browser that refuses sound without a tap still shows the clip, silent; one that refuses that too waits for the tap */
    const play = () => v.play().catch((e) => { if (e.name !== 'NotAllowedError' || v.muted) return paint(); v.muted = true; return v.play().catch(paint); });
    v.onplay = run; v.onpause = paint; v.onvolumechange = hear; v.onloadedmetadata = paint;
    v.onplaying = v.oncanplay = () => box.classList.remove('is-wait');
    v.onwaiting = () => box.classList.add('is-wait');
    v.onerror = () => { if (v.getAttribute('src')) { box.classList.remove('is-wait'); box.classList.add('is-lost'); paint(); } };
    tap.addEventListener('click', () => { if (box.classList.contains('is-lost')) { box.classList.remove('is-lost'); box.classList.add('is-wait'); v.load(); } v.paused ? play() : v.pause(); });
    seek.addEventListener('input', () => { held = true; if (v.duration) v.currentTime = seek.value / 1000 * v.duration; paint(); });
    seek.addEventListener('change', () => { held = false; });
    seek.addEventListener('keydown', (e) => { const by = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (!by) return; e.preventDefault(); e.stopPropagation(); v.currentTime = U.clamp(v.currentTime + by, 0, v.duration || 0); paint(); });
    for (const n of ['pointerdown', 'pointerup']) bar.addEventListener(n, (e) => e.stopPropagation());   // moving along the line is not a swipe to the next clip
    v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = true; v.preload = 'auto'; v.muted = silent; v.poster = clip.poster; v.src = clip.src;
    v.setAttribute('aria-label', (th ? 'คลิป: ' : 'Clip: ') + pick(p.label));
    hear(); paint(); play();
    return box;
  }
  function render() {
    const { posts, i, slide, root } = state;
    const p = posts[i];
    root.setAttribute('aria-label',t('ig.title')+' · '+pick(p.label));
    U.empty(root);
    const clip = LHF.posts.clip(p);
    root.classList.toggle('is-clip', !!clip);
    root.appendChild(h('div.viewer-top', h('div.who', LHF.img.el('logo_sm', { alt: '' }), h('span', '@littlehouseflower · ', LHF.i18n.fmtDate(p.date, 'short'))), h('button.close-x', { type: 'button', 'aria-label': t('ig.close'), onClick: close }, ui.icon('close'))));

    const media = h('div.viewer-media');
    const key = p.images[slide] || p.images[0];
    if (state.video) state.video.pause();
    if (clip) media.appendChild(player(p, clip));
    else {
    const photo=ui.mediaStatus(LHF.img.pic(key, { eager: true }));
    media.appendChild(photo);
    photo.querySelector('img.hi')?.addEventListener('error',()=>{
      media.appendChild(h('button.btn.viewer-retry',{type:'button',onClick:()=>{render();refocus('.close-x');}},LHF.i18n.lang==='th'?'ลองโหลดภาพอีกครั้ง':'Retry photograph'));
    },{once:true});
    }
    media.appendChild(h('button.viewer-nav.prev', { type: 'button', 'aria-label': t('ig.prev'), onClick: prev }, ui.icon('chevL')));
    media.appendChild(h('button.viewer-nav.next', { type: 'button', 'aria-label': t('ig.next'), onClick: next }, ui.icon('chevR')));
    /* swipe */
    let from = null;
    media.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; });
    media.addEventListener('pointerup', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); } });

    const product = p.productId ? LHF.catalog.byId(p.productId) : null;
    const cap = h('div.cap', p.caption);
    const toggle = h('button.cap-toggle', { type: 'button', hidden: true, 'aria-expanded':'false',onClick: () => { cap.classList.toggle('open');toggle.setAttribute('aria-expanded',String(cap.classList.contains('open'))); toggle.textContent = cap.classList.contains('open') ? t('ig.less') : t('ig.more'); } }, t('ig.more'));
    requestAnimationFrame(() => { toggle.hidden = cap.scrollHeight <= cap.clientHeight + 2; });
    const side = h('div.viewer-side',
      h('div', h('div.h4', pick(p.label)), h('div.stats', p.views ? h('span', t('ig.views', { n: U.fmtNumber(p.views) })) : null, p.likes ? h('span', t('ig.likes', { n: U.fmtNumber(p.likes) })) : null, h('span', t('ig.of', { i: i + 1, n: posts.length })))),
      p.images.length > 1 ? h('div.dots', p.images.map((_, k) => h('i', { class: k === slide ? 'cur' : '' }))) : null,
      h('div.cap-box', h('div.tiny', { style: { color: '#A9A39A', marginBottom: '4px' } }, t('ig.caption')), cap, toggle),
      h('div.acts',
        product && product.availability === 'available' ? ui.btn(t('ig.order'), { className: 'btn-primary', href: R.href('/flowers/' + product.slug), onClick: close }) : null,
        product && product.availability !== 'available' ? ui.btn(t('product.request'), { className: 'btn-primary', href: R.href('/flowers/' + product.slug), onClick: close }) : null,
        !product ? ui.btn(t('ig.similar'), { className: 'btn-primary', href: R.href('/custom', { ref: p.id }), onClick: close }) : null,
        clip ? null : ui.btn(t('ig.open'), { href: p.url, target: '_blank', icon: 'external' })));
    root.appendChild(h('div.viewer-body', media, side));
    root.appendChild(h('div.viewer-bottom',
      h('span.viewer-keyboard-hint','← → · Esc'),
      h('div.viewer-mobile-controls',h('button',{type:'button',onClick:prev,'aria-label':t('ig.prev')},ui.icon('chevL'),LHF.i18n.lang==='th'?'ก่อนหน้า':'Previous'),h('span.viewer-position',t('ig.of',{i:i+1,n:posts.length})),h('button',{type:'button',onClick:next,'aria-label':t('ig.next')},LHF.i18n.lang==='th'?'ถัดไป':'Next',ui.icon('chevR')))));
    const announcement=h('p.sr-only',{role:'status'},t('ig.of',{i:i+1,n:posts.length})+' · '+pick(p.label));root.appendChild(announcement);
  }
  return { open, close };
})();
