// Render workshop drawing SVGs to PNG next to each SVG (1 px per SVG unit, white background).
// node scripts/workshop-drawings/render-png.cjs <file.svg>...   (needs playwright and a local Chrome)
'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const files = process.argv.slice(2);
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 2600, height: 1600 } });
  for (const f of files) {
    await p.setContent(`<html><body style="margin:0;background:#fff">${fs.readFileSync(f, 'utf8')}</body></html>`);
    await p.locator('svg').first().screenshot({ path: f.replace(/\.svg$/, '.png') });
    console.log('png', f);
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
