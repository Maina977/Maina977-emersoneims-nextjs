/**
 * /generators sales desk (owner brief 2026-12-19). One block per item of the brief, with hand-worked figures.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GENSET_KVA_LADDER } from '@/lib/calculators/generatorSizing';
import { GENERATOR_SIZES } from '@/lib/products/generatorSizes';
import { canopyFor, DESK_SIZES, fuelAtLoad, fuelTable, litresPerKwh, SET_ROWS } from '@/lib/generators/desk/setData';
import {
  ATS_FRAMES, BREAKERS, chooseCable, controlCoreMm2, designInstallation, earthMm2, plinthFor, routeLength, SWA_2C, SWA_4C, VD_LIMIT_PCT,
} from '@/lib/generators/desk/installation';
import {
  adviseSize, comparePower, deskSize, PREMISES, priceLine, SYNC_CYCLE_S, SYNC_STAGES, syncOptions, syncState, TANK_CASES, type TankCase,
} from '@/lib/generators/desk/choices';
import { DeskGuide, DeskTop } from '@/components/generators/desk/GeneratorSalesDesk';
import GeneratorCalculator from '@/components/generators/generatorscalculator';

const read = (f: string) => readFileSync(join(__dirname, '..', '..', f), 'utf8');
const top = renderToStaticMarkup(createElement(DeskTop));
const guide = renderToStaticMarkup(createElement(DeskGuide));

describe('brief: outputs 10 to 3,000 kVA and consumption per hour', () => {
  it('covers every size the sizing engine and the size pages can give, in order', () => {
    expect(DESK_SIZES[0]).toBe(10);
    expect(DESK_SIZES[DESK_SIZES.length - 1]).toBe(3000);
    for (const k of GENSET_KVA_LADDER.filter((s) => s >= 10)) expect(DESK_SIZES, String(k)).toContain(k);
    for (const s of GENERATOR_SIZES) expect(DESK_SIZES, s.slug).toContain(s.kva);
    expect([...DESK_SIZES].sort((a, b) => a - b)).toEqual([...DESK_SIZES]);
  });
  it('fuel: published sizes return the published figures; others interpolate', () => {
    const t100 = fuelTable(100);
    [25, 18, 12].forEach((v, i) => expect(t100[i]).toBeCloseTo(v, 9));
    expect(fuelTable(2500)[0]).toBeCloseTo(497, 9);
    // 3,000 kVA = 2,400 kW at the 2,750 kVA set's 528/2,200 = 0.24 L/kWh = 576 L/h
    expect(fuelTable(3000)[0]).toBeCloseTo(576, 9);
    // 125 kVA full load: 0.3125 + (25/36)(0.321691 - 0.3125) = 0.318883 L/kWh x 100 kW = 31.888 L/h
    expect(fuelTable(125)[0]).toBeCloseTo(31.888, 2);
    // Below half load on the 75-50 line: 100 kVA at 20 kW (25%): 12 - (18 - 12) = 6 L/h
    expect(fuelAtLoad(100, 20)).toBeCloseTo(6, 9);
    expect(fuelAtLoad(100, 70)).toBeCloseTo(21.5, 9);
  });
  it('every litres-per-kWh figure is physically plausible and litres per hour never fall as sets grow', () => {
    let last = [0, 0, 0];
    for (const k of DESK_SIZES) {
      for (const v of litresPerKwh(k)) { expect(v, `${k} kVA`).toBeGreaterThan(0.22); expect(v, `${k} kVA`).toBeLessThan(0.41); }
      const t = fuelTable(k);
      t.forEach((v, i) => expect(v, `${k} kVA`).toBeGreaterThanOrEqual(last[i] - 1e-9));
      last = [...t];
    }
    for (const r of SET_ROWS) expect(r.kw, `${r.kva}`).toBeCloseTo(r.kva * 0.8, 6);
  });
  it('the table is in the server HTML with every size', () => {
    for (const k of DESK_SIZES) expect(guide, `${k}`).toContain(`${k.toLocaleString('en-GB')} kVA`);
    expect(guide.match(/<tr class="border-t border-white\/10 odd/g)?.length).toBe(DESK_SIZES.length);
    expect(guide).toMatch(/Litres\/hour, half load.*Litres\/hour, 75% load.*Litres\/hour, full load/);
  });
});

describe('brief: installation requirements per generator from one answer, the distance', () => {
  it('100 kVA at 30 m, worked by hand', () => {
    const i = designInstallation(100, 30)!;
    expect(i.routeM).toBe(39); // 30 x 1.1 + 6
    expect(i.ib).toBeCloseTo(139.12, 2); // 100,000 / (1.7321 x 415)
    expect(i.breakerA).toBe(160);
    expect(i.atsA).toBe(160);
    // 50 mm2 buried: 135 x 0.96 = 129.6 A, too small; 70 mm2: 167 x 0.96 = 160.3 A
    expect(i.cable).toMatchObject({ runs: 1, mm2: 70, cores: 4, method: 'buried' });
    expect(i.cable!.capacityA).toBeCloseTo(160.32, 2);
    // 0.6 mV/A/m x 139.12 A x 39 m = 3.255 V = 0.784 %
    expect(i.cable!.dropV).toBeCloseTo(3.255, 2);
    expect(i.cable!.dropPct).toBeCloseTo(0.784, 2);
    expect(i.earth).toEqual({ mm2: 35, runs: 1 });
    expect(i.control).toMatchObject({ cores: 12, mm2: 1.5, vdc: 12 });
    expect(i.fuel.threeQuarter).toBeCloseTo(18, 9);
    expect(i.fuel.tankHours).toBeCloseTo(240 / 18, 9);
    expect(i.fuel.reserve24L).toBe(500); // 432 rounded up
  });
  it('500 kVA: two cables in parallel on ladder; 3,000 kVA: many, never one small cable', () => {
    const a = designInstallation(500, 30)!;
    // 695.6 A -> 800 A breaker. 2 x 240 mm2: 546 x 0.91 x 0.87 x 2 = 864.5 A
    expect(a.breakerA).toBe(800);
    expect(a.cable).toMatchObject({ runs: 2, mm2: 240, method: 'ladder' });
    expect(a.cable!.capacityA).toBeCloseTo(864.54, 1);
    const b = designInstallation(3000, 30)!;
    expect(b.breakerA).toBe(5000);
    expect(b.cable!.runs).toBeGreaterThanOrEqual(10);
    expect(b.cable!.capacityA).toBeGreaterThanOrEqual(5000);
  });
  it('10 kVA is single-phase on two-core cable', () => {
    const i = designInstallation(10, 30)!;
    expect(i.phase).toBe('single');
    expect(i.ib).toBeCloseTo(41.67, 2);
    expect(i.poles).toBe(2);
    expect(i.cable!.cores).toBe(2);
  });
  it('every size at 1 to 1,000 m: breaker carries the current, cable carries the breaker, volt drop in limit, longer never smaller', () => {
    for (const k of DESK_SIZES) {
      let copper = 0;
      for (const m of [1, 10, 30, 75, 150, 300, 600, 1000]) {
        const i = designInstallation(k, m)!;
        expect(i.breakerA).toBeGreaterThanOrEqual(i.ib);
        expect(i.atsA).toBeGreaterThanOrEqual(i.breakerA);
        if (!i.cable) { expect(i.notes.join(' '), `${k} at ${m}`).toMatch(/Standing the set closer/); continue; }
        expect(i.cable.capacityA).toBeGreaterThanOrEqual(i.breakerA);
        expect(i.cable.dropPct).toBeLessThanOrEqual(VD_LIMIT_PCT);
        expect(i.earth!.runs).toBe(i.cable.runs);
        const c = i.cable.runs * i.cable.mm2;
        expect(c, `${k} at ${m}`).toBeGreaterThanOrEqual(copper * 0.99);
        copper = Math.max(copper, c);
      }
      expect(designInstallation(k, 150)!.cable, `${k} at 150 m`).not.toBeNull();
    }
  });
  it('cable tables rise with size and fall in volt drop; earth, control cable and route rules', () => {
    for (const t of [SWA_4C, SWA_2C]) for (let n = 1; n < t.length; n++) {
      expect(t[n].d).toBeGreaterThan(t[n - 1].d); expect(t[n].e).toBeGreaterThan(t[n - 1].e); expect(t[n].mv).toBeLessThan(t[n - 1].mv);
    }
    expect([10, 16, 25, 35, 50, 95, 185, 300].map(earthMm2)).toEqual([10, 16, 16, 16, 25, 50, 95, 150]);
    // 12 V: 2 x 206 m x 12.1 x 1.2 / 1000 x 0.2 A = 1.196 V, inside 1.2 V; 207 m is not
    expect([controlCoreMm2(206, 12), controlCoreMm2(207, 12), controlCoreMm2(400, 24), controlCoreMm2(5000, 12)]).toEqual([1.5, 2.5, 1.5, null]);
    expect([1, 30, 100].map(routeLength)).toEqual([8, 39, 116]);
    expect(chooseCable(4000, 5000, 5000)).toBeNull();
    for (const l of [BREAKERS, ATS_FRAMES]) expect([...l].sort((a, b) => a - b)).toEqual([...l]);
  });
  it('rejects nonsense distances and sizes', () => {
    for (const d of [0, -5, 1001, NaN, Infinity]) expect(designInstallation(100, d)).toBeNull();
    for (const k of [0, 9, 3001, NaN]) expect(designInstallation(k, 30)).toBeNull();
  });
  it('the calculator asks for the distance; the size is already filled', () => {
    expect(top).toContain('Distance from the KPLC meter board (metres)');
    expect(top).toContain('already filled from step 1');
    for (const s of ['Power cable', 'Earth cable', 'Signal and control cable', 'Generator breaker', 'Automatic changeover (ATS)', 'Plinth', 'Base tank', 'Shade or room', 'Battery charger and heater supply']) expect(top, s).toContain(s);
  });
});

describe('brief: the right size from power needs', () => {
  it('office in Nairobi, worked by hand', () => {
    // 60x15 + 20x200 + 1000 + 200 + 4x1200 = 10,900 W; biggest start step: one 1,200 W air conditioner x (3 - 1) = 2,400 W
    const r = adviseSize(PREMISES.find((p) => p.id === 'office')!.loads, 0, 'nairobi')!;
    expect(r.runningKW).toBeCloseTo(10.9, 9);
    expect(r.peakStartKW).toBeCloseTo(13.3, 9);
    // derating 0.898 x 0.98 = 0.88004; 13.3 x 1.2 / (0.8 x 0.88004) = 22.67 -> 23 -> 25 kVA
    expect(r.minimumKVA).toBe(23);
    expect(deskSize(r)).toBe(25);
  });
  it('every starting point gives a size; nothing selected gives none; more than 3,000 kVA says so', () => {
    for (const p of PREMISES) expect(DESK_SIZES, p.id).toContain(deskSize(adviseSize(p.loads, 0, 'coast')));
    expect(adviseSize({}, 0, 'nairobi')).toBeNull();
    expect(deskSize(adviseSize({}, 5000, 'nairobi'))).toBeNull();
    expect(deskSize(adviseSize({ led: 1 }, 0, 'nairobi'))).toBe(10);
  });
  it('prices come only from the confirmed list', () => {
    expect(priceLine(100)).toBe('KES 2,100,000 open · KES 2,500,000 silent');
    expect(priceLine(30)).toBe('Request current price');
    expect(priceLine(3000)).toBe('Request current price');
  });
});

describe('brief: synchronisation, options, explanation and animation', () => {
  it('the animation starts unsynchronised, matches voltage, speed and phase, closes in phase, then shares equally', () => {
    expect(syncState(0)).toMatchObject({ stage: 0, volts: 0, closed: false, share2: 0 });
    for (let t = 0; t < SYNC_CYCLE_S; t += 0.05) {
      const s = syncState(t);
      if (s.closed) expect([s.volts, s.hz, s.phaseDeg]).toEqual([415, 50, 0]);
      else expect(s.share2).toBe(0);
      expect(s.hz).toBeLessThanOrEqual(50.1);
    }
    expect(syncState(17.95).phaseDeg).toBeGreaterThan(-1); // the needle arrives at 12 o'clock as it closes
    expect(syncState(25).share2).toBe(50);
    expect(SYNC_STAGES).toHaveLength(5);
  });
  it('options at 500 kVA total and 120 kW: two sets run one, at 60% load, on less fuel', () => {
    const [one, two, spare] = syncOptions(500, 120);
    expect([one.loadPct, two.loadPct]).toEqual([30, 60]);
    expect([one.running, two.running, spare.sets]).toEqual([1, 1, 3]);
    expect(two.lph).toBeLessThan(one.lph);
    expect(two.loseOne).toMatch(/keeps its whole load/);
    // 350 kW on 2 x 200 kW: one left carries 200/350 = 57%
    expect(syncOptions(500, 350)[1].loseOne).toMatch(/57%/);
    expect(syncOptions(500, 350)[2].loseOne).toMatch(/keeps its whole load/);
  });
  it('is explained on the page, with the Kenya Power approval stated', () => {
    for (const s of ['Synchroscope', 'Two sets sharing', 'N+1: one spare', 'Add to the set you have', 'No-break return to KPLC', 'Kenya Power must approve it first', 'reverse power']) expect(guide, s).toContain(s);
  });
});

describe('brief: generator against solar', () => {
  it('60 kW for 6 hours a day, worked by hand', () => {
    const r = comparePower(60, 6, 224.76)!;
    expect(r.kva).toBe(100); // 60 x 1.2 / 0.8 = 90 -> 100
    expect(r.fuelLPerYear).toBeCloseTo(18 * 6 * 365, 6); // 60 kW is 75% of 80 kW
    expect(r.fuelKesPerYear).toBeCloseTo(39420 * 224.76, 4);
    expect(r.batteryKwh).toBeCloseTo(360 / 0.85, 9);
    expect(r.pvKwp).toBeCloseTo(96, 9);
    // 423.53 x 22,000 + 96 x 80,000 + 72 x 22,800 = 9,317,647 + 7,680,000 + 1,641,600
    expect(r.solarKes).toBeCloseTo(18_639_247, -1);
    expect(r.pick).toBe('both');
  });
  it('gives all three answers, rejects nonsense, and shows a side-by-side table', () => {
    expect([comparePower(5, 4)!.pick, comparePower(30, 2)!.pick, comparePower(100, 10)!.pick]).toEqual(['solar', 'generator', 'both']);
    for (const [a, b] of [[0, 4], [-1, 4], [10, 0], [10, 25], [NaN, 4]]) expect(comparePower(a, b)).toBeNull();
    for (const s of ['Generator or solar?', 'Solar with battery', 'Big motors, pumps, lifts, welders', 'Compare them for your building']) expect(guide, s).toContain(s);
  });
});

describe('brief: plinth and shade', () => {
  it('100 kVA plinth, worked by hand; every plinth outweighs its set', () => {
    // 3.105 + 0.6 -> 3.8 m; 1.107 + 0.6 -> 1.8 m; wet 1,620 x 1.05 + 240 x 0.84 = 1,902.6 kg
    expect(plinthFor(100)).toMatchObject({ lengthM: 3.8, widthM: 1.8, depthM: 0.15, wetKg: 1903, volumeM3: 1.03 });
    for (const k of DESK_SIZES) {
      const p = plinthFor(k);
      expect(p.lengthM * p.widthM * p.depthM * 2400, `${k}`).toBeGreaterThanOrEqual(p.wetKg);
      expect(canopyFor(k).kg).toBeGreaterThan(0);
    }
  });
  it('both are drawn and their advantages listed', () => {
    for (const s of ['Section through a generator plinth', 'Generator under an open-sided shade', 'It stays level', 'It stops the shaking', 'A cooler engine', 'Work in any weather']) expect(guide, s).toContain(s);
  });
});

describe('brief: the intelligent reserve tank', () => {
  it('senses the flow, controls it by PLC, and raises siren and strobe on every fault', () => {
    const alarms: Record<TankCase, boolean> = { normal: false, refill: false, pump: true, leak: true, overfill: true, empty: true, theft: true };
    for (const [k, v] of Object.entries(alarms)) expect(TANK_CASES[k as TankCase].alarm, k).toBe(v);
    expect(TANK_CASES.refill.flowIn).toBe(TANK_CASES.refill.flowOut);
    expect(TANK_CASES.leak.flowOut - TANK_CASES.leak.flowIn).toBe(16);
    expect(TANK_CASES.leak.valveOpen).toBe(false);
    expect(TANK_CASES.pump).toMatchObject({ pump1: 'fault', pump2: 'on' });
    for (const s of ['PLC CONTROL PANEL', 'Flow meter 1', 'Flow meter 2', 'Siren', 'Strobe', 'PLC control board', 'Reserve tank', 'Base tank']) expect(guide, s).toContain(s);
  });
});

describe('brief: the page sells, guides and supports', () => {
  it('leads to a quotation, WhatsApp and a call, and carries the calculated list into the form', () => {
    expect(top).toContain('Get a written quotation for this');
    expect(top).toContain('wa.me/254768860665');
    expect(guide).toContain('tel:+254768860665');
    expect(read('components/forms/GeneratorQuoteForm.tsx')).toContain("addEventListener('eims:generator-choice'");
    for (const s of ['Before you buy', 'While we install', 'After you buy']) expect(guide, s).toContain(s);
  });
  it('every guide link has its target, and the desk is placed once each side of the quotation form', () => {
    const all = top + guide;
    for (const m of top.matchAll(/href="#([a-z-]+)"/g)) expect(all, m[1]).toContain(`id="${m[1]}"`);
    const page = read('app/generators/GeneratorsPageClient.tsx');
    const at = ['{deskTop}', '<section id="quote"', '{deskGuide}'].map((s) => { expect(page.split(s).length - 1, s).toBe(1); return page.indexOf(s); });
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(page).toContain("section.closest('[data-sales-desk]')");
    expect(all).not.toMatch(/<section/);
  });
});

describe('audit of the page: wrong figures and contradictions stay out', () => {
  it('fuel calculator: 100 kW for 8 hours is 247 litres, not 64', () => {
    const html = renderToStaticMarkup(createElement(GeneratorCalculator));
    const litres = Number(/([\d,]+) litres a day/.exec(html)![1].replace(/,/g, ''));
    // 100 / 0.6 = 166.7 kVA: 0.31183 + (11.67/45)(0.3 - 0.31183) = 0.30876 L/kWh x 800 kWh = 247.0
    expect(litres).toBe(247);
    expect(html).not.toMatch(/Gasoline|petrol/i);
  });
  it('one range, VOLTKA as the new make, and no invented stock or prices', () => {
    const page = read('app/generators/GeneratorsPageClient.tsx');
    expect(page).not.toMatch(/lifetime support|New Generators — Cummins|From compact 20kVA|'Load bank testing'|maintenance visits'/);
    expect(page).not.toMatch(/import\('@\/components\/(calculators|generators)\/GeneratorSizingCalculator'\)/);
    expect(page).not.toMatch(/\{gen\??\.engine\}/);
    expect(read('components/brands/CumminsBanner.tsx')).not.toMatch(/2000 ?KVA/i);
    expect(read('app/generators/GeneratorsStaticSections.tsx')).not.toMatch(/2000\+ OEM/);
    expect(read('components/generators/GeneratorInstallationSizer.tsx')).toContain('InstallationCalculator');
  });
  it('the desk makes no promise we cannot keep', () => {
    expect(top + guide).not.toMatch(/authori[sz]ed dealer|same[- ]day|guaranteed|within \d+ (hours|minutes)|lifetime|cheapest|best price/i);
  });
});

describe('audit: the call-to-action buttons look like buttons', () => {
  it('uses real styles, not class names with no CSS behind them', () => {
    for (const f of ['app/generators/GeneratorsPageClient.tsx', 'app/generators/GeneratorsStaticSections.tsx'])
      expect(readFileSync(join(process.cwd(), f), 'utf8')).not.toMatch(/cta-button-(primary|secondary)/);
  });
});
