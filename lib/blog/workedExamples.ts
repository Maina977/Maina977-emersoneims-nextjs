/**
 * Worked examples for the engineering blog articles (2026-12-16, thin-page upgrade: owner asked for pages that teach,
 * with drawings). Every figure the articles show is computed here and hand-checked in
 * tests/regression/blog-worked-examples-2026-12-16.test.ts. Inputs that are illustrative are labelled so on the page.
 */

/** Standard-atmosphere air pressure in kPa at elevation h (m): p = 101.325 (1 - 2.25577e-5 h)^5.25588. */
export function stdPressureKPa(h: number): number {
  return 101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
}

/** The rule the altitude article quotes for naturally aspirated engines: 3.5 % per 300 m above 1,000 m. */
export function altitudeRuleDerate(h: number): number {
  return Math.max(0, ((h - 1000) / 300) * 0.035);
}

/** Peukert: runtime (h) of a battery rated C Ah at the H-hour rate, exponent k, at a steady current I (A). */
export function peukertHours(C: number, H: number, k: number, I: number): number {
  return H * Math.pow(C / (I * H), k);
}

/** Power factor correction: capacitor kVAr and the supply current before and after, three-phase at V volts. */
export function pfcExample(PkW: number, pf1: number, pf2: number, V: number) {
  const tan = (pf: number) => Math.tan(Math.acos(pf));
  const S1 = PkW / pf1;
  const S2 = PkW / pf2;
  const I = (S: number) => (S * 1000) / (Math.sqrt(3) * V);
  return {
    S1, S2,
    Q1: PkW * tan(pf1),
    Q2: PkW * tan(pf2),
    Qc: PkW * (tan(pf1) - tan(pf2)),
    I1: I(S1),
    I2: I(S2),
    /** Cable loss scales with current squared. */
    lossRatio: Math.pow(I(S2) / I(S1), 2),
  };
}

/** Hazen-Williams friction head (m) for L m of pipe, internal diameter D m, flow Q m3/h, roughness coefficient C. */
export function hazenWilliamsHead(L: number, Qm3h: number, D: number, C: number): number {
  const Q = Qm3h / 3600;
  return (10.67 * L * Math.pow(Q, 1.852)) / (Math.pow(C, 1.852) * Math.pow(D, 4.87));
}

/** Specific energy, kWh per m3, to lift water H metres at wire-to-water efficiency eta: rho g H / (3.6e6 eta). */
export function specificEnergyKWhPerM3(H: number, eta: number): number {
  return (1000 * 9.81 * H) / (3.6e6 * eta);
}

/** Transformer at load fraction x: output kW, losses kW and efficiency. P0 = no-load loss, Pk = full-load loss (kW). */
export function transformerAt(SkVA: number, x: number, pf: number, P0: number, Pk: number) {
  const out = x * SkVA * pf;
  const loss = P0 + x * x * Pk;
  return { out, loss, eff: out / (out + loss) };
}

/** Load fraction at which a transformer is most efficient: x = sqrt(P0 / Pk). */
export function transformerBestLoad(P0: number, Pk: number): number {
  return Math.sqrt(P0 / Pk);
}

/** Line current (A) of a three-phase load S kVA at V volts. */
export function lineCurrent(SkVA: number, V: number): number {
  return (SkVA * 1000) / (Math.sqrt(3) * V);
}

/** Energy a battery delivers over its cycle life (kWh). */
export function lifetimeKWh(nameplateKWh: number, dod: number, cycles: number): number {
  return nameplateKWh * dod * cycles;
}

/** Resistance (ohm) of one driven rod, length L m, diameter d m, in soil of resistivity rho ohm-m: rho/(2 pi L)(ln(8L/d) - 1). */
export function rodResistance(rho: number, L: number, d: number): number {
  return (rho / (2 * Math.PI * L)) * (Math.log((8 * L) / d) - 1);
}

/** Wenner four-pin soil resistivity: rho = 2 pi a R, pin spacing a (m), measured resistance R (ohm). */
export function wennerResistivity(a: number, R: number): number {
  return 2 * Math.PI * a * R;
}

/** TT system: largest earth resistance for an RCD of rated residual current IdN (A), touch voltage limit 50 V. */
export function ttMaxEarthOhms(IdN: number): number {
  return 50 / IdN;
}

/** 1 TR = 3.517 kW = 12,000 BTU/h. */
export const KW_PER_TR = 3.517;
export const BTUH_PER_KW = 12000 / 3.517;

/** Linear fuel curve the cost-per-kWh and ROI articles use: L/h = 0.273 x output kW + 0.033 x rated kW. */
export function fuelLph(outKW: number, ratedKW: number): number {
  return 0.273 * outKW + 0.033 * ratedKW;
}

/** Litres per kWh at a load fraction x of the rated kW. */
export function fuelLPerKWh(x: number, ratedKW: number): number {
  return fuelLph(x * ratedKW, ratedKW) / (x * ratedKW);
}

/** EPRA maximum pump price the articles quote: Nairobi diesel, 15 Nov to 14 Dec 2026, KES per litre. */
export const DIESEL_KES_PER_L = 227.76;
