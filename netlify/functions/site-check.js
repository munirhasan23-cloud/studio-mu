import vm from 'node:vm';
import {
  CheckError, TOTAL_TIMEOUT_MS, defaultPolicy, normalizeUrl, safeFetch,
} from './lib/fetch-safe.js';
import { hasIconLink, parseHtml, runChecks } from './lib/checks.js';
import { scoreChecks } from './lib/score.js';

const MAX_REQUEST_BYTES = 4 * 1024;
const MAX_ROBOTS_BYTES = 100 * 1024;
const PARSE_BUDGET_MS = 1500;
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_TRACKED_CLIENTS = 5000;

const ERROR_STATUS = {
  invalid_url: 400,
  blocked_address: 400,
  bad_request: 400,
  method_not_allowed: 405,
  rate_limited: 429,
  unreachable: 502,
  too_large: 502,
  not_html: 502,
  timeout: 504,
};

function json(status, data, headers = {}) {
  // Quoted page text may contain "<"; escaping it keeps the response free of
  // markup even if something treats the body as HTML. JSON.parse restores it.
  return new Response(JSON.stringify(data).replace(/</g, '\\u003c'), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

function errorResponse(code, message, headers) {
  return json(ERROR_STATUS[code], { error: code, message }, headers);
}

// Lives in the memory of one function instance: it resets on a cold start and is
// not shared between instances. It slows down casual abuse, it is not a hard quota.
function createRateLimiter(now) {
  const hits = new Map();
  return (client) => {
    const time = now();
    const recent = (hits.get(client) || []).filter((hit) => time - hit < RATE_WINDOW_MS);
    if (recent.length >= RATE_LIMIT) return Math.ceil((recent[0] + RATE_WINDOW_MS - time) / 1000);

    // Re-inserting keeps the map ordered by last check, so stale clients are always at the front.
    hits.delete(client);
    for (const [key, times] of hits) {
      if (hits.size < MAX_TRACKED_CLIENTS && time - times[times.length - 1] < RATE_WINDOW_MS) break;
      hits.delete(key);
    }
    hits.set(client, [...recent, time]);
    return 0;
  };
}

async function readUrlField(request) {
  const badRequest = () => new CheckError('bad_request', 'Send a small JSON body with a "url" field.');
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_REQUEST_BYTES) throw badRequest();
  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw badRequest();
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest();
  return body.url;
}

async function fetchExtras(finalUrl, { needsFavicon, get }) {
  const side = (url, options) => get(url, options).catch((err) => ({ error: err.code || 'unreachable' }));
  const atRoot = (path) => new URL(path, finalUrl);

  const plainHttp = atRoot('/');
  plainHttp.protocol = 'http:';

  const [http, robots, sitemap, faviconIco] = await Promise.all([
    side(plainHttp, { follow: false, readBody: false }).then((res) => {
      const location = res.status >= 300 && res.status < 400 && res.headers.location;
      if (!location || !URL.canParse(location, plainHttp)) return res;
      return { ...res, finalUrl: new URL(location, plainHttp).href };
    }),
    side(atRoot('/robots.txt'), { maxBytes: MAX_ROBOTS_BYTES }).then((res) => (
      // The file exists, it is only too long to read: report it as found, not as unanswered.
      res.error === 'too_large' ? side(atRoot('/robots.txt'), { readBody: false }) : res
    )),
    side(atRoot('/sitemap.xml'), { readBody: false }),
    needsFavicon ? side(atRoot('/favicon.ico'), { readBody: false }) : undefined,
  ]);
  return { http, robots, sitemap, faviconIco };
}

// A page built from thousands of unclosed tags fits the size cap but can keep the
// parser busy for minutes. The network deadline cannot interrupt synchronous code;
// a vm timeout can. It is used as a stopwatch here, not as a sandbox.
function createParseBudget(budgetMs) {
  let left = budgetMs;
  return (work) => {
    const started = performance.now();
    try {
      return vm.runInNewContext('work()', { work }, { timeout: Math.max(1, Math.ceil(left)) });
    } catch (err) {
      if (err.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        throw new CheckError('timeout', 'This page took too long to check.');
      }
      // Nesting deeper than the call stack.
      if (err instanceof RangeError) throw new CheckError('not_html', 'This page could not be read as HTML.');
      throw err;
    } finally {
      left -= performance.now() - started;
    }
  };
}

async function checkSite(target, get) {
  const page = await get(target, { requireHtml: true });
  if (page.status < 200 || page.status >= 300) {
    throw new CheckError('unreachable', `The site answered with HTTP ${page.status} instead of a page.`);
  }

  const withinBudget = createParseBudget(PARSE_BUDGET_MS);
  const { root, needsFavicon } = withinBudget(() => {
    const parsed = parseHtml(page.text);
    return { root: parsed, needsFavicon: !hasIconLink(parsed) };
  });
  const extras = await fetchExtras(page.finalUrl, { needsFavicon, get });
  const checks = withinBudget(() => runChecks({ root, headers: page.headers, finalUrl: page.finalUrl, extras }));
  const { score, counts, verdict } = scoreChecks(checks);
  return { url: page.url, finalUrl: page.finalUrl, score, verdict, counts, checks };
}

/**
 * deps exist for tests only. The default export below uses the real fetcher and
 * address policy, and nothing in a request or the environment can change them.
 */
export function createHandler({
  fetchUrl = safeFetch,
  policy = defaultPolicy,
  timeoutMs = TOTAL_TIMEOUT_MS,
  now = Date.now,
  log = (entry) => console.info(JSON.stringify(entry)),
} = {}) {
  const secondsToWait = createRateLimiter(now);

  return async function siteCheck(request) {
    if (request.method !== 'POST') {
      return errorResponse('method_not_allowed', 'Use POST.', { Allow: 'POST' });
    }
    try {
      const target = normalizeUrl(await readUrlField(request), policy);

      // Set by Netlify itself, so a visitor cannot choose it.
      const wait = secondsToWait(request.headers.get('x-nf-client-connection-ip') || 'unknown');
      if (wait) {
        return errorResponse('rate_limited', 'Too many checks from this connection. Try again later.', {
          'Retry-After': String(wait),
        });
      }

      const signal = AbortSignal.timeout(timeoutMs);
      const report = await checkSite(target, (url, options) => fetchUrl(url, { ...options, signal, policy }));
      log({ domain: new URL(report.finalUrl).hostname, score: report.score });
      return json(200, report);
    } catch (err) {
      if (err instanceof CheckError) return errorResponse(err.code, err.message);
      throw err;
    }
  };
}

export default createHandler();

export const config = { path: '/api/site-check' };
