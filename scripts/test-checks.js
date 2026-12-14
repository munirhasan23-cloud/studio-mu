import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import {
  CheckError, defaultPolicy, isBlockedAddress, normalizeUrl, safeFetch,
} from '../netlify/functions/lib/fetch-safe.js';
import { CHECKS, runChecks } from '../netlify/functions/lib/checks.js';
import { scoreChecks, verdictFor } from '../netlify/functions/lib/score.js';
import siteCheck, { config, createHandler } from '../netlify/functions/site-check.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const tests = [];

async function rejectsWith(promiseOrFn, code) {
  try {
    await (typeof promiseOrFn === 'function' ? promiseOrFn() : promiseOrFn);
  } catch (err) {
    assert.ok(err instanceof CheckError, `expected CheckError(${code}), got ${err && err.stack}`);
    assert.equal(err.code, code, `expected ${code}, got ${err.code}: ${err.message}`);
    return err;
  }
  assert.fail(`expected rejection with ${code}`);
}

/* ---------- Local test server (127.0.0.1 only) ---------- */

const PAGE = '<!doctype html><html lang="en"><head><title>Test page</title></head><body><h1>Hi</h1></body></html>';
const routes = {
  '/page': (res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(PAGE);
  },
  '/to-page': (res) => {
    res.writeHead(301, { location: '/page' });
    res.end();
  },
  '/hop3': (res) => {
    res.writeHead(302, { location: '/hop2' });
    res.end();
  },
  '/hop2': (res) => {
    res.writeHead(302, { location: '/hop1' });
    res.end();
  },
  '/hop1': (res) => {
    res.writeHead(302, { location: '/page' });
    res.end();
  },
  '/hop4': (res) => {
    res.writeHead(302, { location: '/hop3' });
    res.end();
  },
  '/to-metadata': (res) => {
    res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data/' });
    res.end();
  },
  '/to-private': (res) => {
    res.writeHead(307, { location: 'http://10.0.0.5/' });
    res.end();
  },
  '/to-localhost': (res) => {
    res.writeHead(302, { location: 'http://localhost/' });
    res.end();
  },
  '/to-ftp': (res) => {
    res.writeHead(302, { location: 'ftp://example.com/' });
    res.end();
  },
  '/to-other-port': (res) => {
    res.writeHead(302, { location: 'http://127.0.0.1:1/' });
    res.end();
  },
  '/big': (res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    const chunk = Buffer.alloc(64 * 1024, 'a');
    let sent = 0;
    const push = () => {
      while (sent < 2 * 1024 * 1024) {
        sent += chunk.length;
        if (!res.write(chunk)) {
          res.once('drain', push);
          return;
        }
      }
      res.end();
    };
    push();
  },
  '/big-declared': (res) => {
    res.writeHead(200, { 'content-type': 'text/html', 'content-length': String(3 * 1024 * 1024) });
    res.end();
  },
  '/bomb': (res) => {
    res.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' });
    res.end(zlib.gzipSync(Buffer.alloc(20 * 1024 * 1024, 0)));
  },
  '/gzip': (res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-encoding': 'gzip' });
    res.end(zlib.gzipSync(PAGE));
  },
  '/latin1': (res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=iso-8859-1' });
    res.end(Buffer.from('<title>Caf\xe9</title>', 'latin1'));
  },
  '/slow': (res) => {
    setTimeout(() => {
      if (!res.destroyed) {
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end(PAGE);
      }
    }, 1500);
  },
  '/slow-body': (res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.write('<html>');
    setTimeout(() => {
      if (!res.destroyed) res.end('</html>');
    }, 1500);
  },
  '/json': (res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"a":1}');
  },
  '/png': (res) => {
    res.writeHead(200, { 'content-type': 'image/png' });
    res.end(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  },
  '/no-type': (res) => {
    res.writeHead(200);
    res.end(PAGE);
  },
  '/drop': (res) => {
    res.writeHead(200, { 'content-type': 'text/html', 'content-length': '1000' });
    res.write('<html>');
    setTimeout(() => res.socket.destroy(), 20);
  },
  '/ua': (res, req) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(`<title>${req.headers['user-agent']}</title>`);
  },
};

const server = http.createServer((req, res) => {
  const route = routes[new URL(req.url, 'http://x').pathname];
  if (route) {
    route(res, req);
  } else {
    res.writeHead(404, { 'content-type': 'text/html' });
    res.end('<title>Not found</title>');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

// Only the test server's exact address and port are let through; every other
// address still goes through the real blocklist.
const testPolicy = {
  ...defaultPolicy,
  isBlockedAddress: (address) => (address === '127.0.0.1' ? false : isBlockedAddress(address)),
  allowPort: (url) => url.port === '' || url.port === String(port),
};

function test(name, fn) {
  tests.push({ name, fn });
}

async function run() {
  let failed = 0;
  for (const { name, fn } of tests) {
    try {
      await fn();
      process.stdout.write(`ok   ${name}\n`);
    } catch (err) {
      failed += 1;
      process.stdout.write(`FAIL ${name}\n     ${String(err && err.stack || err).split('\n').join('\n     ')}\n`);
    }
  }
  process.stdout.write(`\n${tests.length - failed} passed, ${failed} failed\n`);
  process.exitCode = failed ? 1 : 0;
}

/* ---------- Deploy config ---------- */

test('netlify.toml hides tooling paths with forced 404s', async () => {
  const toml = await readFile(`${root}netlify.toml`, 'utf8');
  const rules = toml.split('[[redirects]]').slice(1).map((block) => ({
    from: block.match(/from\s*=\s*"([^"]+)"/)?.[1],
    status: Number(block.match(/status\s*=\s*(\d+)/)?.[1]),
    force: /force\s*=\s*true/.test(block),
  }));
  for (const path of ['/scripts/*', '/netlify/*', '/node_modules/*', '/package.json', '/package-lock.json']) {
    const rule = rules.find((r) => r.from === path);
    assert.ok(rule, `missing rule for ${path}`);
    assert.equal(rule.status, 404, `${path} status`);
    assert.equal(rule.force, true, `${path} force`);
  }
});

/* ---------- URL policy ---------- */

test('normalizeUrl adds https:// and keeps public addresses', () => {
  assert.equal(normalizeUrl('example.com').href, 'https://example.com/');
  assert.equal(normalizeUrl('  HTTP://Example.COM/path#top ').href, 'http://example.com/path');
  assert.equal(normalizeUrl('https://example.com:443/').href, 'https://example.com/');
  assert.equal(normalizeUrl('http://93.184.215.14/').href, 'http://93.184.215.14/');
  assert.equal(normalizeUrl('http://[2606:4700::1111]/').hostname, '[2606:4700::1111]');
});

test('normalizeUrl rejects non-web and malformed input', async () => {
  for (const input of [
    '', '   ', 42, null, 'ftp://example.com', 'javascript:alert(1)', 'mailto:a@example.com',
    'file:///etc/passwd', 'example.com:8080', 'http://example.com:443/', 'https://example.com:8443',
    'https://user:pw@example.com', 'https://user@example.com', 'intranet', 'http://',
    `https://example.com/${'a'.repeat(2048)}`,
  ]) {
    await rejectsWith(() => normalizeUrl(input), 'invalid_url');
  }
});

test('blocks private and special addresses, including odd IP forms', async () => {
  for (const input of [
    'http://127.0.0.1', 'http://localhost', 'http://10.0.0.5', 'http://169.254.169.254',
    'http://[::1]', 'http://2130706433', 'http://0x7f.0.0.1', 'http://0177.0.0.1', 'http://127.1',
    'http://0', 'http://0.0.0.0', 'http://172.16.5.4', 'http://192.168.1.1', 'http://100.64.0.1',
    'http://224.0.0.1', 'http://255.255.255.255', 'http://198.18.0.1', 'http://[::]',
    'http://[::ffff:127.0.0.1]', 'http://[::ffff:a00:5]', 'http://[fc00::1]', 'http://[fd12:3456::1]',
    'http://[fe80::1]', 'http://[ff02::1]', 'http://[64:ff9b::7f00:1]', 'http://[2002:7f00:1::]',
    'http://[2001:db8::1]', 'http://[2001::1]', 'http://foo.localhost', 'http://LOCALHOST.',
    'localhost', '127.0.0.1',
  ]) {
    await rejectsWith(() => normalizeUrl(input), 'blocked_address');
  }
});

test('isBlockedAddress rejects anything that is not a public IP', () => {
  for (const address of ['8.8.8.8', '1.1.1.1', '2606:4700::1111', '2a00:1450:4001::200e']) {
    assert.equal(isBlockedAddress(address), false, address);
  }
  for (const address of ['127.0.0.1', '10.1.2.3', '::1', '::ffff:10.0.0.1', 'fe80::1%eth0', 'not-an-ip', '']) {
    assert.equal(isBlockedAddress(address), true, address);
  }
});

/* ---------- Connection-time lookup ---------- */

test('rejects a hostname whose lookup returns a private address', async () => {
  const asked = [];
  const policy = {
    ...defaultPolicy,
    resolve: async (hostname, options) => {
      asked.push([hostname, options.all]);
      return [{ address: '10.0.0.5', family: 4 }];
    },
  };
  await rejectsWith(safeFetch('http://internal.example.com/', { policy }), 'blocked_address');
  await rejectsWith(safeFetch('https://internal.example.com/', { policy }), 'blocked_address');
  assert.deepEqual(asked[0], ['internal.example.com', true]);
});

test('rejects when any resolved address is private (mixed DNS answer)', async () => {
  const policy = {
    ...defaultPolicy,
    resolve: async () => [{ address: '93.184.215.14', family: 4 }, { address: '::1', family: 6 }],
  };
  await rejectsWith(safeFetch('http://mixed.example.com/', { policy }), 'blocked_address');
});

test('the lookup used for the connection is the guarded one', async () => {
  let calls = 0;
  const policy = {
    ...testPolicy,
    resolve: async () => {
      calls += 1;
      return [{ address: '127.0.0.1', family: 4 }];
    },
  };
  const res = await safeFetch(`http://site.example.com:${port}/page`, { policy });
  assert.equal(res.status, 200);
  assert.equal(calls, 1);
});

test('the real policy refuses the test server', async () => {
  await rejectsWith(safeFetch(`${base}/page`), 'invalid_url');
  await rejectsWith(safeFetch(`${base}/page`, { policy: { ...defaultPolicy, allowPort: testPolicy.allowPort } }),
    'blocked_address');
});

/* ---------- Redirects ---------- */

test('follows up to 3 redirects and reports the final URL', async () => {
  const res = await safeFetch(`${base}/hop3`, { policy: testPolicy, requireHtml: true });
  assert.equal(res.status, 200);
  assert.equal(res.url, `${base}/hop3`);
  assert.equal(res.finalUrl, `${base}/page`);
  assert.match(res.text, /<title>Test page<\/title>/);
});

test('stops after 3 redirects', async () => {
  await rejectsWith(safeFetch(`${base}/hop4`, { policy: testPolicy }), 'unreachable');
});

test('re-validates every redirect hop', async () => {
  await rejectsWith(safeFetch(`${base}/to-metadata`, { policy: testPolicy }), 'blocked_address');
  await rejectsWith(safeFetch(`${base}/to-private`, { policy: testPolicy }), 'blocked_address');
  await rejectsWith(safeFetch(`${base}/to-localhost`, { policy: testPolicy }), 'blocked_address');
  await rejectsWith(safeFetch(`${base}/to-ftp`, { policy: testPolicy }), 'invalid_url');
  await rejectsWith(safeFetch(`${base}/to-other-port`, { policy: testPolicy }), 'invalid_url');
});

test('follow: false returns the redirect itself', async () => {
  const res = await safeFetch(`${base}/to-page`, { policy: testPolicy, follow: false });
  assert.equal(res.status, 301);
  assert.equal(res.headers.location, '/page');
  assert.equal(res.text, null);
});

/* ---------- Limits ---------- */

test('oversized body gets a friendly too_large error', async () => {
  const err = await rejectsWith(safeFetch(`${base}/big`, { policy: testPolicy, requireHtml: true }), 'too_large');
  assert.match(err.message, /1\.5 MB/);
  await rejectsWith(safeFetch(`${base}/big-declared`, { policy: testPolicy }), 'too_large');
});

test('a small gzip that expands past the cap is too_large', async () => {
  await rejectsWith(safeFetch(`${base}/bomb`, { policy: testPolicy, requireHtml: true }), 'too_large');
});

test('slow response gets a friendly timeout error', async () => {
  const started = Date.now();
  const err = await rejectsWith(safeFetch(`${base}/slow`, { policy: testPolicy, timeoutMs: 300 }), 'timeout');
  assert.ok(Date.now() - started < 1200, 'deadline was not enforced');
  assert.match(err.message, /seconds/);
  await rejectsWith(safeFetch(`${base}/slow-body`, { policy: testPolicy, timeoutMs: 300 }), 'timeout');
});

test('one shared deadline covers every request', async () => {
  const signal = AbortSignal.timeout(300);
  await rejectsWith(safeFetch(`${base}/slow`, { policy: testPolicy, signal }), 'timeout');
  await rejectsWith(safeFetch(`${base}/page`, { policy: testPolicy, signal }), 'timeout');
});

test('non-HTML responses get a friendly not_html error', async () => {
  for (const path of ['/json', '/png', '/no-type']) {
    const err = await rejectsWith(safeFetch(`${base}${path}`, { policy: testPolicy, requireHtml: true }), 'not_html');
    assert.match(err.message, /HTML/);
  }
});

test('a connection dropped mid-body is unreachable', async () => {
  await rejectsWith(safeFetch(`${base}/drop`, { policy: testPolicy }), 'unreachable');
});

test('decodes gzip and the declared charset', async () => {
  assert.match((await safeFetch(`${base}/gzip`, { policy: testPolicy })).text, /Test page/);
  assert.equal((await safeFetch(`${base}/latin1`, { policy: testPolicy })).text, '<title>Café</title>');
});

test('sends the StudioMuSiteCheck user agent', async () => {
  const res = await safeFetch(`${base}/ua`, { policy: testPolicy });
  assert.equal(res.text, '<title>StudioMuSiteCheck/1.0</title>');
});

test('readBody: false skips the body', async () => {
  const res = await safeFetch(`${base}/page`, { policy: testPolicy, readBody: false });
  assert.equal(res.status, 200);
  assert.equal(res.text, null);
});

test('an unknown host is unreachable', async () => {
  const policy = {
    ...defaultPolicy,
    resolve: async () => {
      throw Object.assign(new Error('getaddrinfo ENOTFOUND'), { code: 'ENOTFOUND' });
    },
  };
  const err = await rejectsWith(safeFetch('https://no-such-host.example.com/', { policy }), 'unreachable');
  assert.match(err.message, /could not be found/);
});

/* ---------- Checks on fixture pages ---------- */

const fixture = (name) => readFile(`${root}scripts/fixtures/${name}.html`, 'utf8');
const byId = (checks) => Object.fromEntries(checks.map((c) => [c.id, c]));

function assertChecks(checks, expected) {
  const found = byId(checks);
  for (const [id, [status, evidence]] of Object.entries(expected)) {
    assert.ok(found[id], `missing check ${id}`);
    assert.equal(found[id].status, status, `${id} status (evidence: ${found[id].evidence})`);
    assert.equal(found[id].evidence, evidence, `${id} evidence`);
  }
  assert.equal(checks.length, Object.keys(expected).length);
}

const page = (head = '', body = '') => `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
const quick = (html, more = {}) => byId(runChecks({ html, finalUrl: 'https://x.example/', ...more }));

test('check table: 16 checks, weights add up to 100', () => {
  assert.equal(CHECKS.length, 16);
  assert.equal(CHECKS.reduce((sum, c) => sum + c.weight, 0), 100);
  const perGroup = {};
  CHECKS.forEach((c) => { perGroup[c.group] = (perGroup[c.group] || 0) + c.weight; });
  assert.deepEqual(perGroup, { search: 45, mobile: 10, trust: 25, contact: 10, discovery: 10 });
});

test('clean fixture passes every check with literal evidence', async () => {
  const checks = runChecks({
    html: await fixture('clean'),
    finalUrl: 'https://bakkerij-noor.example/',
    headers: { 'strict-transport-security': 'max-age=31536000' },
    extras: {
      http: { status: 200, finalUrl: 'https://bakkerij-noor.example/' },
      robots: {
        status: 200,
        contentType: 'text/plain',
        text: 'User-agent: *\nAllow: /\nSitemap: https://bakkerij-noor.example/sitemap.xml\n',
      },
      sitemap: { error: 'unreachable' },
    },
  });
  assertChecks(checks, {
    title: ['pass', 'Title "Bakkerij Noor & Zonen | Vers brood in Utrecht" is 45 characters'],
    meta_description: ['pass', 'Meta description is 111 characters'],
    h1: ['pass', 'One <h1>: "Vers brood, elke ochtend"'],
    image_alt: ['pass', 'All 3 images have alt text'],
    canonical: ['pass', 'Canonical: https://bakkerij-noor.example/'],
    html_lang: ['pass', '<html lang="nl">'],
    indexable: ['pass', 'No noindex in meta tags or headers'],
    viewport: ['pass', 'Viewport: "width=device-width, initial-scale=1"'],
    https: ['pass', 'The page loads over https'],
    http_redirect: ['pass', 'http:// redirects to https://'],
    hsts: ['pass', 'Strict-Transport-Security: max-age=31536000'],
    og_image: ['pass', 'og:image: https://bakkerij-noor.example/og.jpg'],
    favicon: ['pass', 'Icon link: /favicon.svg'],
    contact: ['pass', 'WhatsApp link: https://wa.me/31600000000'],
    robots: ['pass', '/robots.txt found'],
    sitemap: ['pass', 'robots.txt lists https://bakkerij-noor.example/sitemap.xml'],
  });
  for (const check of checks) {
    assert.ok(check.params && typeof check.params.case === 'string', `${check.id} params.case`);
    assert.ok(check.title && check.group && check.weight, `${check.id} fields`);
  }
});

test('broken fixture: each problem gets the right status and evidence', async () => {
  const checks = runChecks({
    html: await fixture('broken'),
    finalUrl: 'http://broken.example/',
    headers: {},
    extras: {
      http: { status: 200, finalUrl: 'http://broken.example/' },
      robots: { status: 404, contentType: 'text/html', text: '' },
      sitemap: { status: 404, contentType: 'text/html', text: '' },
      faviconIco: { status: 404, contentType: 'text/html' },
    },
  });
  assertChecks(checks, {
    title: ['improve', 'Title "Home page here" is 14 characters'],
    meta_description: ['improve', 'Meta description is 30 characters'],
    h1: ['improve', '2 <h1> headings found'],
    image_alt: ['fix', '4 of 11 images have no alt'],
    canonical: ['improve', 'No canonical link found'],
    html_lang: ['fix', 'No lang attribute on <html>'],
    indexable: ['fix', 'noindex found in a robots meta tag'],
    viewport: ['fix', 'Viewport "width=1024" has no width=device-width'],
    https: ['fix', 'The page loads over plain http'],
    http_redirect: ['fix', 'http:// answers with HTTP 200 and stays on http'],
    hsts: ['improve', 'No Strict-Transport-Security header'],
    og_image: ['improve', 'No og:image found'],
    favicon: ['fix', 'No icon link and no /favicon.ico'],
    contact: ['fix', 'No WhatsApp or tel: link found'],
    robots: ['fix', '/robots.txt answers with HTTP 404'],
    sitemap: ['fix', 'No Sitemap: line in robots.txt and no /sitemap.xml'],
  });
});

test('empty fixture: missing basics, side files decide the rest', async () => {
  const checks = runChecks({
    html: await fixture('empty'),
    finalUrl: 'https://empty.example/',
    extras: {
      http: { error: 'unreachable' },
      robots: { status: 200, contentType: 'text/html; charset=utf-8', text: '<html></html>' },
      sitemap: { status: 200, contentType: 'application/xml', text: '<?xml version="1.0"?>\n<urlset xmlns="x"></urlset>' },
      faviconIco: { status: 200, contentType: 'image/x-icon' },
    },
  });
  assertChecks(checks, {
    title: ['fix', 'No page title found'],
    meta_description: ['fix', 'No meta description found'],
    h1: ['fix', 'No <h1> heading found'],
    image_alt: ['pass', 'No images on the page'],
    canonical: ['improve', 'No canonical link found'],
    html_lang: ['fix', 'No lang attribute on <html>'],
    indexable: ['pass', 'No noindex in meta tags or headers'],
    viewport: ['fix', 'No viewport meta tag found'],
    https: ['pass', 'The page loads over https'],
    http_redirect: ['improve', 'The http:// version did not answer'],
    hsts: ['improve', 'No Strict-Transport-Security header'],
    og_image: ['improve', 'No og:image found'],
    favicon: ['pass', '/favicon.ico is reachable'],
    contact: ['fix', 'No WhatsApp or tel: link found'],
    robots: ['fix', '/robots.txt returns a web page, not a robots file'],
    sitemap: ['pass', '/sitemap.xml found'],
  });
});

test('title length thresholds', () => {
  const expected = { 9: 'fix', 10: 'improve', 24: 'improve', 25: 'pass', 60: 'pass', 61: 'improve', 80: 'improve', 81: 'fix' };
  for (const [length, status] of Object.entries(expected)) {
    const check = quick(page(`<title>${'t'.repeat(Number(length))}</title>`)).title;
    assert.equal(check.status, status, `length ${length}`);
    assert.equal(check.params.length, Number(length));
  }
});

test('meta description length thresholds', () => {
  const expected = {
    29: 'fix', 30: 'improve', 69: 'improve', 70: 'pass', 160: 'pass', 161: 'improve', 200: 'improve', 201: 'fix',
  };
  for (const [length, status] of Object.entries(expected)) {
    const check = quick(page(`<meta name="description" content="${'d'.repeat(Number(length))}">`)).meta_description;
    assert.equal(check.status, status, `length ${length}`);
  }
});

test('long and non-Latin titles: characters counted, quote shortened', () => {
  const long = quick(page(`<title>${'a'.repeat(100)}</title>`)).title;
  assert.equal(long.status, 'fix');
  assert.equal(long.evidence, `Title "${'a'.repeat(79)}…" is 100 characters`);
  const arabic = quick(page('<title>مخبز نور</title>')).title;
  assert.equal(arabic.params.length, 8);
  const spaced = quick(page('<title>  Two\n\n  words  </title>')).title;
  assert.equal(spaced.evidence, 'Title "Two words" is 9 characters');
});

test('an <svg><title> is not the page title', () => {
  assert.equal(quick(page('', '<svg><title>Logo</title></svg>')).title.status, 'fix');
});

test('image alt: exactly 70% with alt is improve, below is fix', () => {
  const imgs = (withAlt, without) => '<img alt="a">'.repeat(withAlt) + '<img>'.repeat(without);
  assert.equal(quick(page('', imgs(7, 3))).image_alt.status, 'improve');
  assert.equal(quick(page('', imgs(6, 4))).image_alt.status, 'fix');
  assert.equal(quick(page('', '<img alt="">')).image_alt.status, 'pass');
});

test('noindex via X-Robots-Tag and case variants', () => {
  assert.equal(quick(page(), { headers: { 'x-robots-tag': 'googlebot: noindex' } }).indexable.status, 'fix');
  assert.equal(quick(page(), { headers: { 'x-robots-tag': 'noarchive' } }).indexable.status, 'pass');
  assert.equal(quick(page('<meta name="ROBOTS" content="NOINDEX">')).indexable.status, 'fix');
  assert.equal(quick(page('<meta name="googlebot" content="none">')).indexable.status, 'fix');
  assert.equal(quick(page('<meta name="robots" content="index, follow">')).indexable.status, 'pass');
});

test('viewport, contact and favicon variants', () => {
  assert.equal(quick(page('<meta name="viewport" content="width = device-width">')).viewport.status, 'pass');
  const tel = quick(page('', '<a href="tel:+31201234567">Call</a>')).contact;
  assert.deepEqual([tel.status, tel.evidence], ['pass', 'Phone link: tel:+31201234567']);
  assert.equal(quick(page('', '<a href="https://api.whatsapp.com/send?phone=31">Chat</a>')).contact.status, 'pass');
  assert.equal(quick(page('', '<a href="https://example.com/wa.me/1">x</a>')).contact.status, 'fix');
  assert.equal(quick(page('<link rel="shortcut icon" href="/f.ico">')).favicon.status, 'pass');
  assert.equal(quick(page(), { extras: { faviconIco: { status: 200, contentType: 'text/html' } } }).favicon.status, 'fix');
});

test('sitemap.xml counts only when it is served as XML', () => {
  const sitemap = (contentType) => quick(page(), { extras: { sitemap: { status: 200, contentType } } }).sitemap.status;
  assert.equal(sitemap('application/xml'), 'pass');
  assert.equal(sitemap('text/xml; charset=utf-8'), 'pass');
  assert.equal(sitemap('text/html'), 'fix');
  assert.equal(quick(page(), { extras: { sitemap: { status: 404, contentType: 'application/xml' } } }).sitemap.status, 'fix');
});

test('a timed-out side request is unchecked, never missing', () => {
  const timeout = { error: 'timeout' };
  const unknown = { status: 'unchecked', params: { case: 'timeout' } };
  const result = (check) => {
    const { status, params, ...rest } = check;
    assert.ok(!('evidence' in rest), `${check.id} has no text of its own`);
    return { status, params };
  };
  const all = quick(page(), { extras: { http: timeout, robots: timeout, sitemap: timeout, faviconIco: timeout } });
  for (const id of ['http_redirect', 'robots', 'sitemap', 'favicon']) assert.deepEqual(result(all[id]), unknown, id);

  const found = { status: 200, contentType: 'text/plain', text: 'User-agent: *' };
  const listed = { ...found, text: 'Sitemap: https://x.example/s.xml' };
  const none = { status: 404, contentType: 'text/html' };
  const xml = { status: 200, contentType: 'application/xml' };
  const sitemap = (robots, file) => quick(page(), { extras: { robots, sitemap: file } }).sitemap;
  assert.deepEqual(result(sitemap(found, timeout)), unknown);
  assert.deepEqual(result(sitemap(timeout, none)), unknown);
  assert.equal(sitemap(listed, timeout).status, 'pass');
  assert.equal(sitemap(timeout, xml).status, 'pass');
  assert.equal(sitemap(found, none).status, 'fix');
});

test('HSTS only counts on an https page', () => {
  const headers = { 'strict-transport-security': 'max-age=1' };
  assert.equal(quick(page(), { headers }).hsts.status, 'pass');
  assert.equal(quick(page(), { headers, finalUrl: 'http://x.example/' }).hsts.status, 'improve');
});

/* ---------- Score ---------- */

const allWith = (status) => CHECKS.map((c) => ({ ...c, status }));

test('score: all pass is 100, all fix is 0, all improve is 50', () => {
  assert.deepEqual(scoreChecks(allWith('pass')), { score: 100, counts: { pass: 16, improve: 0, fix: 0, unchecked: 0 }, verdict: 'strong' });
  assert.deepEqual(scoreChecks(allWith('fix')), { score: 0, counts: { pass: 0, improve: 0, fix: 16, unchecked: 0 }, verdict: 'needs_work' });
  assert.equal(scoreChecks(allWith('improve')).score, 50);
});

test('score: improve is half weight, rounded to an integer', () => {
  const checks = allWith('pass').map((c) => (c.id === 'hsts' || c.id === 'favicon' ? { ...c, status: 'improve' } : c));
  // 100 - 1.5 - 1.5 = 97
  assert.equal(scoreChecks(checks).score, 97);
  const one = allWith('pass').map((c) => (c.id === 'hsts' ? { ...c, status: 'improve' } : c));
  // 98.5 rounds up
  assert.equal(scoreChecks(one).score, 99);
});

test('score: unchecked items count neither for nor against', () => {
  const set = (statuses, rest) => CHECKS.map((c) => ({ ...c, status: statuses[c.id] || rest }));
  const side = { http_redirect: 'unchecked', favicon: 'unchecked', robots: 'unchecked', sitemap: 'unchecked' };
  assert.deepEqual(scoreChecks(set(side, 'pass')), { score: 100, counts: { pass: 12, improve: 0, fix: 0, unchecked: 4 }, verdict: 'strong' });
  assert.equal(scoreChecks(set(side, 'fix')).score, 0);
  assert.equal(scoreChecks(set(side, 'improve')).score, 50);

  // Weights 5 + 5 drop out: 80 earned of 90 possible is 89, where counting them as fix gives 80.
  const two = { robots: 'unchecked', sitemap: 'unchecked', contact: 'fix' };
  assert.deepEqual(scoreChecks(set(two, 'pass')), { score: 89, counts: { pass: 13, improve: 0, fix: 1, unchecked: 2 }, verdict: 'strong' });
  assert.deepEqual(scoreChecks(set({ ...two, robots: 'fix', sitemap: 'fix' }, 'pass')).verdict, 'good_base');
});

test('verdict boundaries: 85+ strong, 60-84 good base, below 60 needs work', () => {
  assert.equal(verdictFor(100), 'strong');
  assert.equal(verdictFor(85), 'strong');
  assert.equal(verdictFor(84), 'good_base');
  assert.equal(verdictFor(60), 'good_base');
  assert.equal(verdictFor(59), 'needs_work');
  assert.equal(verdictFor(0), 'needs_work');
});

test('fixture scores', async () => {
  const clean = runChecks({
    html: await fixture('clean'),
    finalUrl: 'https://x.example/',
    headers: { 'strict-transport-security': 'max-age=1' },
    extras: {
      http: { status: 200, finalUrl: 'https://x.example/' },
      robots: { status: 200, contentType: 'text/plain', text: 'Sitemap: https://x.example/s.xml' },
    },
  });
  assert.equal(scoreChecks(clean).score, 100);
  const broken = runChecks({ html: await fixture('broken'), finalUrl: 'http://x.example/', extras: {} });
  // improve: title 5 + description 4 + h1 3 + canonical 2 + http_redirect 2.5 + hsts 1.5 + og 2 = 20
  assert.deepEqual(scoreChecks(broken), { score: 20, counts: { pass: 0, improve: 7, fix: 9, unchecked: 0 }, verdict: 'needs_work' });
});

/* ---------- Function ---------- */

const ENDPOINT = 'https://studio-mu.example/api/site-check';

function post(body, { ip = '198.51.100.7', headers = {} } = {}) {
  return new Request(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-nf-client-connection-ip': ip, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

// A site held in memory: path -> response fields. Unknown paths answer 404.
function fakeSite(pages) {
  const calls = [];
  const fetchUrl = async (input, options) => {
    const url = new URL(input);
    calls.push({ href: url.href, options });
    const found = pages[url.href] ?? pages[url.pathname];
    if (found instanceof Error) throw found;
    return {
      url: url.href, finalUrl: url.href, status: 404, headers: {}, contentType: 'text/html', text: null, ...found,
    };
  };
  return { fetchUrl, calls, paths: () => calls.map((c) => c.href) };
}

const htmlPage = (text) => ({ status: 200, contentType: 'text/html', text });
const silent = { log: () => {} };

async function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('content-type'), /^application\/json/);
  const body = await response.json();
  assert.deepEqual(Object.keys(body), ['error', 'message']);
  assert.equal(body.error, code);
  assert.ok(body.message);
  return body;
}

test('function: served at /api/site-check, POST only', async () => {
  assert.deepEqual(config, { path: '/api/site-check' });
  for (const method of ['GET', 'PUT', 'DELETE', 'OPTIONS']) {
    const res = await createHandler(silent)(new Request(ENDPOINT, { method }));
    assert.equal(res.headers.get('allow'), 'POST');
    await expectError(res, 405, 'method_not_allowed');
  }
});

test('function: bad bodies and addresses are 400 and fetch nothing', async () => {
  const site = fakeSite({});
  const handler = createHandler({ ...silent, fetchUrl: site.fetchUrl });
  for (const body of ['', '{', 'null', '[]', '"https://example.com"', { url: 'https://example.com', pad: 'x'.repeat(4096) }]) {
    await expectError(await handler(post(body)), 400, 'bad_request');
  }
  for (const body of [{}, { url: '' }, { url: 5 }, { url: 'ftp://example.com' }, { url: 'not a site' }]) {
    await expectError(await handler(post(body)), 400, 'invalid_url');
  }
  assert.equal(site.calls.length, 0);
});

test('function: the production handler refuses private addresses, whatever else is sent', async () => {
  for (const url of ['http://127.0.0.1', 'http://localhost', 'http://169.254.169.254/latest/meta-data/', 'http://[::1]']) {
    await expectError(await siteCheck(post({ url })), 400, 'blocked_address');
  }
  const sneaky = {
    url: 'http://127.0.0.1', policy: { isBlockedAddress: false }, allowPort: true, timeoutMs: 1, deps: { policy: {} },
  };
  await expectError(await siteCheck(post(sneaky, { headers: { 'x-policy': 'off' } })), 400, 'blocked_address');
  await expectError(await siteCheck(post({ url: `${base}/page` })), 400, 'invalid_url');
});

test('function: response shape, headers and log line', async () => {
  const logged = [];
  const site = fakeSite({
    'https://example.com/shop?ref=secret': {
      ...htmlPage(await fixture('clean')),
      finalUrl: 'https://www.example.com/shop?ref=secret',
      headers: { 'strict-transport-security': 'max-age=1' },
    },
    'http://www.example.com/': { status: 301, headers: { location: 'https://www.example.com/' } },
    '/robots.txt': { status: 200, contentType: 'text/plain', text: 'Sitemap: https://www.example.com/s.xml' },
  });
  const handler = createHandler({ fetchUrl: site.fetchUrl, log: (entry) => logged.push(entry) });
  const res = await handler(post({ url: 'example.com/shop?ref=secret' }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const body = await res.json();
  assert.deepEqual(Object.keys(body), ['url', 'finalUrl', 'score', 'verdict', 'counts', 'checks']);
  assert.equal(body.url, 'https://example.com/shop?ref=secret');
  assert.equal(body.finalUrl, 'https://www.example.com/shop?ref=secret');
  assert.deepEqual([body.score, body.verdict, body.counts], [100, 'strong', { pass: 16, improve: 0, fix: 0, unchecked: 0 }]);
  assert.deepEqual(Object.keys(body.checks[0]), ['id', 'group', 'weight', 'title', 'status', 'evidence', 'params']);
  assert.deepEqual(logged, [{ domain: 'www.example.com', score: 100 }]);
});

test('function: side fetches share the deadline and policy, favicon only when needed', async () => {
  const withIcon = fakeSite({ '/': htmlPage(page('<link rel="icon" href="/i.svg">')) });
  await createHandler({ ...silent, fetchUrl: withIcon.fetchUrl })(post({ url: 'https://example.com' }));
  assert.deepEqual(withIcon.paths(), [
    'https://example.com/', 'http://example.com/', 'https://example.com/robots.txt', 'https://example.com/sitemap.xml',
  ]);
  assert.equal(withIcon.calls[0].options.requireHtml, true);
  assert.equal(withIcon.calls[1].options.follow, false);
  assert.equal(withIcon.calls[2].options.maxBytes, 100 * 1024);
  assert.equal(new Set(withIcon.calls.map((c) => c.options.signal)).size, 1);
  assert.ok(withIcon.calls.every((c) => c.options.policy === defaultPolicy));

  const noIcon = fakeSite({ '/': htmlPage(page()) });
  await createHandler({ ...silent, fetchUrl: noIcon.fetchUrl })(post({ url: 'https://example.com' }));
  assert.ok(noIcon.paths().includes('https://example.com/favicon.ico'));
});

test('function: http redirect and robots edge cases are reported literally', async () => {
  const checksFor = async (pages) => {
    const site = fakeSite({ 'https://example.com/': htmlPage(page()), ...pages });
    const res = await createHandler({ ...silent, fetchUrl: site.fetchUrl })(post({ url: 'https://example.com' }));
    return byId((await res.json()).checks);
  };
  const redirect = async (location) => (await checksFor({
    'http://example.com/': { status: 301, headers: { location } },
  })).http_redirect;
  assert.equal((await redirect('https://example.com/')).status, 'pass');
  assert.equal((await redirect('/home')).evidence, 'http:// answers with HTTP 301 and stays on http');
  assert.equal((await redirect('http://[bad')).status, 'fix');

  const down = await checksFor({
    'http://example.com/': new CheckError('unreachable', 'x'),
    '/robots.txt': new CheckError('unreachable', 'x'),
  });
  assert.equal(down.http_redirect.status, 'improve');
  assert.equal(down.robots.evidence, '/robots.txt did not answer');

  const site = fakeSite({ '/': htmlPage(page()) });
  const fetchUrl = async (url, options) => {
    if (new URL(url).pathname !== '/robots.txt') return site.fetchUrl(url, options);
    if (options.readBody !== false) throw new CheckError('too_large', 'x');
    return { status: 200, headers: {}, contentType: 'text/plain', text: null };
  };
  const res = await createHandler({ ...silent, fetchUrl })(post({ url: 'https://example.com' }));
  assert.equal(byId((await res.json()).checks).robots.status, 'pass');
});

test('function: side requests that run out of time are unchecked and not scored', async () => {
  // The page answers at once; every side request really waits on a server slower than the deadline.
  const fetchUrl = async (url, options) => {
    if (options.requireHtml) {
      return { url: String(url), finalUrl: String(url), headers: {}, ...htmlPage(page()) };
    }
    return safeFetch(`${base}/slow`, { ...options, policy: testPolicy });
  };
  const res = await createHandler({ ...silent, fetchUrl, timeoutMs: 300 })(post({ url: 'https://example.com' }));
  assert.equal(res.status, 200);
  const body = await res.json();
  const checks = byId(body.checks);
  for (const id of ['http_redirect', 'robots', 'sitemap', 'favicon']) {
    assert.equal(checks[id].status, 'unchecked', id);
    assert.deepEqual(checks[id].params, { case: 'timeout' }, id);
    assert.doesNotMatch(JSON.stringify(checks[id]), /missing|not found|did not|\bno\b/i, id);
  }
  // image_alt 7 + indexable 6 + https 10, half of canonical 4, hsts 3 and og_image 4: 28.5 of 82
  assert.deepEqual([body.score, body.verdict, body.counts], [35, 'needs_work', { pass: 3, improve: 3, fix: 6, unchecked: 4 }]);
});

test('function: fetch errors map to their status codes', async () => {
  const expected = { blocked_address: 400, unreachable: 502, too_large: 502, not_html: 502, timeout: 504 };
  for (const [code, status] of Object.entries(expected)) {
    const { fetchUrl } = fakeSite({ '/': new CheckError(code, 'Reason.') });
    const body = await expectError(await createHandler({ ...silent, fetchUrl })(post({ url: 'example.com' })), status, code);
    assert.equal(body.message, 'Reason.');
  }
  const missing = fakeSite({});
  const body = await expectError(
    await createHandler({ ...silent, fetchUrl: missing.fetchUrl })(post({ url: 'example.com' })), 502, 'unreachable');
  assert.match(body.message, /HTTP 404/);
  assert.equal(missing.calls.length, 1);
});

test('function: no markup from the page reaches the response', async () => {
  const { fetchUrl } = fakeSite({
    '/': htmlPage(page('<title>&lt;script&gt;alert(1)&lt;/script&gt; shop</title>', '<h1>&lt;img src=x onerror=alert(1)&gt;</h1>')),
  });
  const raw = await (await createHandler({ ...silent, fetchUrl })(post({ url: 'example.com' }))).text();
  assert.ok(!raw.includes('<'), raw);
  assert.equal(byId(JSON.parse(raw).checks).title.params.text, '<script>alert(1)</script> shop');
});

test('function: hostile markup is cut off instead of hanging the function', async () => {
  for (const [piece, count] of [['<b>', 500000], ['<!--', 390000]]) {
    const { fetchUrl } = fakeSite({ '/': htmlPage(piece.repeat(count)) });
    const started = Date.now();
    const res = await createHandler({ ...silent, fetchUrl })(post({ url: 'example.com' }));
    await expectError(res, 504, 'timeout');
    assert.ok(Date.now() - started < 4000, `${piece} took ${Date.now() - started} ms`);
  }
});

test('function: 10 checks an hour per address, then 429 until the window moves on', async () => {
  let time = 1_000_000;
  const { fetchUrl } = fakeSite({ '/': htmlPage(page()) });
  const handler = createHandler({ ...silent, fetchUrl, now: () => time });
  const check = (ip) => handler(post({ url: 'example.com' }, { ip }));

  await expectError(await handler(post({ url: 'http://10.0.0.5' })), 400, 'blocked_address');
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await check('198.51.100.7')).status, 200, `check ${i + 1}`);
    time += 60_000;
  }
  const limited = await check('198.51.100.7');
  assert.equal(limited.headers.get('retry-after'), String(50 * 60));
  await expectError(limited, 429, 'rate_limited');
  assert.equal((await check('198.51.100.8')).status, 200, 'other visitors are not affected');

  time += 50 * 60_000 - 1;
  assert.equal((await check('198.51.100.7')).status, 429);
  time += 1;
  assert.equal((await check('198.51.100.7')).status, 200, 'the oldest check has expired');
  assert.equal((await check('198.51.100.7')).status, 429, 'the window slides, it does not reset all at once');
  time += 60 * 60_000;
  assert.equal((await check('198.51.100.7')).status, 200);
});

test('function: end to end against the test server', async () => {
  const handler = createHandler({ ...silent, policy: testPolicy });
  const ok = await handler(post({ url: `${base}/to-page` }));
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.finalUrl, `${base}/page`);
  assert.equal(byId(body.checks).h1.evidence, 'One <h1>: "Hi"');
  assert.equal(byId(body.checks).robots.evidence, '/robots.txt answers with HTTP 404');

  await expectError(await handler(post({ url: `${base}/to-metadata` })), 400, 'blocked_address');
  await expectError(await handler(post({ url: `${base}/json` })), 502, 'not_html');
  const impatient = createHandler({ ...silent, policy: testPolicy, timeoutMs: 300 });
  await expectError(await impatient(post({ url: `${base}/slow` })), 504, 'timeout');
});

await run();
server.close();
