/**
 * Plant Oracle 2.0 (2026-12-12): engine codes by make, drawings, Chinese makes,
 * worked formulas, part identification, offline pack. Every expected number is
 * hand-worked in the comment beside it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseSpnFmi, checkKindForFmi, searchEngineCodes, engineStats, engineMakes, allEngineMakes, deereCodeFor, parseDeereCode, ENGINE_CODES, ENGINE_SOURCES, CHECKS, isProprietarySpn } from '@/lib/plant-oracle/engineCodes';
import { OEM_FAULT_CODES } from '@/lib/plant-oracle/oemFaultCodes';
import { searchPlantCodes, DECLARED_GAPS } from '@/lib/plant-oracle/coverage';
import { DRAWINGS, DRAWING_GROUPS, drawingSrc } from '@/lib/plant-oracle/drawings';
import { CHINESE_MAKES, PLATE_FIRST_STEPS, CHINESE_ENGINE_ROUTES } from '@/lib/plant-oracle/chineseMakes';
import { WORKED_EXAMPLES, PART_ID_RULES, NO_PUBLIC_LIST_MAKES, shaftPowerKW, planetaryRatio } from '@/lib/plant-oracle/learning';
import { offlineSearch, offlineDecode, type OfflinePack } from '@/lib/plant-oracle/offline';
import { GET as packGET } from '@/app/api/plant-oracle/pack/route';
import PlantEngineeringLibrary from '@/components/plant-oracle/PlantEngineeringLibrary';

const IMG_DIR = path.join(process.cwd(), 'public', 'images', 'plant-oracle');

describe('engine code set', () => {
  it('counts match the build (5,987 rows, 9 makes)', () => {
    // 2026-12-14: 8 table-header rows ("Description") removed; 470 John Deere PowerTech codes added.
    const s = engineStats();
    expect(s.codes).toBe(5987);
    expect(s.makes).toBe(9);
    const m = Object.fromEntries(engineMakes().map((x) => [x.make, x.codes]));
    expect(m.Deutz).toBe(2130); // EMR4 812 + MD1 721 + EMR L1 597
    expect(m.Cummins).toBe(685);
    expect(m.Yanmar).toBe(793);
    expect(m['John Deere']).toBe(470); // PowerTech E 4.5/6.8 L 90 + Plus 9.0 L 159 + 13.5 L 221
  });
  it('every row names a source that exists', () => {
    const labels = new Set(Object.keys(ENGINE_SOURCES));
    for (const r of ENGINE_CODES) expect(labels.has(r.f) || [...labels].some((l) => r.f.startsWith(l))).toBe(true);
  });
  it('core SPNs mean the same across makers (SAE J1939)', () => {
    // Every SPN 100 row names oil pressure, or carries our note where the source contradicts SAE J1939.
    const rows = (spn: number) => ENGINE_CODES.filter((r) => r.s === spn).map((r) => `${r.p} ${r.x}`.toLowerCase());
    expect(rows(100).every((n) => /oil|as published/.test(n))).toBe(true);
    expect(rows(110).every((n) => /coolant|cool|water|overheat/.test(n))).toBe(true);
    // the source's "Hydraulic Sensor" (a translation of oil pressure) is labelled
    expect(ENGINE_CODES.filter((r) => r.p === 'Hydraulic Sensor')).toHaveLength(0);
  });
});

describe('John Deere and Kubota added on top (owner 2026-12-12)', () => {
  it('Deere SPN.FMI format both ways', () => {
    expect(deereCodeFor(100, 1)).toBe('000100.01');
    expect(deereCodeFor(523774, 12)).toBe('523774.12');
    expect(parseDeereCode('000094.03')).toEqual({ spn: 94, fmi: 3 });
    expect(parseDeereCode('P0087')).toBeNull();
  });
  it('engine makes table shows John Deere and Kubota with every family, Deutz unchanged', () => {
    const m = Object.fromEntries(allEngineMakes().map((x) => [x.make, x.codes]));
    expect(m['John Deere']).toBe(470 + 103); // operator's manual lists + machine-maker PowerTech list
    expect(m.Kubota).toBe(110 + 104); // engine list + V-series CR list
    expect(m.Deutz).toBe(2130);
    expect(engineMakes().find((x) => x.make === 'John Deere')?.codes).toBe(470); // operator's manual lists only; machine-maker list counted there
  });
  it('John Deere PowerTech operator manual codes carry the corrective action and no header rows remain', () => {
    const jd = ENGINE_CODES.filter((r) => r.m === 'John Deere');
    expect(jd.every((r) => r.s >= 0 && r.i >= 0 && r.i <= 31 && r.p.length > 5 && r.x.length > 5)).toBe(true);
    expect(jd.every((r) => r.c === `${String(r.s).padStart(6, '0')}.${String(r.i).padStart(2, '0')}`)).toBe(true);
    expect(jd.find((r) => r.s === 100 && r.i === 1 && /9\.0/.test(r.f))?.x).toBe('Check Oil Level');
    expect(jd.find((r) => r.s === 97 && r.i === 16 && /4\.5/.test(r.f))?.x).toBe('Stop and Drain Water Separator');
    expect(ENGINE_CODES.some((r) => /^description$/i.test(r.p.trim()))).toBe(false);
    expect(JSON.stringify(jd)).not.toMatch(/dealer|distributor/i);
  });
  it('typing 100-1 finds John Deere 000100.01 and the decoder lists it', () => {
    expect(searchPlantCodes('100-1').some((h) => h.brand === 'John Deere' && h.code === '000100.01')).toBe(true);
    expect(searchPlantCodes('000100.01')[0].code).toBe('000100.01');
  });
});

describe('SPN/FMI parsing and checks', () => {
  it('reads the ways technicians write a pair', () => {
    expect(parseSpnFmi('100-3')).toEqual({ spn: 100, fmi: 3 });
    expect(parseSpnFmi('100.03')).toEqual({ spn: 100, fmi: 3 });
    expect(parseSpnFmi('100/3')).toEqual({ spn: 100, fmi: 3 });
    expect(parseSpnFmi('SPN 100 FMI 3')).toEqual({ spn: 100, fmi: 3 });
    expect(parseSpnFmi('100-32')).toBeNull(); // FMI is 0..31
    expect(parseSpnFmi('P0100')).toBeNull();
  });
  it('maps FMIs to the SAE failure families', () => {
    expect(checkKindForFmi(3)).toBe('circuit-high');
    expect(checkKindForFmi(4)).toBe('circuit-low');
    expect(checkKindForFmi(5)).toBe('open-current');
    expect(checkKindForFmi(6)).toBe('open-current');
    expect(checkKindForFmi(1)).toBe('data-range');
    expect(checkKindForFmi(18)).toBe('data-range');
    expect(checkKindForFmi(2)).toBe('erratic');
    expect(checkKindForFmi(7)).toBe('mechanical');
    expect(checkKindForFmi(9)).toBe('network');
    expect(checkKindForFmi(12)).toBe('controller');
    expect(checkKindForFmi(13)).toBe('calibration');
    expect(checkKindForFmi(11)).toBe('other');
  });
  it('proprietary SPN range starts at 516096 (J1939 manufacturer-assigned)', () => {
    expect(isProprietarySpn(516095)).toBe(false);
    expect(isProprietarySpn(516096)).toBe(true);
  });
  it('an SPN/FMI search returns exact pair matches first', () => {
    const h = searchEngineCodes('100-1');
    expect(h.length).toBeGreaterThan(0);
    expect(h[0].matchedOn).toBe('spn-fmi');
    expect(h[0].s).toBe(100);
    expect(h[0].i).toBe(1);
  });
  it('blink codes are searchable', () => {
    const b = ENGINE_CODES.find((r) => r.b !== '')!;
    expect(searchEngineCodes(b.b).some((r) => r.b === b.b)).toBe(true);
  });
  it('the CAN check uses the J1939 termination value', () => {
    expect(CHECKS.network.steps[0]).toMatch(/60 ohm/);
    expect(CHECKS.network.steps[0]).toMatch(/120 ohm/);
  });
});

describe('worked examples (hand-checked)', () => {
  const v = Object.fromEntries(WORKED_EXAMPLES.map((w) => [w.id, w.result]));
  it('values', () => {
    expect(v.area).toBeCloseTo(78.54, 2); // π × 10² / 4 cm²
    expect(v.force).toBeCloseTo(196.3, 1); // 250 bar × 78.54 cm² / 100 = 196.35 kN, shown 196.3 (π-exact 196.3495)
    expect(v.speed).toBeCloseTo(0.25, 2); // 120 / (6 × 78.54) = 0.2546 m/s
    expect(v.pump).toBeCloseTo(85.5, 1); // 45 × 2000 × 0.95 / 1000
    expect(v.power).toBeCloseTo(35.6, 1); // 250 × 85.5 / 600 = 35.625 kW
    expect(v.motor).toBeCloseTo(318.3, 1); // 100 × 200 / 20π
    expect(v.shaft).toBeCloseTo(125.7, 1); // 600 × 2000 / 9549.3 = 125.66 kW
    expect(v.planetary).toBe(5); // 1 + 84/21
    expect(v.drift).toBeCloseTo(39.3, 1); // 5 × 78.54 / 10 = 39.27 mL/min
  });
  it('pull force uses the annulus: 250 × (78.54 − 38.48) / 100 = 100.1 kN', () => {
    const f = WORKED_EXAMPLES.find((w) => w.id === 'force')!;
    expect(f.working).toContain('100.1 kN');
  });
  it('helpers', () => {
    expect(shaftPowerKW(9549.3, 1000)).toBeCloseTo(1000, 6);
    expect(planetaryRatio(60, 20)).toBe(4);
  });
});

describe('drawings', () => {
  const files = fs.readdirSync(IMG_DIR).filter((f) => f.endsWith('.svg'));
  it('every listed drawing exists and every file is listed', () => {
    expect(DRAWINGS.length).toBe(29); // 19 + attachments, troubleshooting flow, exploded parts view, auger, + 6 most-asked problems (owner 2026-12-12)
    expect(files.length).toBe(DRAWINGS.length);
    for (const d of DRAWINGS) expect(files).toContain(`${d.file}.svg`);
  });
  it('each file is small, has a title and desc, and matches the listed size', () => {
    for (const d of DRAWINGS) {
      const t = fs.readFileSync(path.join(IMG_DIR, `${d.file}.svg`), 'utf8');
      expect(t.length).toBeLessThan(40_000);
      expect(t).toContain('<title');
      expect(t).toContain('<desc');
      expect(t).toContain(`viewBox="0 0 ${d.width} ${d.height}"`);
    }
  });
  it('every group has drawings', () => {
    for (const g of DRAWING_GROUPS) expect(DRAWINGS.some((d) => d.group === g.id)).toBe(true);
    expect(drawingSrc(DRAWINGS[0])).toMatch(/^\/images\/plant-oracle\/.+\.svg$/);
  });
});

describe('content rules', () => {
  const text = JSON.stringify([CHINESE_MAKES, PLATE_FIRST_STEPS, CHINESE_ENGINE_ROUTES, WORKED_EXAMPLES, PART_ID_RULES, NO_PUBLIC_LIST_MAKES, CHECKS, DRAWINGS]);
  it('no dealer or supplier is named or pointed to (owner, 2026-12-12)', () => {
    expect(text).not.toMatch(/dealer|supplier|distributor/i);
  });
  it('Chinese makes listed, gaps declared', () => {
    expect(CHINESE_MAKES.map((c) => c.brand)).toEqual(['XCMG', 'SANY', 'LiuGong', 'SDLG', 'Shantui', 'Zoomlion', 'Lonking']);
    for (const g of ['XCMG', 'Lonking', 'Shantui', 'SDLG', 'Zoomlion']) expect(DECLARED_GAPS).toContain(g);
    for (const c of CHINESE_MAKES) for (const e of c.examples) expect(e.url).toMatch(/^https:\/\//);
  });
  it('part rules state the standard facts correctly', () => {
    const all = JSON.stringify(PART_ID_RULES);
    expect(all).toContain('05 × 5 = 25 mm'); // ISO bore code
    expect(all).toContain('-8 hose = 8/16 in = 1/2 in = 12.7 mm');
    expect(all).toContain('10.9 = 1,000 MPa tensile, yield 900 MPa');
    expect(all).toContain('8.8 = 800 MPa, yield 640 MPa');
  });
});

describe('offline pack', () => {
  const pack: OfflinePack = {
    v: 'test',
    engine: [...ENGINE_CODES],
    oem: OEM_FAULT_CODES.map((r) => ({ brand: r.brand, family: r.family, code: r.code, description: r.description })),
  };
  it('offline search returns the same codes as the server', () => {
    for (const q of ['100-1', 'CA111', 'E01', 'oil pressure', '226', 'P0087', '000094.03', '94.3']) {
      const server = searchPlantCodes(q).map((h) => `${h.brand}|${h.code}`);
      const local = offlineSearch(pack, q).map((h) => `${h.brand}|${h.code}`);
      expect(local).toEqual(server);
    }
  });
  it('offline decode works without the network', () => {
    const j = offlineDecode(pack, 100, 1);
    expect(j.decoded.ok).toBe(true);
    expect(j.engineMatches.length).toBeGreaterThan(0);
    expect(j.checks?.title).toMatch(/outside its normal range/);
    expect(offlineDecode(null, 100, 1).decoded.ok).toBe(true); // tables are built in
    expect(j.engineMatches.some((r) => r.m === 'John Deere' && r.c === '000100.01')).toBe(true);
  });
  it('pack route serves every code', async () => {
    const r = packGET();
    const j = (await r.json()) as OfflinePack;
    expect(j.engine.length).toBe(ENGINE_CODES.length);
    expect(j.oem.length).toBe(OEM_FAULT_CODES.length);
  });
});

describe('library section renders server-side', () => {
  const html = renderToStaticMarkup(<PlantEngineeringLibrary />);
  it('has every section and every drawing as a lazy img with alt and size', () => {
    for (const id of ['engineering-drawings', 'engine-makes', 'chinese-makes', 'no-scanner', 'learn', 'parts']) expect(html).toContain(`id="${id}"`);
    const imgs = html.match(/<img [^>]+>/g) ?? [];
    expect(imgs.length).toBe(29);
    for (const i of imgs) {
      expect(i).toMatch(/loading="lazy"/);
      expect(i).toMatch(/alt="[^"]{20,}"/);
      expect(i).toMatch(/width="\d+"/);
    }
  });
  it('shows no outside sources: no source list, no source links, no publisher names (owner, 2026-12-13)', () => {
    expect(html).not.toMatch(/Sources for the engine code lists|sources below|Source: /);
    for (const s of Object.values(ENGINE_SOURCES)) {
      expect(html).not.toContain(s.url);
      expect(html).not.toContain(s.publisher);
    }
    for (const c of CHINESE_MAKES) for (const e of c.examples) {
      expect(html).not.toContain(e.url);
      expect(html).not.toContain(e.source);
    }
  });
  it('stays light (Bing flagged pages over 1 MB)', () => {
    expect(html.length).toBeLessThan(150_000);
  });
});
