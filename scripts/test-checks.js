import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const tests = [];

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

await run();
