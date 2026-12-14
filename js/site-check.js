(() => {
  'use strict';

  const ENDPOINT = '/api/site-check';
  // The function answers within about 10 seconds; this only ends a stalled connection.
  const CLIENT_TIMEOUT_MS = 20000;
  const SEARCH_GROUPS = ['search', 'discovery'];
  const ICON_PATHS = {
    pass: 'm5 12.5 4.5 4.5L19 7.5',
    improve: 'M12 5v8M12 18v.5',
    fix: 'M7 7l10 10M17 7 7 17',
    unchecked: 'M6 12h12',
  };

  const form = document.getElementById('check-form');
  const input = document.getElementById('check-url');
  const button = document.getElementById('check-submit');
  const status = document.getElementById('check-status');
  const result = document.getElementById('check-result');
  const verdict = document.getElementById('check-verdict');
  const whatsapp = document.getElementById('check-whatsapp');
  const whatsappBase = whatsapp.href;

  let strings = null;
  let state = { name: 'idle' };

  function element(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'check-icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ICON_PATHS[name]);
    svg.append(path);
    return svg;
  }

  // Titles and URLs from the checked page can run in the other direction than the
  // sentence around them; Unicode isolates keep each one in its own place.
  function isolate(params) {
    return Object.fromEntries(Object.entries(params).map(([key, value]) => (
      [key, typeof value === 'string' ? `⁨${value}⁩` : value]
    )));
  }

  function evidenceOf(check, params) {
    if (check.status === 'unchecked') return strings.notInTime;
    const texts = strings.checks[check.id];
    const build = texts && texts[check.params.case];
    return build ? build(params) : check.evidence;
  }

  function titleOf(check) {
    return strings.checks[check.id] ? strings.checks[check.id].title : check.title;
  }

  function checkItem(check) {
    const item = element('li', `check-item status-${check.status}`);
    item.append(
      icon(check.status),
      element('span', 'check-name', titleOf(check)),
      element('span', 'check-word', strings.statuses[check.status]),
      element('p', 'check-evidence', evidenceOf(check, isolate(check.params))),
    );
    return item;
  }

  function topIssues(checks) {
    const rank = { fix: 0, improve: 1 };
    return checks
      .filter((check) => check.status in rank)
      .sort((a, b) => rank[a.status] - rank[b.status] || b.weight - a.weight)
      .slice(0, 3);
  }

  function renderReport({ finalUrl, score, verdict: verdictId, counts, checks }) {
    document.getElementById('check-ring').style.setProperty('--score', score);
    document.getElementById('check-score').textContent = score;
    document.getElementById('check-address').textContent = finalUrl;

    // The ring is hidden from screen readers, so the heading carries the score for them.
    verdict.replaceChildren(
      strings.verdicts[verdictId],
      element('span', 'visually-hidden', ` (${strings.score(score)})`),
    );
    const shownCounts = Object.keys(counts).filter((name) => name !== 'unchecked' || counts.unchecked > 0);
    document.getElementById('check-counts').replaceChildren(...shownCounts.map((name) => (
      element('span', `check-count status-${name}`, strings.counts[name](counts[name]))
    )));
    document.getElementById('check-retry').classList.toggle('is-hidden', !counts.unchecked);

    const inSearch = (check) => SEARCH_GROUPS.includes(check.group);
    document.getElementById('check-list-search').replaceChildren(...checks.filter(inSearch).map(checkItem));
    document.getElementById('check-list-trust').replaceChildren(
      ...checks.filter((check) => !inSearch(check)).map(checkItem),
    );

    const issues = topIssues(checks);
    document.getElementById('check-offer').classList.toggle('is-hidden', issues.length === 0);
    const message = strings.whatsappReport({
      url: finalUrl,
      score,
      issues: issues.map((check, i) => `${i + 1}. ${titleOf(check)}: ${evidenceOf(check, check.params)}`).join('\n'),
    });
    whatsapp.href = `${whatsappBase}?text=${encodeURIComponent(message)}`;
  }

  function render() {
    const { name, code, report } = state;
    const badAddress = name === 'error' && (code === 'invalid_url' || code === 'blocked_address');

    button.disabled = name === 'loading';
    status.classList.toggle('is-loading', name === 'loading');
    status.classList.toggle('is-error', name === 'error');
    input.setAttribute('aria-invalid', String(badAddress));
    result.classList.toggle('is-hidden', name !== 'result');

    if (name === 'loading') status.textContent = strings.loading;
    else if (name === 'error') status.textContent = strings.errors[code] || strings.errors.failed;
    else status.textContent = '';

    if (name === 'result') renderReport(report);
  }

  async function requestReport(url) {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });
      const data = await response.json();
      return response.ok ? { name: 'result', report: data } : { name: 'error', code: data.error };
    } catch (err) {
      return { name: 'error', code: err.name === 'TimeoutError' ? 'timeout' : 'failed' };
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (state.name === 'loading') return;

    const url = input.value.trim();
    if (!url) {
      state = { name: 'error', code: 'invalid_url' };
      render();
      input.focus();
      return;
    }

    state = { name: 'loading' };
    render();
    state = await requestReport(url);
    render();

    if (state.name === 'result') verdict.focus();
    // Disabling the button drops its focus; keyboard users get it back to try again.
    else if (document.activeElement === document.body) button.focus();
  });

  document.addEventListener('langchange', (event) => {
    strings = event.detail.strings.siteCheck;
    render();
  });
})();
