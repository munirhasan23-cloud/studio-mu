export const STATUS_FACTOR = Object.freeze({ pass: 1, improve: 0.5, fix: 0 });

export function verdictFor(score) {
  if (score >= 85) return 'strong';
  if (score >= 60) return 'good_base';
  return 'needs_work';
}

export function scoreChecks(checks) {
  const counts = { pass: 0, improve: 0, fix: 0, unchecked: 0 };
  let earned = 0;
  let possible = 0;
  for (const check of checks) {
    counts[check.status] += 1;
    // What could not be checked leaves the sum entirely, so it neither helps nor hurts.
    if (check.status !== 'unchecked') {
      earned += check.weight * STATUS_FACTOR[check.status];
      possible += check.weight;
    }
  }
  const score = Math.round((100 * earned) / possible);
  return { score, counts, verdict: verdictFor(score) };
}
