import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';

export const USER_AGENT = 'StudioMuSiteCheck/1.0';
export const MAX_URL_LENGTH = 2048;
export const MAX_BODY_BYTES = 1.5 * 1024 * 1024;
export const MAX_REDIRECTS = 3;
export const TOTAL_TIMEOUT_MS = 8000;

export class CheckError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CheckError';
    this.code = code;
  }
}

const blockedV4 = new net.BlockList();
[
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
].forEach(([address, prefix]) => blockedV4.addSubnet(address, prefix, 'ipv4'));

// Only global unicast (2000::/3) is reachable; everything outside it is
// loopback, ULA, link-local, multicast or an IPv4 embedding such as ::ffff:0:0/96.
const globalV6 = new net.BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');

// These sit inside 2000::/3 but are documentation ranges or tunnel to an
// embedded IPv4 address that could be private.
const blockedV6 = new net.BlockList();
[
  ['2001::', 32],
  ['2001:db8::', 32],
  ['2002::', 16],
].forEach(([address, prefix]) => blockedV6.addSubnet(address, prefix, 'ipv6'));

export function isBlockedAddress(address) {
  try {
    const family = net.isIP(address);
    if (family === 4) return blockedV4.check(address, 'ipv4');
    if (family === 6) return !globalV6.check(address, 'ipv6') || blockedV6.check(address, 'ipv6');
  } catch {
    return true;
  }
  return true;
}

export const defaultPolicy = Object.freeze({
  isBlockedAddress,
  allowPort: (url) => url.port === '',
  resolve: (hostname, options) => dns.promises.lookup(hostname, options),
});

const invalid = (message) => new CheckError('invalid_url', message);
const blocked = () => new CheckError('blocked_address', 'This address points to a private or reserved network.');

function bareHost(url) {
  return url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
}

export function normalizeUrl(input, policy = defaultPolicy) {
  if (typeof input !== 'string') throw invalid('Enter a web address.');
  let raw = input.trim();
  if (!raw) throw invalid('Enter a web address.');
  if (raw.length > MAX_URL_LENGTH) throw invalid('This address is too long.');

  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    // "mailto:x" or "javascript:x" have a scheme but no "//"; "example.com:8080" does not.
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[^:/]+:\d/.test(raw)) {
      throw invalid('Only http and https addresses can be checked.');
    }
    raw = `https://${raw}`;
  }

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw invalid('This does not look like a web address.');
  }
  return validateUrl(url, policy);
}

export function validateUrl(url, policy = defaultPolicy) {
  if (url.href.length > MAX_URL_LENGTH) throw invalid('This address is too long.');
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw invalid('Only http and https addresses can be checked.');
  }
  if (url.username || url.password) throw invalid('Addresses with a username or password are not checked.');
  if (!policy.allowPort(url)) throw invalid('Only the standard web ports (80 and 443) are checked.');

  const host = bareHost(url);
  if (!host) throw invalid('This does not look like a web address.');
  if (host === 'localhost' || host.endsWith('.localhost')) throw blocked();
  if (net.isIP(host)) {
    if (policy.isBlockedAddress(host)) throw blocked();
  } else if (!host.includes('.')) {
    throw invalid('This does not look like a public web address.');
  }

  url.hash = '';
  return url;
}

// Runs inside the socket connect, so the address that gets checked is the
// address that gets used: a DNS answer that changes between calls cannot slip past.
function guardedLookup(policy) {
  return (hostname, options, callback) => {
    const opts = typeof options === 'function' ? {} : options || {};
    const done = typeof options === 'function' ? options : callback;
    Promise.resolve(policy.resolve(hostname, { all: true }))
      .then((addresses) => {
        if (!addresses || !addresses.length) throw new CheckError('unreachable', 'This site could not be found.');
        if (addresses.some((entry) => policy.isBlockedAddress(entry.address))) throw blocked();
        if (opts.all) done(null, addresses);
        else done(null, addresses[0].address, addresses[0].family);
      })
      .catch((err) => done(err));
  };
}

function decoderFor(encoding) {
  switch (encoding) {
    case '':
    case 'identity':
      return null;
    case 'gzip':
    case 'x-gzip':
      return zlib.createGunzip();
    case 'deflate':
      return zlib.createInflate();
    case 'br':
      return zlib.createBrotliDecompress();
    default:
      throw new CheckError('unreachable', 'The site sent its page in an unsupported encoding.');
  }
}

function tooLarge() {
  return new CheckError('too_large', 'This page is larger than 1.5 MB, so it was not checked.');
}

function readBody(res, limit) {
  return new Promise((resolve, reject) => {
    const declared = Number(res.headers['content-length']);
    if (Number.isFinite(declared) && declared > limit) {
      reject(tooLarge());
      return;
    }

    let decoder;
    try {
      decoder = decoderFor(String(res.headers['content-encoding'] || '').trim().toLowerCase());
    } catch (err) {
      reject(err);
      return;
    }

    const chunks = [];
    let wireBytes = 0;
    let bodyBytes = 0;
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      res.destroy();
      if (decoder) decoder.destroy();
      reject(err);
    };

    res.on('data', (chunk) => {
      wireBytes += chunk.length;
      if (wireBytes > limit) fail(tooLarge());
    });
    res.on('error', fail);
    res.on('close', () => {
      if (!res.complete) fail(new CheckError('unreachable', 'The site closed the connection early.'));
    });

    const body = decoder ? res.pipe(decoder) : res;
    body.on('data', (chunk) => {
      bodyBytes += chunk.length;
      // Counting after decompression stops a small gzip that expands to gigabytes.
      if (bodyBytes > limit) fail(tooLarge());
      else chunks.push(chunk);
    });
    body.on('error', (err) => fail(err instanceof CheckError ? err
      : new CheckError('unreachable', 'The site sent a damaged response.')));
    body.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    });
  });
}

function charsetOf(contentType, bytes) {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType || '');
  if (fromHeader) return fromHeader[1];
  const head = bytes.subarray(0, 2048).toString('latin1');
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head);
  return fromMeta ? fromMeta[1] : 'utf-8';
}

export function decodeText(bytes, contentType) {
  try {
    return new TextDecoder(charsetOf(contentType, bytes)).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

export function isHtmlType(contentType) {
  const type = String(contentType || '').split(';')[0].trim().toLowerCase();
  return type === 'text/html' || type === 'application/xhtml+xml';
}

function friendlyNetworkError(err) {
  if (err instanceof CheckError) return err;
  const code = err && err.code;
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN' || code === 'ENODATA') {
    return new CheckError('unreachable', 'This site could not be found.');
  }
  if (typeof code === 'string' && (code.includes('CERT') || code.startsWith('ERR_TLS') || code.startsWith('ERR_SSL'))) {
    return new CheckError('unreachable', 'The secure connection to this site failed.');
  }
  return new CheckError('unreachable', 'This site did not respond.');
}

function requestOnce(url, { policy, signal, maxBytes, body }) {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.request(url, {
      method: 'GET',
      agent: false,
      lookup: guardedLookup(policy),
      signal,
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
        'accept-encoding': 'gzip, deflate, br',
      },
    });

    req.on('error', (err) => reject(signal.aborted
      ? new CheckError('timeout', 'The site took longer than 8 seconds to answer.')
      : friendlyNetworkError(err)));

    req.on('response', (res) => {
      const result = { status: res.statusCode, headers: res.headers, bytes: null };
      const isRedirect = res.statusCode >= 300 && res.statusCode < 400 && res.headers.location;
      let wanted;
      try {
        wanted = !isRedirect && body(res);
      } catch (err) {
        res.destroy();
        reject(err);
        return;
      }
      if (!wanted) {
        res.destroy();
        resolve(result);
        return;
      }
      readBody(res, maxBytes).then((bytes) => {
        result.bytes = bytes;
        resolve(result);
      }, (err) => reject(signal.aborted
        ? new CheckError('timeout', 'The site took longer than 8 seconds to answer.')
        : err));
    });

    req.end();
  });
}

/**
 * Options:
 *   signal        shared deadline for every request of one check
 *   follow        false returns a redirect response instead of following it
 *   requireHtml   reject anything that is not text/html before reading the body
 *   readBody      false skips the body (status and headers only)
 *   policy        address rules; only tests replace it
 */
export async function safeFetch(input, {
  signal,
  timeoutMs = TOTAL_TIMEOUT_MS,
  follow = true,
  maxRedirects = MAX_REDIRECTS,
  maxBytes = MAX_BODY_BYTES,
  requireHtml = false,
  readBody: wantBody = true,
  policy = defaultPolicy,
} = {}) {
  const ownTimer = signal ? null : AbortSignal.timeout(timeoutMs);
  const deadline = signal || ownTimer;
  const requested = input instanceof URL ? validateUrl(new URL(input.href), policy) : normalizeUrl(input, policy);

  let current = requested;
  for (let hop = 0; ; hop += 1) {
    if (deadline.aborted) throw new CheckError('timeout', 'The site took longer than 8 seconds to answer.');

    const response = await requestOnce(current, {
      policy,
      signal: deadline,
      maxBytes,
      body: (res) => {
        if (!wantBody) return false;
        if (requireHtml && res.statusCode >= 400) return false;
        if (requireHtml && !isHtmlType(res.headers['content-type'])) {
          throw new CheckError('not_html', 'This address does not return a web page (HTML).');
        }
        return true;
      },
    }).catch((err) => {
      throw err instanceof CheckError ? err : friendlyNetworkError(err);
    });

    const location = response.headers.location;
    if (response.status >= 300 && response.status < 400 && location && follow) {
      if (hop >= maxRedirects) throw new CheckError('unreachable', 'The site redirects too many times.');
      let next;
      try {
        next = new URL(location, current);
      } catch {
        throw new CheckError('unreachable', 'The site redirects to an invalid address.');
      }
      current = validateUrl(next, policy);
      continue;
    }

    const contentType = response.headers['content-type'] || '';
    return {
      url: requested.href,
      finalUrl: current.href,
      status: response.status,
      headers: response.headers,
      contentType,
      text: response.bytes ? decodeText(response.bytes, contentType) : null,
    };
  }
}
