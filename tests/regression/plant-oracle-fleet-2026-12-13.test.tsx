/**
 * Forklifts, tractors and combine harvesters in Kenya (owner request 2026-12-13).
 * Engine figures below were hand-checked against two or more spec tables on
 * 2026-12-13 (see the header of lib/plant-oracle/kenyaFleet.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FLEET_MAKES, FLEET_SERVICE, FLEET_CODES, FLEET_KIND_DRAWINGS, fleetByKind } from '@/lib/plant-oracle/kenyaFleet';
import { readPlate } from '@/lib/plant-oracle/machineId';
import { serviceFilters, MACHINE_TYPES } from '@/lib/plant-oracle/machineSpecs';
import { ALL_MODELS } from '@/lib/plant-oracle/three/all';
import FleetMakes from '@/components/plant-oracle/FleetMakes';

const engineOf = (brand: string, model: string) =>
  FLEET_MAKES.flatMap((m) => (m.brand === brand ? m.engines : [])).find((e) => e.model === model)?.engine ?? '';

describe('makes asked for by the owner', () => {
  it('forklifts include Hyster and Toyota, and other makes found in Kenya', () => {
    const b = fleetByKind('forklift').map((m) => m.brand);
    for (const x of ['Hyster', 'Toyota', 'Linde', 'TCM', 'Komatsu', 'Heli', 'Hangcha']) expect(b).toContain(x);
  });
  it('tractors include Massey Ferguson, John Deere, SAME and Ford, and other makes found in Kenya', () => {
    const b = fleetByKind('tractor').map((m) => m.brand);
    for (const x of ['Massey Ferguson', 'John Deere', 'SAME', 'Ford', 'New Holland', 'Kubota']) expect(b).toContain(x);
  });
  it('combine harvesters cover the makes found in Kenya', () => {
    const b = fleetByKind('combine').map((m) => m.brand);
    for (const x of ['CLAAS', 'New Holland', 'Case IH', 'John Deere', 'Massey Ferguson']) expect(b).toContain(x);
  });
  it('every make has models and a note; no make is listed twice for the same kind', () => {
    const seen = new Set<string>();
    for (const m of FLEET_MAKES) {
      const k = `${m.kind}:${m.brand}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
      expect(m.models.length, k).toBeGreaterThan(0);
      expect(m.note.length, k).toBeGreaterThan(30);
    }
  });
});

describe('confirmed engine pairings', () => {
  it('MF 240: Perkins AD3.152, 3-cylinder, 2.5 L, 46 hp', () => {
    expect(engineOf('Massey Ferguson', 'MF 240')).toBe('Perkins AD3.152, 3-cylinder diesel, 2.5 L, 46 hp');
  });
  it('MF 375: Perkins A4.236, 4-cylinder, 3.9 L (236 cu in x 16.387 = 3,867 cc, rounds to 3.9 L)', () => {
    expect(236 * 16.387).toBeCloseTo(3867, 0);
    expect(engineOf('Massey Ferguson', 'MF 375')).toBe('Perkins A4.236, 4-cylinder diesel, 3.9 L');
  });
  it('Ford 6610 (1982-93): 4.4 L (268 cu in x 16.387 = 4,392 cc)', () => {
    expect(268 * 16.387).toBeCloseTo(4392, 0);
    expect(engineOf('Ford', 'Ford 6610 (1982 to 1993)')).toMatch(/^Ford 4-cylinder diesel, 4\.4 L; the later 6610S \(1994 to 2003\) has a 5\.0 L$/);
  });
  it('John Deere 5075E: 2.9 L three-cylinder, 55 kW = 75 hp (55 / 0.7457 = 73.8 hp SAE; 55 / 0.7355 = 74.8 hp metric)', () => {
    expect(55 / 0.7355).toBeCloseTo(74.8, 1);
    expect(engineOf('John Deere', '5055E and 5075E')).toMatch(/2\.9 L, 3-cylinder; 5075E rated 55 kW \(75 hp\) at 2,100 rpm/);
  });
  it('Toyota 8FD20-30: 1DZ-II, 2,486 cc', () => {
    expect(engineOf('Toyota', '8FD20 to 8FD30')).toMatch(/1DZ-II four-cylinder diesel, 2,486 cc, or the 1DZ-III/);
  });
  it('Hyster H2.0-3.5FT: PSI 2.4 L (2,351 cc) LPG; Yanmar 4TNE92 diesel (92 mm x 100 mm x 4 = 2.659 L)', () => {
    expect((Math.PI / 4) * 9.2 ** 2 * 10 * 4 / 1000).toBeCloseTo(2.659, 3);
    expect(engineOf('Hyster', 'H2.0 to H3.5FT, LPG')).toBe('PSI 2.4 L (2,351 cc)');
    expect(engineOf('Hyster', 'H2.0 to H3.5FT, diesel')).toMatch(/Yanmar 4TNE92 \(about 2\.66 L\)/);
  });
  it('New Holland TC5.30: 6-cylinder 5.9 L, 96 kW (131 hp metric: 96.35 / 0.7355 = 131.0)', () => {
    expect(96.35 / 0.7355).toBeCloseTo(131.0, 1);
    expect(engineOf('New Holland', 'TC5.30')).toBe('6-cylinder, 5.9 L, 96 kW (131 hp)');
  });
});

describe('plate reader knows the new makes', () => {
  const cases: [string, string][] = [
    ['HYSTER\nMODEL H2.5FT\nSERIAL NO. L177B12345X', 'Hyster'],
    ['TOYOTA\nMODEL 8FD25\nSERIAL NO. 8FD25-12345', 'Toyota'],
    ['MASSEY FERGUSON\nMODEL MF 375\nSERIAL NO. 123456', 'Massey Ferguson'],
    ['FORD\nMODEL 6610\nSERIAL NO. BC12345', 'Ford'],
    ['SAME\nMODEL EXPLORER 95\nSERIAL NO. 12345', 'SAME'],
    ['NEW HOLLAND\nMODEL TT75\nSERIAL NO. 12345', 'New Holland'],
    ['CLAAS\nTYPE DOMINATOR\nSERIAL NO. 12345', 'CLAAS'],
    ['HANGCHA\nMODEL CPCD30\nSERIAL NO. 12345', 'Hangcha'],
  ];
  for (const [plate, make] of cases) {
    it(make, () => expect(readPlate(plate, null).make).toBe(make));
  }
  it('an engine maker on the plate does not become the machine make', () => {
    const r = readPlate('TOYOTA\nMODEL 8FD25\nENGINE MODEL 1DZ\nENGINE MITSUBISHI', null);
    expect(r.make).toBe('Toyota');
  });
  it('makes already recognised still read the same', () => {
    expect(readPlate('KOMATSU\nMODEL PC200-8', null).make).toBe('Komatsu');
    expect(readPlate('CASE\nMODEL 580ST', null).make).toBe('CASE / CNH');
    expect(readPlate('CATERPILLAR\nMODEL 320D', null).make).toBe('Caterpillar');
  });
  it('the word "same" in ordinary plate text is not read as the make', () => {
    expect(readPlate('MODEL X1\nUSE THE SAME OIL', null).make).toBeNull();
  });
});

describe('service filters and types', () => {
  it('forklift, tractor and combine are machine types with their own filter lists', () => {
    const ids = MACHINE_TYPES.map((t) => t.id);
    for (const id of ['forklift', 'tractor', 'combine']) {
      expect(ids).toContain(id);
      const f = serviceFilters(id).map((x) => x.name);
      expect(f).toContain('Engine oil filter');
    }
    expect(serviceFilters('forklift').map((x) => x.name).join(' ')).toMatch(/LPG filter/);
    expect(serviceFilters('forklift').map((x) => x.name).join(' ')).not.toMatch(/DEF/);
    expect(serviceFilters('tractor').map((x) => x.name).join(' ')).toMatch(/Transmission and hydraulic oil filter/);
    expect(serviceFilters('combine').map((x) => x.name).join(' ')).toMatch(/Rotary engine-air screen/);
  });
  it('each kind has service checks and a code note', () => {
    for (const k of ['forklift', 'tractor', 'combine'] as const) {
      expect(FLEET_SERVICE[k].length).toBeGreaterThanOrEqual(5);
      expect(FLEET_CODES[k]).toMatch(/SPN/);
    }
  });
  it('each kind links to a 3D drawing that exists', () => {
    const ids = new Set(ALL_MODELS.map((m) => m.id));
    for (const list of Object.values(FLEET_KIND_DRAWINGS)) for (const d of list) expect(ids.has(d.id), d.id).toBe(true);
  });
});

describe('fleet section', () => {
  const html = renderToStaticMarkup(<FleetMakes />);
  const text = html.replace(/<[^>]+>/g, ' ');

  it('renders every make and every confirmed engine', () => {
    for (const m of FLEET_MAKES) {
      expect(text, m.brand).toContain(m.brand.replace(/&/g, '&amp;'));
      for (const e of m.engines) expect(text, e.model).toContain(e.engine.replace(/&/g, '&amp;'));
    }
    expect(html).toContain('#view-forklift');
    expect(html).toContain('#view-tractor');
    expect(html).toContain('#view-combine-harvester');
  });

  it('names no dealer, distributor, supplier or outside source', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'lib', 'plant-oracle', 'kenyaFleet.ts'), 'utf8');
    const banned = /Car\s*&\s*General|Cargen|FMD|Inchcape|Bisedge|Simba|ICS Agri|Mobikey|Grupo JAP|Mantrac|truck1|jiji|lectura|tractordata|koneviesti|ritchie|https?:\/\/|\bSAE\b|\bISO\b|Source:/i;
    expect(text).not.toMatch(banned);
    expect(src.replace(/^\s*(\*|\/\/).*$/gm, '')).not.toMatch(banned);
  });

  it('is on the main Oracle page', () => {
    const page = fs.readFileSync(path.join(process.cwd(), 'app', 'plant-equipment-oracle', 'page.tsx'), 'utf8');
    expect(page).toContain('<FleetMakes />');
  });
});
