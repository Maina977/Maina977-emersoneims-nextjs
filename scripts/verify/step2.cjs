/**
 * Step-2 verification against a LOCAL production build (never the live site).
 *   npm run build && npx next start -p 3111   then   node scripts/verify/step2.cjs
 * Checks every tool page at desktop and phone width for page errors, failed
 * requests, horizontal overflow and banned claims; runs functional checks on
 * the fixed tools; probes the APIs. Exit code 1 on any failure.
 */
const { chromium } = require('playwright');

const BASE = process.env.VERIFY_BASE || 'http://localhost:3111';
if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE)) { console.error('Refusing to run against a non-local host'); process.exit(2); }
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

// Claims removed in audit rounds 3-5; none may reappear on any page.
const BANNED = [
  /ironclad/i, /Real prices\. No hidden fees/i, /Flexible Financing/i, /halving fuel/i,
  /ECP-1/, /This quotation is valid/i, /Performance guarantee/i, /\b0 Years\b/,
  /10% off/i, /Proposal & Quotation Generator/i, /exchangerate\.host/i,
  /Persisted to data\/business\.json/i, /13 of 19 features/i,
  /credited at ~?65 ?% of retail per EPRA/i, /NaN|undefined kWh|Infinity%/,
];

const PAGES = [
  '/', '/solar', '/solar-design-studio', '/solar-genius-pro', '/solar-genius-pro#/calculator',
  '/solar-genius-pro#/report', '/solar-genius-pro#/pro', '/solar-genius-pro#/sun-weather',
  '/solar-genius-pro#/quote-check', '/solar-genius-pro#/advanced', '/generator-oracle', '/faults',
  '/aquascan-pro-v3', '/aquascan-pro-v3/methodology', '/innovations',
  '/eims-building-suite-v20261105.html', '/eims-pro-console.html',
];

const failures = [];
const fail = (where, msg) => { failures.push(`${where}: ${msg}`); console.log(`  FAIL ${where}: ${msg}`); };
const pass = (where, msg) => console.log(`  ok   ${where}: ${msg}`);

async function visit(browser, path, width) {
  const ctx = await browser.newContext({ userAgent: UA, viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror ' + String(e).slice(0, 160)));
  page.on('response', (r) => {
    const u = r.url();
    if (r.status() >= 500 && u.startsWith(BASE)) errs.push(`HTTP ${r.status()} ${u.slice(BASE.length, BASE.length + 80)}`);
    if (r.status() === 404 && u.startsWith(BASE + '/_next/')) errs.push(`HTTP 404 ${u.slice(BASE.length, BASE.length + 80)}`);
  });
  const res = await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(path.includes('#') || path.includes('aquascan') || path.includes('studio') ? 6000 : 2500);
  const where = `${path} @${width}`;
  if (!res || res.status() >= 400) fail(where, `status ${res && res.status()}`);
  const text = await page.evaluate(() => document.body ? document.body.innerText : '');
  for (const re of BANNED) if (re.test(text)) fail(where, `banned text ${re}: "${(text.match(re) || [''])[0]}"`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 2) fail(where, `horizontal overflow ${overflow}px`);
  for (const e of errs) fail(where, e);
  if (!errs.length && overflow <= 2) pass(where, `loaded (${text.length} chars)`);
  return { ctx, page, text };
}

async function functional(browser) {
  console.log('\n== Functional checks');
  // /solar package cards and ROI calculator
  {
    const { ctx, page, text } = await visit(browser, '/solar', 1366);
    /3\.3 kWp/.test(text) ? pass('/solar', 'first package shows 3.3 kWp (6 × 550 W)') : fail('/solar', 'package size does not match panels');
    // FAQ answers render only when opened; the ROI tool sits on its own tab.
    await page.getByRole('button', { name: /How long is the payback period/ }).first().click();
    await page.waitForTimeout(500);
    const faq = await page.evaluate(() => document.body.innerText);
    // Price policy (management decision 2026-11-13): no payback range from
    // unsourced prices or assumed tariffs; packages say "Request a quotation".
    !/pay back in about \d+-\d+ years/.test(faq) && /Payback depends on your quoted price and your own tariff/.test(faq)
      ? pass('/solar', 'FAQ payback: no invented range, worked from your quotation and tariff') : fail('/solar', 'FAQ payback quotes an invented range or lost its explanation');
    /Request a quotation/.test(text) && !/KES [\d,]{5,} - [\d,]{5,}/.test(text)
      ? pass('/solar', 'package cards: "Request a quotation", no unsourced price range') : fail('/solar', 'package cards show an unsourced price range');
    // Phase 2 (2026-11-22): the /solar tabs are links with role="tab" (they work before hydration).
    await page.getByRole('tab', { name: /Savings Calculator/ }).or(page.getByRole('button', { name: /Savings Calculator/ })).first().click();
    await page.waitForTimeout(3000);
    const bill = page.locator('#roi-bill');
    if (await bill.count()) {
      await bill.scrollIntoViewIfNeeded();
      await bill.fill('0'); await page.waitForTimeout(400);
      const t0 = await page.evaluate(() => document.body.innerText);
      /Enter your bill/.test(t0) ? pass('/solar ROI', 'bill 0 → coverage asks for a bill') : fail('/solar ROI', 'bill 0 shows a coverage figure');
      /Enter your tariff and a quoted cost/.test(t0) ? pass('/solar ROI', 'no tariff or cost → payback says what to enter') : fail('/solar ROI', 'payback shown without a tariff and a cost');
      await bill.fill('15000'); await page.waitForTimeout(400);
      // The tester enters a tariff, as a customer would (their own figure).
      await page.locator('#roi-tariff').fill('25'); await page.waitForTimeout(400);
      const read = async () => page.evaluate(() => {
        const m = document.body.innerText.match(/KES ([\d,]+)\s*Monthly Savings/); return m ? Number(m[1].replace(/,/g, '')) : null;
      });
      const range = page.locator('#roi-battery');
      await range.fill('5'); await page.waitForTimeout(300); const s5 = await read();
      await range.fill('30'); await page.waitForTimeout(300); const s30 = await read();
      s5 != null && s30 != null && s30 > s5 ? pass('/solar ROI', `bigger battery saves more (5 kWh ${s5} < 30 kWh ${s30})`) : fail('/solar ROI', `battery size has no effect (${s5} vs ${s30})`);
    } else fail('/solar ROI', '#roi-bill not found');
    await ctx.close();
  }
  // Sun & Weather UTC note
  {
    const v = await visit(browser, '/solar-genius-pro#/sun-weather', 1366);
    const { ctx } = v;
    let { text } = v;
    /Hours are in UTC/.test(text) ? pass('sun-weather', 'UTC label present') : fail('sun-weather', 'UTC label missing');
    // 2026-12-11: wait up to 25 s for the weather answer (a temperature or a visible
    // error) instead of judging at a fixed 6 s; the upstream can take ~10 s.
    for (let i = 0; i < 25 && !/Air temperature\s*-?\d+(\.\d+)?°C/i.test(text) && !/weather:/.test(text); i++) {
      await v.page.waitForTimeout(1000);
      text = await v.page.evaluate(() => document.body.innerText);
    }
    // "Now" card: a real temperature, or a visible weather error — never silent dashes.
    // The label is CSS-uppercased, and innerText reports it that way.
    /Air temperature\s*-?\d+(\.\d+)?°C/i.test(text) ? pass('sun-weather', `current temperature shown (${(text.match(/Air temperature\s*(-?\d+(\.\d+)?°C)/i) || [])[1]})`)
      : /weather:/.test(text) ? pass('sun-weather', 'weather provider down, error shown to the user')
      : fail('sun-weather', 'Now card shows no temperature and no error');
    await ctx.close();
  }
  // Design studio electrical tab: MPPT check and string plan
  {
    const { ctx, page } = await visit(browser, '/solar-design-studio', 1366);
    const tab = page.getByRole('button', { name: /electrical/i }).first();
    if (await tab.count()) {
      await tab.click(); await page.waitForTimeout(600);
      const t = await page.evaluate(() => document.body.innerText);
      // r11 (7cf80ab7) replaced the "Typical window only" note with datasheet string checks: cold Voc at
      // the record low against the inverter limit, Vmp inside the inverter's own MPPT range (2026-12-07).
      /open-circuit at the record low[\s\S]*Voc,max = N × Voc/.test(t) ? pass('studio', 'MPPT window check shown (datasheet string check)') : fail('studio', 'MPPT window check missing');
      /Passes the Design Check string checks|MPPT minimum|Inside the typical/.test(t) ? pass('studio', 'MPPT verdict shown') : fail('studio', 'MPPT verdict missing');
    } else fail('studio', 'Electrical tab not found');
    await ctx.close();
  }
}

async function api() {
  console.log('\n== API probes');
  const post = (p, body) => fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': UA }, body: JSON.stringify(body) });
  const expectStatus = async (label, resP, want) => {
    const r = await resP; const ok = r.status === want;
    ok ? pass(label, `HTTP ${r.status}`) : fail(label, `HTTP ${r.status}, wanted ${want}: ${(await r.text()).slice(0, 120)}`);
    return r;
  };
  await expectStatus('reports/proposal {}', post('/api/reports/proposal', {}), 400);
  const pdf = await expectStatus('reports/proposal sized', post('/api/reports/proposal', { customer: { name: 'Verify' }, design: { systemKw: 5 }, financial: { capexKes: 900000 } }), 200);
  if (pdf.status === 200) {
    const buf = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
    buf.startsWith('%PDF') && buf.includes('not a quotation') && !buf.includes('Valid until')
      ? pass('proposal pdf', 'indicative, no validity date') : fail('proposal pdf', 'content check failed');
  }
  await expectStatus('eng/battery-sizing {}', post('/api/eng/battery-sizing', {}), 400);
  await expectStatus('solar/losses bad key', post('/api/solar/losses', { soilingPct: 'abc' }), 400);
  await expectStatus('solar/losses ok', post('/api/solar/losses', { soiling: 3 }), 200);
  await expectStatus('solar/auto-design {}', post('/api/solar/auto-design', {}), 400);
  await expectStatus('finance/npv []', post('/api/finance/npv', { cashFlows: [] }), 400);
  // Generator Oracle restored (owner GO 2026-11-29, review GO c2b0dd9f): a critical fault code must
  // get the deterministic STOP answer first; an empty message is rejected with 400.
  {
    const r = await expectStatus('ai/chat SPN 110 FMI 0 (restored)', post('/api/ai/chat', { message: 'SPN 110 FMI 0' }), 200);
    if (r.status === 200) {
      const j = await r.json().catch(() => ({}));
      /^STOP\b/.test(j.response || '') && /overheat/i.test(j.response || '')
        ? pass('ai/chat SPN 110 STOP', 'stop-first answer') : fail('ai/chat SPN 110 STOP', JSON.stringify(j).slice(0, 160));
    }
    await expectStatus('ai/chat empty (restored)', post('/api/ai/chat', { message: '' }), 400);
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  console.log('== Pages (desktop 1366 and phone 375)');
  for (const p of PAGES) {
    for (const w of [1366, 375]) {
      try { const { ctx } = await visit(browser, p, w); await ctx.close(); }
      catch (e) { fail(`${p} @${w}`, 'navigation error ' + String(e).slice(0, 120)); }
    }
  }
  try { await functional(browser); } catch (e) { fail('functional', String(e).slice(0, 200)); }
  await browser.close();
  try { await api(); } catch (e) { fail('api', String(e).slice(0, 200)); }
  console.log(`\n${failures.length ? 'FAILED: ' + failures.length + ' problem(s)' : 'ALL STEP-2 CHECKS PASSED'}`);
  process.exit(failures.length ? 1 : 0);
})();
