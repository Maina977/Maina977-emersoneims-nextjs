/**
 * Plant Oracle learning content (2026-12-12).
 *
 * WORKED_EXAMPLES are computed from the simulator's own formulas
 * (lib/plant-oracle/hydraulics.ts), so the page and the tool cannot disagree.
 * Every number is hand-checked in __tests__/plant-oracle-library.test.ts.
 *
 * PART_ID_RULES are standard (ISO / SAE / EN) identification rules that hold
 * for every maker; no maker part numbers are published here.
 *
 * No dealer or supplier is named (owner, 2026-12-12).
 */
import { areaCm2, forceKN, speedMs, pumpFlowLpm, hydPowerKW, motorTorqueNm, driftLeakMlMin } from './hydraulics';

export interface WorkedExample { id: string; title: string; formula: string; given: string; working: string; meaning: string; result: number }

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Shaft power from torque and speed: P (kW) = T (N·m) × n (rpm) / 9549. */
export const shaftPowerKW = (torqueNm: number, rpm: number) => (torqueNm * rpm) / 9549.3;
/** Planetary stage with the ring held, sun in, carrier out. */
export const planetaryRatio = (ringTeeth: number, sunTeeth: number) => 1 + ringTeeth / sunTeeth;

function build(): WorkedExample[] {
  const aBore = areaCm2(100);
  const aRod = areaCm2(70);
  const aAnn = aBore - aRod;
  const push = forceKN(250, aBore);
  const pull = forceKN(250, aAnn);
  const v = speedMs(120, aBore);
  const q = pumpFlowLpm(45, 2000, 0.95);
  const pw = hydPowerKW(250, q);
  const tq = motorTorqueNm(100, 200);
  const pe = shaftPowerKW(600, 2000);
  const ip = planetaryRatio(84, 21);
  const leak = driftLeakMlMin(5, aBore);
  return [
    { id: 'area', title: 'Cylinder areas', formula: 'A = π·d²/4', given: 'Bore 100 mm, rod 70 mm.',
      working: `A(bore) = π×10²/4 = ${r2(aBore)} cm²; A(rod) = ${r2(aRod)} cm²; A(annulus) = ${r2(aAnn)} cm²`,
      meaning: 'The rod side has less area, so the same pressure gives less force and more speed when the cylinder retracts.', result: r2(aBore) },
    { id: 'force', title: 'Cylinder force', formula: 'F (kN) = p (bar) × A (cm²) / 100', given: 'Same cylinder at 250 bar.',
      working: `Push = 250 × ${r2(aBore)} / 100 = ${r1(push)} kN; pull = 250 × ${r2(aAnn)} / 100 = ${r1(pull)} kN`,
      meaning: 'If a cylinder cannot lift what it should, measure the pressure first: force follows pressure exactly.', result: r1(push) },
    { id: 'speed', title: 'Cylinder speed', formula: 'v (m/s) = Q (L/min) / (6 × A (cm²))', given: '120 L/min into the 100 mm bore.',
      working: `v = 120 / (6 × ${r2(aBore)}) = ${r2(v)} m/s`,
      meaning: 'Slow but strong means flow is missing (pump wear, internal leakage); weak but fast means pressure is missing (relief set low).', result: r2(v) },
    { id: 'pump', title: 'Pump flow', formula: 'Q (L/min) = cc/rev × rpm × ηv / 1000', given: '45 cc/rev pump at 2,000 rpm, volumetric efficiency 0.95.',
      working: `Q = 45 × 2000 × 0.95 / 1000 = ${r1(q)} L/min`,
      meaning: 'A worn pump loses volumetric efficiency first: flow at high pressure drops while flow at low pressure looks normal.', result: r1(q) },
    { id: 'power', title: 'Hydraulic power', formula: 'P (kW) = p (bar) × Q (L/min) / 600', given: `250 bar at ${r1(q)} L/min.`,
      working: `P = 250 × ${r1(q)} / 600 = ${r1(pw)} kW`,
      meaning: 'Power that does no work becomes heat: oil passing over a relief valve at this rate heats the tank by that many kilowatts.', result: r1(pw) },
    { id: 'motor', title: 'Hydraulic motor torque', formula: 'T (N·m) = cc/rev × Δp (bar) / (20π)', given: '100 cc/rev motor, 200 bar across it.',
      working: `T = 100 × 200 / (20 × π) = ${r1(tq)} N·m (theoretical, before mechanical losses)`,
      meaning: 'Travel or swing that is weak on a slope with normal pressure points to motor or gearbox losses, not the pump.', result: r1(tq) },
    { id: 'shaft', title: 'Engine or shaft power', formula: 'P (kW) = T (N·m) × n (rpm) / 9549', given: '600 N·m at 2,000 rpm.',
      working: `P = 600 × 2000 / 9549 = ${r1(pe)} kW`,
      meaning: 'Compare with the engine plate rating: a pump that absorbs more than the engine gives will stall the engine (pump power setting).', result: r1(pe) },
    { id: 'planetary', title: 'Planetary final drive ratio', formula: 'i = 1 + Z(ring) / Z(sun)', given: 'Ring 84 teeth, sun 21 teeth, ring held.',
      working: `i = 1 + 84/21 = ${ip}; two such stages = ${ip} × ${ip} = ${ip * ip}`,
      meaning: 'The carrier turns slower and with more torque by the ratio; a final drive multiplies the motor torque by the total ratio, less losses.', result: ip },
    { id: 'drift', title: 'Cylinder drift and leakage', formula: 'Leak (mL/min) = drift (mm/min) × A (cm²) / 10', given: 'The 100 mm bore drifts 5 mm per minute.',
      working: `Leak = 5 × ${r2(aBore)} / 10 = ${r1(leak)} mL/min`,
      meaning: 'Drift comes from piston seals or the valve (spool or load check). Block the ports at the cylinder to tell which.', result: r1(leak) },
  ];
}

export const WORKED_EXAMPLES: readonly WorkedExample[] = build();

export const PART_ID_RULES: readonly { title: string; rule: string; example: string }[] = [
  { title: 'Ball bearings (standard numbering)', rule: 'The last two digits give the bore: 00 = 10 mm, 01 = 12, 02 = 15, 03 = 17; from 04 upward multiply by 5. The digits before give the type and series. Suffix 2RS = rubber seals both sides, ZZ = metal shields both sides.', example: 'Example: 6205-2RS is a deep-groove ball bearing, bore 05 × 5 = 25 mm (25 × 52 × 15 mm), sealed both sides.' },
  { title: 'Hydraulic hose size (dash number)', rule: 'The dash number is the hose inside diameter in sixteenths of an inch (a few hose types use other sizing: check the layline). The layline also prints the standard, for example EN 853 2SN (two wire braids) or EN 856 4SH (four spirals), and the working pressure.', example: 'Example: -8 hose = 8/16 in = 1/2 in = 12.7 mm bore. Never fit a hose with a lower working pressure than the one it replaces.' },
  { title: 'Hydraulic thread ends', rule: 'Identify the seal before the thread: a 37° flare cone (JIC), a flat face with an O-ring (ORFS), a 24° metric cone, or a parallel BSP thread with a bonded seal. Then measure the thread diameter and pitch.', example: 'Example: a -8 JIC end has a 3/4-16 UNF thread; a -8 ORFS end has 13/16-16; a 1/2 in BSPP thread measures about 20.96 mm with 14 threads per inch.' },
  { title: 'Bolts (property class)', rule: 'On a metric bolt head, the first number × 100 is the tensile strength in MPa; the second number × 10 is the yield as a percentage of it. Replace with the same class or higher, and torque to the manual.', example: 'Example: 10.9 = 1,000 MPa tensile, yield 900 MPa. 8.8 = 800 MPa, yield 640 MPa. Track and sprocket bolts are usually high class: never substitute a lower one.' },
  { title: 'Metric threads', rule: 'M diameter × pitch, in mm. No pitch given means the coarse pitch.', example: 'Example: M16 × 1.5 is a 16 mm fine thread; plain M16 is coarse, 2.0 mm pitch. A thread gauge settles it in seconds.' },
  { title: 'O-rings', rule: 'Order by inside diameter × cross-section, plus material: nitrile (NBR) for mineral hydraulic oil and diesel at normal temperatures; fluorocarbon (FKM) for higher temperatures. Measure an unstretched new ring or the groove, not the old flattened ring.', example: 'Example: 20 × 2.5 NBR 70 = 20 mm inside diameter, 2.5 mm section, nitrile of hardness 70 Shore A.' },
  { title: 'V-belts', rule: 'The section is the top width: classical A 13 mm, B 17 mm, C 22 mm; narrow wedge SPA 12.7 mm, SPB 16.3 mm, SPC 22 mm. The number after it is the length (check whether inside, pitch or outside length is printed).', example: 'Example: SPB 1600 is a narrow wedge belt, 16.3 mm wide, 1,600 mm pitch length. Change matched belts as a set.' },
  { title: 'Filters', rule: 'Read the number printed on the old filter can or element, and confirm the thread, the gasket diameter, the height and the micron rating before fitting a replacement. A fuel filter with a coarser rating than specified wears common-rail injectors.', example: 'Example: check that a spin-on replacement has the same thread (for example M20 × 1.5 or 1-14 UNS) and the same bypass valve setting.' },
];

/** Major makes with no openly published engine code list, and how this tool still reads them. */
export const NO_PUBLIC_LIST_MAKES: readonly { make: string; how: string }[] = [
  { make: 'Caterpillar and Perkins', how: 'The complete code lists are only in the makers\' subscription service systems, so none is reproduced here. Newer electronic engines report standard J1939 SPN/FMI pairs: the decoder reads them. Older Caterpillar electronic engines show component (CID) and FMI numbers: the FMI meaning is the same as in J1939, so the decoder still tells you how the circuit failed.' },
  { make: 'Komatsu', how: 'No complete open list. The monitor shows Komatsu\'s own codes (CA followed by digits for the engine controller, E codes for the machine) with a short text: write down both. These are not J1939 numbers. The Komatsu codes that have been published (PC-8 series machine codes and common CA engine codes) are in the search under Komatsu; for others, use the "what to check" steps for the failure the text describes.' },
  { make: 'Volvo, JCB, Hyundai, Doosan (Develon), Kobelco, Hitachi', how: 'No complete open list. Engine faults shown as SPN and FMI decode with the J1939 decoder; the machine-controller codes that have been published are in the search under the machine brand.' },
  { make: 'John Deere engines', how: 'The engine code lists published in the PowerTech operator\'s manuals are in the search under John Deere: PowerTech E 4.5 L and 6.8 L, PowerTech Plus 9.0 L and PowerTech 13.5 L (Tier 3), each with the corrective action. The display shows a six-digit SPN and a two-digit FMI (for example 000110.16 = SPN 110, FMI 16). Other PowerTech versions: decode the SPN and FMI.' },
  { make: 'Case, New Holland, Massey Ferguson, Claas, Liebherr, MAN', how: 'No complete open list. Electronic engines report faults as SPN and FMI: use the decoder. The tractor or machine controller codes on the dashboard are the maker\'s own: write down the code and its text, and use the checks for the system it names.' },
  { make: 'Forklifts (all makes)', how: 'No open lists. Diesel and LPG trucks: electronic engines report SPN/FMI or P-codes (decoder, or search under the engine make on the plate). Battery-electric trucks show the traction or pump controller\'s own codes: check battery voltage under load, the main fuse, contactors, connectors and motor temperature first.' },
  { make: 'Volvo Penta', how: 'The display alarm messages of electronic Volvo Penta engines (also on generator sets) are listed, with what to check, in the Marine Oracle fault codes section. SPN and FMI pairs decode here.' },
  { make: 'Weichai, Yuchai, Shangchai', how: 'Most electronic versions report standard SPN/FMI pairs: use the decoder. Mechanical-pump versions store no codes: use the engine tests in the console.' },
];
