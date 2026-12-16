/**
 * "How this tool works" for the Solar-UPS Hub tools (2026-12-11, page-depth batch 4). Server component, rendered
 * under each tool so the method, the formulas and their sources are in the page HTML, not only in the client UI.
 * Every statement here describes what the code in lib/hub/* and components/hub/* actually does; keep them in step.
 */
import type { ReactNode } from 'react';
import PageVisuals, { type VisualTopic } from '@/components/repair-centre/reference/PageVisuals';

export type HubMethodKey = 'quote-audit' | 'verifier' | 'installation' | 'authenticity' | 'maintenance' | 'safety' | 'abuse' | 'power-quality' | 'lifecycle' | 'learn' | 'diagnostics';

const NOTES: Record<HubMethodKey, { points: ReactNode[]; limits: string; topic?: VisualTopic }> = {
  'quote-audit': {
    points: [
      'You paste or type the lines of the quotation you were given; each line is read for the item, its rating and quantity, and you can correct what was read.',
      <>Generator output current is worked out from its kVA: I = kVA × 1000 ÷ (√3 × 400 V) on a three-phase supply, or kVA × 1000 ÷ 230 V single-phase. A 100 kVA set gives about 144 A three-phase.</>,
      'The cable quoted is checked against that current. Its rating comes from the maker’s figure if you enter it, otherwise from the IEC 60364-5-52 installation method B1 table for PVC cable with the ambient-temperature factor; for XLPE cable that table gives a lower bound.',
      <>Breaker and changeover ratings are checked against the design current and the cable they protect (I<sub>B</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub>). Missing items are flagged: a changeover for any generator, earthing, surge protection, and installation and commissioning. Vague wording such as “as per site” or “to suit” is flagged so you can ask the supplier for specifics.</>,
      'Prices are compared only with sourced, dated, indicative market rows; where no row exists, no price judgement is made.',
    ],
    limits: 'It checks the quotation as written; it does not inspect the site or the equipment. A flag is a question to put to the supplier, not proof of fault.',
    topic: 'electrical',
  },
  verifier: {
    points: [
      <>Inverter capacity is the sum of the quoted ratings as AC output: kW ratings as they are, kVA ratings × the power factor you set. A 5 kVA inverter at power factor 0.8 counts as 4.0 kW continuous; no efficiency is taken off again, because the rating is already the output.</>,
      'The running load is the sum of your appliances that run together; the starting load adds each motor’s starting multiple. The inverter fails the check if its continuous kW is below the running load, and is flagged if its surge rating (entered from the data sheet) is below the starting load.',
      <>Battery energy is unit volts × Ah ÷ 1000 × quantity. Usable energy takes the depth of discharge for the chemistry (assumed, and shown as such: LiFePO₄ 90 %, NMC 85 %, AGM and gel 50 %, flooded 40 %), then 90 % for the discharge path. It is compared with the energy you use after dark: daily kWh × the night-time share you set.</>,
      'Battery voltage must make whole series strings at the inverter’s DC voltage: 4 × 12 V on a 48 V inverter passes; 3 × 12 V fails. A lithium battery without a battery management system is a fail; one whose BMS is not stated is a question for the supplier.',
      <>Solar output is kWp × peak sun hours × 0.78 performance ratio (wiring, inverter, temperature and soiling losses). Worked example: 10 kWh a day with half used after dark needs about 10 ÷ (5 × 0.78) = 2.56 kWp at 5 sun hours, and 5 ÷ (0.9 × 0.9) = 6.2 kWh of LiFePO₄ nameplate.</>,
      'Prices are compared only with sourced, dated, indicative market rows; battery replacements over the analysis period are priced at your own quoted battery cost, never at a catalogue price.',
    ],
    limits: 'The verdict follows what you enter and the stated assumptions; replace each assumption with the data-sheet value. It checks a quotation, not an installation.',
    topic: 'solar',
  },
  installation: {
    points: [
      'Each example architecture (residential, SME, small data room) drives the single-line diagram and pre-fills the battery cable calculation below it. They are examples, not designs.',
      <>Design current per inverter: I<sub>B</sub> = inverter kW × 1000 ÷ (battery volts × inverter efficiency). The battery voltage is the low-voltage cut-off, not the nominal, because current is highest when the battery is nearly empty: LiFePO₄ 2.75 V × 16 cells = 44 V; lead-acid 1.75 V × 24 cells = 42 V (assumptions; use your inverter’s setting).</>,
      <>Fuse or breaker: the next standard rating at or above 1.25 × I<sub>B</sub>. Cable: the smallest copper size whose rating (IEC 60364-5-52 method C, PVC, corrected for ambient temperature and for cable pairs grouped together) carries that device rating, with voltage drop 2 × L × I × 0.0225 ÷ (S × V) within your limit.</>,
      <>Worked example, one 5 kW inverter on LiFePO₄, 2 m one way, 30 °C, 1 % drop: I<sub>B</sub> = 5,000 ÷ (44 × 0.9) = 126.3 A; device ≥ 157.8 A, so 160 A; 50 mm² carries 168 A; drop = 2 × 2 × 160 × 0.0225 ÷ (50 × 44) = 0.65 %. Three such inverters with their cables bunched together take a grouping factor of 0.70: each then needs 95 mm²: 258 × 0.70 = 180.6 A, where 50 mm² would carry only 168 × 0.70 = 117.6 A and 70 mm² only 213 × 0.70 = 149.1 A.</>,
      'Above 240 mm² on one run the current is split over two to four equal parallel runs. The battery’s prospective short-circuit current, from its data sheet, sets the breaking capacity the fuse or breaker needs.',
    ],
    limits: 'An example and a calculator: the installer’s design for the site, the inverter and battery manuals, and inspection decide the final installation.',
    topic: 'electrical',
  },
  authenticity: {
    points: [
      'Choose the equipment category; the checklist lists what to compare on delivery: serial numbers on the rating label, carton and invoice, the maker’s online serial or warranty lookup where one exists, and warranty registration in your own name.',
      'You record each check as passed, failed or not yet checked. The verdict comes only from what you recorded: any failure means do not accept the unit until the supplier explains it in writing; unfinished checks mean finish the list first.',
      'No brand-specific claims and no risk scores are used: genuine and counterfeit features differ by maker, so confirm serials with the maker or its authorised distributor.',
    ],
    limits: 'Passing every check lowers the risk; it is not a guarantee of authenticity.',
  },
  maintenance: {
    points: [
      'Every row is editable: the task, its interval in days, and the date it was last done. Generator items use engine hours: the interval, the hours at the last service and the hours now.',
      'Status is worked out against today’s date: overdue when the interval has passed, due soon within 14 days or within the last 10% of the engine-hour interval, otherwise not yet due.',
      'The starting rows are an example schedule with dates relative to today. Replace the intervals with the ones in each maker’s manual; generator intervals stay blank until you enter them from the engine manual.',
    ],
    limits: 'The planner reminds; it does not replace the maker’s service schedule or a qualified technician’s inspection.',
    topic: 'maintenance',
  },
  safety: {
    points: [
      <>Lead-acid battery-room ventilation follows EN 50272-2 / IEC 62485-2: required air flow Q = 0.05 × n × I<sub>gas</sub> × C<sub>rt</sub> × 10⁻³ m³/h, with I<sub>gas</sub> = 1 mA/Ah for valve-regulated (AGM, gel) and 5 mA/Ah for vented cells on float. n × C<sub>rt</sub> is taken from the bank energy at 2 V per cell. The natural-ventilation opening is A = 28 × Q cm².</>,
      <>Example: a 10 kWh AGM bank: n × C<sub>rt</sub> = 10,000 ÷ 2 = 5,000 Ah, Q = 0.05 × 5,000 × 1 × 10⁻³ = 0.25 m³/h, opening 28 × 0.25 = 7 cm². The room’s own air change is an assumption (4 per hour) that the result states.</>,
      'Lithium chemistries are checked for a battery management system; clearances, smoke detection, fire separation and the fire classes with suitable extinguishers are listed for the chosen chemistry.',
    ],
    limits: 'The 0–100 figure is a screening score, not a compliance certificate; the installation follows the battery maker’s manual and the local fire authority.',
    topic: 'safety',
  },
  abuse: {
    points: [
      'For each common misuse, such as running a battery below its low-voltage cut-off, running electronics without surge or voltage protection, running motors and pumps on low voltage and leaving PV modules dirty, the guide gives what fails, the early warning signs and the habit that prevents it.',
      'Operating limits come from the equipment’s data sheet; no life-expectancy curves or cost multipliers are shown, because how fast equipment wears under misuse depends on the product and the site.',
      'Soiling of solar panels is a recoverable yield loss that cleaning removes, not ageing, and is described that way.',
    ],
    limits: 'General guidance; the data sheet and the maker’s warranty conditions decide what is allowed for a specific product.',
    topic: 'ups',
  },
  'power-quality': {
    points: [
      'Voltage: EN 50160 allows ±10% of nominal for 95% of the 10-minute means over a week. Frequency: 50 Hz ±1% for 99.5% of a year, −6% / +4% at all times. Voltage THD: 8%. Long-term flicker Plt: 1.',
      'IEEE 519-2022 voltage distortion at the point of common coupling: up to 1 kV, 5% for any single harmonic and 8% total; 1–69 kV, 3% and 5%.',
      <>Current distortion is judged as total demand distortion: TDD = THD-I × I<sub>measured</sub> ÷ I<sub>L</sub> (maximum demand current), against the IEEE 519 limit for the ratio I<sub>sc</sub>/I<sub>L</sub> (5% below 20, up to 20% at 1,000 and above). It is evaluated only when you enter those currents.</>,
      'Readings you paste are plotted as “Your readings” and the share within the ±10% band is computed; nothing is drawn that you did not enter.',
    ],
    limits: 'One reading is a spot check. EN 50160 conformity needs a week of recording with a class A analyser (IEC 61000-4-30); flicker values come from a flickermeter (IEC 61000-4-15).',
    topic: 'electrical',
  },
  lifecycle: {
    points: [
      'The tariff, diesel price and capital costs are your own figures; without a tariff nothing is calculated. Escalation defaults to 0% a year and PV degradation to 0.5% a year, both stated on screen and editable.',
      'The solar share is entered in % and held between 0 and 100%. Solar energy falls each year by the degradation rate.',
      'The battery and inverter are replaced at each whole multiple of their entered life inside the horizon, at today’s cost: a 10-year life over 25 years means replacements in years 10 and 20.',
      'Net present value, internal rate of return and simple payback use the same finance functions as the Solar Design Studio proposal, which were checked by hand.',
    ],
    limits: 'The result is only as good as the costs and tariff entered; it is a comparison of options, not a quotation.',
    topic: 'solar',
  },
  learn: {
    points: [
      'Two tracks: the client track explains how to buy and own a UPS, inverter or solar system safely; the professional track covers sizing, commissioning and acceptance checks.',
      'Lessons are short and link to the Hub tools (quotation audit, Verifier, authenticity checklist and others) where you apply them to your own system.',
      'Progress is stored only in your browser; nothing is sent to us.',
    ],
    limits: 'The lessons are an introduction; design and installation remain work for a qualified, licensed person.',
    topic: 'ups',
  },
  diagnostics: {
    points: [
      'You enter each asset with its last service date and its interval in days and/or run hours; the page works out what is due as of today, whichever limit comes first.',
      'Status bands are the same as the maintenance planner: overdue, due soon (within 14 days or the last 10% of the hours interval), not yet due, or needs details when an input is missing.',
      'Fault-finding links come from the published repair guides for each asset type. Nothing on the page is live telemetry.',
    ],
    limits: 'The starting rows are examples with dates relative to today; replace the intervals with the makers’ values.',
    topic: 'diagnosis',
  },
};

export default function HubMethodNotes({ tool }: { tool: HubMethodKey }) {
  const n = NOTES[tool];
  return (
    <section className="mt-10" aria-labelledby={`method-${tool}`}>
      <h2 id={`method-${tool}`} className="text-xl font-bold">How this tool works</h2>
      <ul className="mt-3 list-disc pl-5 space-y-2 text-sm leading-relaxed">
        {n.points.map((p, i) => <li key={i}>{p}</li>)}
      </ul>
      <p className="mt-3 text-sm"><strong>Limits:</strong> {n.limits}</p>
      {n.topic && <PageVisuals topic={n.topic} panel />}
    </section>
  );
}
