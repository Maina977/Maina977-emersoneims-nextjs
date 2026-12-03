/**
 * Solar component prices from the Kenya market price reference, Nov 2026
 * (owner decision 2026-11-29). Kept out of lib/solar/sizing.ts because that
 * file is also required at run time by the Solar Genius JS engines, which load
 * it without a bundler (no extensionless imports there).
 */
import { PRICE_BASIS, type SizingResult } from './sizing';
// Client-safe (review N8): the core helpers and the solar row subset only, not
// the full data file (lib/pricing/marketReference.ts is server-side).
import { MARKET_BASIS, MARKET_PRICE_LABEL, vatText, type MarketRow } from '../pricing/marketCore';
import { priced } from '../pricing/marketRowsSolar';

/**
 * Smallest system the commercial installed-price row C7 is applied to. C7 is
 * derived from a 200 kW commercial example (SurgePV, "KSh 14–18 M"); the price
 * guide rules it not comparable with a 5 kWp home. It is used from 50 kWp
 * (a quarter of the 200 kW example: clearly commercial scale), the same
 * threshold /pricing states for its C7 line. Below that the reference has no installed-system row with a source URL (C8,
 * residential, has none), so the installed system reads "Request a quotation".
 */
export const C7_MIN_KWP = 50;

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
  const watts = r.panels * r.panelWatt;
  const panelLine = () => {
    const c1 = priced('C1');
    lines.push({ item: `Solar panels, ${r.panels} x ${r.panelWatt} W (equipment)`, refId: 'C1', quantity: watts, unit: c1.unit, ...scale(c1, watts), note: vatText(c1) });
  };
  if (r.systemType === 'grid-tied' && r.pvKwp >= C7_MIN_KWP) {
    const c7 = priced('C7');
    lines.push({ item: `Commercial grid-tied PV system, installed, no battery (${r.pvKwp} kWp)`, refId: 'C7', quantity: r.pvKwp, unit: c7.unit, ...scale(c7, r.pvKwp), note: `${c7.label}; ${vatText(c7)}` });
  } else if (r.systemType === 'grid-tied') {
    // Review B2 (2026-12-03): C7 is never applied to a home or small system.
    panelLine();
    notPriced.push(`Installed grid-tied system below ${C7_MIN_KWP} kWp (the market row is commercial scale)`, `Grid-tie inverter, ${r.inverterKw} kW`, 'Mounting structure', 'Cabling, protection and balance of system', 'Installation labour');
  } else {
    panelLine();
    if (r.systemType === 'hybrid' && r.inverterKw === 3) {
      // Review S3: the reference has its own 3 kW row (C3, typical only).
      const c3 = priced('C3');
      lines.push({ item: 'Hybrid inverter, 3 kW (equipment)', refId: 'C3', quantity: 1, unit: 'each', ...scale(c3, 1), note: vatText(c3) });
    } else if (r.systemType === 'hybrid' && r.inverterKw === 5) {
      const c2 = priced('C2');
      lines.push({ item: 'Hybrid inverter, 5 kW (equipment)', refId: 'C2', quantity: 1, unit: 'each', ...scale(c2, 1), note: vatText(c2) });
    } else if (r.systemType === 'hybrid' && r.inverterKw <= 10) {
      const c2 = priced('C2');
      lines.push({ item: `Hybrid inverter, ${r.inverterKw} kW (equipment; derived pro rata from the 5 kW row C2)`, refId: 'C2', quantity: r.inverterKw, unit: 'per kW (derived)', ...scale(c2, r.inverterKw / 5), note: vatText(c2) });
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
