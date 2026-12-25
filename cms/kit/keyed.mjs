// For websites whose texts already carry a key: <p data-i18n="hero.sub">English</p> in the page, and the other language
// in a dictionary a script reads ({ "hero.sub": "ไทย" }) or in a JSON data file. This finds every keyed text with its
// exact place in the source, and writes new words into that place only.
import { attr, decode, escAttr, escText, parse, walk } from './html.mjs';

/** kind of text -> [the attribute with its key, the attribute with its words (null: the words are inside the element)] */
export const KEYED = {
  text: ['data-i18n', null],
  alt: ['data-i18n-alt', 'alt'],
  aria: ['data-i18n-aria', 'aria-label'],
  ph: ['data-i18n-ph', 'placeholder'],
};

/** Where an attribute's value stands in the source: [start, end], or null. */
export function attrRange(html, el, name) {
  const tag = html.slice(el.start, el.openEnd);
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag);
  if (!m) return null;
  const at = el.start + m.index + m[0].length - 1 - (m[2] ?? m[3]).length;
  return [at, at + (m[2] ?? m[3]).length];
}

/** Why SPINE shows a text and does not change it, when somebody wrote a link or other tags into it by hand. That text waits for
 *  O2; every other one goes on. */
export const TAGS_INSIDE = 'There is a link or special formatting inside this text, so O2 changes it.';
/** Words without the tags inside them, as they are read. */
export const noTags = (s) => String(s).replace(/<br\s*\/?>/gi, ' ').replace(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi, '').replace(/\s+/g, ' ').trim();

/** Every keyed text of a page: { key, kind, words, start, end, el, plain }. plain: false when the element holds other
 *  elements too, or stands inside such a text: its words cannot be changed safely. */
export function keyed(html, kinds = KEYED, tree = parse(html)) {
  const out = [];
  for (const el of walk(tree)) {
    if (!el.name) continue;
    for (const [kind, [by, real]] of Object.entries(kinds)) {
      const key = attr(el, by);
      if (!key) continue;
      const r = real ? attrRange(html, el, real) : [el.openEnd, el.closeStart];
      if (!r) continue;
      const plain = !!real || !el.children.some((c) => c.name), src = html.slice(...r);
      out.push({ key, kind, el, start: r[0], end: r[1], words: decode(plain ? src : noTags(src)), plain });
    }
  }
  // a text inside a text: one cannot change without the other
  for (const u of out) if (!u.plain) for (const x of out) if (x !== u && x.kind === 'text' && x.start >= u.start && x.end <= u.end) x.plain = false;
  return out;
}

/** Replace pieces of a source: [[start, end, new text]]. */
export function splice(src, edits) {
  const out = [];
  let at = 0;
  for (const [a, b, s] of [...edits].sort((x, y) => x[0] - y[0])) {
    if (a < at) throw new Error('two changes in the same place');
    out.push(src.slice(at, a), s);
    at = b;
  }
  return out.join('') + src.slice(at);
}

/** The page with new words: want(key, kind, words now) gives them, or undefined to leave the text as it is. */
export function setKeyed(html, want, kinds = KEYED) {
  const edits = [];
  for (const u of keyed(html, kinds)) {
    if (!u.plain) continue;
    const v = want(u.key, u.kind, u.words);
    if (v !== undefined && v !== u.words) edits.push([u.start, u.end, u.kind === 'text' ? escText(v) : escAttr(v)]);
  }
  return edits.length ? splice(html, edits) : html;
}

const STR = '"((?:[^"\\\\\\n]|\\\\.)*)"';
/** Text as it is written between double quotes in a script or a JSON file (never closes a script by accident). */
export const quote = (s) => JSON.stringify(String(s)).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const un = (raw) => JSON.parse(`"${raw}"`);

/** Every "key": "words" pair of a script between two offsets: Map key -> [{ words, start, end }] (the quoted value). */
export function pairs(src, from = 0, to = src.length) {
  const out = new Map(), part = src.slice(from, to), re = new RegExp(`(?<!\\?\\s*)${STR}\\s*:\\s*${STR}`, 'g');   // never x ? "a" : "b"
  for (let m; (m = re.exec(part));) {
    const end = from + m.index + m[0].length, start = end - m[2].length - 2, key = un(m[1]);
    if (!out.has(key)) out.set(key, []);
    out.get(key).push({ words: un(m[2]), start, end });
  }
  return out;
}

/** Every string of a JSON file with its place: Map "artists.0.bio.en" -> { words, start, end } (the quoted value). */
export function jsonStrings(src) {
  const out = new Map();
  let i = 0;
  const ws = () => { while (/\s/.test(src[i])) i++; };
  const str = () => { const m = new RegExp(STR, 'y'); m.lastIndex = i; const r = m.exec(src); if (!r) throw new Error(`not JSON at ${i}`); const at = i; i += r[0].length; return { words: un(r[1]), start: at, end: i }; };
  (function value(at) {
    ws();
    const c = src[i];
    if (c === '"') { out.set(at, str()); return; }
    if (c === '{' || c === '[') {
      const list = c === '[', close = list ? ']' : '}';
      i++;
      for (let n = 0; ; n++) {
        ws();
        if (src[i] === close) { i++; return; }
        let name = String(n);
        if (!list) { name = str().words; ws(); if (src[i] !== ':') throw new Error(`not JSON at ${i}`); i++; }
        value(at ? `${at}.${name}` : name);
        ws();
        if (src[i] === ',') i++;
      }
    }
    const m = /[-+0-9.eEtrufalsn]+/y;
    m.lastIndex = i;
    const r = m.exec(src);
    if (!r) throw new Error(`not JSON at ${i}`);
    i += r[0].length;
  })('');
  return out;
}
