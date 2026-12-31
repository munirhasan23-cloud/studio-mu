import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parse } from 'node-html-parser';

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

/* ---------- Markup and translations ---------- */

const readText = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = readText('index.html');
const page = parse(html);
const LANGS = ['en', 'ar', 'nl'];

// main.js is a browser script, so only its translations object is cut out and evaluated.
// The cut relies on the object closing on a line of its own; if that changes, this fails loudly.
function translationsSource() {
  const source = readText('js/main.js');
  const start = source.indexOf('const translations = {');
  const end = source.indexOf('\n  };\n', start);
  assert.ok(start >= 0 && end > start, 'translations object not found in js/main.js');
  return source.slice(start + 'const translations = '.length, end + '\n  }'.length);
}
const translationsText = translationsSource();
const mainJsSource = readText('js/main.js');
const translations = vm.runInNewContext(`(${translationsText})`);

// Changing these is an SEO decision, so a test has to be updated on purpose.
const TITLE = {
  en: 'Studio Munir | Websites and software for growing businesses',
  ar: 'ستوديو منير | مواقع وبرمجيات للشركات الطموحة',
  nl: 'Studio Munir | Websites en software voor groeiende bedrijven',
};
const DESCRIPTION = 'Studio Munir in Enschede designs and builds websites, online stores and custom software, in English, Dutch and Arabic.';

// The Work section describes sites by type; client and brand names stay off the homepage.
// "Munir" alone is part of the company name and is covered by the next test.
const CLIENT_NAMES = [/sarthak/i, /satvik/i, /vergelijk[\s_-]*hulper/i, /munir[\s_-]*ai/i];

test('markup: no client names in index.html or the translations', () => {
  const found = [];
  for (const [where, text] of [['index.html', html], ['translations', translationsText]]) {
    for (const name of CLIENT_NAMES) {
      const match = text.match(name);
      if (match) found.push(`${where}: ${match[0]}`);
    }
  }
  assert.deepEqual(found, []);
});

// The site speaks as the company. "Munir" may stand alone only in the sentence that explains
// what the company name means; anywhere else it would read as a person.
const PERSONAL_NAMES = [/munir/i, /منير/];
// The WhatsApp links carry the name URL-encoded, the share picture's file name as studio-munir.
const COMPANY_NAMES = /Studio(?: |%20|-)Munir|ستوديو منير/gi;
const NAME_MEANING_KEY = 'company_p2';

test('markup: "Munir" appears only in the company name and in what the name means', () => {
  const pageText = html.replace(new RegExp(`<p[^>]*data-t="${NAME_MEANING_KEY}"[^>]*>[\\s\\S]*?</p>`, 'g'), '');
  const dictionaryText = translationsText.replace(new RegExp(`^\\s*${NAME_MEANING_KEY}: .*$`, 'gm'), '');
  const found = [];
  for (const [where, text] of [['index.html', pageText], ['translations', dictionaryText]]) {
    for (const name of PERSONAL_NAMES) {
      const match = text.replace(COMPANY_NAMES, '').match(name);
      if (match) found.push(`${where}: ${match[0]}`);
    }
  }
  assert.deepEqual(found, []);
});

const readme = readText('README.md');
const packageJson = readText('package.json');

// The company was renamed; a leftover old name confuses visitors and search engines alike.
test('markup: the old name Studio Mu is gone from the page, the translations and the README', () => {
  const oldName = [/studio mu(?!nir)/i, /ستوديو مو(?![\u0600-\u06FF])/];
  for (const [where, text] of [['index.html', html], ['translations', translationsText], ['README.md', readme], ['package.json', packageJson]]) {
    for (const name of oldName) assert.doesNotMatch(text, name, where);
  }
});

test('markup: the new name is in the title, the link previews, the structured data and the footer', () => {
  assert.ok(page.querySelector('title').text.startsWith('Studio Munir'));
  assert.equal(page.querySelector('meta[property="og:site_name"]').getAttribute('content'), 'Studio Munir');
  const data = JSON.parse(page.querySelector('script[type="application/ld+json"]').text);
  assert.equal(data.name, 'Studio Munir');
  assert.equal(data.alternateName, 'ستوديو منير');
  assert.match(page.querySelector('footer').text, /Studio Munir/);
  assert.ok(translations.ar.title.startsWith('ستوديو منير'));
});

// No text may claim the work is made or coded by hand, in any language.
test('markup: no text says the websites are made by hand', () => {
  const byHand = /by hand|hand-?coded|hand-?made|met de hand|handgemaakt|يدوي/i;
  for (const [where, text] of [['index.html', html], ['translations', translationsText], ['README.md', readme]]) {
    assert.doesNotMatch(text, byHand, where);
  }
});

// The concept videos and the first fashion still show client names. The repo root is published,
// so an unlinked file in assets is still downloadable: these must stay out entirely.
const REMOVED_CONCEPT_MEDIA = [
  'assets/video/real-estate-3d-preview.mp4',
  'assets/video/fashion-3d-preview.mp4',
  'assets/img/work-fashion-store.webp',
];

test('markup: the removed concept media are neither in assets nor linked from the page', () => {
  for (const file of REMOVED_CONCEPT_MEDIA) {
    assert.ok(!html.includes(file), `${file} is still linked from index.html`);
    assert.ok(!existsSync(new URL(`../${file}`, import.meta.url)), `${file} is back in assets`);
  }
});

// The laptop, the particles, the small labels, the FAQ and the contact form left with the redesign.
// The repo root is published, so their files must be gone too, not just unlinked.
const REMOVED_FILES = [
  'js/hero-3d.js',
  'js/hero-motion.js',
  'assets/video/hero-phone-preview.webm',
  'assets/img/hero-phone-preview.webp',
];
const REMOVED_MARKUP = ['.monitor', '.card', '.service-card', '.tag', '.check-panel', '#hero-stage', '.laptop', '.float-phone', 'canvas', '.divider', '.kicker', 'details', '#contact-form', '.studio-meta', '.process-steps'];

test('markup: the laptop, particles, labels, FAQ and contact form are gone with their files', () => {
  for (const file of REMOVED_FILES) {
    assert.ok(!html.includes(file), `${file} is still linked from index.html`);
    assert.ok(!existsSync(new URL(`../${file}`, import.meta.url)), `${file} is back`);
  }
  for (const selector of REMOVED_MARKUP) assert.equal(page.querySelectorAll(selector).length, 0, selector);
  assert.doesNotMatch(mainJsSource, /function (startSky|drawSpirals|startClock|initContactForm|initPreviews)\b/);
});

const WORK_ORDER = [
  ['fashion', 'assets/img/work-fashion-fitting-room.webp'],
  ['estate', 'assets/img/work-real-estate.webp'],
  ['marketing', 'assets/img/work-marketing-platform.webp'],
  ['compare', 'assets/img/work-comparison-platform.webp'],
];

test('markup: Our work shows four photos in the design order, each one image with a title and a text', () => {
  const items = page.querySelectorAll('#work figure.work-item');
  assert.deepEqual(items.map((item) => item.querySelector('img').getAttribute('src')), WORK_ORDER.map(([, src]) => src));
  items.forEach((item, i) => {
    const key = WORK_ORDER[i][0];
    assert.ok(item.classList.contains(`work-${key}`), key);
    assert.deepEqual(item.childNodes.filter((n) => n.nodeType === 1).map((n) => n.tagName), ['DIV', 'FIGCAPTION'], key);
    assert.equal(item.querySelectorAll('img').length, 1, key);
    assert.equal(item.querySelector('.work-media > img').getAttribute('data-ta'), `${key}_alt`);
    assert.deepEqual(item.querySelector('figcaption').childNodes.filter((n) => n.nodeType === 1)
      .map((n) => `${n.tagName} ${n.getAttribute('data-t')}`), [`H3 ${key}_h`, `P ${key}_p`]);
  });
  assert.equal(page.querySelectorAll('#work video').length, 0);
});

test('markup: Our work carries no Concept badge and no tags', () => {
  assert.equal(page.querySelectorAll('#work .tag').length, 0);
  assert.doesNotMatch(page.querySelector('#work').text, /concept|تصميم مقترح/i);
  for (const lang of LANGS) assert.equal(translations[lang].concept_tag, undefined, `${lang}.concept_tag is still there`);
});

// The photos are not links; an extra tab stop would lead keyboard users nowhere.
test('markup: the Work section adds no tab stops', () => {
  assert.equal(page.querySelectorAll('#work [tabindex]').length, 0);
});

// Reads the chunk list and frame size of a lossy WebP.
function webpInfo(path) {
  const buf = readFileSync(new URL(`../${path}`, import.meta.url));
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF', path);
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', path);
  const chunks = [];
  let size = null;
  for (let at = 12; at + 8 <= buf.length;) {
    const id = buf.toString('ascii', at, at + 4);
    const length = buf.readUInt32LE(at + 4);
    chunks.push(id);
    if (id === 'VP8 ') size = { width: buf.readUInt16LE(at + 14) & 0x3fff, height: buf.readUInt16LE(at + 16) & 0x3fff };
    at += 8 + length + (length & 1);
  }
  return { chunks, size };
}

// Matching sizes let the browser reserve the box before the image loads. A lone VP8 chunk means
// no EXIF, XMP or colour profile travels with the screenshots.
test('markup: Work images carry no metadata and their width and height match the file', () => {
  for (const img of page.querySelectorAll('#work img')) {
    const src = img.getAttribute('src');
    const { chunks, size } = webpInfo(src);
    assert.deepEqual(chunks, ['VP8 '], src);
    assert.deepEqual([Number(img.getAttribute('width')), Number(img.getAttribute('height'))], [size.width, size.height], src);
  }
});

// The first fashion capture showed the brand's own product photos, names and prices.
const OLD_FASHION_CAPTURE = '2e52ca5eec427d8d2b18240777a7e60d4eb76eac8f8f7bee3d21c863ea0c8dc2';

test('markup: the fashion screen is not the capture with the brand photos', () => {
  const file = readFileSync(new URL('../assets/img/work-fashion-fitting-room.webp', import.meta.url));
  assert.notEqual(createHash('sha256').update(file).digest('hex'), OLD_FASHION_CAPTURE);
});

const OLD_ESTATE_CAPTURE = '538cdd61635be6df7eda71ff713fe6723923c7cebd6aadb933f1b248b0c9b5c3';

test('markup: the real estate screen is not the capture from the tower video', () => {
  const file = readFileSync(new URL('../assets/img/work-real-estate.webp', import.meta.url));
  assert.notEqual(createHash('sha256').update(file).digest('hex'), OLD_ESTATE_CAPTURE);
});

const css = readText('css/styles.css');
const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

// Returns the body of the first block that opens with `prelude`, braces matched.
function cssBlock(prelude) {
  const start = css.indexOf(`${prelude} {`);
  assert.ok(start >= 0, `${prelude} not found in css/styles.css`);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}' && (depth -= 1) === 0) return { start, end: i };
  }
  throw new Error(`${prelude} is never closed`);
}

// Phones get one column; the staggered two columns would leave each photo too narrow.
test('styles: Our work is one column on phones and two staggered columns from 701 px', () => {
  const desktop = cssBlock('@media (min-width: 701px) {\n  .work-grid');
  const body = css.slice(desktop.start, desktop.end);
  assert.match(body, /grid-template-columns: 7fr 5fr;/);
  assert.match(body, /\.work-item:nth-child\(even\) \{\s*margin-block-start:/);
  const base = css.slice(...Object.values(cssBlock('.work-grid')));
  assert.doesNotMatch(base, /grid-template-columns/);
  assert.match(css.slice(...Object.values(cssBlock('.work-media img'))), /object-fit: cover;/);
});

test('styles: the screen monitors and their scroll are gone', () => {
  assert.doesNotMatch(cssNoComments, /\.monitor|100cqh|--dur-8000|--dur-11000/);
});

// The site has its own EN, AR and NL; a browser translating the Arabic text as if it were English turns it into nonsense.
test('markup: browser translation is off for the whole page, with no leftovers', () => {
  assert.equal(page.querySelector('html').getAttribute('translate'), 'no');
  assert.equal(page.querySelectorAll('[translate]').length, 1, 'only <html> needs the attribute');
  assert.equal(page.querySelector('head meta[name="google"]')?.getAttribute('content'), 'notranslate');
});

const langInit = readText('js/lang-init.js');
const mainJs = readText('js/main.js');

// Runs js/lang-init.js against a given address, saved choice and browser language.
function startLang({ search = '', saved = {}, languages, language = 'en-US', storageThrows = false }) {
  const root = {};
  const storage = { getItem: (key) => { if (storageThrows) throw new Error('blocked'); return saved[key] ?? null; } };
  vm.runInNewContext(langInit, {
    URLSearchParams, location: { search }, localStorage: storage,
    navigator: { languages: languages ?? [language], language }, document: { documentElement: root },
  });
  return root;
}

test('language: set in the head before the first paint, by a blocking external script', () => {
  const head = page.querySelector('head');
  const scripts = head.querySelectorAll('script[src]');
  assert.equal(scripts[0].getAttribute('src'), 'js/lang-init.js');
  for (const attr of ['defer', 'async', 'type']) assert.ok(!scripts[0].hasAttribute(attr), `lang-init must not have ${attr}`);
  const position = (needle) => html.indexOf(needle);
  assert.ok(position('js/lang-init.js') < position('rel="stylesheet"'), 'it must run before any stylesheet holds it up');
  assert.deepEqual(langInit.match(/const LANGS = \[(.*)\];/)[1].split(', ').map((l) => l.slice(1, -1)), LANGS);
  assert.deepEqual(Object.keys(translations), LANGS);
});

test('language: the address wins, then a saved manual choice, then the browser language, else English', () => {
  assert.deepEqual(startLang({ search: '?lang=ar' }), { lang: 'ar', dir: 'rtl' });
  assert.equal(startLang({ search: '?lang=NL', saved: { 'sm-lang-choice': 'ar' } }).lang, 'nl');
  assert.deepEqual(startLang({ saved: { 'sm-lang-choice': 'ar' }, language: 'nl-NL' }), { lang: 'ar', dir: 'rtl' });
  assert.equal(startLang({ saved: { 'sm-lang-choice': 'en' }, language: 'ar' }).lang, 'en');
  assert.deepEqual(startLang({ languages: ['ar-EG', 'en'] }), { lang: 'ar', dir: 'rtl' });
  assert.deepEqual(startLang({ languages: ['nl-BE'] }), { lang: 'nl', dir: 'ltr' });
  assert.deepEqual(startLang({ languages: ['fr-FR', 'ar'] }), { lang: 'en', dir: 'ltr' });
  assert.equal(startLang({ languages: [], language: 'ar-SA' }).lang, 'ar');
  assert.equal(startLang({ search: '?lang=constructor', language: 'nl' }).lang, 'nl');
  assert.equal(startLang({ saved: { 'sm-lang-choice': 'de' }, language: 'en-GB' }).lang, 'en');
  assert.equal(startLang({ storageThrows: true, language: 'ar' }).lang, 'ar');
});

// The old key was also written without a click, so it says nothing about what the visitor chose.
test('language: a choice saved by the old automatic behaviour is ignored', () => {
  assert.equal(startLang({ saved: { 'sm-lang': 'ar' }, language: 'nl-NL' }).lang, 'nl');
  assert.equal(startLang({ saved: { 'sm-lang': 'nl' }, language: 'en-US' }).lang, 'en');
  assert.doesNotMatch(mainJs, /'sm-lang'/);
});

test('language: only a click on the switch is saved, under the key lang-init reads', () => {
  const key = (src) => src.match(/const CHOICE_KEY = '([^']+)';/)[1];
  assert.equal(key(mainJs), key(langInit));
  assert.equal(mainJs.match(/localStorage\.setItem/g).length, 1);
  const save = mainJs.indexOf('localStorage.setItem');
  assert.ok(save > mainJs.indexOf('function saveChoice(') && save < mainJs.indexOf('function applyLanguage('), 'setItem lives only in saveChoice');
  const calls = [...mainJs.matchAll(/saveChoice\(/g)].map((m) => m.index);
  assert.equal(calls.length, 2, 'saveChoice is defined once and called once');
  assert.match(mainJs.slice(calls[1] - 120, calls[1]), /button\.addEventListener\('click'/);
  assert.match(mainJs, /function initialLang\(\) \{\s*return Object\.hasOwn\(translations, root\.lang\) \? root\.lang : DEFAULT_LANG;/);
});

test('check: the status text follows the page direction and keeps example.com left to right in Arabic', () => {
  const status = css.slice(...Object.values(cssBlock('.check-status')));
  assert.doesNotMatch(status, /display: flex/);
  assert.match(status, /text-align: start;/);
  assert.ok(translations.ar.siteCheck.errors.invalid_url.includes('\u2066example.com\u2069'));
  for (const lang of ['en', 'nl']) assert.ok(!/[\u2066-\u2069]/.test(translations[lang].siteCheck.errors.invalid_url));
});

// site-check.js finds its form, status line and report by ID; a rename in the markup would break it silently.
test('check: every element site-check.js looks up is on the page', () => {
  const ids = [...readText('js/site-check.js').matchAll(/getElementById\('([\w-]+)'\)/g)].map((m) => m[1]);
  assert.ok(ids.length >= 15, 'fewer lookups than expected');
  for (const id of ids) assert.ok(page.querySelector(`#check #${id}`), `#${id} is missing from the check section`);
});

// WCAG relative luminance of a #rrggbb colour.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const token = (name) => cssNoComments.match(new RegExp(`${name}: (#[0-9a-f]{6});`))[1];

// The status words are small text, so they need 4.5:1 on the paper band and on the chips tinted with them.
test('check: the status colours read at 4.5:1 on the paper band and on their own chips', () => {
  const paper = token('--color-paper');
  for (const name of ['pass', 'improve', 'fix']) {
    const color = token(`--color-${name}`);
    const tint = '#' + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.08
      + parseInt(paper.slice(i, i + 2), 16) * 0.92).toString(16).padStart(2, '0')).join('');
    assert.ok(contrast(color, paper) >= 4.5, `${name} on paper`);
    assert.ok(contrast(color, tint) >= 4.5, `${name} on its chip`);
  }
  assert.match(cssNoComments, /\.check-count \{[^}]*color-mix\(in srgb, var\(--status\) 8%, transparent\)/);
});

// Two faces only: Fira Sans for English and Dutch, IBM Plex Sans Arabic for Arabic.
const FONT_FAMILIES = ['Fira Sans', 'IBM Plex Sans Arabic'];
// Text that is never Arabic keeps the Latin face in every language.
const LATIN_ONLY = ['.logo', '.lang-switch button'];

test('styles: the page loads Fira Sans and IBM Plex Sans Arabic and no other font', () => {
  const links = page.querySelectorAll('link[rel="stylesheet"]').map((l) => l.getAttribute('href')).filter((href) => href.startsWith('https://fonts.googleapis.com/'));
  assert.equal(links.length, 1);
  const families = [...links[0].matchAll(/family=([^:&]+)/g)].map((m) => m[1].replace(/\+/g, ' '));
  assert.deepEqual(families, FONT_FAMILIES);
  const declared = [...cssNoComments.matchAll(/--font-\w+: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(declared, FONT_FAMILIES);
});

test('styles: in Arabic everything uses the Arabic face, except text that is never Arabic', () => {
  const rules = [...cssNoComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, body]) => ({ selectors: selector.trim().split(/\s*,\s*/), body }));
  const faces = rules.filter((r) => /font-family:/.test(r.body));
  for (const rule of faces) {
    const value = rule.body.match(/font-family: ([^;]+);/)[1];
    assert.match(value, /^var\(--font-(latin|arabic)\)$/, `${rule.selectors.join(', ')} sets its own font`);
  }
  assert.ok(faces.some((r) => r.selectors.join() === "html[lang='ar'] body" && /var\(--font-arabic\)/.test(r.body)), 'the Arabic face switch is missing');
  const latin = faces.filter((r) => /var\(--font-latin\)/.test(r.body)).flatMap((r) => r.selectors).filter((sel) => sel !== 'body');
  for (const selector of latin) assert.ok(LATIN_ONLY.includes(selector), `${selector} would show Arabic text in the Latin face`);
  for (const selector of LATIN_ONLY) {
    for (const el of page.querySelectorAll(selector)) {
      assert.ok(!el.querySelector('[data-t]') && !el.hasAttribute('data-t'), `${selector} is translated, so it can hold Arabic`);
      assert.doesNotMatch(el.text, /[\u0600-\u06FF]/, `${selector} holds Arabic text`);
    }
  }
});

test('markup: every data-t, data-tp, data-ta and data-wa key exists in EN, AR and NL', () => {
  const missing = [];
  for (const attr of ['data-t', 'data-tp', 'data-ta', 'data-wa']) {
    for (const el of page.querySelectorAll(`[${attr}]`)) {
      const key = el.getAttribute(attr);
      for (const lang of LANGS) {
        if (typeof translations[lang][key] !== 'string') missing.push(`${lang}.${key} (${attr})`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('markup: EN, AR and NL have the same translation keys', () => {
  const keys = LANGS.map((lang) => Object.keys(translations[lang]).sort());
  assert.deepEqual(keys[1], keys[0], 'AR differs from EN');
  assert.deepEqual(keys[2], keys[0], 'NL differs from EN');
});

test('markup: the page has one h1, and it is in the hero', () => {
  assert.equal(page.querySelectorAll('h1').length, 1);
  assert.equal(page.querySelectorAll('.hero h1').length, 1);
});

test('markup: title and meta description are unchanged', () => {
  assert.equal(page.querySelector('title').text, TITLE.en);
  assert.equal(page.querySelector('meta[name="description"]').getAttribute('content'), DESCRIPTION);
  for (const lang of LANGS) assert.equal(translations[lang].title, TITLE[lang], `${lang} title`);
});

test('markup: link previews share the page title and description', () => {
  const meta = (attr, name) => page.querySelector(`meta[${attr}="${name}"]`).getAttribute('content');
  for (const [attr, prefix] of [['property', 'og'], ['name', 'twitter']]) {
    assert.equal(meta(attr, `${prefix}:title`), TITLE.en, `${prefix}:title`);
    assert.equal(meta(attr, `${prefix}:description`), DESCRIPTION, `${prefix}:description`);
  }
});

// Link previews cache a picture by its address, so a new picture needs a new file name.
const SHARE_IMAGE = 'og-studio-munir.jpg';
const OLD_SHARE_IMAGES = ['og.jpg', 'og-studio-mu.jpg'];

test('markup: link previews use the share picture, which exists and is 1200x630', () => {
  const url = `https://studio-mu.netlify.app/${SHARE_IMAGE}`;
  assert.equal(page.querySelector('meta[property="og:image"]').getAttribute('content'), url);
  assert.equal(page.querySelector('meta[name="twitter:image"]').getAttribute('content'), url);
  assert.equal(page.querySelector('meta[property="og:image:width"]').getAttribute('content'), '1200');
  assert.equal(page.querySelector('meta[property="og:image:height"]').getAttribute('content'), '630');
  for (const old of OLD_SHARE_IMAGES) {
    assert.ok(!existsSync(new URL(`../${old}`, import.meta.url)), `the old share picture ${old} is back`);
    assert.ok(!html.includes(old), `index.html still links ${old}`);
  }
  const file = readFileSync(new URL(`../${SHARE_IMAGE}`, import.meta.url));
  assert.ok(file.length < 200 * 1024, `${SHARE_IMAGE} is ${file.length} bytes`);
  const markers = [];
  let size = null;
  for (let p = 2; p < file.length && file[p] === 0xff;) {
    const marker = file[p + 1];
    if (marker === 0xda) break;
    if (marker === 0xc0 || marker === 0xc2) size = [file.readUInt16BE(p + 7), file.readUInt16BE(p + 5)];
    markers.push(marker);
    p += 2 + file.readUInt16BE(p + 2);
  }
  assert.deepEqual(size, [1200, 630]);
  // Only the JFIF header may stay; EXIF, colour profiles and comments are metadata.
  assert.deepEqual(markers.filter((m) => (m >= 0xe1 && m <= 0xef) || m === 0xfe), []);
});

test('markup: structured data uses the share picture and names no service area', () => {
  const data = JSON.parse(page.querySelector('script[type="application/ld+json"]').text);
  assert.equal(data.image, `https://studio-mu.netlify.app/${SHARE_IMAGE}`);
  assert.equal(data.areaServed, undefined);
});

// The studio works for any business, so the page no longer says it is only for Arabic speakers.
test('markup: no text says the site is for Arabic-speaking businesses', () => {
  const old = /arabic-speaking|الناطقة بالعربية|arabischtalig/i;
  assert.doesNotMatch(html, old);
  assert.doesNotMatch(translationsText, old);
});

// No brands are shown in the Work grid any more, so the note about them went with them.
test('markup: the Work grid has no brand-name note', () => {
  assert.equal(page.querySelector('.work-note'), null);
  for (const lang of LANGS) assert.equal(translations[lang].work_note, undefined, `${lang} work_note`);
});

const PRICE_ROWS = 6;

test('markup: What we build lists six services in order, each a title, a text and a price in EN, AR and NL', () => {
  const rows = page.querySelectorAll('#services .price-list > li');
  assert.equal(rows.length, PRICE_ROWS);
  rows.forEach((row, i) => {
    const n = i + 1;
    assert.deepEqual(row.childNodes.filter((node) => node.nodeType === 1).map((node) => `${node.tagName} ${node.getAttribute('data-t')}`),
      [`H3 p${n}_h`, `P p${n}_p`, `P p${n}_price`], `row ${n}`);
    assert.ok(row.querySelector(`[data-t="p${n}_price"]`).classList.contains('price'), `row ${n} price class`);
  });
  for (const lang of LANGS) {
    for (let n = 1; n <= PRICE_ROWS; n += 1) {
      for (const field of ['h', 'p', 'price']) assert.ok(translations[lang][`p${n}_${field}`], `${lang} p${n}_${field}`);
    }
    assert.deepEqual(Object.keys(translations[lang]).filter((key) => /^s\d+_[hpk]$/.test(key)), [], `${lang} old service keys`);
    for (const key of ['offer_h', 'offer_link', 'price_note']) assert.ok(translations[lang][key], `${lang} ${key}`);
  }
});

// The prices change with the launch offer, so search results get the services without them.
test('markup: structured data lists the six services as the price list names them, without prices', () => {
  const data = JSON.parse(page.querySelector('script[type="application/ld+json"]').text);
  const services = data.hasOfferCatalog.itemListElement.map((offer) => offer.itemOffered);
  const keys = Array.from({ length: PRICE_ROWS }, (_, i) => i + 1);
  assert.deepEqual(services.map((s) => s.name), keys.map((n) => translations.en[`p${n}_h`]));
  assert.deepEqual(services.map((s) => s.description), keys.map((n) => translations.en[`p${n}_p`]));
  for (const offer of data.hasOfferCatalog.itemListElement) {
    assert.deepEqual(Object.keys(offer).filter((key) => /price/i.test(key)), [], offer.itemOffered.name);
  }
  assert.doesNotMatch(JSON.stringify(data.hasOfferCatalog), /€/);
});

// In right-to-left text a bare "€1,500" can be reordered around its neighbours; an isolate keeps it whole.
test('markup: Arabic amounts sit in Unicode isolates and Dutch amounts use a point for thousands', () => {
  const amounts = (text) => text.match(/€[\d.,]+/g) || [];
  for (let n = 1; n <= PRICE_ROWS; n += 1) {
    const ar = translations.ar[`p${n}_price`];
    for (const amount of amounts(ar)) assert.ok(ar.includes(`\u2066${amount}\u2069`), `ar p${n}_price ${amount}`);
    for (const amount of amounts(translations.nl[`p${n}_price`])) assert.doesNotMatch(amount, /,/, `nl p${n}_price ${amount}`);
    for (const lang of ['en', 'nl']) assert.doesNotMatch(translations[lang][`p${n}_price`], /[\u2066-\u2069]/, `${lang} p${n}_price`);
  }
  const note = translations.ar.price_note;
  assert.equal(amounts(note).length, 2);
  for (const amount of amounts(note)) assert.ok(note.includes(`\u2066${amount}\u2069`), `ar price_note ${amount}`);
});

// The payment lines tell visitors when they pay; only the design and the launch step carry one.
test('markup: How it works has three numbered steps, and steps 2 and 3 say when half is paid', () => {
  const steps = page.querySelectorAll('#process ol.steps > li');
  assert.deepEqual(steps.map((li) => li.querySelector('.step-number').text), ['1', '2', '3']);
  steps.forEach((li, i) => {
    const n = i + 1;
    assert.equal(li.querySelector('h3').getAttribute('data-t'), `step${n}_h`);
    assert.equal(li.querySelector('p:not(.step-pay)').getAttribute('data-t'), `step${n}_p`);
    assert.deepEqual(li.querySelectorAll('.step-pay').map((p) => p.getAttribute('data-t')), n === 1 ? [] : [`step${n}_pay`]);
  });
  for (const lang of LANGS) {
    for (const key of ['step2_pay', 'step3_pay']) assert.match(translations[lang][key], /50%/, `${lang} ${key}`);
  }
  // Right to left, a bare 50% reads as %50
  for (const key of ['step2_pay', 'step3_pay']) assert.ok(translations.ar[key].includes('\u206650%\u2069'), `ar ${key}`);
});

// The company speaks as "we": a heading and two paragraphs, with no personal photo.
test('markup: the company section is a heading and two paragraphs, with no photo', () => {
  const section = page.querySelector('section#company');
  assert.equal(section.querySelector('h2').getAttribute('data-t'), 'company_h');
  assert.deepEqual(section.querySelectorAll('p').map((p) => p.getAttribute('data-t')), ['company_p1', NAME_MEANING_KEY]);
  assert.equal(section.querySelectorAll('img, picture, video').length, 0);
  for (const lang of LANGS) assert.match(translations[lang][NAME_MEANING_KEY], /Munir|منير/, `${lang} name meaning`);
});

const SECTION_ORDER = ['section.hero', 'section#work', 'section#check', 'section#services', 'section#process', 'section#company'];

test('markup: the sections follow the design order, with the contact footer last', () => {
  const sections = page.querySelector('main').childNodes.filter((n) => n.nodeType === 1);
  assert.equal(sections.length, SECTION_ORDER.length);
  sections.forEach((section, i) => assert.equal(section, page.querySelector(SECTION_ORDER[i]), SECTION_ORDER[i]));
  const footer = page.querySelector('body > footer#contact');
  assert.ok(footer, 'footer#contact');
  assert.equal(page.querySelector('body').childNodes.filter((n) => n.nodeType === 1).at(-1), footer);
  for (const link of page.querySelectorAll('.site-nav a')) assert.ok(page.querySelector(link.getAttribute('href')), link.getAttribute('href'));
});

// A Dutch company site has to show an email address; the footer shows it under the phone number.
test('markup: the footer shows the phone number left to right and the email address under it', () => {
  const footer = page.querySelector('footer#contact');
  const phone = footer.querySelector('a[href^="tel:"]');
  assert.equal(phone.getAttribute('href'), 'tel:+31617789766');
  assert.equal(phone.getAttribute('dir'), 'ltr');
  const mail = footer.querySelector('#mail-text');
  assert.equal(phone.nextElementSibling, mail);
  assert.equal(mail.getAttribute('dir'), 'ltr');
  const mailScript = page.querySelector('script[src="js/mail.js"]');
  assert.ok(mailScript && mailScript.hasAttribute('defer'), 'js/mail.js is loaded deferred');
  assert.match(readText('js/mail.js'), /^window\.SM_MAIL='[^'@\s]+@[^'@\s]+\.[a-z]+';\s*$/);
  assert.match(mainJsSource, /text\.href = `mailto:\$\{address\}`;\s*text\.textContent = address;/);
});

// The Chamber of Commerce number is the same in every language; only its label is translated.
const KVK_NUMBER = '42269736';

test('markup: the footer shows the KVK number in EN, NL and AR, kept left to right', () => {
  const item = page.querySelectorAll('footer#contact .footer-meta > li').find((li) => li.querySelector('[data-t="footer_kvk"]'));
  assert.ok(item, 'no KVK item in the footer');
  const number = item.querySelector('span[dir="ltr"]');
  assert.equal(number.text, KVK_NUMBER);
  assert.ok(!number.hasAttribute('data-t'), 'the number is never translated');
  const shown = (lang) => `${translations[lang].footer_kvk} ${number.text}`;
  assert.equal(shown('en'), `KVK ${KVK_NUMBER}`);
  assert.equal(shown('nl'), `KVK ${KVK_NUMBER}`);
  assert.match(translations.ar.footer_kvk, /^[\u0600-\u06FF ]+$/);
  assert.ok(shown('ar').endsWith(` ${KVK_NUMBER}`));
});

// Tokens are the palette and timing of the site: a token nobody reads is a leftover, a missing one a typo.
test('styles: every token in :root is used, and every token used is defined', () => {
  const root = css.slice(...Object.values(cssBlock(':root')));
  const inRoot = new Set([...root.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
  // Components may set their own local tokens, such as --status on the check results.
  const declared = new Set([...cssNoComments.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
  const sources = [cssNoComments, mainJsSource, readText('js/site-check.js')].join('\n');
  const used = new Set([...sources.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
  // Set from script with style.setProperty, so it has no default in :root.
  const setByScript = new Set([...sources.matchAll(/setProperty\('(--[\w-]+)'/g)].map((m) => m[1]));
  assert.deepEqual([...inRoot].filter((name) => !used.has(name)), [], 'defined but unused');
  assert.deepEqual([...used].filter((name) => !declared.has(name) && !setByScript.has(name)), [], 'used but undefined');
});

// iOS rounds the corners itself, so the icon is the M mark full-bleed; the old file showed the old name.
const OLD_TOUCH_ICON = '6a10bb3ba544280e7fae43a974e665ddeec0296abcf79e06a73c4b966b0cc86a';

test('markup: the touch icon is a new 180x180 PNG', () => {
  assert.equal(page.querySelector('link[rel="apple-touch-icon"]').getAttribute('href'), '/apple-touch-icon.png');
  const file = readFileSync(new URL('../apple-touch-icon.png', import.meta.url));
  assert.equal(file.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(file.toString('ascii', 12, 16), 'IHDR');
  assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [180, 180]);
  assert.notEqual(createHash('sha256').update(file).digest('hex'), OLD_TOUCH_ICON);
});

// Google rechecks this file for as long as the site is in Search Console, so it must never move or change.
const SEARCH_VERIFICATION = 'google344b5851759b6171.html';

test('site: the search engine verification file stays in the root, unchanged and reachable', () => {
  assert.equal(readText(SEARCH_VERIFICATION), `google-site-verification: ${SEARCH_VERIFICATION}`);
  const blocked = [...readText('netlify.toml').matchAll(/from = "([^"]+)"/g)]
    .map((m) => m[1])
    .filter((from) => new RegExp(`^${from.replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`).test(`/${SEARCH_VERIFICATION}`));
  assert.deepEqual(blocked, []);
});

test('markup: no inline style attributes or inline event handlers', () => {
  const offenders = page.querySelectorAll('*')
    .flatMap((el) => Object.keys(el.attributes)
      .filter((name) => name === 'style' || name.startsWith('on'))
      .map((name) => `<${el.rawTagName} ${name}>`));
  assert.deepEqual(offenders, []);
});

test('markup: every video waits with preload="none"', () => {
  for (const video of page.querySelectorAll('video')) assert.equal(video.getAttribute('preload'), 'none', video.getAttribute('src'));
});

// The hero photo and the header logo are on screen at once, so only they load straight away.
const EAGER_IMAGES = ['.hero-media img', '.site-header .logo img'];

test('markup: every image has alt, width and height, and all but the hero and header logo load lazily', () => {
  const eager = EAGER_IMAGES.map((selector) => page.querySelector(selector));
  assert.ok(eager.every(Boolean), 'the hero image or the header logo is missing');
  for (const img of page.querySelectorAll('img')) {
    for (const attr of ['alt', 'width', 'height']) assert.ok(img.hasAttribute(attr), `${img.getAttribute('src')} lacks ${attr}`);
    if (eager.includes(img)) assert.ok(!img.hasAttribute('loading'), `${img.getAttribute('src')} must not wait`);
    else assert.equal(img.getAttribute('loading'), 'lazy', img.getAttribute('src'));
  }
});

// The hero photo is the largest paint; the wrapper lets a muted video take its place later.
test('markup: the hero has one full-size photo, fetched first, in a wrapper ready for a video', () => {
  const media = page.querySelectorAll('.hero > .hero-media');
  assert.equal(media.length, 1);
  const items = media[0].childNodes.filter((n) => n.nodeType === 1);
  assert.equal(items.length, 1);
  assert.equal(items[0].getAttribute('src'), 'assets/img/hero.webp');
  assert.equal(items[0].getAttribute('fetchpriority'), 'high');
  assert.deepEqual(webpInfo('assets/img/hero.webp'), { chunks: ['VP8 '], size: { width: 1536, height: 864 } });
  assert.match(css.slice(...Object.values(cssBlock('.hero-media > *'))), /object-fit: cover;/);
});

// One mark for the company, beside its name, at the top of the page and at the bottom.
// One photo serves both directions: Arabic mirrors it so the dark wall stays behind the text,
// and the gradient's dark side follows the text there too.
test('styles: in Arabic the hero photo is mirrored and the gradient darkens the text side', () => {
  const rtl = cssBlock("html[dir='rtl'] .hero-media > *");
  assert.match(css.slice(rtl.start, rtl.end), /transform: scaleX\(-1\);/);
  assert.equal((cssNoComments.match(/scaleX\(-1\)/g) || []).length, 1, 'only the Arabic rule mirrors');
  assert.doesNotMatch(css.slice(...Object.values(cssBlock('.hero-media > *'))), /transform/);
  const gradient = css.slice(...Object.values(cssBlock("  html[dir='rtl'] .hero::after")));
  assert.match(gradient, /linear-gradient\(to left, rgb\(var\(--rgb-shade\) \/ \.6\)/);
  assert.equal(page.querySelectorAll('.hero-media > *').length, 1);
});

test('markup: the logo is the M mark next to the name Studio Munir', () => {
  const logos = page.querySelectorAll('.logo');
  assert.ok(logos.length >= 1);
  for (const logo of logos) {
    assert.equal(logo.querySelector('img').getAttribute('src'), 'assets/logo/favicon.svg');
    assert.equal(logo.querySelector('img').getAttribute('alt'), '');
    assert.equal(logo.text.trim(), 'Studio Munir');
  }
});

// Each button opens WhatsApp with a message in the visitor's language; the markup holds the English one.
const WA_LINKS = ['wa_start', 'wa_launch', 'wa_contact'];

test('markup: the WhatsApp buttons open a chat with a message in the current language', () => {
  const links = page.querySelectorAll('[data-wa]');
  assert.deepEqual(links.map((a) => a.getAttribute('data-wa')), WA_LINKS);
  for (const link of links) {
    const key = link.getAttribute('data-wa');
    for (const lang of LANGS) assert.equal(typeof translations[lang][key], 'string', `${lang}.${key}`);
    assert.equal(link.getAttribute('href'), `https://wa.me/31617789766?text=${encodeURIComponent(translations.en[key])}`);
    assert.equal(link.getAttribute('target'), '_blank');
  }
  assert.match(mainJs, /const WHATSAPP_NUMBER = '31617789766';/);
  assert.match(mainJs, /link\.href = whatsappLink\(strings\[link\.dataset\.wa\]\);/);
});

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    process.stdout.write(`ok   ${name}\n`);
  } catch (err) {
    failed += 1;
    process.stdout.write(`FAIL ${name}\n     ${String(err && err.stack || err).split('\n').join('\n     ')}\n`);
  }
}
process.stdout.write(`\n${tests.length - failed} passed, ${failed} failed\n`);
process.exitCode = failed ? 1 : 0;
