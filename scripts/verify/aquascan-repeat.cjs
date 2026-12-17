/**
 * AquaScan repeatability against a LOCAL production build: the same
 * coordinates analysed twice must give the same result text (timestamps and
 * clock times removed). node scripts/verify/aquascan-repeat.cjs
 */
const { chromium } = require('playwright');

const BASE = process.env.VERIFY_BASE || 'http://localhost:3111';
if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE)) { console.error('Refusing to run against a non-local host'); process.exit(2); }
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const SITES = [
  { name: 'Garissa', lat: '-0.4532', lon: '39.6461' },
  { name: 'Nairobi', lat: '-1.2921', lon: '36.8219' },
  // ISRIC SoilGrids answers here but is blank at the two sites above, so this is
  // the one that exercises real soil values (2026-10-30).
  { name: 'Kitale', lat: '1.0000', lon: '35.0000' },
];
const BANNED = [/NaN/, /undefined/, /Infinity/, /\[object Object\]/, /Geo-Estimate:\s*,/];

const normalise = (t) => t.split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !/timestamp|generated|\b\d{1,2}:\d{2}(:\d{2})?\b|ago\b|\d{4}-\d{2}-\d{2}T/i.test(l))
  .join('\n');

async function analyse(browser, site) {
  const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  // Upstream relay use per analysis, against its per-client limit (data-relay route).
  let relay = 0, relay429 = 0; const upstream429 = [];
  // A 429 is either this relay's own per-client limit (its body says "Too many
  // requests") or the upstream source refusing; the two need different fixes.
  page.on('response', async (r) => {
    if (!r.url().includes('/api/borehole/data-relay')) return;
    relay++;
    if (r.status() !== 429) return;
    let own = false;
    try { own = /Too many requests; try again/.test(await r.text()); } catch { /* body gone */ }
    let host = '?';
    try { host = new URL(new URL(r.url()).searchParams.get('u') || '').hostname; } catch { /* keep ? */ }
    if (own) relay429++; else upstream429.push(host);
  });
  await page.goto(BASE + '/aquascan-pro-v3', { waitUntil: 'domcontentloaded', timeout: 120000 });
  const lat = page.locator('input[placeholder^="Latitude"]');
  await lat.waitFor({ timeout: 120000 });
  await lat.fill(site.lat);
  await page.locator('input[placeholder^="Longitude"]').fill(site.lon);
  await page.getByText(/Analyse these coordinates/).first().click();
  // Wait until the result tabs appear, then let late sources settle.
  await page.waitForFunction(() => /Analysis Complete/.test(document.body.innerText), null, { timeout: 240000 });
  await page.waitForTimeout(15000);
  // Compare the analysis, not the site chrome: the header menu label can read
  // "CONTACT" or "MORE" depending on render timing (13-14 Nov 2026 gates), which
  // is not a computed value. The site nav and footer sit outside <main> (app/layout.tsx),
  // so only #main-content is compared. Removing header/nav elements inside it is wrong:
  // AquaScan's own <header className="app-header"> holds analysis content (14 Nov gate).
  const text = await page.evaluate(() => {
    const main = document.querySelector('#main-content');
    return main ? main.innerText : 'MAIN CONTENT NOT FOUND';
  });
  await page.waitForTimeout(500);
  await ctx.close();
  return { text, errs, relay, relay429, upstream429 };
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  let problems = 0;
  for (const site of SITES.filter((s) => !process.env.AQ_SITE || s.name === process.env.AQ_SITE)) {
    let a = await analyse(browser, site);
    let b = await analyse(browser, site);
    // A free public source (usually ISRIC SoilGrids) sometimes fails one call;
    // the tool then says so ("did not answer") and some secondary figures move.
    // That is the tool being honest, not a repeatability fault, so the run that
    // saw the outage is repeated (up to twice) before comparing (2026-11-05).
    // 2026-12-17 (r46 gate): the tool discloses an outage in three wordings, not
    // only "did not answer": "Not available right now — try again later" (BGS
    // groundwater map card) and "not checked (source unavailable)" (OpenStreetMap
    // water points). Only the first was recognised, so a one-run outage counted as
    // a repeatability fault. The data relay also marks a failed host down for
    // HOST_DOWN_MS = 2 min (app/api/borehole/data-relay/route.ts), so an immediate
    // repeat met the same cached outage; wait that window out before repeating.
    const outageLines = (t) => t.match(/[^\n]*(did not answer|Not available right now|source unavailable)[^\n]*/g) || [];
    const outage = (t) => outageLines(t).join('|');
    for (let k = 0; k < 2 && outage(a.text) !== outage(b.text); k++) {
      console.log(`note ${site.name}: a public source did not answer in one run; waiting out the relay's 2-minute down window, then repeating that run`);
      await new Promise((r) => setTimeout(r, 130_000));
      if (outageLines(a.text).length >= outageLines(b.text).length) a = await analyse(browser, site); else b = await analyse(browser, site);
    }
    const outageDiffers = outage(a.text) !== outage(b.text);
    console.log(`info ${site.name}: relay calls ${a.relay} and ${b.relay}; refused by the relay's own limit ${a.relay429 + b.relay429}; refused upstream ${[...a.upstream429, ...b.upstream429].join(', ') || 'none'}`);
    if (a.relay429 + b.relay429 > 0) { problems++; console.log(`FAIL ${site.name}: the relay limit refused a normal analysis`); }
    for (const [i, r] of [a, b].entries()) {
      for (const e of r.errs) { problems++; console.log(`FAIL ${site.name} run ${i + 1}: page error ${e}`); }
      for (const re of BANNED) if (re.test(r.text)) { problems++; console.log(`FAIL ${site.name} run ${i + 1}: shows ${re}`); }
    }
    // Release 5 (2026-11-20): these runs enter no field survey or pumping test,
    // so the screen must show what evidence is needed and no depth, yield or
    // project cost figure (management: no depth/yield without evidence, no
    // unsourced prices).
    const needs = ['Needs a field survey', 'Needs a test-pumped borehole', 'Quotation after survey'];
    const missingNeeds = needs.filter((s) => !a.text.includes(s));
    if (missingNeeds.length) { problems++; console.log(`FAIL ${site.name}: evidence notice missing: ${missingNeeds.join(', ')}`); }
    if (/[\d.]+\s*m³\/hr\s*Expected Yield/.test(a.text)) { problems++; console.log(`FAIL ${site.name}: shows an expected-yield figure without a pumping test`); }
    if (/\$[\d,]+\s*\n?\s*PROJECT COST/i.test(a.text)) { problems++; console.log(`FAIL ${site.name}: shows a project cost without survey and test`); }
    if (!missingNeeds.length) console.log(`ok   ${site.name}: no depth/yield/cost without field evidence; evidence needed is shown`);
    // Keep both runs for diagnosis (scripts/verify/out is git-ignored).
    try {
      const fs = require('fs'), path = require('path');
      const dir = path.join(__dirname, 'out'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `aquascan-${site.name}-run1.txt`), a.text);
      fs.writeFileSync(path.join(dir, `aquascan-${site.name}-run2.txt`), b.text);
    } catch { /* diagnosis only */ }
    // Address wording comes live from OpenStreetMap and can differ between
    // calls ("Starehe, Nairobi City" vs the full street address). It is shown,
    // not compared; every computed line must still match (2026-10-27).
    const isAddress = (l) => /^📍 (Area|Site Location|Site identified|Village|Sub-Location|Town|Sub-County)\b|^📍 \w[\w -]*:.*•|^Geocoded to:/.test(l);
    const addrA = normalise(a.text).split('\n').filter(isAddress);
    const addrB = normalise(b.text).split('\n').filter(isAddress);
    if (addrA.join('\n') !== addrB.join('\n')) console.log(`note ${site.name}: geocoder address wording differed between runs (not a computed value)`);
    const na = normalise(a.text).split('\n').filter((l) => !isAddress(l));
    const nb = normalise(b.text).split('\n').filter((l) => !isAddress(l));
    const diffs = [];
    for (let i = 0; i < Math.max(na.length, nb.length); i++) if (na[i] !== nb[i]) diffs.push(`  run1: ${na[i] || '∅'}\n  run2: ${nb[i] || '∅'}`);
    // Headline figures a client acts on: yield and its range, chance of
    // success, drilling depth and costs. These must match even when a source
    // outage was disclosed in one run.
    // Dashboard cards print the value on the line above its label.
    const headline = (t) => {
      const ls = t.split('\n').map((l) => l.trim());
      const card = (label) => { const i = ls.findIndex((l) => l.startsWith(label)); return i > 0 ? `${label}=${ls[i - 1]}` : `${label}=missing`; };
      return [
        ...['CHANCE OF A PRODUCTIVE BOREHOLE', 'DRILLING DEPTH', 'YIELD (M³/H)', 'PROJECT COST', 'TREATMENT LIKELY'].map(card),
        ...ls.filter((l) => /^Planning (depth|yield)\b/.test(l)),
      ].join('\n');
    };
    if (diffs.length && outageDiffers && headline(a.text) === headline(b.text)) {
      console.log(`ok   ${site.name}: a source outage was disclosed in one run only; ${diffs.length} secondary line(s) moved, headline figures identical`);
    } else if (diffs.length) { problems++; console.log(`FAIL ${site.name}: ${diffs.length} line(s) differ between runs\n${diffs.slice(0, 8).join('\n')}`); }
    else console.log(`ok   ${site.name}: two runs identical (${na.length} lines)`);
  }
  await browser.close();
  console.log(problems ? `FAILED: ${problems} problem(s)` : 'AQUASCAN REPEATABILITY PASSED');
  process.exit(problems ? 1 : 0);
})();
