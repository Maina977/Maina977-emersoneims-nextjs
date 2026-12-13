/**
 * Plant Oracle plate reader and workshop tools (2026-12-12). Every expected
 * number is hand-worked in the comment beside it, or is the value printed on
 * the maker's page that the row cites (checked by eye on 2026-12-12).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { decodePin, readPlate, cleanPin, modelKey, type WmcTable } from '@/lib/plant-oracle/machineId';
import { findMachine, reconcileEngine, fluidKind, sortedCapacities, serviceFilters, partsRequestText, modelFamily, MACHINE_TYPES, type SpecTable } from '@/lib/plant-oracle/machineSpecs';
import { boltTorqueNm, proofStressMPa, readIso4406, iso4406Range, percentWorn, SYMPTOMS, CHECK_TITLES_SW, INTERVAL_TEMPLATE } from '@/lib/plant-oracle/workshop';
import { CHECKS } from '@/lib/plant-oracle/engineSearch';
import { TREES, TESTS } from '@/lib/plant-oracle/diagnostics';
import { DRAWINGS } from '@/lib/plant-oracle/drawings';
import wmcJson from '@/lib/plant-oracle/data/wmc.json';
import specJson from '@/lib/plant-oracle/data/machine-specs.json';
import MachineIdentifier from '@/components/plant-oracle/MachineIdentifier';
import WorkshopTools from '@/components/plant-oracle/WorkshopTools';
import PlantEngineeringLibrary from '@/components/plant-oracle/PlantEngineeringLibrary';

const WMC = wmcJson as WmcTable;
const SPECS = specJson as SpecTable;
const litres = (make: string, model: string, kind: string) => {
  const m = findMachine(make, model, SPECS.rows).exact[0];
  return m ? sortedCapacities(m.capacities).filter((c) => c.kind === kind).map((c) => c.litres) : null;
};

describe('PIN (ISO 10261) and the maker-code register', () => {
  it('splits a 17-character PIN into maker code, descriptor, check character and machine number', () => {
    // CAT | 0320D | C | ABC12345  (3 + 5 + 1 + 8 = 17)
    const d = decodePin('cat 0320d-cabc12345', WMC)!;
    expect(d.pin).toBe('CAT0320DCABC12345');
    expect(d.wmc).toBe('CAT');
    expect(d.brand).toBe('Caterpillar');
    expect(d.descriptor).toBe('0320D');
    expect(d.check).toBe('C');
    expect(d.indicator).toBe('ABC12345');
  });
  it('recognises Komatsu, JCB, SANY and XCMG maker codes', () => {
    expect(decodePin('KMTPC160CK0123456', WMC)?.brand).toBe('Komatsu');
    expect(decodePin('JCB3CX4TCE2345678', WMC)?.brand).toBe('JCB');
    expect(decodePin('SYK0215CCN0123456', WMC)?.brand).toBe('SANY');
    expect(decodePin('XCM0215DLK0123456', WMC)?.brand).toBe('XCMG');
  });
  it('refuses anything that is not 17 characters', () => {
    expect(decodePin('CAT0320D', WMC)).toBeNull();
    expect(cleanPin(' kmt-pc200 ')).toBe('KMTPC200');
  });
  it('register carries its source and no addresses', () => {
    expect(WMC.source.url).toMatch(/^https:\/\/www\.aem\.org\//);
    expect(Object.keys(WMC.codes).length).toBeGreaterThan(1000);
    for (const v of Object.values(WMC.codes)) expect(Object.keys(v).sort()).toEqual(['b', 'n']);
  });
});

describe('reading a plate', () => {
  it('reads make, model, serial and engine from typed plate text', () => {
    const r = readPlate('KOMATSU\nMODEL PC200-8M0\nSERIAL NO 350123\nENGINE MODEL SAA6D107E-1\nENGINE NO 26999999', WMC);
    expect(r.make).toBe('Komatsu');
    expect(r.model).toBe('PC200-8M0');
    expect(r.serial).toBe('350123');
    expect(r.engineModel).toBe('SAA6D107E-1');
    expect(r.engineSerial).toBe('26999999');
  });
  it('takes the make from the PIN when the name is missing', () => {
    const r = readPlate('PIN CAT0320DCABC12345\nMODEL 320D', WMC);
    expect(r.make).toBe('Caterpillar');
    expect(r.makeFrom).toBe('PIN maker code');
    expect(r.pin?.wmc).toBe('CAT');
  });
  it('says what is missing instead of guessing', () => {
    const r = readPlate('nothing useful here', WMC);
    expect(r.make).toBeNull();
    expect(r.notes.join(' ')).toMatch(/No make or PIN/);
  });
  it('model keys ignore spaces and dashes', () => {
    expect(modelKey('PC200LC-8M0')).toBe('PC200LC8M0');
    expect(modelFamily('PC200LC-8M0')).toBe('PC200');
    expect(modelFamily('320 GC')).toBe('320');
  });
});

describe('machine recognition gives the maker\'s published refill capacities', () => {
  it('Cat 320 GC: engine oil 15 L, cooling 25 L, hydraulic tank 115 L, system 234 L (cat.com page)', () => {
    expect(litres('CAT', '320 GC', 'engine-oil')).toEqual([15]);
    expect(litres('Caterpillar', '320GC', 'coolant')).toEqual([25]);
    expect(litres('Caterpillar', '320-GC', 'hydraulic-tank')).toEqual([115]);
    expect(litres('Caterpillar', '320 GC', 'hydraulic-system')).toEqual([234]);
    expect(litres('Caterpillar', '320 GC', 'fuel')).toEqual([345]);
  });
  it('Komatsu PC200LC-8M0: engine 23.1 L, coolant 20.4 L, hydraulic tank 135 L, swing 6.5 L (komatsu.com page)', () => {
    expect(litres('Komatsu', 'PC200LC-8M0', 'engine-oil')).toEqual([23.1]);
    expect(litres('Komatsu', 'PC200LC-8M0', 'coolant')).toEqual([20.4]);
    expect(litres('Komatsu', 'PC200LC-8M0', 'hydraulic-tank')).toEqual([135]);
    expect(litres('Komatsu', 'PC200LC-8M0', 'swing-drive')).toEqual([6.5]);
  });
  it('a photo misreading 0 as O or 1 as I still matches', () => {
    expect(findMachine('Komatsu', 'PC200LC-8MO', SPECS.rows).exact[0]?.model).toBe('PC200LC-8M0');
    expect(findMachine('Komatsu', 'PC210LC1-11', SPECS.rows).exact[0]?.model).toBe('PC210LCi-11');
  });
  it('an engine model misread from a photo is corrected only when it matches the published engine', () => {
    expect(reconcileEngine('SAAGD107E-1', 'Komatsu SAA6D107E-1')).toBe('SAA6D107E-1');
    expect(reconcileEngine('SAA6D114E-3', 'Komatsu SAA6D107E-1')).toBe('SAA6D114E-3');
    expect(reconcileEngine(null, 'Komatsu SAA6D107E-1')).toBeNull();
  });
  it('an unknown model gets no numbers, only similar names to check', () => {
    const r = findMachine('Komatsu', 'PC200-8', SPECS.rows);
    expect(r.exact).toEqual([]);
    expect(r.similar.map((s) => s.model)).toContain('PC200LC-8M0');
    // 2026-12-13: SANY SY215C now has SANY's published figures; XCMG has none yet (no maker document checked).
    expect(findMachine('XCMG', 'XE215C', SPECS.rows).exact).toEqual([]);
  });
  it('every row cites the maker page it came from and has positive litres', () => {
    expect(SPECS.rows.length).toBeGreaterThanOrEqual(140);
    expect(SPECS.source.retrieved).toBe('2026-12-12');
    for (const r of SPECS.rows) {
      // Makers' own domains only (Hitachi, Volvo CE and SANY added 2026-12-13).
      expect(r.url).toMatch(/^https:\/\/(www\.(cat\.com\/en_ZA|komatsu\.com\/en-au|volvoce\.com|sanyglobal\.com)|hitachicm\.com)\//);
      for (const c of r.capacities) expect(c.litres).toBeGreaterThan(0);
    }
  });
  it('the one inconsistent maker figure found (PC490LCi-11 fuel 65 L vs 650 L) is flagged on the card', () => {
    const m = findMachine('Komatsu', 'PC490LCi-11', SPECS.rows).exact[0];
    expect(m.note).toMatch(/65 L/);
  });
  it('fluid lines are classified by their wording', () => {
    expect(fluidKind('Engine Oil - With Filter')).toBe('engine-oil');
    expect(fluidKind('Crankcase')).toBe('engine-oil');
    expect(fluidKind('Engine')).toBe('engine-oil');
    expect(fluidKind('Radiator')).toBe('coolant');
    expect(fluidKind('Hydraulic System - Including Tank')).toBe('hydraulic-system');
    expect(fluidKind('Transmission - Hydraulic Tank')).toBe('transmission');
    expect(fluidKind('Differential - Final Drives - Front')).toBe('axle');
    expect(fluidKind('Final Drive - Each')).toBe('final-drive');
    expect(fluidKind('Diesel Exhaust Fluid')).toBe('def');
    expect(fluidKind('Ultra capacitor cooling system')).toBe('other');
  });
  it('filters are listed by type and position, never with a part number', () => {
    for (const t of MACHINE_TYPES) {
      const f = serviceFilters(t.id);
      expect(f.map((x) => x.name)).toContain('Engine oil filter');
      for (const x of f) expect(`${x.name} ${x.where} ${x.when}`).not.toMatch(/\b\d{3}-\d{4}\b|\b\d{7,}\b/);
    }
  });
  it('the parts request carries the plate details', () => {
    const t = partsRequestText({ make: 'Komatsu', model: 'PC200-8', serial: '350123', engineModel: 'SAA6D107E-1', hours: '8200' });
    expect(t).toContain('Model: PC200-8');
    expect(t).toContain('Serial number: 350123');
    expect(t).toContain('Engine model: SAA6D107E-1');
    expect(t).toContain('Hour meter: 8200');
    expect(t).toMatch(/Service kit/);
  });
});

describe('workshop numbers, hand-worked', () => {
  it('bolt torque M12 class 8.8, K 0.20', () => {
    // F = 0.75 × 580 × 84.3 = 36,670.5 N; T = 0.20 × 36,670.5 × 12 / 1000 = 88.0 N·m
    const r = boltTorqueNm('M12', '8.8', 0.2);
    expect(r.preloadKN).toBeCloseTo(36.67, 2);
    expect(r.torqueNm).toBeCloseTo(88.01, 1);
  });
  it('bolt torque M20 class 10.9, K 0.20 and oiled K 0.15', () => {
    // F = 0.75 × 830 × 245 = 152,512.5 N; T = 0.20 × 152,512.5 × 20 / 1000 = 610.05; × 0.15/0.20 = 457.5
    expect(boltTorqueNm('M20', '10.9', 0.2).torqueNm).toBeCloseTo(610.05, 1);
    expect(boltTorqueNm('M20', '10.9', 0.15).torqueNm).toBeCloseTo(457.54, 1);
  });
  it('class 8.8 proof stress is 580 MPa to M16 and 600 MPa above (ISO 898-1)', () => {
    expect(proofStressMPa('8.8', 16)).toBe(580);
    expect(proofStressMPa('8.8', 20)).toBe(600);
    expect(proofStressMPa('10.9', 12)).toBe(830);
    expect(proofStressMPa('12.9', 12)).toBe(970);
  });
  it('ISO 4406 18/16/13', () => {
    const r = readIso4406('18/16/13')!;
    expect(r.map((x) => [x.over, x.upTo])).toEqual([[1300, 2500], [320, 640], [40, 80]]);
    expect(readIso4406('18/16')).toBeNull();
    expect(readIso4406('30/16/13')).toBeNull();
    // each scale number doubles the one below it
    for (let c = 7; c <= 24; c++) expect(iso4406Range(c)!.over).toBe(iso4406Range(c - 1)!.upTo);
  });
  it('undercarriage percent worn', () => {
    // pitch new 100.0, limit 103.0, measured 101.5: (1.5 / 3.0) × 100 = 50 %
    expect(percentWorn(100, 103, 101.5)).toBeCloseTo(50, 6);
    // grouser height shrinks: new 26, limit 10, measured 18: (−8 / −16) × 100 = 50 %
    expect(percentWorn(26, 10, 18)).toBeCloseTo(50, 6);
    expect(percentWorn(1, 1, 1)).toBeNull();
  });
  it('service intervals ascend', () => {
    const h = INTERVAL_TEMPLATE.map((x) => x.hours);
    expect(h).toEqual([...h].sort((a, b) => a - b));
  });
});

describe('symptom finder and Kiswahili', () => {
  it('every symptom points at a real procedure, test and drawing', () => {
    for (const s of SYMPTOMS) {
      if (s.tree) expect(TREES.some((t) => t.id === s.tree), s.id).toBe(true);
      for (const t of s.tests ?? []) expect(TESTS.some((x) => x.id === t), `${s.id}:${t}`).toBe(true);
      if (s.drawing) expect(DRAWINGS.some((d) => d.file === s.drawing), s.id).toBe(true);
      expect(s.sw.length).toBeGreaterThan(5);
    }
    // every guided procedure is reachable from a symptom
    for (const t of TREES) expect(SYMPTOMS.some((s) => s.tree === t.id), t.id).toBe(true);
  });
  it('every check type has a Kiswahili title', () => {
    for (const k of Object.keys(CHECKS)) expect(CHECK_TITLES_SW[k], k).toBeTruthy();
  });
});

describe('no dealer or supplier named; pages render', () => {
  const files = ['lib/plant-oracle/workshop.ts', 'lib/plant-oracle/machineSpecs.ts', 'lib/plant-oracle/machineId.ts', 'lib/plant-oracle/data/machine-specs.json', 'components/plant-oracle/MachineIdentifier.tsx', 'components/plant-oracle/WorkshopTools.tsx'];
  it('no dealer, distributor or supplier wording in the new files', () => {
    for (const f of files) {
      const t = fs.readFileSync(path.join(process.cwd(), f), 'utf8').replace(/No dealer or supplier is named \(owner, 2026-12-12\)\./g, '');
      expect(t, f).not.toMatch(/dealer|distributor|supplier/i);
    }
  });
  it('plate reader and workshop tools render server-side', () => {
    const a = renderToStaticMarkup(<MachineIdentifier />);
    expect(a).toContain('Plate reader');
    expect(a).toContain('plate-photo');
    const b = renderToStaticMarkup(<WorkshopTools />);
    for (const id of ['symptoms', 'service-log', 'bolt-torque', 'oil-analysis', 'fluids', 'undercarriage-wear']) expect(b).toContain(`id="${id}"`);
    expect(b).toContain('88'); // M12 8.8 dry in the default calculator line
  });
  it('library carries the common SPN and FMI tables', () => {
    const html = renderToStaticMarkup(<PlantEngineeringLibrary />);
    expect(html).toContain('id="common-codes"');
    expect(html).toContain('Engine Oil Pressure');
  });
});
