// A page with its words taken out: its tags, their order, classes, links, styles and scripts. Two versions of a page
// with the same shape differ in nothing but words, which is how a publication proves it changed only what was asked.
import { attr, parse, walk } from './html.mjs';
import { KEYED, attrRange, keyed, pairs, splice } from './keyed.mjs';

const META = /^(description|og:title|og:description|og:image|twitter:title|twitter:description|twitter:image)$/;
const wordless = (v) => (Array.isArray(v) ? v.map(wordless) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /^(@|url$)/.test(k) ? x : k === 'image' ? '' : wordless(x)])) : typeof v === 'string' && !/^https?:/.test(v) ? '' : v);

/** keys: the texts' keys (their values in the page's own scripts are words). twin(el): an element whose words a script
 *  writes. attrs: { attribute: test } for attributes that repeat a text (a play button's name, say). */
export function pageShape(html, { keys = new Set(), twin = () => false, attrs = {}, kinds = KEYED } = {}) {
  const tree = parse(html), cut = new Map(), put = (a, b, s = '') => { if (b > a || s) cut.set(a, [a, b, s]); };
  for (const u of keyed(html, kinds, tree)) if (u.plain) put(u.start, u.end);
  for (const el of walk(tree)) {
    if (!el.name) continue;
    const say = (name) => { const r = attrRange(html, el, name); if (r) put(...r); };
    if (el.name === 'title' || (el.children.length && !el.children.some((c) => c.name) && twin(el))) put(el.openEnd, el.closeStart);
    if (el.name === 'meta' && META.test(attr(el, 'name') ?? attr(el, 'property') ?? '')) say('content');
    if (el.name === 'img') { say('alt'); if (attr(el, 'data-pic')) say('src'); }
    for (const [name, test] of Object.entries(attrs)) { const v = attr(el, name); if (v != null && test(v, el)) say(name); }
    if (el.name === 'script' && !attr(el, 'src')) {
      const src = html.slice(el.openEnd, el.closeStart);
      if (attr(el, 'type') === 'application/ld+json') put(el.openEnd, el.closeStart, JSON.stringify(wordless(JSON.parse(src))));
      else for (const [k, list] of pairs(src)) if (keys.has(k)) for (const p of list) put(el.openEnd + p.start, el.openEnd + p.end, '""');
    }
  }
  return splice(html, [...cut.values()]);
}
