/* ---- components/range.js ---- */
/* =====================================================================
   range — the shop's own slider with two handles, for a price from–to.
   Press or drag anywhere on it: the nearer handle comes along. Each
   handle is a real range input underneath, so arrows, Page Up/Down,
   Home/End and a screen reader work as they do on any slider.

     LHF.range({ min, max, step, lo, hi, labels: [low, high], text, onMove, onPick })
       text   (value, which) → how a value is said aloud
       onMove (lo, hi) while a handle moves · onPick (lo, hi) once it rests
   Returns { el, set(lo, hi) }.
   ===================================================================== */
LHF.range = function (o) {
  const U = LHF.util, h = U.h, at = [o.lo, o.hi];
  let held = -1, said = at.join();
  const input = (i) => h('input.rng-in', { type: 'range', min: o.min, max: o.max, step: o.step, value: at[i], 'aria-label': o.labels[i], onInput: (e) => move(i, Number(e.target.value)), onChange: rest });
  const ins = [input(0), input(1)], rail = h('div.rng-rail', h('i.rng-fill'), h('i.rng-dot'), h('i.rng-dot'));
  const el = h('div.rng', ins, rail);
  function paint() {
    const part = (v) => (v - o.min) / (o.max - o.min);
    el.style.setProperty('--lo', part(at[0])); el.style.setProperty('--hi', part(at[1]));
    ins.forEach((x, i) => { x.value = at[i]; x.setAttribute('aria-valuetext', o.text(at[i], i)); });
  }
  /* the handles never cross or meet: there is always one step between them */
  function move(i, v) {
    v = Math.round(v / o.step) * o.step;
    v = i ? U.clamp(v, at[0] + o.step, o.max) : U.clamp(v, o.min, at[1] - o.step);
    const same = v === at[i]; at[i] = v; paint();
    if (!same && o.onMove) o.onMove(at[0], at[1]);
  }
  function rest() { if (at.join() === said) return; said = at.join(); if (o.onPick) o.onPick(at[0], at[1]); }
  const under = (e) => { const r = rail.getBoundingClientRect(); return o.min + U.clamp((e.clientX - r.left) / r.width, 0, 1) * (o.max - o.min); };
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const v = under(e); held = Math.abs(v - at[0]) < Math.abs(v - at[1]) || v < at[0] ? 0 : 1;
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* the press still counts */ }
    ins[held].focus({ preventScroll: true }); el.classList.add(held ? 'is-hi' : 'is-lo'); move(held, v);
  });
  el.addEventListener('pointermove', (e) => { if (held > -1) move(held, under(e)); });
  const drop = () => { if (held < 0) return; held = -1; el.classList.remove('is-hi', 'is-lo'); rest(); };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop); el.addEventListener('lostpointercapture', drop);
  el.addEventListener('mousedown', (e) => e.preventDefault());
  paint();
  return { el, set(lo, hi) { at[0] = lo; at[1] = hi; paint(); if (o.onMove) o.onMove(lo, hi); rest(); } };
};
