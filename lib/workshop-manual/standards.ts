/**
 * Workshop Manual (2026-12-13): published standard values used by the procedures and calculators.
 *
 * Every number here is either a published standard value or plain physics. The `src` fields are
 * for our own checking only: the pages never show sources, publishers or institutions (owner,
 * 2026-12-13). Standard names that technicians read off machines and test sheets (J1939, ISO 4406)
 * may appear as engineering terms.
 *
 * Evidence copies: EmersonEIMS-proposals/workshop-manual-r34/src/ (insulation standard text,
 * marine DC wiring standard text).
 */

export interface Sourced<T> { value: T; src: string }

/* ---------- winding insulation (rotating machines rated 750 W and above) ---------- */

/** DC test voltage for the insulation resistance test, by winding rated voltage (line to line). */
export const IR_TEST_VOLTAGE: Sourced<readonly { upToV: number; testV: string }[]> = {
  value: [
    { upToV: 999, testV: '500 V DC' },
    { upToV: 2500, testV: '500 to 1000 V DC' },
    { upToV: 5000, testV: '1000 to 2500 V DC' },
    { upToV: 12000, testV: '2500 to 5000 V DC' },
    { upToV: Infinity, testV: '5000 to 10 000 V DC' },
  ],
  src: 'IEEE Std 43-2000 Table 1 (read 2026-12-13 from the standard text)',
};

/** Minimum insulation resistance after 1 minute, corrected to 40 °C, whole winding (MΩ). */
export const IR_MIN: Sourced<{ randomWoundOrBelow1kV: number; formWoundAfter1970: number; kVPlus1: string }> = {
  value: { randomWoundOrBelow1kV: 5, formWoundAfter1970: 100, kVPlus1: 'rated kV + 1' },
  src: 'IEEE Std 43-2000 Table 3: IR1min = 5 MΩ for random-wound stator coils and form-wound coils below 1 kV; 100 MΩ for most AC windings built after about 1970 (form-wound); kV + 1 for older windings and all field windings',
};

/** Minimum polarization index (10 min ÷ 1 min reading), by insulation thermal class. */
export const PI_MIN: Sourced<Record<'A' | 'B' | 'F' | 'H', number>> = {
  value: { A: 1.5, B: 2.0, F: 2.0, H: 2.0 },
  src: 'IEEE Std 43-2000 Table 2',
};

/** Above this 1-minute reading the polarization index may be disregarded (MΩ). */
export const PI_IGNORE_ABOVE_MOHM: Sourced<number> = { value: 5000, src: 'IEEE Std 43-2000 clause 12.2.2' };

/** Phase-to-other-phases-earthed reading should be about this multiple of the whole-winding minimum. */
export const IR_ONE_PHASE_FACTOR: Sourced<{ othersEarthed: number; guarded: number }> = {
  value: { othersEarthed: 2, guarded: 3 },
  src: 'IEEE Std 43-2000 clause 12.3',
};

/* ---------- copper conductors ---------- */

/** Resistivity of annealed copper at 20 °C, Ω·mm²/m (1/58), and its temperature coefficient per °C. */
export const COPPER: Sourced<{ rho20: number; alpha: number }> = {
  value: { rho20: 0.017241, alpha: 0.00393 },
  src: 'International annealed copper standard (IEC 60028): 1/58 Ω·mm²/m at 20 °C, α20 = 0.00393 /°C',
};

/** Marine DC conductors: maximum voltage drop. */
export const MARINE_VOLT_DROP: Sourced<{ criticalPct: number; otherPct: number; critical: string; other: string }> = {
  value: {
    criticalPct: 3,
    otherPct: 10,
    critical: 'Panel feeders, bilge pumps, navigation lights, electronics and any circuit where voltage drop must be kept to a minimum',
    other: 'Cabin lighting (not navigation lights) and other circuits where voltage drop is not critical',
  },
  src: 'ABYC E-11 (2003) 11.16.1.2.7, length = power source to device and back',
};

/** Marine DC colour code. */
export const MARINE_DC_COLOURS: Sourced<readonly { colour: string; use: string }[]> = {
  value: [
    { colour: 'Red', use: 'DC positive' },
    { colour: 'Black or yellow', use: 'DC negative (yellow is used on newer boats so it is never mixed up with black AC live)' },
    { colour: 'Green, or green with yellow stripe', use: 'DC grounding (bonding) conductors' },
  ],
  src: 'ABYC E-11 (2003) Table XIV',
};

/** Marine engine and accessory wiring colour code. */
export const MARINE_ENGINE_COLOURS: Sourced<readonly { colour: string; item: string; use: string }[]> = {
  value: [
    { colour: 'Yellow with red stripe', item: 'Starting circuit', use: 'Start switch to starter solenoid' },
    { colour: 'Brown with yellow stripe (or yellow, see note)', item: 'Bilge blowers', use: 'Fuse or switch to blowers' },
    { colour: 'Dark grey', item: 'Navigation lights; tachometer', use: 'Fuse or switch to lights; tachometer sender to gauge' },
    { colour: 'Brown', item: 'Generator armature; alternator charge light; pumps', use: 'Armature to regulator; alternator auxiliary terminal to light and regulator; fuse or switch to pumps' },
    { colour: 'Orange', item: 'Accessory feed', use: 'Ammeter to alternator output and accessory fuses or switches; panel to accessory switch' },
    { colour: 'Purple', item: 'Ignition; instrument feed', use: 'Ignition switch to coil and instruments; panel to electric instruments' },
    { colour: 'Dark blue', item: 'Cabin and instrument lights', use: 'Fuse or switch to lights' },
    { colour: 'Light blue', item: 'Oil pressure', use: 'Oil pressure sender to gauge' },
    { colour: 'Tan', item: 'Water temperature', use: 'Temperature sender to gauge' },
    { colour: 'Pink', item: 'Fuel gauge', use: 'Fuel sender to gauge' },
    { colour: 'Green with stripe (not green/yellow)', item: 'Tilt down / trim in', use: 'Tilt and trim circuits' },
    { colour: 'Blue with stripe', item: 'Tilt up / trim out', use: 'Tilt and trim circuits' },
  ],
  src: 'ABYC E-11 (2003) Table XV; note: if yellow is used for DC negative, the blower wire must be brown with yellow stripe',
};

/* ---------- vehicle and machine terminal numbers ---------- */

export const TERMINALS: Sourced<readonly { t: string; meaning: string }[]> = {
  value: [
    { t: '30', meaning: 'Battery positive, direct (live all the time)' },
    { t: '15', meaning: 'Battery positive through the key switch (live with the key on)' },
    { t: '31', meaning: 'Return to battery negative or frame ground' },
    { t: '50', meaning: 'Starter control (key switch START to the starter relay or solenoid)' },
    { t: '61', meaning: 'Charge warning lamp (alternator)' },
    { t: 'D+', meaning: 'Alternator auxiliary diode positive (feeds the charge lamp and excites the regulator)' },
    { t: 'B+', meaning: 'Alternator main output to the battery' },
    { t: 'W', meaning: 'Alternator phase tap: a pulse signal for the tachometer or hour meter' },
    { t: '85', meaning: 'Relay coil, negative side' },
    { t: '86', meaning: 'Relay coil, positive side' },
    { t: '87', meaning: 'Relay output contact (normally open on a standard 4- or 5-pin relay)' },
    { t: '87a', meaning: 'Relay normally closed contact (5-pin changeover relay)' },
    { t: '58', meaning: 'Side, tail and panel lights' },
    { t: '56', meaning: 'Headlamps (56a main beam, 56b dipped)' },
  ],
  src: 'DIN 72552 terminal designations (reference tables, checked 2026-12-13): 15, 30, 31, 50, 56, 58, 61, 85, 86, 87, 87a, D+. B+ and W are the usual alternator case markings, not DIN numbers. On the usual 4/5-pin relay 30 is the common input, 87 the NO output and 87a the NC output.',
};

/** Colour letters used on Japanese-style machine wiring diagrams. Always read the diagram's own key. */
export const COLOUR_LETTERS: Sourced<readonly { code: string; colour: string }[]> = {
  value: [
    { code: 'B', colour: 'Black' }, { code: 'W', colour: 'White' }, { code: 'R', colour: 'Red' },
    { code: 'G', colour: 'Green' }, { code: 'Y', colour: 'Yellow' }, { code: 'L', colour: 'Blue' },
    { code: 'Br', colour: 'Brown' }, { code: 'Lg', colour: 'Light green' }, { code: 'O (Or)', colour: 'Orange' },
    { code: 'P', colour: 'Pink' }, { code: 'V', colour: 'Violet' }, { code: 'Sb', colour: 'Sky blue' },
    { code: 'Gr', colour: 'Grey' },
  ],
  src: 'Wiring-diagram keys in Japanese-make workshop manuals (checked 2026-12-13). Two letters with a slash or hyphen: base colour then stripe (e.g. W/R = white with red stripe). Some makers use other letters (Bl, BN, Lbl): the diagram key governs.',
};

/* ---------- CAN (J1939) network ---------- */

export const CAN: Sourced<{ terminatorOhm: number; busOhm: number; recessiveV: number; dominantHighV: number; dominantLowV: number; colours: string }> = {
  value: { terminatorOhm: 120, busOhm: 60, recessiveV: 2.5, dominantHighV: 3.5, dominantLowV: 1.5, colours: 'yellow = CAN_H, green = CAN_L, with a drain wire on shielded cable (the usual J1939 colours; some makers use others)' },
  src: 'ISO 11898-2 / SAE J1939-11 physical layer: two 120 Ω terminators, 60 Ω across the bus; recessive ~2.5 V on both lines, dominant CAN_H ~3.5 V and CAN_L ~1.5 V',
};

/** J1939 failure mode identifiers the procedures refer to. */
export const FMI_ELECTRICAL: Sourced<Record<number, string>> = {
  value: {
    2: 'Data erratic, intermittent or incorrect',
    3: 'Voltage above normal, or shorted to a high source',
    4: 'Voltage below normal, or shorted to a low source',
    5: 'Current below normal, or open circuit',
    6: 'Current above normal, or grounded circuit',
    8: 'Abnormal frequency, pulse width or period',
    9: 'Abnormal update rate',
    12: 'Bad intelligent device or component',
  },
  src: 'SAE J1939-73 FMI table (also held in lib/plant-oracle/j1939.ts)',
};

/* ---------- ratiometric sensors ---------- */

export const RATIOMETRIC: Sourced<{ supplyV: number; lowFrac: number; highFrac: number }> = {
  value: { supplyV: 5, lowFrac: 0.1, highFrac: 0.9 },
  src: 'Ratiometric 3-wire transducer datasheets: 5 V supply, output 10 % to 90 % of supply (0.5 to 4.5 V) across the pressure range',
};

/* ---------- 12 V lead-acid battery ---------- */

export const BATTERY_12V: Sourced<{ ocv: readonly { v: number; soc: string }[]; loadTest: { fractionOfCCA: number; seconds: number; minV: readonly { tempC: number; v: number }[] } }> = {
  value: {
    ocv: [
      { v: 12.6, soc: 'about 100 % (rested)' },
      { v: 12.4, soc: 'about 75 %' },
      { v: 12.2, soc: 'about 50 %' },
    ],
    loadTest: {
      fractionOfCCA: 0.5,
      seconds: 15,
      minV: [
        { tempC: 21, v: 9.6 },
        { tempC: 16, v: 9.5 },
        { tempC: 10, v: 9.4 },
        { tempC: -1, v: 9.1 },
      ],
    },
  },
  src: 'Flooded lead-acid open-circuit voltage tables (rested 4 h or more; AGM and gel read higher) and the carbon-pile load test: half the CCA rating for 15 s, at least 9.6 V at 21 °C (70 °F), 9.5 V at 16 °C, 9.4 V at 10 °C, 9.1 V at -1 °C',
};
