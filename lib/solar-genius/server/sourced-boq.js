// ============================================================================
// sourced-boq.js: the component lines of a PV system that the Kenya market
// price reference (Nov 2026, owner-approved 2026-11-29) can price, and the
// list of items it cannot price ("Request a quotation").
// ============================================================================
// Audit 2026-12-06 C11: Priced BOQ and FX BOQ showed an installed total
// (5 kW + 10 kWh = KES 703,999) built partly from mounting, BOS, labour and
// transport rates that had no market source, plus an unsourced 18 % margin and
// 5 % contingency, and the hint promised 16 % VAT that was never added. Those
// rates are gone. What remains is each sourced line with its low / typical /
// high range and its source, and an equipment-only subtotal of those lines.
// No installed total is produced: installation, mounting, cabling and
// transport are quoted after a site survey.
//
// VAT: the reference rows are listing prices whose VAT basis is stated per row
// (C1 and C4 "solar VAT unsettled (Finance Act 2026)"; C2 "high is ex VAT;
// others not stated"; C3 "not stated"). No VAT is added or removed here; each
// line carries its row's VAT text.
//
// Same rules as lib/solar/marketLines.ts (the calculator): C2 pro rata per kW
// for a hybrid inverter up to 10 kW, C3 for exactly 3 kW, C1 only for the
// 550-620 W module class it was compiled for, grid-tie and >10 kW inverters
// not priced.
// ============================================================================

const REF = require('../../../data/pricing/market-reference-2026-11.json');

function row(id) {
  const r = (REF.rows || []).find((x) => x.id === id);
  if (!r) throw new Error(`market reference row ${id} missing`);
  return r;
}

const STD_INVERTER_KW = [1, 1.5, 2, 3, 3.6, 5, 6, 8, 10, 12, 15, 20, 25, 30, 36, 40, 50, 60, 80, 100];

/**
 * Standard inverter size nearest DC/AC 1.15 within 1.0-1.3 (the calculator's
 * rule, lib/solar/sizing.ts), else the smallest standard size ≥ DC/1.15.
 */
function pickInverterKw(dcKw) {
  const fits = STD_INVERTER_KW.filter((k) => dcKw / k >= 1.0 && dcKw / k <= 1.3);
  if (fits.length) return fits.reduce((a, k) => (Math.abs(dcKw / k - 1.15) < Math.abs(dcKw / a - 1.15) ? k : a));
  return STD_INVERTER_KW.find((k) => k >= dcKw / 1.15) || Math.ceil(dcKw / 1.15);
}

const pos = (x) => Number.isFinite(x) && x > 0;

function scaled(r, q) {
  const s = (v) => (v == null ? null : Math.round(v * q));
  return { lowKes: s(r.lowKes), typicalKes: s(r.typicalKes), highKes: s(r.highKes) };
}

/**
 * @param {object} a
 * @param {number} a.systemKw     PV size wanted (kW DC), > 0
 * @param {number} [a.panelWattage=550]
 * @param {number} [a.batteryKwh=0] nominal LiFePO4 kWh; > 0 makes it a hybrid system
 * @param {number} [a.inverterKw]  if omitted, picked by the calculator's DC/AC rule
 */
function sourcedBoq({ systemKw, panelWattage = 550, batteryKwh = 0, inverterKw } = {}) {
  systemKw = Number(systemKw); panelWattage = Number(panelWattage); batteryKwh = Number(batteryKwh || 0);
  if (!pos(systemKw) || systemKw > 10000) throw new Error('systemKw must be a number above 0 (kW DC, at most 10,000)');
  if (!pos(panelWattage) || panelWattage > 1000) throw new Error('panelWattage must be between 1 and 1000 W');
  if (!Number.isFinite(batteryKwh) || batteryKwh < 0) throw new Error('batteryKwh must be 0 or more');
  if (inverterKw != null && !pos(Number(inverterKw))) throw new Error('inverterKw must be above 0 when given');

  const panelCount = Math.ceil((systemKw * 1000) / panelWattage - 1e-9);
  const dcW = panelCount * panelWattage;
  const dcKw = dcW / 1000;
  const invKw = inverterKw != null ? Number(inverterKw) : pickInverterKw(dcKw);
  const hybrid = batteryKwh > 0;

  const lines = [];
  const notPriced = [];
  const add = (item, r, quantity, unit) => lines.push({
    item, refId: r.id, quantity, unit, ...scaled(r, quantity / (r.id === 'C2' ? 5 : 1)),
    vat: r.vat, sources: r.sources, publisher: r.publisher, publicationDate: r.publicationDate, confidence: r.confidence,
  });

  const c1 = row('C1');
  if (panelWattage >= 550 && panelWattage <= 620) {
    add(`Solar panels, ${panelCount} x ${panelWattage} W mono (equipment)`, c1, dcW, 'W');
  } else {
    notPriced.push(`Solar panels, ${panelCount} x ${panelWattage} W (the market row C1 covers 550-620 W modules only)`);
  }

  if (hybrid && invKw === 3) {
    add('Hybrid inverter, 3 kW (equipment)', row('C3'), 1, 'each');
  } else if (hybrid && invKw <= 10) {
    // C2 is a 5 kW unit price; other sizes up to 10 kW are pro rata per kW (lib/solar/marketLines.ts).
    add(`Hybrid inverter, ${invKw} kW (equipment${invKw === 5 ? '' : '; pro rata per kW from the 5 kW row C2'})`, row('C2'), invKw, 'kW');
  } else {
    notPriced.push(hybrid ? `Hybrid inverter above 10 kW (${invKw} kW)` : `Grid-tie inverter, ${invKw} kW`);
  }

  if (hybrid) add(`LiFePO4 battery, ${batteryKwh} kWh nominal (equipment)`, row('C4'), batteryKwh, 'kWh');

  notPriced.push('Mounting structure', 'Cabling, protection and balance of system (MC4, isolators, SPDs, earthing)', 'Installation labour', 'Transport');

  const sum = (k) => (lines.every((l) => l[k] != null) ? lines.reduce((s, l) => s + l[k], 0) : null);
  return {
    status: 'SOURCED LINES ONLY',
    summary: { dcKw: Math.round(dcKw * 1000) / 1000, panelCount, panelWattage, inverterKw: invKw, inverterType: hybrid ? 'hybrid' : 'grid-tie', batteryKwh },
    lineItems: lines,
    notPriced: notPriced.map((item) => ({ item, price: 'Request a quotation' })),
    equipmentSubtotal: {
      lowKes: sum('lowKes'), typicalKes: sum('typicalKes'), highKes: sum('highKes'),
      note: 'Sum of the sourced equipment lines above only; lines have different VAT bases (see each source). It is not an installed price: mounting, cabling and protection, labour and transport are quoted after a site survey. A blank column means a line has no figure for it.',
    },
    installedPrice: 'Request a quotation',
    provenance: {
      reference: `${REF.title || 'Kenya market price reference'} (accessed ${REF.accessDate}); rows C1, C2, C3, C4; owner-approved 2026-11-29. Indicative market prices, not a quotation.`,
      vatBasis: 'Each line carries its market row\'s VAT basis. No VAT is added or removed by this tool.',
      method: 'Panels: C1 per watt (550-620 W class). Hybrid inverter: C3 at 3 kW, else C2 (5 kW unit) pro rata per kW up to 10 kW. Battery: C4 per kWh. Inverter size: nearest standard size to DC/AC 1.15 within 1.0-1.3 unless entered.',
      limits: 'No unsourced rate, margin, contingency or VAT is applied. Installed price: Request a quotation.',
    },
  };
}

module.exports = { sourcedBoq, pickInverterKw, STD_INVERTER_KW };
