/**
 * PREBUILD GUARD — the template route families stay 410 (added 2026-12-04).
 *
 * scripts/check-duplication.mjs only reads the middleware SOURCE. A change
 * that keeps the text but stops the guard working (a narrowed matcher, a
 * reordered branch, a typo in a set) would pass it. This runs the real
 * middleware over every sitemap URL and every template-family URL, via
 * tests/regression/seo-template-410-2026-12-04.test.ts, and fails the build
 * if any family URL can answer 200 again or any sitemap URL stops passing.
 *
 * About 15-20 s, one worker (the build laptop overheats under parallel runs).
 *
 * Skipped only where the test cannot exist: Vercel builds use
 * `buildCommand: next build` (vercel.json), so prebuild does not run there,
 * and .vercelignore excludes tests anyway. A missing test file anywhere else
 * is a FAILURE, not a skip.
 */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const TEST = 'tests/regression/seo-template-410-2026-12-04.test.ts';
const VITEST = join('node_modules', 'vitest', 'vitest.mjs');

if (process.env.VERCEL) {
  console.log('check-template-410: skipped on Vercel (tests are not uploaded).');
  process.exit(0);
}
if (!existsSync(TEST) || !existsSync(VITEST)) {
  console.error(`check-template-410: FAIL — ${existsSync(TEST) ? VITEST : TEST} is missing.`);
  process.exit(1);
}

const run = spawnSync(process.execPath, [VITEST, 'run', TEST, '--maxWorkers=1', '--reporter=dot'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_CONFIG_NATIVE_IGNORE_WARNING: 'true' },
});
if (run.status !== 0) {
  console.error('check-template-410: FAIL — template families could answer 200 again, or a sitemap URL is blocked.');
  process.exit(1);
}
console.log('check-template-410: PASS — every template-family URL answers 410 or one 301; every sitemap URL passes.');
