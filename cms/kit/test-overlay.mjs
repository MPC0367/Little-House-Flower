// The checks of kit/overlay.mjs that need no website: what happens to SPINE's words once somebody changes the website by
// hand. A website that uses it runs them from its own cms/test.mjs: testOverlay().
import assert from 'node:assert/strict';
import { byHand, keepWords, settle } from './overlay.mjs';
import { check } from './test-site.mjs';

/** what a website's code says: { key: 'English' } or { key: ['English', 'Thai'] } */
const says = (o) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, { en: new Set([[v].flat()[0]]), th: new Set([v].flat().slice(1)) }])); return [(k) => m.get(k), [...m.keys()]]; };
const put = (o) => Object.fromEntries(Object.entries(o).map(([k, [was, now]]) => [k, { en: { was, now } }]));
const after = (part, code) => { const r = settle(put(part), ...says(code), 'was'); return { ...r, next: Object.fromEntries(Object.entries(r.next).map(([k, l]) => [k, l.en.now])) }; };

export function testOverlay() {
  check('SPINE’s words stay while their text is the same, and go once it is changed by hand', () => {
    assert.deepEqual(after({ 'a.t': ['Old', 'New'] }, { 'a.t': 'Old' }), { next: { 'a.t': 'New' }, moved: [], gone: [] });
    assert.deepEqual(after({ 'a.t': ['Old', 'New'] }, { 'a.t': 'By hand' }), { next: {}, moved: [], gone: ['a.t (en): “New”'] });
    assert.deepEqual(after({ 'a.t': ['Old', 'New'] }, {}), { next: {}, moved: [], gone: ['a.t (en): “New”'] }, 'the text is no longer there');
    assert.deepEqual(after({ 'a.t': ['Old', 'New'] }, { 'a.t': 'New' }), { next: {}, moved: [], gone: [] }, 'the same words typed by hand: nothing is lost');
  });
  check('SPINE’s words follow their sentence inside its own list, and nowhere else', () => {
    assert.deepEqual(after({ 'l.1': ['One', 'Uno'], 'l.2': ['Two', 'Due'] }, { 'l.1': 'Zero', 'l.2': 'One', 'l.3': 'Two' }), { next: { 'l.2': 'Uno', 'l.3': 'Due' }, moved: ['l.1 is l.2 (en)', 'l.2 is l.3 (en)'], gone: [] });
    assert.deepEqual(after({ 'l.a2k': ['Two', 'Due'] }, { 'l.a1k': 'Two', 'l.a2k': 'x' }).next, { 'l.a1k': 'Due' }, 'a number inside a name');
    assert.deepEqual(after({ 'l.1': ['One', 'Uno'] }, { 'l.1': 'x', 'l.2': 'One', 'l.3': 'One' }).gone.length, 1, 'two places: nobody knows which');
    for (const k of ['other.1', 'l.1.t', 'l.1k']) assert.deepEqual(after({ 'l.1': ['One', 'Uno'] }, { 'l.1': 'x', [k]: 'One' }), { next: {}, moved: [], gone: ['l.1 (en): “Uno”'] }, `another list: ${k}`);
    assert.deepEqual(after({ 'l.1': ['One', 'Uno'], 'l.2': ['One', 'Eins'] }, { 'l.1': 'x', 'l.2': 'One' }), { next: { 'l.2': 'Eins' }, moved: [], gone: ['l.1 (en): “Uno”'] }, 'a place that has words from SPINE already');
  });
  check('each language is looked at by itself', () => {
    const r = settle({ 'l.1': { en: { was: 'One', now: 'Uno' }, th: { was: 'หนึ่ง', now: 'เอก' } } }, ...says({ 'l.1': ['By hand', 'หนึ่ง'], 'l.2': ['x', 'สอง'] }), 'was');
    assert.deepEqual(r, { next: { 'l.1': { th: { was: 'หนึ่ง', now: 'เอก' } } }, moved: [], gone: ['l.1 (en): “Uno”'] });
  });
  check('what a person wrote is remembered through every publication, wherever the text is kept', () => {
    const w = { texts: {}, typed: {} }, ask = (key, now) => new Map([[key, { en: now }]]), own = (key, x) => new Map([[key, { en: x }]]);
    // kept in a file that is written itself: the pages say the new words at once
    assert.equal(keepWords(w, ask('f', 'B'), own('f', 'A'), new Map([['f', { en: new Set(['B']) }]])), false);
    assert.deepEqual(w, { texts: {}, typed: { f: { en: { was: 'A', now: 'B' } } } });
    assert.equal(byHand(w, 'f', 'en', 'B'), 'A'); assert.equal(byHand(w, 'f', 'en', 'By hand'), 'By hand');
    // kept in code: the pages still say the old words, so the new ones are laid over them
    assert.equal(keepWords(w, ask('c', 'B'), own('c', 'A'), new Map([['c', { en: new Set(['A']) }]])), true);
    assert.deepEqual(w.texts, { c: { en: { was: 'A', now: 'B' } } }); assert.equal(byHand(w, 'c', 'en', 'B'), 'A');
    // back to the first words: nothing to remember
    const none = { texts: {}, typed: {} };
    assert.equal(keepWords(none, ask('f', 'A'), own('f', 'A'), new Map([['f', { en: new Set(['A']) }]])), false); assert.deepEqual(none, { texts: {}, typed: {} });
  });
}
