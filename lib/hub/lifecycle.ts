/**
 * Lifecycle cost for /hub/lifecycle (audit 2026-12-06, M4).
 *
 * The old widget ran a 25-year hybrid NPV with no battery or inverter replacement and no PV
 * degradation (it favoured the hybrid, and said so only inside the Pro methodology), let the
 * "solar share" go above 1 (a negative grid bill), and prefilled a 27 KES/kWh tariff and 7 %/yr
 * escalation credited to "2024 quotes" with no source.
 *
 * Now:
 *  - the tariff, diesel price and capital costs are the user's own figures; without a tariff
 *    nothing is computed;
 *  - escalation defaults to 0 %/yr (an assumption the screen states);
 *  - the solar share is entered in % and clamped to 0–100 %;
 *  - the solar-supplied energy falls by the PV degradation rate each year (default 0.5 %/yr,
 *    an assumption the screen states and the user can change);
 *  - the battery and the inverter are replaced at every whole multiple of their entered life
 *    that falls strictly inside the horizon, at the entered (today's, not escalated) cost;
 *  - NPV, IRR and payback use lib/solar/design/proposal.ts (npv, irr, simplePayback), the
 *    finance functions the audit checked by hand.
 * Costs are positive numbers (money out). Year 0 holds the capital cost.
 */
import { npv, irr, simplePayback } from '@/lib/solar/design/proposal';
import { clamp, finite } from './num';

export const DEFAULT_PV_DEGRADATION_PCT = 0.5;

export interface LifecycleInputs {
  years: number;
  discountPct: number;
  dailyKwh: number;
  /** KES per kWh: the bill total ÷ kWh on the bill. Required. */
  tariffKesPerKwh: number | null;
  tariffEscPct: number;
  /** Diesel scenario. */
  fuelKesPerL: number | null;
  fuelEscPct: number;
  dieselKwhPerL: number | null;
  dieselKw: number;
  dieselHoursPerDay: number;
  capexDiesel: number;
  omDieselPctOfCapex: number;
  /** Hybrid scenario. */
  capexHybrid: number;
  omHybridPctOfCapex: number;
  solarSharePct: number;
  pvDegradationPctPerYr: number;
  batteryReplacementKes: number;
  batteryLifeYears: number | null;
  inverterReplacementKes: number;
  inverterLifeYears: number | null;
}

/** Years at which an item with this life is replaced: life, 2·life, … strictly before the horizon. */
export function replacementYears(lifeYears: number | null | undefined, horizonYears: number): number[] {
  const life = finite(lifeYears, NaN);
  if (!(life > 0)) return [];
  const out: number[] = [];
  for (let k = 1; k * life < horizonYears - 1e-9 && out.length < 200; k++) out.push(Math.round(k * life * 1e6) / 1e6);
  return out;
}

export interface ScenarioResult {
  /** Cost per year, index 0 = capital. */
  cash: number[];
  cumulative: number[];
  npvKes: number;
}

export interface LifecycleResult {
  ok: boolean;
  errors: string[];
  years: number;
  grid: ScenarioResult;
  diesel: ScenarioResult | null;
  hybrid: ScenarioResult;
  batteryReplacementYears: number[];
  inverterReplacementYears: number[];
  /** Hybrid vs grid-only: year-0 −capex, then grid cost − hybrid cost each year. */
  hybridSavingFlows: number[];
  hybridPaybackYears: number | null;
  hybridIrrPct: number | null;
  /** Solar-supplied kWh in year 1 and in the last year, after degradation. */
  solarKwhFirstYear: number;
  solarKwhLastYear: number;
  assumptions: string[];
}

const cum = (a: number[]) => a.reduce<number[]>((o, c) => { o.push((o.length ? o[o.length - 1] : 0) + c); return o; }, []);

export function lifecycle(raw: LifecycleInputs): LifecycleResult {
  const errors: string[] = [];
  const years = Math.round(clamp(finite(raw.years, 25), 1, 50));
  const disc = clamp(finite(raw.discountPct, 0), 0, 100);
  const daily = finite(raw.dailyKwh, NaN);
  if (!(daily > 0)) errors.push('Enter the daily energy use (kWh per day, above 0).');
  const tariff = raw.tariffKesPerKwh == null ? NaN : finite(raw.tariffKesPerKwh, NaN);
  if (!(tariff > 0)) errors.push('Enter your grid tariff (KES per kWh: your bill total ÷ the kWh on it).');
  const tEsc = clamp(finite(raw.tariffEscPct, 0), -50, 100);
  const share = clamp(finite(raw.solarSharePct, 0), 0, 100) / 100;
  const deg = clamp(finite(raw.pvDegradationPctPerYr, DEFAULT_PV_DEGRADATION_PCT), 0, 20) / 100;
  const capexH = Math.max(0, finite(raw.capexHybrid, 0));
  const omH = Math.max(0, finite(raw.omHybridPctOfCapex, 0)) / 100;
  const batCost = Math.max(0, finite(raw.batteryReplacementKes, 0));
  const invCost = Math.max(0, finite(raw.inverterReplacementKes, 0));
  const batYears = replacementYears(raw.batteryLifeYears, years);
  const invYears = replacementYears(raw.inverterLifeYears, years);

  // Diesel is optional: only modelled when a set and its run hours are entered.
  const dKw = Math.max(0, finite(raw.dieselKw, 0));
  const dHrs = clamp(finite(raw.dieselHoursPerDay, 0), 0, 24);
  const useDiesel = dKw > 0 && dHrs > 0;
  const fuel = raw.fuelKesPerL == null ? NaN : finite(raw.fuelKesPerL, NaN);
  const kwhPerL = raw.dieselKwhPerL == null ? NaN : finite(raw.dieselKwhPerL, NaN);
  if (useDiesel && !(fuel > 0)) errors.push('Enter the diesel price (KES per litre) for the diesel scenario.');
  if (useDiesel && !(kwhPerL > 0)) errors.push('Enter the generator’s kWh per litre (from its fuel records or data sheet).');
  const fEsc = clamp(finite(raw.fuelEscPct, 0), -50, 100);
  const capexD = Math.max(0, finite(raw.capexDiesel, 0));
  const omD = Math.max(0, finite(raw.omDieselPctOfCapex, 0)) / 100;

  const empty: ScenarioResult = { cash: [], cumulative: [], npvKes: 0 };
  if (errors.length) {
    return { ok: false, errors, years, grid: empty, diesel: null, hybrid: empty, batteryReplacementYears: batYears, inverterReplacementYears: invYears, hybridSavingFlows: [], hybridPaybackYears: null, hybridIrrPct: null, solarKwhFirstYear: 0, solarKwhLastYear: 0, assumptions: [] };
  }

  const yearKwh = daily * 365;
  const grid: number[] = [0];
  const diesel: number[] = [capexD];
  const hybrid: number[] = [capexH];
  let solarFirst = 0, solarLast = 0;
  for (let y = 1; y <= years; y++) {
    const tY = tariff * (1 + tEsc / 100) ** (y - 1);
    grid.push(yearKwh * tY);

    if (useDiesel) {
      // The generator cannot supply more than the load.
      const dKwh = Math.min(yearKwh, dKw * dHrs * 365);
      const fY = fuel * (1 + fEsc / 100) ** (y - 1);
      diesel.push((dKwh / kwhPerL) * fY + (yearKwh - dKwh) * tY + capexD * omD);
    }

    const solarKwh = yearKwh * share * (1 - deg) ** (y - 1);
    if (y === 1) solarFirst = solarKwh;
    if (y === years) solarLast = solarKwh;
    const replace = (batYears.some((t) => t > y - 1 && t <= y) ? batCost * batYears.filter((t) => t > y - 1 && t <= y).length : 0)
      + (invYears.some((t) => t > y - 1 && t <= y) ? invCost * invYears.filter((t) => t > y - 1 && t <= y).length : 0);
    hybrid.push((yearKwh - solarKwh) * tY + capexH * omH + replace);
  }

  const scen = (cash: number[]): ScenarioResult => ({ cash, cumulative: cum(cash), npvKes: npv(disc, cash) });
  const savings = [-capexH, ...grid.slice(1).map((g, i) => g - hybrid[i + 1])];
  const irrPct = capexH > 0 ? irr(savings) : null;
  const assumptions = [
    `Horizon ${years} years, discount rate ${disc} %/yr; capital cost in year 0, running costs from year 1.`,
    `Tariff KES ${tariff}/kWh escalated ${tEsc} %/yr${tEsc === 0 ? ' (0 % is an assumption: prices held flat; enter your own view)' : ''}.`,
    `Solar supplies ${Math.round(share * 1000) / 10} % of the energy in year 1, falling ${Math.round(deg * 1000) / 10} %/yr for PV degradation${raw.pvDegradationPctPerYr === DEFAULT_PV_DEGRADATION_PCT ? ' (0.5 %/yr is an assumption; use the module warranty’s degradation figure)' : ''}.`,
    batYears.length ? `Battery replaced in year${batYears.length > 1 ? 's' : ''} ${batYears.join(', ')} at KES ${Math.round(batCost).toLocaleString('en-KE')} each (today’s price, not escalated).` : 'No battery replacement inside the horizon (life not entered, or not shorter than the horizon).',
    invYears.length ? `Inverter replaced in year${invYears.length > 1 ? 's' : ''} ${invYears.join(', ')} at KES ${Math.round(invCost).toLocaleString('en-KE')} each (today’s price, not escalated).` : 'No inverter replacement inside the horizon (life not entered, or not shorter than the horizon).',
    useDiesel ? `Diesel: ${dKw} kW for ${dHrs} h/day (capped at the load), ${kwhPerL} kWh/L, KES ${fuel}/L escalated ${fEsc} %/yr; the rest from the grid.` : 'Diesel scenario not modelled (enter a set size and run hours to add it).',
  ];
  return {
    ok: true, errors: [], years,
    grid: scen(grid),
    diesel: useDiesel ? scen(diesel) : null,
    hybrid: scen(hybrid),
    batteryReplacementYears: batYears,
    inverterReplacementYears: invYears,
    hybridSavingFlows: savings,
    hybridPaybackYears: capexH > 0 ? simplePayback(savings) : null,
    hybridIrrPct: irrPct,
    solarKwhFirstYear: solarFirst,
    solarKwhLastYear: solarLast,
    assumptions,
  };
}
