import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parse } from 'node-html-parser';
import {
  DEG_PER_PX, IDLE_MS, PITCH_LIMIT, REST, SWAY_DEG, SWAY_MAX_DEG_PER_S, TILT_DEG, createMotion,
} from '../js/hero-motion.js';

const tests = [];
const FRAME = 16;

function test(name, fn) {
  tests.push({ name, fn });
}

// Steps the motion frame by frame from `from` to `to` (ms) and returns the last time used.
function run(motion, from, to, onFrame = () => {}) {
  let now = from;
  while (now + FRAME <= to) {
    now += FRAME;
    motion.step(FRAME, now);
    onFrame(motion.pose(), now);
  }
  return now;
}

// A quick throw to the right: three moves of `dx` px, one frame apart, then release.
function fling(motion, start, dx) {
  motion.pointerDown(start);
  for (let i = 1; i <= 3; i += 1) motion.pointerMove(dx, 0, start + i * FRAME);
  motion.pointerUp(start + 3 * FRAME);
  return start + 3 * FRAME;
}

const angleGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const still = { autoRotate: false, tilt: false };

/* ---------- Hero motion ---------- */

test('motion: starts in the static pose of the stylesheet', () => {
  const { yaw, pitch } = createMotion().pose();
  assert.equal(yaw, REST.yaw);
  assert.equal(pitch, REST.pitch);
});

test('motion: horizontal drag turns the laptop by a fixed angle per pixel', () => {
  const motion = createMotion(still);
  motion.pointerDown(0);
  motion.pointerMove(100, 0, FRAME);
  assert.equal(motion.pose().yaw, REST.yaw + 100 * DEG_PER_PX);
});

test('motion: moves without a pressed pointer are ignored', () => {
  const motion = createMotion(still);
  motion.pointerMove(300, 300, FRAME);
  assert.deepEqual([motion.pose().yaw, motion.pose().pitch], [REST.yaw, REST.pitch]);
});

test('motion: vertical tilt stays within the pitch limit both ways', () => {
  const motion = createMotion(still);
  motion.pointerDown(0);
  motion.pointerMove(0, -5000, FRAME);
  assert.equal(motion.pose().pitch, PITCH_LIMIT);
  motion.pointerMove(0, 10000, 2 * FRAME);
  assert.equal(motion.pose().pitch, -PITCH_LIMIT);
});

test('motion: a throw keeps the tilt within the limit while it coasts', () => {
  const motion = createMotion({ ...still, inertia: true });
  motion.pointerDown(0);
  for (let i = 1; i <= 3; i += 1) motion.pointerMove(0, -40, i * FRAME);
  motion.pointerUp(3 * FRAME);
  run(motion, 3 * FRAME, 3000, ({ pitch }) => assert.ok(Math.abs(pitch) <= PITCH_LIMIT));
});

test('motion: drag can turn a full 360 degrees and wraps without a jump', () => {
  const motion = createMotion(still);
  motion.pointerDown(0);
  let previous = motion.pose().yaw;
  let turned = 0;
  for (let i = 1; i <= 120; i += 1) {
    motion.pointerMove(10, 0, i * FRAME);
    const { yaw } = motion.pose();
    assert.ok(yaw >= -180 && yaw < 180, `yaw ${yaw} out of range`);
    assert.ok(angleGap(yaw, previous) < 4, `jump from ${previous} to ${yaw}`);
    turned += angleGap(yaw, previous);
    previous = yaw;
  }
  assert.ok(turned >= 360, `turned only ${turned} degrees`);
});

test('motion: a throw coasts on, slows down and comes to a full stop', () => {
  const motion = createMotion({ ...still, inertia: true });
  const released = fling(motion, 0, 12);
  const atRelease = motion.pose().yaw;
  const steps = [];
  let previous = atRelease;
  run(motion, released, released + 4000, ({ yaw }) => {
    steps.push(angleGap(yaw, previous));
    previous = yaw;
  });
  assert.ok(angleGap(previous, atRelease) > 1, 'no coasting after release');
  for (let i = 1; i < steps.length; i += 1) assert.ok(steps[i] <= steps[i - 1] + 1e-9, 'sped up while coasting');
  assert.equal(steps.at(-1), 0);
  assert.equal(motion.isSettled(), true);
});

test('motion: no coasting when inertia is off', () => {
  const motion = createMotion({ ...still, inertia: false });
  const released = fling(motion, 0, 12);
  const atRelease = motion.pose().yaw;
  run(motion, released, released + 1000);
  assert.equal(motion.pose().yaw, atRelease);
  assert.equal(motion.isSettled(), true);
});

test('motion: holding still before release leaves the laptop where it was put', () => {
  const motion = createMotion({ ...still, inertia: true });
  motion.pointerDown(0);
  motion.pointerMove(40, 0, FRAME);
  motion.pointerUp(FRAME + 300);
  const atRelease = motion.pose().yaw;
  run(motion, FRAME + 300, 2000);
  assert.equal(motion.pose().yaw, atRelease);
});

const maxStep = SWAY_MAX_DEG_PER_S * (FRAME / 1000) + 1e-9;

test('motion: idle sway swings between about -40 and 40 degrees, slowly', () => {
  const motion = createMotion({ autoRotate: true, tilt: false });
  let low = Infinity;
  let high = -Infinity;
  let previous = motion.pose().yaw;
  run(motion, 0, 60000, ({ yaw }) => {
    assert.ok(angleGap(yaw, previous) <= maxStep, `moved ${angleGap(yaw, previous)} in one frame`);
    low = Math.min(low, yaw);
    high = Math.max(high, yaw);
    previous = yaw;
  });
  assert.ok(high <= SWAY_DEG && low >= -SWAY_DEG, `swayed from ${low} to ${high}`);
  assert.ok(high > SWAY_DEG - 3 && low < -SWAY_DEG + 3, `swayed only from ${low} to ${high}`);
});

test('motion: after a drag to the back, the sway brings the screen gently back into view', () => {
  const motion = createMotion({ autoRotate: true, inertia: false, tilt: false });
  motion.pointerDown(0);
  motion.pointerMove(195 / DEG_PER_PX, 0, FRAME);
  motion.pointerUp(1000);
  const atRelease = motion.pose().yaw;
  assert.ok(Math.abs(atRelease) > 150, `drag ended at ${atRelease}`);
  const resumed = run(motion, 1000, 1000 + IDLE_MS);
  assert.equal(motion.pose().yaw, atRelease);
  let previous = atRelease;
  const end = run(motion, resumed, resumed + 15000, ({ yaw }) => {
    assert.ok(angleGap(yaw, previous) <= maxStep, 'swung back too fast');
    previous = yaw;
  });
  run(motion, end, end + 20000, ({ yaw }) => assert.ok(Math.abs(yaw) <= SWAY_DEG, `left the sway range at ${yaw}`));
});

test('motion: idle sway stops while dragging', () => {
  const motion = createMotion({ autoRotate: true, tilt: false });
  run(motion, 0, 4000);
  motion.pointerDown(4000);
  const held = motion.pose().yaw;
  run(motion, 4000, 9000);
  assert.equal(motion.pose().yaw, held);
});

test('motion: idle sway resumes only 2 s after release, and eases in', () => {
  const motion = createMotion({ autoRotate: true, inertia: false, tilt: false });
  motion.pointerDown(0);
  motion.pointerMove(20, 0, FRAME);
  motion.pointerUp(1000);
  const atRelease = motion.pose().yaw;
  const resumed = run(motion, 1000, 1000 + IDLE_MS);
  assert.equal(motion.pose().yaw, atRelease, 'moved before the idle delay');
  let first = null;
  let previous = atRelease;
  const speeds = [];
  run(motion, resumed, resumed + 1500, ({ yaw }) => {
    const moved = angleGap(yaw, previous);
    if (moved > 0 && first === null) first = moved;
    speeds.push(moved);
    previous = yaw;
  });
  assert.ok(first !== null, 'never resumed');
  assert.ok(first < speeds.at(-1), 'started at full speed instead of easing in');
});

test('motion: idle sway waits 2 s from the end of a throw, not from the release', () => {
  const motion = createMotion({ autoRotate: true, inertia: true, tilt: false });
  const released = fling(motion, 0, 12);
  let stopped = released;
  let previous = motion.pose().yaw;
  run(motion, released, released + 3000, ({ yaw }, now) => {
    if (angleGap(yaw, previous) > 0) stopped = now;
    previous = yaw;
  });
  assert.ok(stopped > released + 200, 'throw never coasted');
  const settled = motion.pose().yaw;
  const resumed = run(motion, released + 3000, stopped + IDLE_MS);
  assert.equal(motion.pose().yaw, settled);
  run(motion, resumed, resumed + 1000);
  assert.notEqual(motion.pose().yaw, settled);
});

test('motion: with auto rotation off the laptop never moves by itself', () => {
  const motion = createMotion(still);
  run(motion, 0, 20000);
  assert.deepEqual([motion.pose().yaw, motion.pose().pitch], [REST.yaw, REST.pitch]);
  assert.equal(motion.isSettled(), true);
});

test('motion: a long gap between frames moves no more than a normal frame', () => {
  const motion = createMotion({ autoRotate: true, tilt: false });
  run(motion, 0, 5000);
  const before = motion.pose().yaw;
  motion.step(60000, 65000);
  assert.ok(angleGap(motion.pose().yaw, before) <= SWAY_MAX_DEG_PER_S * 0.05 + 1e-9);
});

test('motion: mouse tilt eases toward the pointer and stays within its range', () => {
  const motion = createMotion({ autoRotate: false, tilt: true });
  motion.setTilt(5, -5);
  let previous = motion.pose().yaw;
  run(motion, 0, 3000, ({ yaw, pitch }) => {
    assert.ok(yaw >= previous - 1e-9, 'tilt went back');
    assert.ok(yaw <= REST.yaw + TILT_DEG + 1e-9 && Math.abs(pitch) <= PITCH_LIMIT);
    previous = yaw;
  });
  assert.equal(motion.pose().yaw, REST.yaw + TILT_DEG);
  assert.equal(motion.pose().pitch, REST.pitch + TILT_DEG);
  assert.equal(motion.isSettled(), true);
  motion.setTilt(0, 0);
  run(motion, 3000, 6000);
  assert.deepEqual([motion.pose().yaw, motion.pose().pitch], [REST.yaw, REST.pitch]);
});

test('motion: mouse tilt does nothing when it is off', () => {
  const motion = createMotion(still);
  motion.setTilt(1, 1);
  run(motion, 0, 2000);
  assert.deepEqual([motion.pose().yaw, motion.pose().pitch], [REST.yaw, REST.pitch]);
});

test('motion: switching modes keeps the current pose and drops a running throw', () => {
  const motion = createMotion({ ...still, inertia: true });
  fling(motion, 0, 12);
  const atSwitch = motion.pose().yaw;
  motion.configure({ autoRotate: false, tilt: false, inertia: false });
  run(motion, 3 * FRAME, 2000);
  assert.equal(motion.pose().yaw, atSwitch);
});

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
const COMPANY_NAMES = /Studio Munir|ستوديو منير/gi;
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

test('markup: the Work section has four cards, each with one image in a monitor and no video', () => {
  const cards = page.querySelectorAll('#work .card');
  assert.equal(cards.length, 4);
  for (const card of cards) {
    const title = card.querySelector('h3').text;
    assert.equal(card.querySelectorAll('.monitor').length, 1, title);
    assert.equal(card.querySelectorAll('img').length, 1, title);
    assert.equal(card.querySelectorAll('.monitor > .monitor-screen > img.monitor-page').length, 1, title);
    assert.equal(card.querySelectorAll('video').length, 0, title);
  }
  assert.equal(page.querySelectorAll('#work video').length, 0);
});

// No badge row sits between screen and title, so the four titles share one line in the grid.
test('markup: the Work cards carry no Concept badge and every title follows its monitor', () => {
  for (const card of page.querySelectorAll('#work .card')) {
    const tags = card.querySelectorAll('.tag').map((tag) => tag.text);
    assert.ok(!tags.some((tag) => /concept|تصميم مقترح/i.test(tag)), card.querySelector('h3').text);
    assert.deepEqual(card.childNodes.filter((n) => n.nodeType === 1).slice(0, 2).map((n) => n.tagName), ['DIV', 'H3']);
    assert.ok(card.childNodes.find((n) => n.nodeType === 1).classList.contains('monitor'));
  }
  for (const lang of LANGS) assert.equal(translations[lang].concept_tag, undefined, `${lang}.concept_tag is still there`);
});

test('markup: the comparison screen stays still and the other three scroll', () => {
  const scrolling = page.querySelectorAll('#work .monitor').map((m) => m.classList.contains('monitor-scroll'));
  assert.deepEqual(scrolling, [false, true, true, true]);
  assert.equal(page.querySelectorAll('#work .monitor-still').length, 1);
  assert.equal(page.querySelector('#work .monitor-still').getAttribute('src'), 'assets/img/work-comparison-platform.webp');
});

// The screens react to a mouse only; an extra tab stop would lead keyboard users nowhere.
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

test('styles: the screen scroll exists only for a mouse and without reduced motion', () => {
  const query = cssBlock('@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const scrolls = [...css.matchAll(/translateY\(calc\(100cqh - 100%\)\)/g)].map((m) => m.index);
  assert.ok(scrolls.length > 0, 'the screen scroll is missing');
  for (const at of scrolls) assert.ok(at > query.start && at < query.end, 'a screen scroll sits outside the media query');
  const screen = cssBlock('.monitor-page');
  assert.match(css.slice(screen.start, screen.end), /transition: transform /, 'the page should only animate transform');
});

// Safari has no overflow-clip-margin, so a stage relying on it cut the phone card on iPhones.
test('styles: the hero stage clips 20 px out through real padding, not a clip margin', () => {
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /overflow-clip-margin/);
  const stage = css.slice(...Object.values(cssBlock('.hero-stage')));
  assert.match(stage, /--stage-bleed: 20px;/);
  assert.match(stage, /box-sizing: content-box;/, 'the aspect ratio must stay on the inner box');
  assert.match(stage, /padding: var\(--stage-bleed\);/);
  assert.match(stage, /margin: calc\(var\(--stage-bleed\) \* -1\);/, 'the padding must be cancelled so the layout stays put');
  assert.match(stage, /overflow: hidden;\s*overflow: clip;/);
  assert.match(css.slice(...Object.values(cssBlock('.laptop-scene'))), /inset: var\(--stage-bleed\);/);
  assert.match(css.slice(...Object.values(cssBlock('.hero-drag-hint'))), /inset-inline: var\(--stage-bleed\);/);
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

// Selectors that keep the mono, display or script face in Arabic: headings, the logo, and text that is never Arabic.
const AR_FACE_KEPT = {
  heading: ['h1', 'h2', '.card h3', '.contact-form h3', '.check-verdict', '.check-group'],
  // The country name works as the heading of the location card
  'location heading': ['.location-name'],
  logo: ['.logo', '.logo small', '.wordmark text'],
  latin: ['.lang-switch button', '.editor', '.location-time', '.location-zone', '.call-row a', '.check-score', '.check-score-max'],
};

test('styles: in Arabic, running text uses the body face and never the mono face', () => {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, body]) => ({ selectors: selector.trim().split(/\s*,\s*/), body }));
  const arBody = rules.find((r) => r.selectors.join(',').startsWith("html[lang='ar'] :is(") && /font-family: var\(--font-body\)/.test(r.body));
  assert.ok(arBody, 'the Arabic body-face override is missing');
  const covered = arBody.selectors.join(', ').match(/:is\((.*)\)/)[1].split(/\s*,\s*/);
  for (const needed of ['.mobile-menu a', '.about-card q', '.tag', 'label', '.kicker']) assert.ok(covered.includes(needed), `${needed} is not in the Arabic override`);
  const kept = Object.values(AR_FACE_KEPT).flat();
  for (const rule of rules.filter((r) => /font-family: var\(--font-(mono|heading|script)\)/.test(r.body))) {
    for (const selector of rule.selectors) {
      if (selector === "html[lang='ar'] .logo") continue;
      assert.ok(covered.includes(selector) || kept.includes(selector), `${selector} would show Arabic text in a non-body face`);
    }
  }
  for (const selector of AR_FACE_KEPT.latin) {
    for (const el of page.querySelectorAll(selector)) {
      assert.ok(!el.querySelector('[data-t]') && !el.hasAttribute('data-t'), `${selector} is translated, so it can hold Arabic`);
      assert.doesNotMatch(el.text, /[\u0600-\u06FF]/, `${selector} holds Arabic text`);
    }
  }
});

test('markup: every data-t, data-tp and data-ta key exists in EN, AR and NL', () => {
  const missing = [];
  for (const attr of ['data-t', 'data-tp', 'data-ta']) {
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
const SHARE_IMAGE = 'og-studio-mu.jpg';

test('markup: link previews use the share picture, which exists and is 1200x630', () => {
  const url = `https://studio-mu.netlify.app/${SHARE_IMAGE}`;
  assert.equal(page.querySelector('meta[property="og:image"]').getAttribute('content'), url);
  assert.equal(page.querySelector('meta[name="twitter:image"]').getAttribute('content'), url);
  assert.equal(page.querySelector('meta[property="og:image:width"]').getAttribute('content'), '1200');
  assert.equal(page.querySelector('meta[property="og:image:height"]').getAttribute('content'), '630');
  assert.ok(!existsSync(new URL('../og.jpg', import.meta.url)), 'the old share picture is back');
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

const SERVICE_ACCENTS = ['violet', 'cyan', 'gold', 'cyan', 'violet'];

test('markup: Services has five cards in order, each a title and a text in one of the three card colors', () => {
  const cards = page.querySelectorAll('#services .service-card');
  assert.equal(cards.length, SERVICE_ACCENTS.length);
  cards.forEach((card, i) => {
    const n = i + 1;
    assert.ok(card.classList.contains(`accent-${SERVICE_ACCENTS[i]}`), `card ${n} color`);
    assert.equal(card.querySelector('h3').getAttribute('data-t'), `s${n}_h`);
    assert.equal(card.querySelector('p').getAttribute('data-t'), `s${n}_p`);
    assert.equal(card.querySelector('.service-kicker'), null, `card ${n} has a kicker`);
  });
  for (const lang of LANGS) {
    for (let n = 1; n <= SERVICE_ACCENTS.length; n += 1) {
      assert.ok(translations[lang][`s${n}_h`] && translations[lang][`s${n}_p`], `${lang} s${n}`);
    }
    assert.deepEqual(Object.keys(translations[lang]).filter((key) => /^s\d+_k$/.test(key)), [], `${lang} kicker keys`);
  }
});

test('markup: structured data lists the five services as the cards name them', () => {
  const data = JSON.parse(page.querySelector('script[type="application/ld+json"]').text);
  const services = data.hasOfferCatalog.itemListElement.map((offer) => offer.itemOffered);
  assert.deepEqual(services.map((s) => s.name), SERVICE_ACCENTS.map((_, i) => translations.en[`s${i + 1}_h`]));
  assert.deepEqual(services.map((s) => s.description), SERVICE_ACCENTS.map((_, i) => translations.en[`s${i + 1}_p`]));
});

// The hero phone plays a recording of Services, so it has to be recorded again when the section changes.
const OLD_PHONE_MEDIA = {
  'assets/video/hero-phone-preview.webm': '5377567cbc23f279051b6a7e8cab44520a4a1028c046b103dff0daabcb0cdd99',
  'assets/img/hero-phone-preview.webp': 'ff1422a78a07f68b44a7161bb98ede34171706d0f122ef58f50b071976fa84ca',
};

test('markup: the hero phone video and poster are the recordings of the five-card Services', () => {
  for (const [path, oldHash] of Object.entries(OLD_PHONE_MEDIA)) {
    const file = readFileSync(new URL(`../${path}`, import.meta.url));
    assert.notEqual(createHash('sha256').update(file).digest('hex'), oldHash, `${path} is the three-card recording`);
  }
});

// Half the container is narrower than 8vw assumes between 760 and 900 px, and NETHERLANDS ran out of its card.
test('styles: from 760 px the location name scales with its half-width card', () => {
  assert.match(css, /@media \(min-width: 760px\) \{\s*\.location-name \{\s*font-size: clamp\(26px, 5\.6vw - 11px, 40px\);\s*\}\s*\}/);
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
  const videos = page.querySelectorAll('video');
  assert.ok(videos.length > 0, 'no videos found');
  for (const video of videos) assert.equal(video.getAttribute('preload'), 'none', video.getAttribute('src'));
});

test('markup: every image has alt, width, height and lazy loading', () => {
  for (const img of page.querySelectorAll('img')) {
    for (const attr of ['alt', 'width', 'height']) assert.ok(img.hasAttribute(attr), `${img.getAttribute('src')} lacks ${attr}`);
    assert.equal(img.getAttribute('loading'), 'lazy', img.getAttribute('src'));
  }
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
