// Reads and writes the words of a website that is one program (storefront.js): finds every string of the source with its exact
// place, and which of them are words for people: tr('Thai','English') and { th: '...', en: '...' }. Nothing of the program is run,
// and nothing but the inside of those strings is ever written. Node alone, nothing to install.

/** Every string, name and sign of a JavaScript source, without comments: { t, v, a, b }. t: 's' a string, 'i' a name or number,
 *  'x' a pattern (/.../) or a template (`...`), 'p' a sign. For a string v is what it says; a and b are its place, quotes included. */
export function tokens(src) {
  const out = [], word = /[\p{L}\p{N}_$]/u;
  let i = 0;
  const skipString = (q) => { let j = i + 1; while (src[j] !== q) { if (src[j] === '\\') j++; if (++j > src.length) throw new Error(`a string without an end at ${i}`); } return j + 1; };
  const skipTemplate = (at) => {   // `a ${b ? `c` : '}'} d`
    let j = at + 1;
    for (; src[j] !== '`'; j++) {
      if (j >= src.length) throw new Error(`a template without an end at ${at}`);
      if (src[j] === '\\') { j++; continue; }
      if (src[j] !== '$' || src[j + 1] !== '{') continue;
      let deep = 1;
      for (j += 2; deep; j++) {
        if (src[j] === '`') j = skipTemplate(j) - 1;
        else if (src[j] === '"' || src[j] === "'") { const keep = i; i = j; j = skipString(src[j]) - 1; i = keep; }
        else if (src[j] === '{') deep++; else if (src[j] === '}') deep--;
      }
      j--;
    }
    return j + 1;
  };
  // after a value a slash divides, elsewhere it opens a pattern
  const value = () => { const p = out.at(-1); return !!p && (p.t === 's' || p.t === 'x' || (p.t === 'i' ? !/^(return|typeof|case|in|of|new|delete|void|throw|else|do|instanceof|yield|await)$/.test(p.v) : /^[)\]}]$/.test(p.v))); };
  while (i < src.length) {
    const c = src[i], a = i;
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; if (i === 1) throw new Error('a remark without an end'); continue; }
    if (c === '"' || c === "'") { i = skipString(c); out.push({ t: 's', v: said(src.slice(a, i)), a, b: i }); continue; }
    if (c === '`') { i = skipTemplate(i); out.push({ t: 'x', v: src.slice(a, i), a, b: i }); continue; }
    if (c === '/' && !value()) { let set = false; for (i++; set || src[i] !== '/'; i++) { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; if (i > src.length || src[i] === '\n') throw new Error(`a pattern without an end at ${a}`); } i++; while (word.test(src[i])) i++; out.push({ t: 'x', v: src.slice(a, i), a, b: i }); continue; }
    if (word.test(c)) { while (i < src.length && word.test(src[i])) i++; out.push({ t: 'i', v: src.slice(a, i), a, b: i }); continue; }
    i++; out.push({ t: 'p', v: c, a, b: i });
  }
  return out;
}
const ONE = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' };
/** What a string of the source says. */
export const said = (raw) => raw.slice(1, -1).replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r?\n|[\s\S])/g, (m, all, long, four, two) => { const h = long ?? four ?? two; return h ? String.fromCodePoint(parseInt(h, 16)) : /^\r?\n$/.test(all) ? '' : ONE[all] ?? all; });
/** Words as a string of the source, between the quotes it has now. "</" could close a script, so it is never written. */
export const say = (words, like) => { const q = like[0]; return q + String(words).replace(/[\\]/g, '\\\\').split(q).join('\\' + q).replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/<\//g, '<\\/').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + q; };

/** The words of the program: [{ th, en, path }], th and en the numbers of their strings in `list` (tokens).
 *  path: where a { th, en } of the data stands, ["products", "white-rose", "meaning"]; null for a pair typed in the code. */
export function wordsOf(list) {
  const out = [], stack = [], is = (i, v) => list[i]?.t === 'p' && list[i].v === v, str = (i) => list[i]?.t === 's';
  const called = (i, open) => {   // name( ... , ... ): where each of its parts begins
    const starts = [open + 1];
    let deep = 0, j = open + 1;
    for (; j < list.length; j++) { const v = list[j].t === 'p' ? list[j].v : ''; if ('([{'.includes(v) && v) deep++; else if (')]}'.includes(v) && v) { if (!deep) break; deep--; } else if (v === ',' && !deep) starts.push(j + 1); }
    return { starts, end: j };
  };
  for (let i = 0; i < list.length; i++) {
    const x = list[i], top = stack.at(-1);
    if (x.t === 'p' && '{[('.includes(x.v)) {
      const p = list[i - 1], name = p?.t === 'p' && p.v === ':' && top?.v === '{' ? top.prop : p?.t === 'p' && p.v === '=' ? list[i - 2]?.v : null;
      stack.push({ v: x.v, name, prop: null, id: null, th: null, en: null });
    } else if (x.t === 'p' && '}])'.includes(x.v)) {
      const f = stack.pop();
      if (f?.v === '{' && f.th !== null && f.en !== null) out.push({ th: f.th, en: f.en, path: [...stack.filter((s) => s.v !== '(').flatMap((s) => [s.name, s.id]), f.name, f.id].filter(Boolean) });
    } else if (top?.v === '{' && (x.t === 'i' || x.t === 's') && is(i + 1, ':') && (is(i - 1, '{') || is(i - 1, ','))) {
      top.prop = x.v;
      if (str(i + 2) && (is(i + 3, ',') || is(i + 3, '}'))) { if (x.v === 'id') top.id = list[i + 2].v; else if (x.v === 'th' || x.v === 'en') top[x.v] = i + 2; }
    }
    if (x.t === 'i' && /^(tr|L|l)$/.test(x.v) && is(i + 1, '(') && !is(i - 1, '.')) {
      const { starts, end } = called(i, i + 1);
      if (starts.length >= 2) { const [a, b] = starts.slice(-2), alone = (s, e) => (str(s) && s === e - 1 ? s : null); out.push({ th: alone(a, b - 1), en: alone(b, end), path: null, call: [a, b - 1, b, end] }); }
    }
    // LHF.i18n.lang === 'th' ? 'Thai' : 'English'
    if (str(i) && x.v === 'th' && is(i - 1, '=') && is(i - 2, '=') && list[i - 4]?.v === 'lang' && is(i + 1, '?')) { if (str(i + 2) && is(i + 3, ':') && str(i + 4)) out.push({ th: i + 2, en: i + 4, path: null }); }
  }
  return out;
}
