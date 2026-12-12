export const STATUS_FACTOR = Object.freeze({ pass: 1, improve: 0.5, fix: 0 });

export function verdictFor(score) {
  if (score >= 85) return 'strong';
  if (score >= 60) return 'good_base';
  return 'needs_work';
}

export function scoreChecks(checks) {
  const counts = { pass: 0, improve: 0, fix: 0 };
  let total = 0;
  for (const check of checks) {
    counts[check.status] += 1;
    total += check.weight * STATUS_FACTOR[check.status];
  }
  const score = Math.round(total);
  return { score, counts, verdict: verdictFor(score) };
}
