/**
 * The /pricing service table (app/pricing/page.tsx), kept here so tests can
 * check every displayed price against the market reference.
 */
import { priced, rangeText, REQUEST_A_QUOTATION } from './marketReference';

/**
 * Owner decision 2026-11-29: every range on this page either comes from the
 * Kenya market price reference, Nov 2026 (data/pricing/market-reference-2026-11.json,
 * `ref`), carrying the indicative label and its VAT basis, or reads "Request a
 * quotation". The previous ranges had no recorded source and are in git
 * (git show a079b614:app/pricing/page.tsx). VOLTKA generator prices are on
 * /pricing/generator-prices-kenya and are unchanged.
 */
export type PricingItem = { service: string; ref?: string; unit?: string; timeframe: string };
export const PRICING_SERVICES: { category: string; items: PricingItem[] }[] = [
  {
    category: 'Diesel Generators',
    items: [
      { service: 'Installation (10-100 kVA)', timeframe: '3-7 days' },
      { service: 'Installation (100-500 kVA)', timeframe: '1-2 weeks' },
      { service: 'Routine service visit, 50-100 kVA (labour; parts extra)', ref: 'E1', unit: 'per visit', timeframe: '2-4 hours' },
      { service: 'Routine service visit, above 100 kVA (labour; parts extra)', ref: 'E2', unit: 'per visit', timeframe: '2-4 hours' },
      { service: 'Emergency repair call-out', timeframe: 'Same day' },
      { service: 'Annual service contract, 60-100 kVA (4 visits)', ref: 'E3', unit: 'per year', timeframe: 'Quarterly visits' },
    ],
  },
  {
    category: 'Solar Systems',
    items: [
      { service: 'Residential solar (3-5 kW)', timeframe: '5-10 days' },
      { service: 'Commercial grid-tied solar (50 kWp and above), installed, no battery', ref: 'C7', unit: 'per kWp', timeframe: '2-3 weeks' },
      { service: 'System diagnostics & optimization', timeframe: '1-2 days' },
      { service: 'Panel cleaning & maintenance', timeframe: '2-4 hours' },
      { service: 'ROI assessment & design', timeframe: '1-2 days' },
    ],
  },
  {
    category: 'UPS & Backup Power',
    items: [
      { service: 'UPS installation (5-20 kVA)', timeframe: '2-4 days' },
      { service: 'UPS installation (20-100 kVA)', timeframe: '1-2 weeks' },
      { service: 'Battery testing & replacement', timeframe: '1-3 days' },
      { service: 'Monthly UPS maintenance', timeframe: '2-3 hours' },
      { service: 'Emergency UPS repair', timeframe: 'Same day' },
    ],
  },
  {
    category: 'Controls & Automation',
    items: [
      { service: 'Control panel installation', timeframe: '3-5 days' },
      { service: 'ATS (Auto Transfer Switch), 3-phase 125-200 A, switch unit only', ref: 'E5', unit: 'each', timeframe: 'Supply' },
      { service: 'ATS (Auto Transfer Switch) setup', timeframe: '2-4 days' },
      { service: 'Remote monitoring setup', timeframe: '1-2 days' },
      { service: 'Controller configuration', timeframe: '1 day' },
      { service: 'System testing & commissioning', timeframe: '1-2 days' },
    ],
  },
  {
    category: 'Borehole & Water Systems',
    items: [
      { service: 'Submersible pump, 1.5 HP (1.1 kW), 4-inch, supply only', ref: 'B13', unit: 'each', timeframe: 'Supply' },
      { service: 'Pump installation labour (excl. pump and rising main)', ref: 'B14', unit: 'per borehole', timeframe: '2-3 days' },
      { service: 'Pump installation (5-10 HP)', timeframe: '3-5 days' },
      { service: 'Water system diagnostics', timeframe: '1-2 days' },
      { service: 'Pump maintenance & servicing', timeframe: '2-4 hours' },
      { service: 'Predictive maintenance (AquaScan)', timeframe: 'Ongoing' },
    ],
  },
  {
    category: 'AC & Climate Control',
    items: [
      { service: 'AC unit installation (2-3 ton)', timeframe: '2-3 days' },
      { service: 'AC repair & diagnostics', timeframe: '1 day' },
      { service: 'Refrigerant refill', timeframe: '2-4 hours' },
      { service: 'Annual AC maintenance', timeframe: '3-4 hours' },
      { service: 'Emergency AC repair', timeframe: 'Same day' },
    ],
  },
  {
    category: 'Motors & Rewinding',
    items: [
      { service: 'Motor rewinding (5-10 HP)', ref: 'E4', unit: 'per motor', timeframe: '3-5 days' },
      { service: 'Motor rewinding (15-75 HP)', timeframe: '5-7 days' },
      { service: 'Motor repair & testing', timeframe: '2-4 days' },
      { service: 'Motor efficiency analysis', timeframe: '1 day' },
    ],
  },
  {
    category: 'High-Voltage Systems',
    items: [
      { service: 'HV installation & commissioning', timeframe: '2-4 weeks' },
      { service: 'HV system maintenance', timeframe: '1-2 weeks' },
      { service: 'Cable testing & diagnostics', timeframe: '2-3 days' },
    ],
  },
  {
    category: 'Incinerators & Waste',
    items: [
      { service: 'Incinerator installation', timeframe: '1-2 weeks' },
      { service: 'Incinerator maintenance & repair', timeframe: '2-5 days' },
    ],
  },
  {
    category: 'Fabrication & Custom Work',
    items: [
      { service: 'Custom fabrication (per project)', timeframe: 'Variable' },
      { service: 'Equipment modifications', timeframe: 'Variable' },
    ],
  },
];

/** The displayed cost of an item: the market range of its reference row, or "Request a quotation". */
export function itemCost(i: PricingItem): string {
  return i.ref ? `${rangeText(priced(i.ref))}${i.unit && i.unit !== 'each' ? ` ${i.unit}` : ''}` : REQUEST_A_QUOTATION;
}
