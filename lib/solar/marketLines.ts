/**
 * Solar component prices from the Kenya market price reference, Nov 2026
 * (owner decision 2026-11-29). Kept out of lib/solar/sizing.ts because that
 * file is also required at run time by the Solar Genius JS engines, which load
 * it without a bundler (no extensionless imports there).
 */
import { PRICE_BASIS, type SizingResult } from './sizing';
import { MARKET_BASIS, MARKET_PRICE_LABEL, priced, vatText, type MarketRow } from '../pricing/marketReference';

/** One market-referenced component line of a sized system. */
export interface SolarMarketLine { item: string; refId: string; quantity: number; unit: string; lowKes: number | null; typicalKes: number | null; highKes: number | null; note: string }
export interface SolarMarketReference { label: string; basis: string; lines: SolarMarketLine[]; notPriced: string[]; vat: string }

/**
 * The sourced component prices for a sized system, each tied to its reference
 * row; items the reference could not price are named in notPriced ("Request a
 * quotation"). No figure here comes from an unsourced rate.
 */
export function marketReferenceLines(r: Pick<SizingResult, 'systemType' | 'pvKwp' | 'panels' | 'panelWatt' | 'inverterKw' | 'batteryKwh'>): SolarMarketReference {
  const lines: SolarMarketLine[] = [];
  const notPriced: string[] = [];
  const scale = (row: MarketRow, q: number) => ({
    lowKes: row.lowKes == null ? null : Math.round(row.lowKes * q),
    typicalKes: row.typicalKes == null ? null : Math.round(row.typicalKes * q),
    highKes: row.highKes == null ? null : Math.round(row.highKes * q),
  });
  if (r.systemType === 'grid-tied') {
    const c7 = priced('C7');
    lines.push({ item: `Grid-tied PV system, installed, no battery (${r.pvKwp} kWp)`, refId: 'C7', quantity: r.pvKwp, unit: c7.unit, ...scale(c7, r.pvKwp), note: `${c7.label}; ${vatText(c7)}` });
  } else {
    const watts = r.panels * r.panelWatt;
    const c1 = priced('C1');
    lines.push({ item: `Solar panels, ${r.panels} x ${r.panelWatt} W (equipment)`, refId: 'C1', quantity: watts, unit: c1.unit, ...scale(c1, watts), note: vatText(c1) });
    if (r.systemType === 'hybrid' && r.inverterKw <= 10) {
      const c2 = priced('C2');
      lines.push({ item: `Hybrid inverter, ${r.inverterKw} kW (equipment, pro rata from a 5 kW unit)`, refId: 'C2', quantity: r.inverterKw, unit: 'per kW', ...scale(c2, r.inverterKw / 5), note: vatText(c2) });
    } else {
      notPriced.push(r.systemType === 'off-grid' ? `Off-grid inverter, ${r.inverterKw} kW` : `Hybrid inverter above 10 kW (${r.inverterKw} kW)`);
    }
    if (r.batteryKwh > 0) {
      const c4 = priced('C4');
      lines.push({ item: `LiFePO4 battery, ${r.batteryKwh} kWh (equipment)`, refId: 'C4', quantity: r.batteryKwh, unit: c4.unit, ...scale(c4, r.batteryKwh), note: vatText(c4) });
    }
    notPriced.push('Mounting structure', 'Cabling, protection and balance of system', 'Installation labour');
  }
  return { label: MARKET_PRICE_LABEL, basis: MARKET_BASIS, lines, notPriced, vat: PRICE_BASIS.vat };
}
