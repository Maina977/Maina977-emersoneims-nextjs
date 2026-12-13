/**
 * Marine Oracle (owner request 2026-12-13): boats and yachts in Kenya, engines, electrics,
 * diagrams, calculators, fault finding, overhauls, FAQ and 3D drawings.
 * Every calculator figure here was worked by hand first (the working is in lib/marine-oracle/calc.ts).
 * Also checks the owner's rule that no dealer, supplier, institution or outside source is shown.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextRequest } from 'next/server';
import {
  dailyAh, bankAh, cableMm2, solarWp, inverterSize, propSlip, hullSpeedKn, fuelLph, rangeNm,
  bankArrangement, rechargeHours, leadSoc, readHin,
} from '@/lib/marine-oracle/calc';
import { VESSEL_TYPES, ENGINE_FAMILIES, ELECTRICAL_TOPICS, OPERATIONS, TROUBLES, PROCEDURES, FAQ, ENGINE_MAKES } from '@/lib/marine-oracle/knowledge';
import { MARINE_MODELS } from '@/lib/marine-oracle/three/all';
import { MARINE_ENTRIES } from '@/lib/marine-oracle/three/loaders';
import { SYSTEM_LABEL, type Model3D } from '@/lib/plant-oracle/three/types';
import MarineOraclePage, { metadata } from '@/app/marine-oracle/page';
import Marine3DPage, { metadata as meta3d } from '@/app/marine-oracle/3d-drawings/page';
import MarineDiagrams, { DIAGRAMS } from '@/components/marine-oracle/MarineDiagrams';

vi.setConfig({ testTimeout: 60_000 });

/** Dealers, suppliers, marinas, institutions and standards bodies a visitor must not see. */
const THIRD_PARTY = /\bABYC\b|\bISO\b|\bSAE\b|\bNMMA\b|\bUSCG\b|Coast Guard|\bRYA\b|\bKMA\b|Kenya Maritime|\bIEC\b|\bBS\s?\d|\bDIN\b|\bSource:|Mobikey|Car &(amp;)? General|Cargen|Bisedge|Inchcape|Simba Corp|Marine Power|Yacht Club|Fischer|Panda|WhisperPower|Victron|Mastervolt|Blue Sea|Lewmar|Raymarine|Garmin|Lowrance|Simrad|Spectra|Watermaker Inc|Kubota/;

function visible(html: string): string {
  return html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}
function modelText(m: Model3D): string {
  return [m.title, m.intro, ...m.parts.flatMap((p) => [p.name, p.does]), ...(m.flows ?? []).map((f) => f.label)].join('\n');
}
const near = (a: number, b: number, tol = 0.05) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);

describe('calculators: hand-worked examples', () => {
  it('daily amp-hours: 45 W fridge 24 h DC + 60 W laptop 3 h AC at 90 % on 12 V = 106.7 Ah', () => {
    near(dailyAh([{ name: 'fridge', watts: 45, hoursPerDay: 24 }, { name: 'laptop', watts: 60, hoursPerDay: 3, ac: true }], 12), 106.67, 0.01);
  });
  it('bank size: 106.7 Ah x 2 days at 50 % = 426.7 Ah; at 80 % = 266.7 Ah', () => {
    near(bankAh(106.667, 2, 0.5), 426.67, 0.01);
    near(bankAh(106.667, 2, 0.8), 266.67, 0.01);
  });
  it('cable: 20 A, 5 m one way, 12 V, 3 % drop needs 9.56 mm2, so 10 mm2', () => {
    const c = cableMm2(20, 5, 12, 0.03);
    near(c.exact, 9.556, 0.001);
    expect(c.size).toBe(10);
    near(c.dropV, 0.344, 0.001); // 2 x 5 x 20 x 0.0172 / 10
  });
  it('cable beyond the largest listed size returns no size', () => {
    expect(cableMm2(400, 20, 12, 0.03).size).toBeNull();
  });
  it('solar: 1,280 Wh a day, 5 h, 0.75 = 341 Wp', () => { near(solarWp(1280), 341.33, 0.01); });
  it('inverter: 1,500 W on 12 V -> 1,875 W rating, 138.9 A DC', () => {
    const r = inverterSize(1500, 12);
    expect(r.ratingW).toBe(1875);
    near(r.dcAmps, 138.89, 0.01);
  });
  it('propeller: 21 in, 5,000 rpm, 2:1 -> 43.2 kn; 35 kn measured -> 19 % slip', () => {
    const p = propSlip(21, 5000, 2, 35);
    near(p.theoreticalKn, 43.20, 0.01);
    near(p.slip, 0.19, 0.005);
  });
  it('hull speed: 10 m waterline -> 7.68 kn', () => { near(hullSpeedKn(10), 7.675, 0.005); });
  it('fuel: diesel 100 kW -> 25 L/h; petrol 100 kW -> 41 L/h', () => {
    near(fuelLph(100, 'diesel'), 25, 1e-9);
    near(fuelLph(100, 'petrol'), 41, 1e-9);
  });
  it('range by thirds: 400 L, 25 L/h, 8 kn -> 10.7 h, 85.3 nm, 42.7 nm out', () => {
    const r = rangeNm(400, 25, 8);
    near(r.hours, 10.667, 0.001);
    near(r.nm, 85.33, 0.01);
    near(r.radiusNm, 42.67, 0.01);
  });
  it('four 6 V 225 Ah batteries, 2 in series x 2 strings -> 12 V, 450 Ah, 5,400 Wh', () => {
    expect(bankArrangement(6, 225, 2, 2)).toEqual({ volts: 12, ah: 450, wh: 5400, count: 4 });
  });
  it('recharge: 200 Ah at 40 A lead-acid -> 6 h; lithium -> 5.25 h', () => {
    near(rechargeHours(200, 40, 'lead'), 6, 1e-9);
    near(rechargeHours(200, 40, 'lithium'), 5.25, 1e-9);
  });
  it('lead-acid state of charge from rested voltage, 12 V and 24 V', () => {
    expect(leadSoc(12.7, 12)).toBe(100);
    expect(leadSoc(12.9, 12)).toBe(100);
    near(leadSoc(12.4, 12), 75, 1e-9);
    near(leadSoc(12.3, 12), 62.5, 1e-9);
    near(leadSoc(12.2, 12), 50, 1e-9);
    near(leadSoc(24.4, 24), 50, 1e-9);
    expect(leadSoc(11.8, 12)).toBe(0);
  });
});

describe('hull identification number reader', () => {
  it('ABC45678C424: maker ABC, serial 45678, March 2024, model year 2024', () => {
    const h = readHin('ABC45678C424');
    expect(h).toMatchObject({ valid: true, maker: 'ABC', serial: '45678', month: 'March', yearBuilt: 2024, modelYear: 2024, country: null });
  });
  it('built in the year before the model year: XYZ12345J920 -> October 2019, model year 2020', () => {
    expect(readHin('XYZ12345J920')).toMatchObject({ valid: true, month: 'October', yearBuilt: 2019, modelYear: 2020 });
  });
  it('European form with a country code and dash: FR-ABC12345A101 -> country FR, January 2001, model year 2001', () => {
    expect(readHin('FR-ABC12345A101')).toMatchObject({ valid: true, country: 'FR', maker: 'ABC', serial: '12345', month: 'January', yearBuilt: 2001, modelYear: 2001 });
  });
  it('model years from the 1980s and 1990s', () => {
    expect(readHin('ABC12345L788')).toMatchObject({ valid: true, month: 'December', yearBuilt: 1987, modelYear: 1988 });
  });
  it('rejects a wrong length or a month letter beyond L', () => {
    expect(readHin('ABC123').valid).toBe(false);
    expect(readHin('ABC45678M424').valid).toBe(false);
  });
  it('flags I, O or Q in the serial', () => {
    const h = readHin('ABC4567OC424');
    expect(h.valid).toBe(true);
    expect(h.notes.join(' ')).toMatch(/I, O or Q/);
  });
});

describe('knowledge content', () => {
  it('six boat types, each with a 3D drawing that exists', () => {
    expect(VESSEL_TYPES).toHaveLength(6);
    const ids = new Set(MARINE_MODELS.map((m) => m.id));
    for (const v of VESSEL_TYPES) expect(ids.has(v.drawing ?? ''), v.id).toBe(true);
    for (const e of ENGINE_FAMILIES) if (e.drawing) expect(ids.has(e.drawing), e.id).toBe(true);
  });
  it('covers outboards, inboards, saildrives, sterndrives, batteries, wiring, shore power, inverters, generators, PMG, solar and anodes', () => {
    const fam = ENGINE_FAMILIES.map((e) => e.id).join(' ');
    for (const w of ['outboard-4s', 'outboard-2s', 'inboard-diesel', 'saildrive', 'sterndrive']) expect(fam).toContain(w);
    const top = ELECTRICAL_TOPICS.map((t) => t.id);
    for (const w of ['banks', 'chemistry', 'soc', 'wiring', 'shore', 'inverter', 'generators', 'pmg', 'solar', 'corrosion']) expect(top).toContain(w);
  });
  it('at least 12 fault check lists, 8 procedures and 15 questions, none empty', () => {
    expect(TROUBLES.length).toBeGreaterThanOrEqual(12);
    expect(PROCEDURES.length).toBeGreaterThanOrEqual(8);
    expect(FAQ.length).toBeGreaterThanOrEqual(15);
    for (const t of TROUBLES) expect(t.checks.length, t.id).toBeGreaterThanOrEqual(3);
    for (const p of PROCEDURES) expect(p.steps.length, p.id).toBeGreaterThanOrEqual(4);
    expect(new Set(TROUBLES.map((t) => t.id)).size).toBe(TROUBLES.length);
  });
  it('operations: pre-departure, inboard and outboard start/stop, shore power, generator, battery switches, refuelling, leaving', () => {
    expect(OPERATIONS.map((o) => o.id)).toEqual(['pre-departure', 'start-inboard', 'start-outboard', 'shore-power', 'generator', 'battery-switch', 'refuel', 'leaving']);
    for (const o of OPERATIONS) expect(o.steps.length, o.id).toBeGreaterThanOrEqual(4);
    const shore = OPERATIONS.find((o) => o.id === 'shore-power')!.steps.join(' ');
    expect(shore).toMatch(/to the boat first, then to the pillar/);
    expect(shore).toMatch(/unplug at the pillar first, then at the boat/);
    expect(OPERATIONS.find((o) => o.id === 'generator')!.steps.join(' ')).toMatch(/must never feed the panel at the same time/);
  });
  it('makes are engine makes only, no dealers', () => {
    for (const m of ENGINE_MAKES) expect(m.make + m.note).not.toMatch(THIRD_PARTY);
    // Owner 2026-12-13: we service Suzuki, Tohatsu, Yanmar, MAN and MTU marine engines too.
    for (const mk of ['Suzuki', 'Tohatsu', 'Yanmar', 'MAN', 'MTU', 'Honda']) expect(ENGINE_MAKES.map((m) => m.make)).toContain(mk);
  });
  it('FAQ figures agree with the calculators', () => {
    const solar = FAQ.find((f) => /solar/.test(f.q))!.a;
    expect(solar).toMatch(/400 W array gives roughly 1\.5 kWh/);
    near(400 * 5 * 0.75, 1500, 0);
    near(1500 / 12, 125, 0);
    expect(FAQ.find((f) => /top speed/.test(f.q))!.a).toMatch(/7\.7 knots/);
    near(hullSpeedKn(10), 7.7, 0.05);
  });
});

describe('3D drawings', () => {
  it('12 models: 6 boats and 6 engines or systems; loaders match all.ts in order', () => {
    expect(MARINE_MODELS).toHaveLength(12);
    expect(MARINE_MODELS.filter((m) => m.kind === 'machine')).toHaveLength(6);
    expect(MARINE_ENTRIES.map((e) => [e.id, e.title, e.kind])).toEqual(MARINE_MODELS.map((m) => [m.id, m.title, m.kind]));
  });
  it('each loader returns its own model', async () => {
    for (const e of MARINE_ENTRIES) expect((await e.load()).id, e.id).toBe(e.id);
  });
  it('unique ids; every part named, described, in a known system, with shapes; every model moves', () => {
    expect(new Set(MARINE_MODELS.map((m) => m.id)).size).toBe(12);
    for (const m of MARINE_MODELS) {
      expect(new Set(m.parts.map((p) => p.id)).size, m.id).toBe(m.parts.length);
      expect(m.parts.length, m.id).toBeGreaterThanOrEqual(8);
      expect(m.intro.length, m.id).toBeGreaterThan(80);
      expect(m.parts.some((p) => p.anim), m.id).toBe(true);
      for (const p of m.parts) {
        expect(p.does.length, `${m.id}/${p.id}`).toBeGreaterThan(20);
        expect(SYSTEM_LABEL[p.sys], `${m.id}/${p.id}`).toBeTruthy();
        expect(p.shapes.length, `${m.id}/${p.id}`).toBeGreaterThan(0);
        if (p.parent) expect(m.parts.findIndex((q) => q.id === p.parent), `${m.id}/${p.id}`).toBeLessThan(m.parts.indexOf(p));
      }
      for (const f of m.flows ?? []) expect(f.pts.length, `${m.id}/${f.id}`).toBeGreaterThanOrEqual(2);
    }
  });
  it('every number in the geometry is finite', () => {
    const bad: string[] = [];
    const walk = (v: unknown, at: string) => {
      if (typeof v === 'number') { if (!Number.isFinite(v)) bad.push(at); }
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
    };
    for (const m of MARINE_MODELS) walk(m, m.id);
    expect(bad).toEqual([]);
  });
  it('twin-screw boats turn their propellers in opposite directions', () => {
    for (const id of ['catamaran', 'sport-fisher', 'centre-console', 'motor-yacht']) {
      const m = MARINE_MODELS.find((x) => x.id === id)!;
      const speeds = m.parts.filter((p) => /^(port|stbd)-prop$/.test(p.id) && p.anim?.k === 'spin').map((p) => (p.anim as { speed: number }).speed);
      expect(speeds.length, id).toBe(2);
      expect(Math.sign(speeds[0]), id).toBe(-Math.sign(speeds[1]));
    }
  });
  it('no model names an outside source, dealer or institution', () => {
    for (const m of MARINE_MODELS) expect(modelText(m), m.id).not.toMatch(THIRD_PARTY);
  });
});

describe('pages', () => {
  const html = renderToStaticMarkup(MarineOraclePage());
  const text = visible(html);
  it('main page: canonical, title, every section and every check list server-rendered', () => {
    expect((metadata.alternates as { canonical?: string }).canonical).toBe('https://www.emersoneims.com/marine-oracle');
    for (const id of ['drawings-3d', 'boats', 'makes', 'engines', 'electrical', 'operations', 'diagrams', 'calculators', 'fault-finder', 'troubleshooting', 'overhauls', 'faq']) {
      expect(html, id).toContain(`id="${id}"`);
    }
    for (const t of TROUBLES) for (const c of t.checks) expect(text, `${t.id}/${c.check}`).toContain(c.check);
    for (const p of PROCEDURES) expect(text, p.id).toContain(p.title);
    for (const o of OPERATIONS) { expect(html, o.id).toContain(`id="op-${o.id}"`); for (const st of o.steps) expect(text, o.id).toContain(st); }
    for (const f of FAQ) expect(text, f.q).toContain(f.q);
    for (const d of DIAGRAMS) expect(html, d.id).toContain(`id="diagram-${d.id}"`);
  });
  it('main page shows no dealer, supplier, institution or outside source', () => {
    expect(text).not.toMatch(THIRD_PARTY);
  });
  it('diagrams render nine labelled schematics with no outside names', () => {
    expect(DIAGRAMS).toHaveLength(9);
    expect(visible(renderToStaticMarkup(<MarineDiagrams />))).not.toMatch(THIRD_PARTY);
  });
  it('3D page: canonical and a parts list for every model', () => {
    expect((meta3d.alternates as { canonical?: string }).canonical).toBe('https://www.emersoneims.com/marine-oracle/3d-drawings');
    const h3 = renderToStaticMarkup(Marine3DPage());
    const t3 = visible(h3);
    for (const m of MARINE_MODELS) {
      expect(h3, m.id).toContain(`id="${m.id}"`);
      expect(h3, m.id).toContain(`#view-${m.id}`);
      for (const p of m.parts) expect(t3, `${m.id}/${p.id}`).toContain(p.name);
    }
    expect(t3).toMatch(/simplified/i);
    expect(t3).not.toMatch(THIRD_PARTY);
  });
  it('both pages are in the sitemap', async () => {
    const sitemap = (await import('@/app/sitemap')).default;
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls).toContain('https://www.emersoneims.com/marine-oracle');
    expect(urls).toContain('https://www.emersoneims.com/marine-oracle/3d-drawings');
  }, 120000);
});

describe('routes through the middleware', () => {
  type MW = (req: NextRequest) => Response;
  let ip = 0;
  const call = async (p: string, ua: string) => {
    const mw = (await import('@/middleware')).middleware as unknown as MW;
    ip++;
    return mw(new NextRequest(`https://www.emersoneims.com${p}`, {
      headers: { 'user-agent': ua, 'x-forwarded-for': `10.9.${(ip >> 8) & 255}.${ip & 255}`, host: 'www.emersoneims.com' },
    }));
  };
  const UAS = {
    browser: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  };
  for (const [who, ua] of Object.entries(UAS)) {
    it(`serves the Marine Oracle and its 3D page to ${who}`, async () => {
      for (const p of ['/marine-oracle', '/marine-oracle/3d-drawings']) {
        const r = await call(p, ua);
        expect(r.status, `${who} ${p}`).toBe(200);
        expect(r.headers.get('x-middleware-next'), `${who} ${p}`).toBe('1');
      }
    });
  }
  it('an invented child is a real 404', async () => {
    for (const p of ['/marine-oracle/nonsense', '/marine-oracle/yacht']) expect((await call(p, UAS.browser)).status, p).toBe(404);
  });
});
