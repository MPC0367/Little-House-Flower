// Words typed in SPINE for texts that live inside a page builder's own code. The code is never rewritten: the new words
// are kept in one data file, { texts: { "<key>": { "en": { "was": "...", "now": "..." }, "th": {...} } }, typed: {...} },
// and the builder lays them over what its templates wrote. "was" is what the template said when the words were typed: once
// somebody changes the template itself, the newer template wins, and the entry is dropped when the list is read again.
//
// typed is for texts that are written into the website's own files (a page kept by hand, a list in data/). Nothing is laid
// over a page from it: it only remembers what a person had written there, so a text's room to grow is counted from that and
// is the same after every publication.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { setKeyed } from './keyed.mjs';
import { goBack, snapshot } from './publish.mjs';

export function readOverlay(file) { return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).texts ?? {} : {}; }
/** The words to show for a key, given what the template says. */
export const over = (overlay, key, lang, said) => { const e = overlay[key]?.[lang]; return e && e.was === said ? e.now : said; };
/** A built page with the words laid over it. */
export const overPage = (html, overlay, lang, kinds) => (Object.keys(overlay).length ? setKeyed(html, (k, kind, said) => (overlay[k]?.[lang] ? over(overlay, k, lang, said) : undefined), kinds) : html);
/** A dictionary { key: words } with the words laid over it. */
export const overDict = (dict, overlay, lang) => Object.fromEntries(Object.entries(dict).map(([k, v]) => [k, over(overlay, k, lang, v)]));

// ---------------------------------------------------------------- keeping the file
/** Everything in the file: { texts, typed }. */
export function readWords(file) { const j = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}; return { texts: j.texts ?? {}, typed: j.typed ?? {} }; }
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
const tidied = (part) => sorted(Object.fromEntries(Object.entries(part).map(([k, langs]) => [k, sorted(langs)])));
/** Write it again; with nothing in it, there is no file. note: a line for whoever opens it. */
export function saveWords(file, { texts, typed }, note) {
  if (!Object.keys(texts).length && !Object.keys(typed).length) { if (existsSync(file)) rmSync(file); return; }
  writeFileSync(file, JSON.stringify({ _note: note, texts: tidied(texts), ...(Object.keys(typed).length ? { typed: tidied(typed) } : {}) }, null, 1) + '\n');
}
/** What a person wrote for this text, given what the website says now: SPINE's words are not counted. */
export function byHand(words, key, lang, now) { const e = words.typed[key]?.[lang] ?? words.texts[key]?.[lang]; return e && e.now === now ? e.was : now; }

/** After new words were written: remember them. asked: a Map key -> { en, th }; own: a Map key -> what a person wrote there;
 *  said: a Map key -> { en: Set, th: Set }, every wording the pages have while nothing is laid over them. What the pages
 *  still say in other words comes from the builder's code, so the new words are laid over it. True when any are. */
export function keepWords(words, asked, own, said) {
  let laid = false;
  for (const [key, w] of asked) for (const [lang, now] of Object.entries(w)) {
    const other = [...said.get(key)?.[lang] ?? []].filter((x) => x !== now), was = own.get(key)?.[lang];
    if (other.length) { (words.texts[key] ??= {})[lang] = { was: other.at(-1), now }; laid = true; }
    else if (was !== undefined && was !== now) (words.typed[key] ??= {})[lang] = { was, now };
  }
  return laid;
}

// ---------------------------------------------------------------- after somebody changed the website by hand
/** In a list a text is known by its place ("jobs.a2", "body.0"): the same list is the same name with other numbers. */
export const listOf = (key) => key.replace(/\d+/g, '#');
/** SPINE's words that still count, language by language. An entry counts while its text says entry[by]. When a line was put
 *  into a list by hand, every text after it has a new place: the entry goes with its sentence when that now stands at exactly
 *  one other place of the same list. Any other entry is forgotten: left there, SPINE's words would come back the day somebody
 *  puts the old sentence back. says(key): { en: Set, th: Set } or undefined. */
export function settle(part, says, keys, by) {
  const next = {}, away = [], moved = [], gone = [], put = (key, l, e) => { (next[key] ??= {})[l] = e; };
  for (const [key, langs] of Object.entries(part)) for (const [l, e] of Object.entries(langs)) if (says(key)?.[l]?.has(e[by])) put(key, l, e); else away.push([key, l, e]);
  for (const [key, l, e] of away) {
    const to = keys.filter((k) => k !== key && listOf(k) === listOf(key) && says(k)?.[l]?.has(e[by]));
    if (to.length === 1 && !next[to[0]]?.[l]) { put(to[0], l, e); moved.push(`${key} is ${to[0]} (${l})`); }
    else if (!says(key)?.[l]?.has(e.now)) gone.push(`${key} (${l}): “${e.now}”`);   // typed by hand too: nothing is lost
  }
  return { next, moved, gone };
}

/** The whole of it, for a website whose build(root) lays `texts` over its pages and whose read(root).places says every wording
 *  each text has. The pages are made again only when something moved or went; otherwise every file is left as it was. If the
 *  builder breaks on what somebody just changed, nothing is touched and it says so: the pages can still be read as they are. */
export function tidyWords(root, site, file, note) {
  const words = readWords(file), snap = snapshot(root), keysOf = (p) => [...p.keys()];
  let a = { next: {}, moved: [], gone: [] }, b = a;
  if (!Object.keys(words.texts).length && !Object.keys(words.typed).length) return { moved: [], gone: [] };
  try {
    if (Object.keys(words.texts).length) {
      saveWords(file, { texts: {}, typed: words.typed }, note);
      site.build(root);
      const said = site.read(root).places;
      a = settle(words.texts, (k) => said.get(k), keysOf(said), 'was');
    }
    saveWords(file, { texts: a.next, typed: words.typed }, note);
    site.build(root);
    const now = site.read(root).places;
    b = settle(words.typed, (k) => now.get(k), keysOf(now), 'now');
    saveWords(file, { texts: a.next, typed: b.next }, note);
  } catch (e) {
    goBack(root, snap);
    console.log(`::warning title=The pages cannot be made::${String(e?.message ?? e).split('\n')[0].slice(0, 300)}. SPINE's words stay where they are until they can`);
    return { moved: [], gone: [] };
  }
  const moved = [...a.moved, ...b.moved], gone = [...a.gone, ...b.gone];
  if (JSON.stringify(tidied(a.next)) === JSON.stringify(tidied(words.texts)) && JSON.stringify(tidied(b.next)) === JSON.stringify(tidied(words.typed))) goBack(root, snap);
  return { moved, gone };
}
