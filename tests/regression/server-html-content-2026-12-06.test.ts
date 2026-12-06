/**
 * 2026-12-06: pages were sent with an empty <main> (a loading bar) and the content in hidden streaming
 * blocks, because route-level loading.tsx files wrapped every page in a Suspense boundary. Crawlers that
 * do not run JavaScript (most AI assistant crawlers) saw "Loading". These route loaders must not return
 * for the marketing and sales pages. See components/loading/retired-route-loaders/README.md.
 */
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();

describe('marketing pages are not wrapped in a route-level loading boundary', () => {
  for (const f of ['app/loading.tsx', 'app/(pages)/loading.tsx', 'app/generators/loading.tsx', 'app/contact/loading.tsx', 'app/services/loading.tsx', 'app/services/[service]/loading.tsx', 'app/solar/loading.tsx',
    // Tools in the sitemap (2026-12-06, r9): AquaScan measured 7 words in <main> before JavaScript.
    'app/aquascan-pro-v3/loading.tsx', 'app/diagnostics/loading.tsx', 'app/generator-oracle/loading.tsx', 'app/solar-genius-pro/loading.tsx',
    // Free tools given server-rendered guides (2026-12-06, tools-depth): none has a route loader; keep it so.
    'app/solutions/building/loading.tsx', 'app/solutions/building/takeoff/loading.tsx', 'app/solar-design-studio/loading.tsx', 'app/hub/loading.tsx']) {
    it(`${f} does not exist`, () => {
      expect(existsSync(path.join(root, f))).toBe(false);
    });
  }
  it('the retired loaders are kept, not deleted', () => {
    expect(existsSync(path.join(root, 'components/loading/retired-route-loaders/root-loading.tsx'))).toBe(true);
    expect(existsSync(path.join(root, 'components/loading/retired-route-loaders/README.md'))).toBe(true);
  });
});
