import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import {
  CheckError, defaultPolicy, isBlockedAddress, normalizeUrl, safeFetch,
} from '../netlify/functions/lib/fetch-safe.js';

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

await run();
server.close();
