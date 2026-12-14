import { parse } from 'node-html-parser';
import { isHtmlType } from './fetch-safe.js';

export const CHECKS = [
  { id: 'title', group: 'search', weight: 10, title: 'Page title' },
  { id: 'meta_description', group: 'search', weight: 8, title: 'Meta description' },
  { id: 'h1', group: 'search', weight: 6, title: 'Main heading' },
  { id: 'image_alt', group: 'search', weight: 7, title: 'Image descriptions' },
  { id: 'canonical', group: 'search', weight: 4, title: 'Canonical link' },
  { id: 'html_lang', group: 'search', weight: 4, title: 'Page language' },
  { id: 'indexable', group: 'search', weight: 6, title: 'Visible to search engines' },
  { id: 'viewport', group: 'mobile', weight: 10, title: 'Phone layout set' },
  { id: 'https', group: 'trust', weight: 10, title: 'Secure connection' },
  { id: 'http_redirect', group: 'trust', weight: 5, title: 'http redirects to https' },
  { id: 'hsts', group: 'trust', weight: 3, title: 'HSTS header' },
  { id: 'og_image', group: 'trust', weight: 4, title: 'Share preview image' },
  { id: 'favicon', group: 'trust', weight: 3, title: 'Site icon' },
  { id: 'contact', group: 'contact', weight: 10, title: 'Easy to contact' },
  { id: 'robots', group: 'discovery', weight: 5, title: 'robots.txt' },
  { id: 'sitemap', group: 'discovery', weight: 5, title: 'Sitemap' },
];

const QUOTE_MAX = 80;

function clean(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function charCount(text) {
  return [...text].length;
}

// Page text ends up in the report, so it is cut short; the browser prints it as text, never as HTML.
function quote(text) {
  const chars = [...clean(text)];
  return chars.length > QUOTE_MAX ? `${chars.slice(0, QUOTE_MAX - 1).join('')}…` : chars.join('');
}

function relTokens(el) {
  return clean(el.getAttribute('rel')).toLowerCase().split(' ');
}

function metaContent(root, attr, value) {
  const el = root.querySelectorAll('meta').find((m) => clean(m.getAttribute(attr)).toLowerCase() === value);
  return el ? clean(el.getAttribute('content')) : null;
}

function inSvg(el) {
  for (let node = el.parentNode; node; node = node.parentNode) {
    if (node.rawTagName && node.rawTagName.toLowerCase() === 'svg') return true;
  }
  return false;
}

function ok(fetched) {
  return fetched && !fetched.error && fetched.status >= 200 && fetched.status < 300;
}

function timedOut(fetched) {
  return Boolean(fetched) && fetched.error === 'timeout';
}

// No answer in time says nothing about the site, so it is neither reported as missing
// nor scored. There is no evidence to quote either; the browser words this case itself.
function notInTime() {
  return { status: 'unchecked', params: { case: 'timeout' } };
}

function checkTitle(root) {
  const el = root.querySelectorAll('title').find((t) => !inSvg(t));
  const text = el ? clean(el.text) : '';
  if (!text) return { status: 'fix', evidence: 'No page title found', params: { case: 'missing' } };
  const length = charCount(text);
  let status = 'fix';
  if (length >= 25 && length <= 60) status = 'pass';
  else if ((length >= 10 && length <= 24) || (length >= 61 && length <= 80)) status = 'improve';
  return {
    status,
    evidence: `Title "${quote(text)}" is ${length} characters`,
    params: { case: 'length', text: quote(text), length },
  };
}

function checkDescription(root) {
  const content = metaContent(root, 'name', 'description');
  if (!content) return { status: 'fix', evidence: 'No meta description found', params: { case: 'missing' } };
  const length = charCount(content);
  let status = 'fix';
  if (length >= 70 && length <= 160) status = 'pass';
  else if ((length >= 30 && length <= 69) || (length >= 161 && length <= 200)) status = 'improve';
  return { status, evidence: `Meta description is ${length} characters`, params: { case: 'length', length } };
}

function checkH1(root) {
  const headings = root.querySelectorAll('h1');
  if (headings.length === 0) return { status: 'fix', evidence: 'No <h1> heading found', params: { case: 'none' } };
  if (headings.length > 1) {
    return {
      status: 'improve',
      evidence: `${headings.length} <h1> headings found`,
      params: { case: 'many', count: headings.length },
    };
  }
  const text = quote(headings[0].text);
  return { status: 'pass', evidence: `One <h1>: "${text}"`, params: { case: 'one', text } };
}

function checkImageAlt(root) {
  const images = root.querySelectorAll('img');
  const total = images.length;
  if (total === 0) return { status: 'pass', evidence: 'No images on the page', params: { case: 'none' } };
  const missing = images.filter((img) => !img.hasAttribute('alt')).length;
  if (missing === 0) {
    return { status: 'pass', evidence: `All ${total} images have alt text`, params: { case: 'all', total } };
  }
  const status = (total - missing) / total >= 0.7 ? 'improve' : 'fix';
  return {
    status,
    evidence: `${missing} of ${total} images have no alt`,
    params: { case: 'missing', missing, total },
  };
}

function checkCanonical(root) {
  const link = root.querySelectorAll('link').find((l) => relTokens(l).includes('canonical') && clean(l.getAttribute('href')));
  if (!link) return { status: 'improve', evidence: 'No canonical link found', params: { case: 'missing' } };
  const href = quote(link.getAttribute('href'));
  return { status: 'pass', evidence: `Canonical: ${href}`, params: { case: 'found', href } };
}

function checkLang(root) {
  const html = root.querySelector('html');
  const lang = html ? clean(html.getAttribute('lang')) : '';
  if (!lang) return { status: 'fix', evidence: 'No lang attribute on <html>', params: { case: 'missing' } };
  return { status: 'pass', evidence: `<html lang="${quote(lang)}">`, params: { case: 'found', lang: quote(lang) } };
}

function hasNoindex(value) {
  return /(^|[\s,:])(noindex|none)(\s|,|$)/i.test(value || '');
}

function checkIndexable(root, headers) {
  const metaBlocked = root.querySelectorAll('meta').some((m) => {
    const name = clean(m.getAttribute('name')).toLowerCase();
    return (name === 'robots' || name === 'googlebot') && hasNoindex(m.getAttribute('content'));
  });
  if (metaBlocked) {
    return { status: 'fix', evidence: 'noindex found in a robots meta tag', params: { case: 'meta' } };
  }
  const header = [].concat(headers['x-robots-tag'] || []).join(', ');
  if (hasNoindex(header)) {
    return { status: 'fix', evidence: `X-Robots-Tag header says "${quote(header)}"`, params: { case: 'header', value: quote(header) } };
  }
  return { status: 'pass', evidence: 'No noindex in meta tags or headers', params: { case: 'ok' } };
}

function checkViewport(root) {
  const content = metaContent(root, 'name', 'viewport');
  if (content === null) return { status: 'fix', evidence: 'No viewport meta tag found', params: { case: 'missing' } };
  const value = quote(content);
  if (/width\s*=\s*device-width/i.test(content)) {
    return { status: 'pass', evidence: `Viewport: "${value}"`, params: { case: 'ok', value } };
  }
  return {
    status: 'fix',
    evidence: `Viewport "${value}" has no width=device-width`,
    params: { case: 'no_device_width', value },
  };
}

function checkHttps(finalUrl) {
  if (finalUrl.protocol === 'https:') {
    return { status: 'pass', evidence: 'The page loads over https', params: { case: 'https' } };
  }
  return { status: 'fix', evidence: 'The page loads over plain http', params: { case: 'http' } };
}

function checkHttpRedirect(http) {
  if (timedOut(http)) return notInTime();
  if (!http || http.error) {
    return { status: 'improve', evidence: 'The http:// version did not answer', params: { case: 'no_answer' } };
  }
  if (http.finalUrl && http.finalUrl.startsWith('https:')) {
    return { status: 'pass', evidence: 'http:// redirects to https://', params: { case: 'redirects' } };
  }
  return {
    status: 'fix',
    evidence: `http:// answers with HTTP ${http.status} and stays on http`,
    params: { case: 'stays', code: http.status },
  };
}

function checkHsts(finalUrl, headers) {
  const value = clean([].concat(headers['strict-transport-security'] || []).join(', '));
  if (finalUrl.protocol === 'https:' && value) {
    return { status: 'pass', evidence: `Strict-Transport-Security: ${quote(value)}`, params: { case: 'found', value: quote(value) } };
  }
  return { status: 'improve', evidence: 'No Strict-Transport-Security header', params: { case: 'missing' } };
}

function checkOgImage(root) {
  const content = metaContent(root, 'property', 'og:image') || metaContent(root, 'name', 'og:image');
  if (!content) return { status: 'improve', evidence: 'No og:image found', params: { case: 'missing' } };
  return { status: 'pass', evidence: `og:image: ${quote(content)}`, params: { case: 'found', url: quote(content) } };
}

function iconLink(root) {
  return root.querySelectorAll('link').find((l) => relTokens(l).includes('icon') && clean(l.getAttribute('href')));
}

export function hasIconLink(root) {
  return Boolean(iconLink(root));
}

function checkFavicon(root, faviconIco) {
  const link = iconLink(root);
  if (link) {
    const href = quote(link.getAttribute('href'));
    return { status: 'pass', evidence: `Icon link: ${href}`, params: { case: 'link', href } };
  }
  if (ok(faviconIco) && !isHtmlType(faviconIco.contentType)) {
    return { status: 'pass', evidence: '/favicon.ico is reachable', params: { case: 'ico' } };
  }
  if (timedOut(faviconIco)) return notInTime();
  return { status: 'fix', evidence: 'No icon link and no /favicon.ico', params: { case: 'missing' } };
}

function checkContact(root) {
  const hrefs = root.querySelectorAll('a').map((a) => clean(a.getAttribute('href')));
  const whatsapp = hrefs.find((h) => /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(h));
  if (whatsapp) {
    return { status: 'pass', evidence: `WhatsApp link: ${quote(whatsapp)}`, params: { case: 'whatsapp', href: quote(whatsapp) } };
  }
  const tel = hrefs.find((h) => /^tel:/i.test(h));
  if (tel) return { status: 'pass', evidence: `Phone link: ${quote(tel)}`, params: { case: 'tel', href: quote(tel) } };
  return { status: 'fix', evidence: 'No WhatsApp or tel: link found', params: { case: 'missing' } };
}

// A robots.txt that comes back as a web page is usually a soft 404.
function robotsFile(robots) {
  return ok(robots) && !isHtmlType(robots.contentType) ? robots : null;
}

function checkRobots(robots) {
  if (timedOut(robots)) return notInTime();
  if (robotsFile(robots)) return { status: 'pass', evidence: '/robots.txt found', params: { case: 'found' } };
  if (ok(robots)) {
    return { status: 'fix', evidence: '/robots.txt returns a web page, not a robots file', params: { case: 'html' } };
  }
  if (robots && !robots.error) {
    return { status: 'fix', evidence: `/robots.txt answers with HTTP ${robots.status}`, params: { case: 'status', code: robots.status } };
  }
  return { status: 'fix', evidence: '/robots.txt did not answer', params: { case: 'no_answer' } };
}

function checkSitemap(robots, sitemap) {
  const file = robotsFile(robots);
  const line = file && /^\s*sitemap:\s*(\S+)/im.exec(file.text || '');
  if (line) {
    const url = quote(line[1]);
    return { status: 'pass', evidence: `robots.txt lists ${url}`, params: { case: 'robots', url } };
  }
  // Real sitemaps can run to megabytes, so the type is checked instead of the body;
  // it still rules out the HTML soft 404 many sites return for unknown paths.
  if (ok(sitemap) && /\bxml\b/i.test(sitemap.contentType || '')) {
    return { status: 'pass', evidence: '/sitemap.xml found', params: { case: 'default' } };
  }
  // The sitemap can be named in either file, so one unanswered request leaves it open.
  if (timedOut(robots) || timedOut(sitemap)) return notInTime();
  return { status: 'fix', evidence: 'No Sitemap: line in robots.txt and no /sitemap.xml', params: { case: 'missing' } };
}

export function parseHtml(html) {
  return parse(html || '', { comment: false });
}

/**
 * html, headers and finalUrl describe the checked page. extras holds the
 * side fetches; each is { status, contentType, text, finalUrl } or { error }.
 */
export function runChecks({ html, headers = {}, finalUrl, extras = {}, root = parseHtml(html) }) {
  const url = new URL(finalUrl);
  const results = {
    title: checkTitle(root),
    meta_description: checkDescription(root),
    h1: checkH1(root),
    image_alt: checkImageAlt(root),
    canonical: checkCanonical(root),
    html_lang: checkLang(root),
    indexable: checkIndexable(root, headers),
    viewport: checkViewport(root),
    https: checkHttps(url),
    http_redirect: checkHttpRedirect(extras.http),
    hsts: checkHsts(url, headers),
    og_image: checkOgImage(root),
    favicon: checkFavicon(root, extras.faviconIco),
    contact: checkContact(root),
    robots: checkRobots(extras.robots),
    sitemap: checkSitemap(extras.robots, extras.sitemap),
  };
  return CHECKS.map(({ id, group, weight, title }) => ({ id, group, weight, title, ...results[id] }));
}
