// @vitest-environment node
/**
 * Plant Oracle plate reader: the real tesseract.js engine (self-hosted English
 * model, as the phone uses) reads a TEST machine plate rendered by
 * scripts/data/make-plate-fixture.py, and the tool recognises the machine and
 * returns the maker's published capacities.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ocrImage } from '@/lib/qs/ocr';
import { readPlate, type WmcTable } from '@/lib/plant-oracle/machineId';
import { findMachine, reconcileEngine, sortedCapacities, type SpecTable } from '@/lib/plant-oracle/machineSpecs';
import wmc from '@/lib/plant-oracle/data/wmc.json';
import specs from '@/lib/plant-oracle/data/machine-specs.json';

const LANG = join(process.cwd(), 'public', 'ocr', 'lang');

describe('photo of a machine plate', () => {
  it('reads the plate and recognises the machine with its fluid quantities', async () => {
    const img = new Uint8Array(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'ocr', 'machine-plate.png')));
    const r = await ocrImage(img, { paths: { langPath: LANG } });
    const p = readPlate(r.lines.join('\n'), wmc as WmcTable);
    expect(p.make).toBe('Komatsu');
    // tesseract may read the zero in 8M0 as the letter O; matching folds O/0 and I/1, the card shows the published model
    expect(p.model).toMatch(/^PC200LC-8M[0O]$/);
    expect(p.serial).toBe('350123');
    expect(p.engineSerial).toBe('26999999');
    expect(p.pin?.wmc).toBe('KMT');
    const m = findMachine(p.make, p.model, (specs as SpecTable).rows).exact[0];
    expect(m.model).toBe('PC200LC-8M0');
    // the engine model read from the photo is checked against the published engine (6 may be read as G)
    expect(reconcileEngine(p.engineModel, m.engine)).toBe('SAA6D107E-1');
    const caps = Object.fromEntries(sortedCapacities(m.capacities).map((c) => [c.kind, c.litres]));
    expect(caps['engine-oil']).toBe(23.1);
    expect(caps.coolant).toBe(20.4);
    expect(caps['hydraulic-tank']).toBe(135);
  }, 120000);
});
