// This website's part of the texts kit. The whole website is one program, storefront.js, and its words are strings of it: in its text file
// (data/strings.js), in the flowers' data, and typed inside the pages as tr('Thai', 'English'). cms/program.mjs finds them; this file says
// which text is which, where it shows, what is locked and why.
//
// storefront.js is built somewhere else, from the website's source. So SPINE's words go into its strings, and cms/words.json remembers what the
// program said before. A text is known by what the program's author wrote, never by SPINE's words: `plain` gives the program back as it was built.
// When a new storefront.js is put here, `tidy` lays SPINE's words over it again, where its sentence is still the same.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decode, escText } from './kit/html.mjs';
import { splice } from './kit/keyed.mjs';
import { pageShape } from './kit/shape.mjs';
import { say, tokens, wordsOf } from './program.mjs';

const APP = 'storefront.js', PAGE = 'index.html', KEPT = 'cms/words.json', BASE = '/Little-House-Flower/';
const NOTE = 'Words typed in SPINE. They are in the website already; "was" is what the program said before. Written by cms/, not by hand.';
/** The one line of the page's head that opens SPINE's preview. It does nothing for a visitor. */
export const LOADER = `<script data-spine-loader>if(/[?&]spine-preview=1(&|$)/.test(location.search))document.write('<script src="${BASE}cms/spine-preview.js"><\\/script><script src="${BASE}cms/preview-words.js"><\\/script>')</script>`;
const read = (root, f) => readFileSync(path.join(root, f), 'utf8');

// ---------------------------------------------------------------- what each text is
/** Texts of the text file that no page shows, though the program still names them: the staff link at #/admin, a line of the privacy notice. */
const NOT_SHOWN = ['seo.admin', 'privacy.where.fonts'];
/** Parts of the program no visitor sees: the old designer travels along unused. */
const UNUSED = ['shared/config.mjs'];
/** Sentences the program builds from pieces around a date, a number or a price: [part, key, Thai, English], each a list of its pieces as they
 *  stand in the program; {marks} and a single space are what comes between them. */
const JOINED = [
  ['pages/home.js', 'headline.first', ['ดอกไม้สดจัดมือ'], ['Fresh flowers, made by hand']],
  ['pages/home.js', 'headline.second', ['ส่งถึงคนที่คุณนึกถึง'], ['for someone you’re thinking of']],
  ['pages/home.js', 'see-designs', ['ดูดอกไม้ ', '{n}', ' แบบ'], ['See ', '{n}', ' designs']],
  ['pages/home.js', 'order-now-for', ['สั่งตอนนี้ รับได้เร็วสุด ', '{date}', ' ร้านยืนยันคิวอีกครั้งทาง LINE'], ['Order now for ', '{date}', ' at the earliest. We confirm the day on LINE.']],
  ['pages/home.js', 'prices-until', ['ราคานี้ถึง ', '{date}', ' ยังไม่รวมค่าส่ง'], ['Prices valid until ', '{date}', ', delivery not included']],
  ['pages/home.js', 'tone-in-mind', ['มีโทนในใจ', ' ', 'ให้ร้านจัดให้'], ['Have a tone in mind? We’ll make it.']],
  ['pages/home.js', 'watch', ['ดูคลิป: ', '{name}'], ['Watch: ', '{name}']],
  ['components/bag.js', 'each', ['ช่อละ ', '{price}'], ['{price}', ' each']],
  ['components/product-card.js', 'less-for-more', ['{price}', ' ต่อช่อ · ซื้อเยอะถูกลง'], ['{price}', ' each · less for more']],
  ['components/finder.js', 'up-to', ['ไม่เกิน ', '{price}'], ['Up to ', '{price}']],
  ['components/finder.js', 'and-over', ['{price}', ' ขึ้นไป'], ['{price}', ' and over']],
  ['components/finder.js', 'earliest', ['รับได้เร็วสุด ', '{date}', ' ร้านยืนยันคิวอีกครั้งทาง LINE'], ['Earliest day: ', '{date}', '. We confirm the day on LINE.']],
  ['components/finder.js', 'too-soon', ['วันนั้นเตรียมไม่ทัน เร็วสุดคือ ', '{date}'], ['Too soon to prepare. The earliest is ', '{date}']],
  ['pages/flowers.js', 'n-designs', ['{n}', ' แบบ'], ['{n}', ' designs']],
  ['pages/product.js', 'earliest-day', ['รับได้เร็วสุด ', '{date}'], ['Earliest day ', '{date}']],
  ['pages/product.js', 'days-notice', ['สั่งล่วงหน้า ', '{n}', ' วันขึ้นไป ร้านยืนยันคิวทาง LINE'], ['Needs at least ', '{n}', ' days. We confirm the day on LINE.']],
  ['pages/product.js', 'width-height', ['กว้าง ', '{w}', ' × สูง ', '{h}'], ['W ', '{w}', ' × H ', '{h}']],
  ['pages/design.js', 'as-pictured', ['ช่อในภาพ ', '{price}'], ['As pictured: ', '{price}']],
  ['pages/track.js', 'collect-here', ['{hours}', ' แจ้งหมายเลขออเดอร์ตอนรับ'], ['{hours}', '. Give your order number when you collect.']],
  ['pages/confirm.js', 'one-more-step', ['อีกขั้นเดียว', ' ', 'ส่งให้ร้านทาง LINE'], ['One more step: send it on LINE']],
  ['pages/confirm.js', 'no-line', ['ไม่มี LINE ในเครื่องนี้ คัดลอกข้อความ หรือโทร ', '{phone}'], ['No LINE on this device? Copy the message, or call ', '{phone}']],
  ['pages/misc.js', 'suggestions', ['พบคำแนะนำ ', '{n}'], ['Suggestions: ', '{n}']],
  ['local-bridge.js', 'and-quoted', ['{price}', ' + รายการที่ร้านแจ้งราคาทาง LINE'], ['{price}', ' + the items we price on LINE']],
];
/** The data: [where it stands in the program, its key]. $1 is the name of the thing itself. */
const DATA = [
  [/^flowers\/([^/]+)$/, 'flower.$1'], [/^flowers\/([^/]+)\/meaning$/, 'flower.$1.meaning'], [/^BLACK$/, 'flower.black_wrap'], [/^BLACK\/meaning$/, 'flower.black_wrap.meaning'],
  [/^colors\/([^/]+)$/, 'colour.$1'], [/^categories\/([^/]+)$/, 'kind.$1'],
  [/^occasions\/([^/]+)$/, 'occasion.$1'], [/^occasions\/([^/]+)\/blurb$/, 'occasion.$1.about'], [/^occasions\/([^/]+)\/listTitle$/, 'occasion.$1.list'],
  [/^products\/([^/]+)\/name$/, 'design.$1.name'], [/^products\/([^/]+)\/wrap$/, 'design.$1.wrap'], [/^products\/([^/]+)\/variants$/, 'design.$1.choices'], [/^products\/([^/]+)\/meaning$/, 'design.$1.meaning'], [/^products\/([^/]+)\/notes$/, 'design.$1.note'],
  [/^shapes\/([^/]+)$/, 'shape.$1'], [/^looks\/([^/]+)$/, 'look.$1'], [/^posts\/([^/]+)\/label$/, 'post.$1'], [/^FILTERS\/([^/]+)$/, 'show.$1'],
  [/^shop\/address$/, 'shop.address'], [/^shop\/zone$/, 'shop.zone'], [/^shop\/serviceArea$/, 'shop.area'],
];
const HOME = ['Home', '#/'], FLOW = ['Flowers', '#/flowers'], OCC = ['Occasions and meanings', '#/occasions'], MEAN = ['Occasions and meanings', '#/meanings'], OWN = ['Build your own', '#/custom'], ORD = ['Ordering', '#/order'], TRACK = ['Track an order', '#/track'], WORK = ['Our work', '#/instagram'], ABOUT = ['About', '#/story'], CONTACT = ['Contact', '#/contact'], PRIV = ['Privacy', '#/privacy'], ALL = ['Shared', '#/'], SEO = ['SEO', '#/'];
const PLACES = [ // [key, [page in SPINE, address], part of it]
  [/^seo\./, SEO, 'Name of the page in the browser tab'],
  [/^page\.home\./, HOME, 'The page'], [/^(ribbon|brief|hero|home|queue)\./, HOME, 'Labels and small words'],
  [/^page\.flowers\./, FLOW, 'List and filters'], [/^page\.(finder|product-card)\./, FLOW, 'Finder and flower cards'], [/^page\.product\./, FLOW, 'Flower page'],
  [/^(flowers|filter)\./, FLOW, 'List and filters'], [/^product\./, FLOW, 'Flower page'], [/^(price|lead|avail|size)\./, FLOW, 'Price, size and notice labels'],
  [/^design\.[^.]+\.name$/, FLOW, 'Names of the designs'], [/^design\./, FLOW, 'About each design'], [/^(kind|colour)\./, FLOW, 'Kinds and colours'],
  [/^flower\..*\.meaning$/, MEAN, 'What each flower means'], [/^flower\./, MEAN, 'Names of the flowers'], [/^occasion\./, OCC, 'The occasions'],
  [/^(page\.occasions|occ)\./, OCC, 'Occasions'], [/^(mean\.|page\.misc\.)/, MEAN, 'Meanings'],
  [/^page\.design\./, OWN, 'The page'], [/^(shape|look)\./, OWN, 'Shapes and looks to choose from'], [/^custom\./, OWN, 'Labels and small words'],
  [/^(page\.bag|heart)\./, ORD, 'The bag'], [/^card\./, ORD, 'Card sheet'],
  [/^book\.err\./, ORD, 'Messages when something is missing'], [/^book\.(fail|unknown)\./, ORD, 'When something goes wrong'], [/^book\.(what|when|how|who|card|review)\./, ORD, null], [/^(book|cal)\./, ORD, 'Steps, buttons and calendar'],
  [/^page\.(account|line-login)\./, ORD, 'Log in with LINE'], [/^(page\.confirm|done)\./, ORD, 'After the order is written'], [/^page\.local-bridge\./, ORD, 'The message to the shop on LINE'],
  [/^(page\.(track|orders)|track)\./, TRACK, 'The page'], [/^(page\.(instagram|lightbox)|ig)\./, WORK, 'Gallery'], [/^show\./, WORK, 'Buttons over the gallery'], [/^post\./, WORK, 'Names of the posts'],
  [/^story\./, ABOUT, 'About the shop'], [/^visit\./, CONTACT, 'Contact page'], [/^terms\./, CONTACT, 'Before you order'], [/^shop\./, CONTACT, 'Facts of the shop'],
  [/^privacy\./, PRIV, 'Privacy notice'], [/^(footer|page\.footer)\./, ALL, 'Foot of the page'], [/^(a11y|lang|door|nav|strip|open|page\.nav)\./, ALL, 'Top bar, menu and contact bar'], [/./, ALL, 'Small words and error pages'],
];
const STEP = { what: 'Step 1, bag', when: 'Step 2, date', how: 'Step 3, collect or deliver', who: 'Step 4, people', card: 'Step 5, card', review: 'Step 6, check' };
const TABS = ['Home', 'Flowers', 'Occasions and meanings', 'Build your own', 'Ordering', 'Track an order', 'Our work', 'About', 'Contact', 'Privacy', 'Shared', 'SEO'];
const PART = { wrap: 'wrapping', choices: 'choices', meaning: 'what it means', note: 'note' };

// ---------------------------------------------------------------- what is locked, and why: [key, its English or null, reason]
const HOURS = 'Opening hours or order notice: one shop fact shown in many places, changed everywhere at once', TERMS = 'Terms of sale: payment, delivery, changes and what is included, changed with the shop', SYSTEM = 'Says what the order system really does: it changes when the system does', PRICE = 'Price, price date or discount: changed with the price list', PICTURE = 'Says which pictures are the shop’s own work and which are illustrations: it must stay true', CHECK = 'Describes a check the form makes: it changes when the form does', WORKING = 'A small working part of the page, not a wording', MESSAGE = 'Part of the order message the shop reads on LINE: its words stay as the shop knows them', FACT = 'A fact of the shop, kept in one place', AREA = 'Where the shop delivers and how the fee is counted: one shop fact shown in many places', PRIVACY = 'Privacy notice: the shop, O2 and a lawyer change it together, with its date';
const LOCKED = [
  [/^(privacy\.|seo\.privacy$)/, null, PRIVACY], [/^book\.(review\.consent|who\.privacy)$/, null, 'Consent: people agree to these exact words'],
  [/^page\./, /^(We only get your LINE|Kept on this device only|Fills in your name|Log in once|Log in with LINE|Logged in with LINE)/, PRIVACY],   // what the LINE login takes and keeps
  [/^(terms\.((pay|fee|change|season)Val|sub)|book\.review\.(policy|quoteNote|fromNote)|book\.card\.sub|story\.m3)$/, null, TERMS],
  [/^(home\.dist\.fee|book\.how\.(pickupSub|deliverySub)|book\.review\.(deliveryNote|pickupNote)|visit\.deliveryVal|strip\.zone|occasion\.getwell\.about)$/, null, AREA],
  [/^(lead\.(days|days1|handmade)|book\.when\.(lead|cutoff|sub|today)|book\.what\.dateDropped|cal\.cutoff|occ\.seasonalNote|strip\.hours|open\.(closed|soon)|ribbon\.3|visit\.(hoursVal|urgent|pickupVal)|occasion\.valentine\.about)$/, null, HOURS],
  [/^(done\.(photo\.line|elsewhere\.title|elsewhere\.sub)|book\.review\.(sub|photo|submit)|book\.err\.price)$/, null, SYSTEM],
  [/^(book\.review\.review5|product\.validTo|design\.single-rose\.note)$/, null, PRICE], [/^(book\.err\.(mobile|phone|long)|book\.card\.count|book\.who\.phoneHint)$/, null, CHECK],
  [/^(lang\.(th|en)|ig\.of|occ\.count1?|size\.cm)$/, null, WORKING], [/^story\.m[12]$/, null, 'The shop’s own motto or name, as printed on its labels'],
  [/^(shop\.|visit\.mapZone$)/, null, FACT], [/^book\.card\.preview$/, null, PICTURE],
  [/^page\.orders\./, null, 'A step of an order: the same words for the shop, the customer and, later, SPINE'], [/^page\.confirm\./, null, SYSTEM],
  [/^page\.track\./, /^(The number is in|Sample data|This order hasn|The shop tells you|This order isn|That number looks|If you ordered|Order numbers start|\{hours\}|The steps of an order|Orders on this device|Not sent yet)/, SYSTEM],
  [/^page\.home\./, /^(Send it on LINE|The message is written|Look up your order number)/, SYSTEM], [/^page\.misc\./, /Your words stay/, SYSTEM],
  [/^page\./, /^(We confirm the day and the total|Including delivery by distance|By distance, or collect|Delivery is by distance|Choose the picture closest to what you want|Fresh flowers vary a little|We confirm the day on LINE\.$|Free message card|No fee\.)/, TERMS],
  [/^page\./, /^(Nonthaburi and Bangkok by Lalamove|Delivery in Nonthaburi and Bangkok)/, AREA], [/^page\./, /^(Ask on LINE or call first|Pre-orders open|Needs at least|Order now for|Earliest day|Too soon to prepare)/, HOURS],
  [/^page\./, /^(Prices valid until|As pictured: \{price\}|Poster from the 2026)/, PRICE], [/^page\./, /^(Illustration|A real (bouquet|piece) from the shop)/, PICTURE],
  [/^page\.design\./, /up to 4/, CHECK], [/^(custom\.summary|book\.(sum\.colour|step\.(when|how|card)|how\.(pickup|delivery)|who\.(you|recipient|anon)|review\.(total|delivery|fromTotal))|price\.(quote|from))$/, null, MESSAGE],
  [/^page\./, /^(\{price\}( each| and over)|Up to \{price\}|W \{w\}|(See )?\{n\} designs)/, WORKING],
  [/^design\..*\.note$/, /฿|\d+[–-]\d+ days|price has ended|Pre-orders open|made to order/i, 'Names a price, a season or how far ahead to order: changed with the price list'],
];
/** Facts inside a sentence that may change: they must stay in it. */
const FACTS = ['08.00', '20.00', '3–4', '1–2', '50 × 50', 'LOVE IS ETERNAL', '@littlehouseflower'];
/** How long a text may be. A word on a button or in a menu shares its line with others; LIMITS holds what was measured on the pages. */
const LIMITS = [
  [/^(nav\.bag|book\.step\.what)$/, 6], [/^book\.step\.review$/, 7], [/^(book\.progress\.done|page\.track\.quote)$/, 10], [/^page\.home\.collect$/, 12], [/^(nav\.(flowers|reserve)|page\.flowers\.shop-flowers)$/, 14],
  [/^page\.flowers\.(ready-to-order|request-a-quote)$/, 18], [/^(page\.track\.send-to-the-shop-on-line|design\.wreath\.name|post\.DcyEtTyTQek)$/, 24],
  [/^page\.home\.headline\.first$/, 33], [/^(product|ig)\.similar$/, 35], [/^page\.home\.headline\.second$/, 37], [/^book\.card\.starter[123]$/, 44], 
  [/^design\.white-rose\.meaning$/, 94], [/^design\.lily-lisianthus\.meaning$/, 156], [/^design\.red-black\.meaning$/, 185], [/^design\.red-crown\.meaning$/, 192], [/^design\.box-congratulations\.meaning$/, 215],
];
/** Where a text stands, for the texts that say the same as another one ("Budget", "Next"): SPINE's preview finds a text by its words, and with
 *  this it tells the two apart. A CSS selector of what is around it; measured on every page, not guessed. */
const AROUND = [
  [/^seo\./, 'head'], [/^post\./, '.work,.masonry button:not(.quote),.viewer'], [/^design\.[^.]+\.name$/, 'body:not([data-route="instagram"])'], [/^kind\./, '#footer,.shop .types,.pd-cat'],
  [/^shape\./, '.ds-part,.bag-line-meta,.book-summary,.design-snap'], [/^look\.wreath-pink$/, '.ds-part:has(.type:nth-child(7)[aria-pressed="true"]) .ds-look'], [/^look\.pink$/, '.tones,.ds-part:has(.type:nth-child(1)[aria-pressed="true"]) .ds-look,.bag-line-meta,.book-summary,.design-snap'], [/^look\./, '.tones,.ds-looks,.bag-line-meta,.book-summary,.design-snap'], [/^show\./, '.ig-filters'], [/^flower\.black_wrap$/, '.entry-head'], [/^occasion\.[^.]+\.list$/, '.sh'],
  [/^(nav\.(occasions|meanings|story|bag)|heart\.reserved)$/, 'body > :not(#main)'], [/^nav\.close$/, '#sheets,.menu-sheet'], [/^nav\.reserve$/, '.contact-actions'], [/^page\.nav\./, '#doorstep'], [/^home\.meaning\.eyebrow$/, '.eyebrow'],
  [/^page\.home\.our-designs$/, '[data-route="home"]'], [/^page\.home\.open-the-map$/, '.visit'], [/^visit\.(map|phone|pickup|line)$/, '.contact-grid'], [/^custom\.step\.budget$/, '.book-summary'], [/^page\.occasions\.our-designs$/, '[data-route="occasion"]'], [/^(page\.occasions\.all-occasions|(page\.)?product\.back)$/, '.crumb'],
  [/^page\.finder\.any-day-2$/, '#sheets .btn'], [/^page\.finder\.(any-(day|occasion|price|colour)|colour)$/, '.ask'], [/^page\.flowers\.any-/, '.none'], [/^page\.flowers\.shop-flowers$/, '.shop-head'], [/^page\.flowers\.all$/, '.shop .types'], [/^page\.flowers\.request-a-quote$/, '.shop'],
  [/^page\.track\.quote$/, '.tk-guide'], [/^product\.similar$/, '.pd-page'], [/^product\.(flowers|colors)$/, '.kv'], [/^page\.product\.what-the-flowers-say$/, 'summary'], [/^mean\.title$/, 'h1'],
  [/^book\.review\.subtotal$/, '.bag-sum,.book-summary'], [/^book\.(back|next)$/, '.book-nav'], [/^book\.step\.what$/, '.step-labels,.book-summary'], [/^book\.(what\.title|who\.phone)$/, '.book-sheet'],
  [/^ig\.(similar|close)$/, '.viewer'], [/^ig\.(next|prev)$/, '.viewer-media'], [/^page\.lightbox\.(next|previous)$/, '.viewer-mobile-controls'], [/^ig\.reel$/, '.mtile.quote small'],
];
const room = (n) => (n <= 12 ? n + 6 : n <= 30 ? n + 12 : Math.max(60, Math.ceil(n * 1.6)));
const letters = (s) => [...s].length;

// ---------------------------------------------------------------- the program as it was built
/** The page's title stands in its head too, for whoever reads the page before the program has started. */
const TAIL = ' — Little House Flower';
function headWords(html) {
  const at = (re) => { const m = re.exec(html); return m ? { v: decode(m[1]), a: m.index + m[0].length - m[1].length, b: m.index + m[0].length } : null; };
  return [at(/<title>([^<]*)/), at(/<meta property="og:title" content="([^"]*)/)].filter((x) => x?.v.endsWith(TAIL)).map((x) => ({ key: 'seo.home', words: x.v.slice(0, -TAIL.length), a: x.a, b: x.b }));
}
const head = (s) => escText(s).replace(/"/g, '&quot;');
const kept = (root) => (existsSync(path.join(root, KEPT)) ? JSON.parse(read(root, KEPT)).texts ?? {} : {});
const each = (texts, fn) => { for (const [key, langs] of Object.entries(texts)) for (const [lang, e] of Object.entries(langs)) fn(key, lang, e); };

/** The program without SPINE's words, its texts, and which of SPINE's words are in it (`ours`). Words are taken out only where they stand in the
 *  place of their own text, near where they were put when a line came in by hand. Anything else is what somebody wrote here, and is taken as it is. */
function plain(root, texts = kept(root)) {
  const src = read(root, APP), list = tokens(src), page = read(root, PAGE), where = new Map(), asked = new Map(), at = new Map();
  if (Object.keys(texts).length) list.forEach((t, i) => { if (t.t === 's') { const raw = src.slice(t.a, t.b); if (!where.has(raw)) where.set(raw, []); where.get(raw).push(i); } });
  each(texts, (key, lang, e) => e.at.forEach(([n, was, now], i) => { if (!asked.has(now)) asked.set(now, []); asked.get(now).push({ n, was, id: `${key}/${lang}/${i}` }); }));
  // the same words in several places: in their order when there are as many as before, otherwise the nearest that is free
  for (const [now, l] of asked) {
    const free = [...(where.get(now) ?? [])], inOrder = free.length === l.length;
    for (const x of l.sort((p, q) => p.n - q.n)) {
      if (!free.length) break;
      const i = inOrder ? free[0] : free.reduce((best, y) => (Math.abs(y - x.n) < Math.abs(best - x.n) ? y : best));
      free.splice(free.indexOf(i), 1); at.set(x.id, [i, x.was]);
    }
  }
  let use = [];
  each(texts, (key, lang, e) => { const l = e.at.map((_, i) => at.get(`${key}/${lang}/${i}`)); if (l.every(Boolean)) use.push({ key, lang, e, at: l }); });
  for (;;) {
    const app = splice(src, use.flatMap((u) => u.at.map(([i, was]) => [list[i].a, list[i].b, was]))), found = find(app);
    const good = use.filter((u) => { const t = found.texts.get(u.key); return t?.[u.lang] === u.e.was && u.at.every(([i]) => t.slots.some((x) => x[u.lang].some(([n]) => n === i))); });
    if (good.length < use.length) { use = good; continue; }
    const ours = {};
    for (const u of use) (ours[u.key] ??= {})[u.lang] = u.e;
    return { app, list, page, src, found, ours };
  }
}

/** Every text of the program: Map key -> { th, en, slots: [{ th: [[string, piece]...], en }], files }. */
function find(app) {
  const list = tokens(app), all = wordsOf(list), marks = [...app.matchAll(/^\/\* ---- (\S+) ---- \*\/$|^\/\* Source: \/(\S+) \*\/$|^\/\* Shared configuration, generated from (\S+?)\. \*\/$/gm)].map((m) => [m[1] ?? m[2] ?? m[3], m.index]);
  const part = (at) => { let f = ''; for (const [name, i] of marks) { if (i > at) break; f = name; } return f; };
  const texts = new Map(), problems = [], add = (key, th, en, slot, file) => { const t = texts.get(key) ?? { th, en, slots: [], files: new Set() }; t.slots.push(slot); t.files.add(file); texts.set(key, t); };
  const one = (n) => [[n, null]], slug = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '') || 'text';
  const strings = new Map(), pairs = new Map();
  for (const w of all) {
    if (w.th === null || w.en === null) continue;
    const at = list[w.th].a, file = part(at), th = list[w.th].v, en = list[w.en].v;
    if (UNUSED.includes(file)) continue;
    if (/^data\/strings/.test(file)) { strings.set(w.path.at(-1), { th, en, slot: { th: one(w.th), en: one(w.en) }, file }); continue; }   // the later one counts
    if (w.path?.length) { const p = w.path.join('/'), d = DATA.find(([re]) => re.test(p)); if (d && th && en) add(p.replace(d[0], d[1]), th, en, { th: one(w.th), en: one(w.en) }, file); continue; }
    if (file === 'app.js' || file === 'core/i18n.js' || !/[\u0E00-\u0E7F]/.test(th) || !en || /^\s|\s$/.test(th) || /^\s|\s$/.test(en)) continue;   // the staff link; pieces come below
    const same = `${th}\n${en}`;
    if (!pairs.has(same)) { let key = `page.${file.replace(/^.*\//, '').replace(/\.m?js$/, '')}.${slug(en)}`; while (texts.has(key)) key += '-2'; pairs.set(same, key); }
    add(pairs.get(same), th, en, { th: one(w.th), en: one(w.en) }, file);
  }
  // the text file: only what a page asks for
  const from = (f) => { const i = marks.findIndex((m) => m[0] === f); return i < 0 ? [0, 0] : [marks[i][1], (marks.slice(i).find((m) => m[0] !== f) ?? [0, app.length])[1]]; };
  const used = [], code = [], skip = ['data/strings.js', 'data/strings-shop.js', ...UNUSED].map(from), inside = (t) => skip.some(([a, b]) => t.a >= a && t.a < b);
  list.forEach((t, i) => { if (!inside(t)) { if (t.t === 's') { used.push(t.v); if (list[i + 1]?.v === '+' && /^[a-z][A-Za-z0-9.]*\.[A-Za-z0-9]*$/.test(t.v)) code.push(t.v); } else if (t.t === 'x') for (const m of t.v.matchAll(/([a-z][A-Za-z0-9.]*\.)\$\{/g)) code.push(m[1]); } });
  const asked = new Set(used);
  for (const [key, s] of strings) if (!NOT_SHOWN.includes(key) && s.th && s.en && (asked.has(key) || key === 'a11y.skip' || code.some((c) => key.startsWith(c) && key.length > c.length))) add(key, s.th, s.en, s.slot, s.file);
  // the sentences in pieces
  for (const [file, name, th, en] of JOINED) {
    const [a, b] = from(file), words = (p) => !/^(\{\w+\}| )$/.test(p), slot = {};
    for (const [lang, ps] of [['th', th], ['en', en]]) slot[lang] = ps.map((p) => (words(p) ? [list.findIndex((t) => t.t === 's' && t.a >= a && t.a < b && t.v === p), p] : [null, p]));
    if ([...slot.th, ...slot.en].some(([n]) => n === -1)) { problems.push(`page.${file.replace(/^.*\//, '').replace(/\.js$/, '')}.${name}`); continue; }
    add(`page.${file.replace(/^.*\//, '').replace(/\.js$/, '')}.${name}`, th.join(''), en.join(''), slot, file);
  }
  return { texts, list, problems };
}

/** The new words over the pieces of a sentence: what comes before a mark goes into the piece before it. null: they cannot be. */
function cut(pieces, words) {
  if (pieces.length === 1) return [words];
  const out = [];
  let rest = words;
  for (let i = 0; i < pieces.length; i++) {
    const [n, p] = pieces[i];
    if (n === null) { if (p !== ' ') { if (!rest.startsWith(p)) return null; rest = rest.slice(p.length); } else rest = rest.replace(/^ /, ''); out.push(p); continue; }
    const next = pieces[i + 1]?.[1], at = next === undefined ? rest.length : rest.indexOf(next);
    if (at < 0 && next !== ' ') return null;
    out.push(at < 0 ? rest : rest.slice(0, at)); rest = at < 0 ? '' : rest.slice(at);
  }
  return rest ? null : out;
}

/** The program and the page with these words over them, and where each stands: texts as cms/words.json keeps them. */
function lay(app, page, found, texts) {
  const edits = new Map(), src = app, next = {}, lost = [];
  each(texts, (key, lang, e) => {
    const t = found.texts.get(key);
    if (t?.[lang] !== e.was) { lost.push([key, lang, e, t?.[lang]]); return; }
    const at = [];
    for (const slot of t.slots) {
      const parts = cut(slot[lang], e.now);
      if (!parts) throw new Error(`${key} (${lang}): the words cannot be put around ${slot[lang].filter(([n]) => n === null).map(([, p]) => p).join(' ')}`);
      slot[lang].forEach(([n], i) => { if (n === null) return; const x = found.list[n], was = src.slice(x.a, x.b), now = say(parts[i], was); if (was !== now) { edits.set(n, [x.a, x.b, now]); at.push([n, was, now]); } });
    }
    (next[key] ??= {})[lang] = { was: e.was, now: e.now, at };
  });
  // the page's own head says some of them too
  const out = splice(page, headWords(page).filter((h) => next[h.key]?.th && (h.words === next[h.key].th.was || h.words === next[h.key].th.now)).map((h) => [h.a, h.b, head(next[h.key].th.now + TAIL)]));
  return { app: splice(src, [...edits.values()]), page: out, texts: next, lost };
}
/** The page's head as its author wrote it. */
const plainPage = (page, texts) => splice(page, headWords(page).filter((h) => texts[h.key]?.th && h.words === texts[h.key].th.now).map((h) => [h.a, h.b, head(texts[h.key].th.was + TAIL)]));
const withLoader = (page) => (page.includes(LOADER) ? page : page.replace(/<script data-spine-loader>.*\n/, '').replace(/(<meta name="viewport"[^>]*>\n)/, (m) => m + LOADER + '\n'));
function keep(root, app, page, texts) {
  const put = (f, s) => { if (read(root, f) !== s) writeFileSync(path.join(root, f), s); };
  put(APP, app); put(PAGE, page);
  const sorted = Object.fromEntries(Object.entries(texts).filter(([, l]) => Object.keys(l).length).sort(([a], [b]) => (a < b ? -1 : 1))), file = path.join(root, KEPT);
  if (!Object.keys(sorted).length) { if (existsSync(file)) rmSync(file); return; }
  writeFileSync(file, JSON.stringify({ _note: NOTE, texts: sorted }, null, 1) + '\n');
}

export const site = {
  name: 'little-house-flower', schema: 'little-house-flower.content/1', forbid: [],
  url: 'https://mpc0367.github.io/Little-House-Flower/',
  files: () => [PAGE, APP],
  /** The program is built elsewhere. Here only the preview's line is put back when a new page came without it. */
  build(root) { const page = read(root, PAGE), next = withLoader(page); if (next !== page) writeFileSync(path.join(root, PAGE), next); },

  read(root) {
    const texts = kept(root), now = plain(root, texts), found = now.found, source = { [PAGE]: now.page, [APP]: now.src };
    const fields = [], content = {}, places = new Map(), own = new Map(), heads = headWords(now.page), langs = ['en', 'th'];
    const names = new Map([...found.texts].filter(([k]) => /^design\.[^.]+\.name$/.test(k)).map(([k, t]) => [k.split('.')[1], t.en]));
    for (const [key, t] of found.texts) {
      const mine = {}, live = {}, at = { en: new Set(), th: new Set() };
      for (const l of langs) {
        mine[l] = t[l];
        // read back from the program as it is now, piece by piece, at every place the text has
        for (const slot of t.slots) at[l].add(slot[l].map(([n, p]) => (n === null ? p : now.list[n].v)).join('').trim());
        if (l === 'th') for (const h of heads) if (h.key === key) at.th.add(h.words);
        live[l] = [...at[l]].at(0);
      }
      const p = PLACES.find(([re]) => re.test(key)), section = p[2] ?? STEP[key.split('.')[1]], [tab, link] = p[1], seo = tab === 'SEO', long = Math.max(...langs.map((l) => letters(mine[l])));
      const lock = LOCKED.find(([re, en]) => re.test(key) && (!en || en.test(mine.en))) ?? (t.files.has('local-bridge.js') ? [null, null, MESSAGE] : null), limit = LIMITS.find(([re]) => re.test(key)), around = AROUND.find(([re]) => re.test(key));
      const inAll = (x) => langs.every((l) => mine[l].split(x).length === 2), tokens = [...new Set(mine.en.match(/\{\w+\}/g) ?? []), ...FACTS.filter(inAll)];
      const design = /^design\.([^.]+)\.(\w+)$/.exec(key), where = design && PART[design[2]] ? `${names.get(design[1])}: ${PART[design[2]]}` : tab;
      // names SPINE has in Thai too
      const label = seo ? 'Name in the browser tab' : /\.(title|headline\.\w+|tone-in-mind)$/.test(key) ? 'Heading' : letters(mine.en) > 44 ? 'Paragraph' : 'Words';
      fields.push({ key, kind: seo ? 'seo' : 'text', type: seo ? 'title' : 'line', langs, tab, section, where, label, link,
        maxLen: Math.max(limit?.[1] ?? (seo ? 90 : room(long)), long, ...langs.map((l) => letters(live[l]))), required: true, ...(around ? { scope: around[1] } : {}), ...(tokens.length ? { tokens } : {}), ...(lock ? { editable: false, protectReason: lock[2] } : {}) });
      content[key] = live; places.set(key, at); own.set(key, mine);
    }
    // a sentence that is locked in one place is locked everywhere; and one text says one thing
    const locks = fields.filter((f) => f.editable === false);
    for (const f of fields) {
      if (f.editable !== false) { const o = own.get(f.key), twin = locks.find((x) => langs.some((l) => letters(o[l]) > 6 && own.get(x.key)[l] === o[l])); if (twin) Object.assign(f, { editable: false, protectReason: twin.protectReason }); }
      if (f.editable !== false && langs.some((l) => places.get(f.key)[l].size > 1)) Object.assign(f, { editable: false, protectReason: 'The website does not say the same thing everywhere here, so O2 changes it.' });
    }
    fields.sort((a, b) => TABS.indexOf(a.tab) - TABS.indexOf(b.tab));
    return { pages: [{ id: 'home', en: PAGE, th: PAGE }], files: [PAGE, APP], source, fields, content, facts: {}, places, own, problems: found.problems };
  },

  write(root, words) {
    const old = kept(root), now = plain(root, old), page = plainPage(now.page, old), found = now.found, next = structuredClone(now.ours);
    for (const [key, w] of words) for (const [lang, v] of Object.entries(w)) {
      const was = found.texts.get(key)?.[lang];
      if (v === was) { delete next[key]?.[lang]; if (next[key] && !Object.keys(next[key]).length) delete next[key]; } else (next[key] ??= {})[lang] = { was, now: v };
    }
    const done = lay(now.app, page, found, next);
    if (done.lost.length) throw new Error(`the program no longer says what it said for ${done.lost[0][0]}`);
    keep(root, done.app, done.page, done.texts);
  },

  /** After somebody put a new program here: SPINE's words go over it again, language by language, where its sentence is the same. */
  tidy(root) {
    this.build(root);
    const old = kept(root), now = plain(root, old), gone = [];
    if (!Object.keys(old).length) return { moved: [], gone };
    const page = plainPage(now.page, old), done = lay(now.app, page, now.found, old);
    for (const [key, lang, e, said] of done.lost) if (said !== e.now) gone.push(`${key} (${lang}): “${e.now}”`);
    keep(root, done.app, done.page, done.texts);
    return { moved: [], gone };
  },

  /** The page or the program with its words taken out: two of the same shape differ in nothing else. */
  shape(root, file, src) {
    if (file === PAGE) return pageShape(src);
    const list = tokens(src), cuts = new Map(), cutAt = (n) => { if (n !== null) cuts.set(n, [list[n].a, list[n].b, "''"]); };
    for (const w of wordsOf(list)) {
      cutAt(w.th); cutAt(w.en);
      // tr([h('span', 'Thai'), ...], ...) and tr('Thai ' + n, ...): the words among its parts, not the names of elements
      if (w.call && (w.th === null || w.en === null)) for (let i = w.call[0]; i < w.call[3]; i++) if (list[i].t === 's' && !(list[i - 1].v === '(' && list[i - 2]?.v === 'h')) cutAt(i);
    }
    return splice(src, [...cuts.values()]);
  },
  pictureProblem: () => 'photographs of this website are not changed in SPINE',
};
