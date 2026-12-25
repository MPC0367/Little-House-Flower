// node cms/test.mjs: the kit's checks (cms/kit/test-site.mjs, test-overlay.mjs) on a copy of this website, and its own below them.
// 1/3, 2/3, 3/3: a third of them, so the parts can run side by side.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { testOverlay } from './kit/test-overlay.mjs';
import { check, copyOf, newWords, pagesOf, pub, sameFiles, testSite } from './kit/test-site.mjs';
import { publish } from './kit/publish.mjs';
import { said, say, tokens } from './program.mjs';
import { LOADER, site } from './site.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
testSite(root, site);
testOverlay();

// ---------------------------------------------------------------- this website: one program, built somewhere else
const first = site.read(root), open = first.fields.filter((f) => f.editable !== false), field = (test) => open.find((f) => test(f.key) && !f.tokens);
const using = (say, fn) => check(say, () => { const dir = copyOf(root); try { fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); } });
const app = (dir) => path.join(dir, 'storefront.js'), page = (dir) => path.join(dir, 'index.html'), get = (f) => readFileSync(f, 'utf8');
/** What the program's author built: this copy without SPINE's words. */
const built = (dir) => { const changes = site.read(dir); const back = open.filter((f) => ['en', 'th'].some((l) => changes.content[f.key][l] !== changes.own.get(f.key)[l])); for (let i = 0; i < back.length; i += 300) assert.equal(publish(dir, site, pub(back.slice(i, i + 300).map((f) => ({ key: f.key, ...changes.own.get(f.key) })))).status, 'built'); return get(app(dir)); };
const put = (dir, list) => { const x = publish(dir, site, pub(list.map((f, i) => ({ key: f.key, ...newWords(f, 500 + i) })))); assert.equal(x.status, 'built', x.problems.join()); };
// one of each kind: the text file, typed in a page, a sentence in pieces, the flowers' data
const some = [field((k) => /^nav\./.test(k)), field((k) => /^page\.home\.(?!headline|tone|watch)/.test(k)), open.find((f) => f.key === 'page.home.tone-in-mind'), open.find((f) => f.key === 'page.home.watch'), field((k) => /^design\..*\.name$/.test(k)), open.find((f) => f.key === 'seo.home')];

check('every kind of text is there', () => { assert.ok(some.every(Boolean)); assert.deepEqual(first.problems, [], 'a sentence in pieces is not in the program any more: look at JOINED in cms/site.mjs'); });
check('a string of the program is written as it says', () => { for (const q of ["'x'", '"x"']) for (const w of ['it’s "fine" & it\'s', 'back \\ slash', 'a\nb', '</script>', 'ก\u200bข']) assert.equal(said(say(w, q)), w); });
using('with every text changed the program still is a program', (dir) => { for (let i = 0; i < open.length; i += 300) put(dir, open.slice(i, i + 300)); new vm.Script(get(app(dir))); assert.equal(tokens(get(app(dir))).length, tokens(get(app(root))).length); });
using('a new build of the same program: SPINE’s words go over it again', (dir) => {
  const old = built(dir), html = get(page(dir)); put(dir, some); const was = pagesOf(dir);
  writeFileSync(app(dir), old); writeFileSync(page(dir), html.replace(LOADER + '\n', ''));
  const t = site.tidy(dir); assert.deepEqual(t.gone, []); sameFiles(was, pagesOf(dir), 'after the new build');
  site.tidy(dir); sameFiles(was, pagesOf(dir), 'read once more');
});
using('a new build with another sentence and new lines: the new sentence counts, the other words stay', (dir) => {
  const old = built(dir), [nav, home] = some, own = site.read(dir).own; put(dir, some); const mid = site.read(dir).content;
  const [a, b] = ["'" + own.get(home.key).en + "'", "'Another sentence by hand'"]; assert.ok(old.includes(a), a);
  writeFileSync(app(dir), old.split(a).join(b).replace('/* ---- pages/home.js ---- */', "/* ---- pages/home.js ---- */\n(function(){const tr=(th,en)=>en;tr('ใหม่','Brand new');tr('ใหม่อีก','Newer still');})();"));
  const t = site.tidy(dir), now = site.read(dir); assert.equal(t.gone.length, 2, t.gone.join());   // its Thai goes with it: the sentence is another one
  assert.deepEqual(now.content[nav.key], mid[nav.key]); for (const f of some.slice(2)) assert.deepEqual(now.content[f.key], mid[f.key], f.key);
  assert.ok(now.content['page.home.another-sentence-by-hand'] && now.content['page.home.brand-new']); assert.ok(!now.content[home.key]);
});
using('a line put into the program here, over SPINE’s words: they stay, and can still be put back', (dir) => {
  const old = built(dir); put(dir, some); const mid = site.read(dir).content, line = "\n(function(){const tr=(th,en)=>en;tr('ใหม่','Brand new');})();", at = '/* ---- core/store.js ---- */';
  writeFileSync(app(dir), get(app(dir)).replace(at, at + line));
  assert.deepEqual(site.tidy(dir).gone, []); const now = site.read(dir); for (const f of some) assert.deepEqual(now.content[f.key], mid[f.key], f.key);
  assert.equal(built(dir), old.replace(at, at + line)); assert.ok(!existsSync(path.join(dir, 'cms/words.json')));
});
using('one of SPINE’s sentences changed by hand: that one is the website’s own again, the others stay SPINE’s', (dir) => {
  put(dir, some); const mid = site.read(dir).content, name = some[4]; assert.match(name.key, /^design\./);
  writeFileSync(app(dir), get(app(dir)).replace(say(mid[name.key].en, "'x'"), () => "'Named by hand'"));
  const t = site.tidy(dir), now = site.read(dir); assert.deepEqual(t.gone, [`${name.key} (en): “${mid[name.key].en}”`]);
  assert.deepEqual(now.content[name.key], { en: 'Named by hand', th: mid[name.key].th }); for (const f of some) if (f !== name) assert.deepEqual(now.content[f.key], mid[f.key], f.key);
  assert.equal(now.own.get(name.key).th, first.own.get(name.key).th); assert.deepEqual(now.own.get(some[0].key), first.own.get(some[0].key));
});
using('a new build without a sentence, while its SPINE words are said elsewhere: nothing there is touched', (dir) => {
  const old = built(dir), home = some[1], nav = first.content[some[0].key]; assert.equal(publish(dir, site, pub([{ key: home.key, ...nav }])).status, 'built');
  let next = old; for (const l of ['en', 'th']) { const was = "'" + first.own.get(home.key)[l] + "'"; assert.equal(next.split(was).length, 2, was); next = next.replace(was, l === 'en' ? "'Quite another'" : "'อีกอย่าง'"); }
  writeFileSync(app(dir), next); site.tidy(dir); assert.equal(get(app(dir)), next); assert.ok(!existsSync(path.join(dir, 'cms/words.json')));
});
using('the title in the page’s head says what the program says', (dir) => { put(dir, some.slice(-1)); const w = site.read(dir).content['seo.home'].th.replace(/&/g, '&amp;'); assert.equal(get(page(dir)).split(w.replace(/"/g, '&quot;') + ' — ').length + get(page(dir)).split('<title>' + w).length, 4); });
using('the page’s head says another name than the program: nobody changes it in SPINE until that is put right', (dir) => {
  const f = page(dir); writeFileSync(f, get(f).replace(/<title>[^<]* — /, '<title>อีกชื่อหนึ่ง — ')); const x = site.read(dir).fields.find((y) => y.key === 'seo.home');
  assert.equal(x.editable, false); assert.match(x.protectReason, /same thing everywhere/); assert.equal(publish(dir, site, pub([{ key: 'seo.home', en: 'Another name', th: 'ชื่อใหม่' }])).refused[0].reason, 'locked');
});
check('what an order, a price or a promise hangs on is locked', () => {
  const src = get(app(root)), a = src.indexOf('/* Source: /local-bridge.js */'), message = src.slice(a, src.indexOf('\n/* Source: ', a + 1)), shut = first.fields.filter((f) => f.editable === false), says = (f) => ['en', 'th'].map((l) => first.own.get(f.key)[l]);
  assert.ok(a > 0 && message.length > 1000, 'the part that writes the order message to the shop');
  for (const f of open) {
    assert.ok(!message.includes(`'${f.key}'`) && !(f.key.startsWith('page.') && says(f).every((w) => message.includes(`'${w}'`))), `${f.key} is part of the message the shop reads`);
    assert.ok(!/^(privacy|shop|terms\.\w+Val)\b/.test(f.key) && !/฿\s?\d/.test(says(f).join()), `${f.key}: a price, a term or the privacy notice`);
    for (const x of shut) for (const l of [0, 1]) assert.ok([...says(f)[l]].length < 7 || says(f)[l] !== says(x)[l], `${f.key} says what ${x.key} says, and that one is locked`);
  }
});
using('a publication that would move anything of the program but its words is undone', (dir) => {
  const was = pagesOf(dir), more = { ...site, write(d, w, p) { site.write(d, w, p); writeFileSync(app(d), get(app(d)).replace(' === ', ' !== ')); } }, x = publish(dir, more, pub([{ key: some[0].key, ...newWords(some[0], 1) }]));
  assert.equal(x.status, 'failed'); assert.match(x.problems[0], /storefront\.js moved/); sameFiles(was, pagesOf(dir), 'after it');
});
