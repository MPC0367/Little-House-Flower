/* ---- components/choose.js ---- */
/* =====================================================================
   choose — the shop's own drop-down. It replaces every browser <select>,
   whose open list cannot be styled. One button and one list, on phone and
   desktop alike: arrows, Home/End, typing, Enter, Escape and Tab work as
   they do on a select, and a screen reader hears a combo box.

     LHF.choose({ value, options: [[value, text, disabled?]], onPick, label, prompt, count, cls, attrs, build })
       label  words, or the element that already shows them, for assistive tech
       count  (value) → how many designs that answer leads to, shown beside it
       prompt shown on the button while nothing is chosen (then no row is ticked)
       build  (textNode) → the button's children, when it is more than text + arrow
   Returns the button. button.value is the chosen value; it fires "change".
   ===================================================================== */
LHF.choose = (function () {
  const U = LHF.util, h = U.h;
  let seq = 0, open = null;
  const plain = (s) => String(s).trim().toLocaleLowerCase();

  function create(o) {
    const id = 'choose-' + (++seq), text = h('span.choose-t');
    const find = (v) => o.options.findIndex(([x]) => x === v);
    let at = find(o.value == null ? '' : o.value), typed = '', typedAt = 0;
    const btn = h('button.choose', Object.assign({ type: 'button', class: o.cls || 'select', role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': id }, typeof o.label === 'string' ? { 'aria-label': o.label } : {}, o.attrs || {}),
      o.build ? o.build(text) : [text, LHF.ui.icon('down', 18)]);
    if (o.label && o.label.nodeType) { o.label.id = o.label.id || id + '-k'; btn.setAttribute('aria-labelledby', o.label.id); }

    if (at < 0 && !o.prompt) at = 0;
    function show() {
      const [v, label] = o.options[at] || ['', o.prompt];
      btn.value = v; text.textContent = label; btn.classList.toggle('is-unset', v === '');
    }
    show();

    function choose(i, stay) {
      const changed = i !== at;
      at = i; show(); close(stay);
      if (!changed) return;
      /* "change" first: a field's error message leaves before the page draws itself again */
      btn.dispatchEvent(new Event('change', { bubbles: true }));
      if (o.onPick) o.onPick(btn.value);
    }

    /* the first match after the current one, so pressing a letter again moves on */
    function type(ch) {
      const now = Date.now(), again = now - typedAt < 700 ? typed + ch : ch, from = open ? open.active : at, n = o.options.length;
      typed = again; typedAt = now;
      const same = again.length > 1 && [...again].every((c) => c === again[0]), want = plain(same ? again[0] : again), step = again.length === 1 || same ? 1 : 0;
      for (let k = 0; k < n; k++) { const i = (Math.max(0, from) + (from < 0 ? 0 : step) + k) % n; if (!o.options[i][2] && plain(o.options[i][1]).startsWith(want)) return i; }
      return -1;
    }

    btn.addEventListener('click', () => { if (open && open.btn === btn) close(); else show_(); });
    btn.addEventListener('keydown', (e) => {
      const up = open && open.btn === btn, letter = e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!up) {
        if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show_(e.key === 'Home' ? 0 : e.key === 'End' ? o.options.length - 1 : at); }
        else if (letter) { e.preventDefault(); const i = type(e.key); show_(i < 0 ? at : i); }
        return;
      }
      const last = o.options.length - 1, move = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Enter' || e.key === ' ' || (e.key === 'ArrowUp' && e.altKey)) { e.preventDefault(); choose(open.active); }
      else if (e.key === 'Tab') choose(open.active, true);
      else if (move) { e.preventDefault(); mark(U.clamp(open.active + move, 0, last), Math.sign(move)); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); mark(e.key === 'Home' ? 0 : last, e.key === 'Home' ? 1 : -1); }
      else if (letter) { e.preventDefault(); const i = type(e.key); if (i >= 0) mark(i, 1); }
    });
    btn.addEventListener('blur', () => { if (open && open.btn === btn) close(true); });

    function show_(first) {
      create.close();
      if (btn.disabled || !btn.isConnected) return;
      const list = h('ul.choose-list', { id, role: 'listbox', 'aria-label': btn.getAttribute('aria-label') || (o.label && o.label.textContent) || null }, o.options.map(([v, label, off], i) => h('li.choose-o', {
        id: id + '-' + i, role: 'option', 'aria-selected': i === at, 'aria-disabled': off ? 'true' : null,
        /* the button keeps the focus the whole time */
        onMousedown: (e) => e.preventDefault(), onPointermove: () => { if (open && open.active !== i) mark(i, 0); }, onClick: (e) => { e.preventDefault(); if (!off) choose(i); },
      }, h('span', label), o.count ? countOf(v) : null, LHF.ui.icon('check', 18))));
      const pop = h('div.choose-pop', list);
      /* beside the sheet that holds the button, never inside the part of it that scrolls */
      (btn.closest('.sheet-overlay') || document.body).appendChild(pop);
      open = { btn, pop, list, active: -1, close: null };
      btn.setAttribute('aria-expanded', 'true');
      if (document.activeElement !== btn) btn.focus({ preventScroll: true });
      place(true); mark(Math.max(0, first == null ? at : first), 1);
      const outside = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) close(true); };
      let raf = 0;
      const follow = (e) => { if (e && e.type === 'scroll' && pop.contains(e.target)) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => open && open.btn === btn && place()); };
      document.addEventListener('pointerdown', outside, true); window.addEventListener('scroll', follow, true); window.addEventListener('resize', follow);
      open.close = () => { cancelAnimationFrame(raf); document.removeEventListener('pointerdown', outside, true); window.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow); };
    }

    /* how many designs an answer leads to, where the page can say */
    function countOf(v) { const n = o.count(v); return h('span.choose-n', { class: n ? '' : 'is-none', 'aria-label': LHF.i18n.lang === 'th' ? n + ' แบบ' : n + (n === 1 ? ' design' : ' designs') }, String(n)); }

    function mark(i, dir) {
      const n = o.options.length, rows = open.list.children;
      while (dir && o.options[i] && o.options[i][2]) i += dir;
      if (i < 0 || i >= n) return;
      if (rows[open.active]) rows[open.active].classList.remove('is-at');
      open.active = i; rows[i].classList.add('is-at'); btn.setAttribute('aria-activedescendant', rows[i].id);
      if (!dir) return;
      const l = open.list, r = rows[i];
      if (r.offsetTop < l.scrollTop + 6) l.scrollTop = r.offsetTop - 6;
      else if (r.offsetTop + r.offsetHeight > l.scrollTop + l.clientHeight - 6) l.scrollTop = r.offsetTop + r.offsetHeight - l.clientHeight + 6;
    }

    /* under the button, or over it when there is more room there; words line up with the button's words */
    function place(first) {
      const { pop, list } = open, r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, gap = 6, edge = 10;
      if (r.bottom < 0 || r.top > vh) { close(true); return; }
      if (first) pop.style.setProperty('--in', Math.max(8, Math.round(text.getBoundingClientRect().left - r.left) - 6) + 'px');
      const below = vh - r.bottom - gap - edge, above = r.top - gap - edge, need = Math.min(list.scrollHeight + 2, 420), up = below < Math.min(need, 260) && above > below;
      const width = Math.min(Math.max(r.width, 200), vw - edge * 2);
      list.style.maxHeight = Math.max(132, Math.min(need, up ? above : below)) + 'px';
      Object.assign(pop.style, { width: width + 'px', left: U.clamp(r.left, edge, vw - edge - width) + 'px', top: up ? 'auto' : r.bottom + gap + 'px', bottom: up ? vh - r.top + gap + 'px' : 'auto' });
      pop.classList.toggle('is-up', up);
    }
    return btn;
  }

  function close(stay) {
    if (!open) return;
    const { btn, pop, close: off } = open; open = null;
    if (off) off();
    pop.remove(); btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant');
    if (!stay && btn.isConnected) btn.focus({ preventScroll: true });
  }
  create.close = () => { close(true); if (panel) panel.close(true); };

  /* LHF.choose.panel(button, content): anything larger than a list (the calendar) in the same panel, under the
     button that asked for it. It closes on Escape, a press elsewhere, or when the keyboard leaves it. */
  let panel = null;
  create.panel = function (btn, content, o) {
    create.close(); o = o || {};
    const pop = h('div.choose-pop.is-panel', { role: 'dialog', 'aria-label': o.label || null }, content), body = btn.closest('.sheet-overlay') || document.body;
    body.appendChild(pop); btn.setAttribute('aria-expanded', 'true');
    const place = () => { const r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth, w = pop.offsetWidth, hh = pop.offsetHeight, below = window.innerHeight - r.bottom - 16, up = below < hh && r.top > below + 40; if (r.bottom < 0 || r.top > window.innerHeight) return self.close(true); Object.assign(pop.style, { left: U.clamp(r.left, 12, vw - 12 - w) + 'px', top: up ? 'auto' : Math.min(r.bottom + 6, Math.max(12, window.innerHeight - hh - 12)) + 'px', bottom: up ? window.innerHeight - r.top + 6 + 'px' : 'auto' }); pop.classList.toggle('is-up', up); };
    const outside = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) self.close(true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); self.close(); } }, left = (e) => { if (e.relatedTarget && !pop.contains(e.relatedTarget) && !btn.contains(e.relatedTarget)) self.close(true); }, again = (e) => { e.stopImmediatePropagation(); e.preventDefault(); self.close(); };
    const self = panel = { el: pop, close(stay) { if (panel !== self) return; panel = null; document.removeEventListener('pointerdown', outside, true); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); btn.removeEventListener('click', again, true); pop.remove(); btn.setAttribute('aria-expanded', 'false'); if (!stay && btn.isConnected) btn.focus({ preventScroll: true }); } };
    document.addEventListener('pointerdown', outside, true); window.addEventListener('scroll', place, true); window.addEventListener('resize', place); btn.addEventListener('click', again, true); pop.addEventListener('keydown', key); pop.addEventListener('focusout', left);
    place(); const f = pop.querySelector('[data-iso][tabindex="0"]') || pop.querySelector('input,button'); if (f) f.focus({ preventScroll: true });
    return self;
  };
  return create;
})();
