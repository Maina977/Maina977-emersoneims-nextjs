// Typical electrical circuits per machine type (EmersonEIMS workshop drawings, 2026-12-14).
// Component letters: A control unit, B sensor, E lamp/heater load, F fuse, G battery/alternator, H warning device,
// K relay, M motor, P gauge/meter, R heater/resistor, S switch, Y solenoid. Numbers are this drawing's own.
'use strict';

const F = (id, label) => ({ t: 'fuse', id, label });
const S = (id, label, o = {}) => ({ t: 'sw', id, label, ...o });
const PS = (id, label, o = {}) => ({ t: 'ps', id, label, ...o });
const TS = (id, label, o = {}) => ({ t: 'ts', id, label, ...o });
const LS = (id, label, o = {}) => ({ t: 'ls', id, label, ...o });
const PX = (id, label, o = {}) => ({ t: 'prox', id, label, ...o });
const KK = (id, label) => ({ t: 'coil', id, label });
const KC = (id, label, term = '30/87') => ({ t: 'contact', id, label, term });
const L = (id, label) => ({ t: 'lamp', id, label });
const M = (id, label) => ({ t: 'motor', id, label });
const Y = (id, label) => ({ t: 'y', id, label });
const HN = (id, label) => ({ t: 'horn', id, label });
const BZ = (id, label) => ({ t: 'buzzer', id, label });
const HT = (id, label) => ({ t: 'heater', id, label });
const GA = (id, label) => ({ t: 'gauge', id, label });
const SD = (id, label) => ({ t: 'sender', id, label });
const RS = (id, label) => ({ t: 'res', id, label });
const TO = (label) => ({ t: 'to', label });
const p = (rail, items, o = {}) => ({ rail, items, ...o });
// ECU paths
const e = (t, id, label, pins, o = {}) => ({ pins, item: { t, id, label }, ...o });
const sup = (label, pins, gnd = false) => ({ pins, gnd, item: { t: 'supply', label } });
const P3 = (id, label) => e('p3', id, label, ['5V', 'SIG', '0V']);
const POS = (id, label) => e('pos3', id, label, ['5V', 'SIG', '0V']);
const NTC = (id, label) => e('ntc', id, label, ['SIG', '0V']);
const HALL = (id, label) => e('hall', id, label, ['5V', 'SIG', '0V']);
const IND = (id, label) => e('ind', id, label, ['SIG+', 'SIG-']);
const SWIN = (id, label, o = {}) => ({ pins: ['IN'], item: { t: 'swin', id, label, ...o } });
const OUT = (t, id, label, two = false) => e(t, id, label, two ? ['HS', 'LS'] : ['OUT']);

// ---------------------------------------------------------------- shared frames
function power(o) {
  const v24 = o.volts === '24 V';
  const paths = [
    p('30', [{ t: 'battery', id: 'G1', label: v24 ? 'Batteries, 2 x 12 V in series' : 'Battery 12 V' }, S('S0', 'Battery isolator (negative side)')]),
    p('30', [{ t: 'starter', id: 'M1', label: 'Starter motor, terminal 50 from path {p:K1c}' }]),
    p('30', [F('F1', 'Key switch supply'), S('S1', 'Key switch ON: 30 to 15', { term: '15' }), TO('feeds rail 15')], { gnd: false }),
    p('30', [F('F2', 'Start control'), S('S1', 'Key switch START', { term: '50' }), o.interlock, KK('K1', 'Start relay')]),
    p('30', [F('F3', 'Starter solenoid feed'), { ...KC('K1', 'Start relay contact'), key: 'K1c' }, TO('to M1 terminal 50 (path {p:M1})')], { gnd: false }),
    p('30', [F('F4', 'Charge fusible link'), { t: 'alt', id: 'G2', label: 'Alternator, B+ to battery' }]),
    p('15', [F('F5', 'Warning lamps'), L('H1', 'Charge warning lamp'), TO('to G2 D+ (path {p:G2})')], { gnd: false }),
  ];
  if (o.preheat) {
    paths.push(p('30', [F('F6', 'Preheat, high current'), KC('K2', 'Preheat relay contact'), HT('R1', o.preheat === 'grid' ? 'Intake air grid heater' : 'Glow plugs (one drawn)')]));
    paths.push(p('15', [F('F7', 'Preheat control'), KK('K2', 'Preheat relay'), TO(o.ecu ? 'earth switched by A1 (preheat output)' : 'earth through S1 key position 19')], { gnd: false }));
  }
  if (o.ecu) {
    paths.push(p('30', [F('F8', 'Engine ECU, battery supply'), TO('to A1 battery supply')], { gnd: false }));
    paths.push(p('15', [F('F9', 'Engine ECU, key-on input'), TO('to A1 key-on (wake-up)')], { gnd: false }));
  }
  return { title: 'Power supply, starting and charging' + (o.preheat ? ', preheat' : ''), paths };
}

function engineEcu(o = {}) {
  const paths = [
    sup('from F8 (path {p:F8})', ['BAT+', 'BAT+']),
    sup('from F9 (path {p:F9})', ['KEY']),
    sup('Earths to the engine block', ['GND', 'GND'], true),
    HALL('B1', 'Crankshaft speed / position'),
    HALL('B2', 'Camshaft speed / position'),
    NTC('B3', 'Coolant temperature'),
    NTC('B4', 'Boost air temperature'),
    P3('B5', 'Boost pressure'),
    P3('B6', 'Oil pressure'),
    P3('B7', 'Fuel rail pressure'),
    NTC('B8', 'Fuel temperature'),
    SWIN('S3', 'Water in fuel (separator bowl)'),
    OUT('inj', 'Y1', 'Injectors 1 to n: one drawn, each has its own pair', true),
    OUT('y', 'Y2', 'Fuel metering valve (HP pump inlet)', true),
  ];
  if (o.throttle) paths.splice(11, 0, POS('B9', o.throttle));
  return { type: 'ecu', title: 'Engine control unit: sensors and outputs', ecu: { id: 'A1', label: 'Engine control unit (ECU)' }, paths };
}

function mechEngine(o = {}) {
  return { title: 'Engine: fuel shut-off, gauges and warnings', paths: [
    p('15', [F('F8', 'Fuel shut-off hold'), Y('Y1', 'Fuel shut-off solenoid, hold coil')]),
    p('30', [{ t: 'to', label: '' }, Y('Y1', 'Fuel shut-off solenoid, pull coil (only while cranking)')], { from: 'from K1 87 (path {p:K1c})' }),
    p('15', [F('F9', 'Gauges'), GA('P1', 'Coolant temperature gauge'), SD('B1', 'Coolant temperature sender')]),
    p('15', [GA('P2', 'Oil pressure gauge'), SD('B2', 'Oil pressure sender')], { from: 'from F9 (path {p:F9})' }),
    p('15', [GA('P3', 'Fuel level gauge'), SD('B3', 'Fuel level sender (tank)')], { from: 'from F9 (path {p:F9})' }),
    p('15', [L('H2', 'Oil pressure warning lamp'), PS('S4', 'Oil pressure switch (opens with pressure)')], { from: 'from F5 (path {p:F5})' }),
    p('15', [L('H3', 'Coolant temperature warning lamp'), TS('S5', 'Coolant temperature switch (closes hot)')], { from: 'from F5 (path {p:F5})' }),
    p('15', [GA('P4', 'Hour meter (runs with D+ or oil pressure)')], { from: 'from F9 (path {p:F9})' }),
    ...(o.extra || []),
  ] };
}

const can = (nodes) => ({ type: 'can', title: 'CAN network: control units and diagnostic connector', nodes: [...nodes, { id: 'X1', label: 'Diagnostic connector', diag: true }] });

function lights(o) {
  const n = o.n || 40; let k = 0; const nx = (pfx) => `${pfx}${n + (k++)}`;
  const paths = [];
  if (o.work !== false) {
    const sw = nx('S'), kr = nx('K'), fl = nx('F');
    paths.push(p('15', [F(fl, 'Work light switch'), S(sw, 'Work light switch'), KK(kr, 'Work light relay')]));
    paths.push(p('30', [F(nx('F'), 'Work lights'), KC(kr, 'Work light relay contact'), L(nx('E'), o.workLabel || 'Work lights (front and rear in parallel)')]));
  }
  if (o.head) paths.push(p('15', [F(nx('F'), 'Head lamps'), S(nx('S'), 'Light switch'), L(nx('E'), 'Head and tail lamps')]));
  if (o.turn) {
    const fu = nx('K');
    paths.push(p('15', [F(nx('F'), 'Indicators'), RS(fu, 'Flasher unit'), S(nx('S'), 'Turn switch LEFT'), L(nx('E'), 'Left indicators')]));
    paths.push(p('15', [S(nx('S'), 'Turn switch RIGHT'), L(nx('E'), 'Right indicators')], { from: `from ${fu} flasher output (path {p:${fu}})` }));
  }
  if (o.brake) paths.push(p('15', [F(nx('F'), 'Stop lamps'), PS(nx('S'), 'Brake light pressure switch'), L(nx('E'), 'Stop lamps')]));
  if (o.horn !== false) paths.push(p('15', [F(nx('F'), 'Horn'), S(nx('S'), 'Horn button'), HN(nx('H'), 'Horn')]));
  if (o.beacon) paths.push(p('15', [F(nx('F'), 'Beacon'), S(nx('S'), 'Beacon switch'), L(nx('E'), 'Rotating beacon')]));
  if (o.reverse) paths.push(p('15', [F(nx('F'), 'Reverse alarm'), o.reverse, BZ(nx('H'), 'Reverse alarm')]));
  if (o.wiper) paths.push(p('15', [F(nx('F'), 'Wiper'), S(nx('S'), 'Wiper switch'), M(nx('M'), 'Wiper motor (park contact inside)')]));
  if (o.ac) { const s = nx('S'); paths.push(p('15', [F(nx('F'), 'Air conditioning'), S(s, 'A/C switch'), PS(nx('S'), 'A/C pressure switch (opens high or low)'), Y(nx('Y'), 'A/C compressor clutch')])); }
  if (o.fan) paths.push(p('15', [F(nx('F'), 'Cab fan'), S(nx('S'), 'Fan switch'), M(nx('M'), 'Cab blower')]));
  return { title: o.title || 'Lights, horn and cab', paths };
}

// ---------------------------------------------------------------- machines
const MACHINES = [];
const add = (m) => MACHINES.push(m);

add({ id: 'excavator', code: 'EXC', family: 'plant', title: 'Hydraulic excavator', volts: '24 V',
  subtitle: 'Electronic engine, machine (pump) controller, lock lever pilot cut-off, travel alarm, work lights and A/C.',
  frames: [
    power({ volts: '24 V', preheat: 'grid', ecu: true, interlock: S('S10', 'Lock lever switch: start only with the lever UP') }),
    engineEcu(),
    { type: 'ecu', title: 'Machine controller: pump and hydraulic control', ecu: { id: 'A2', label: 'Machine (pump) controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      P3('B10', 'Pump 1 delivery pressure'), P3('B11', 'Pump 2 delivery pressure'),
      SWIN('S11', 'Travel pilot pressure switch', { sense: 'p' }), SWIN('S12', 'Swing pilot pressure switch', { sense: 'p' }), SWIN('S13', 'Work equipment pilot pressure switch', { sense: 'p' }),
      POS('B12', 'Engine speed (throttle) dial'), SWIN('S14', 'Power mode / one-touch boost button'),
      OUT('y', 'Y10', 'Pump torque (power) proportional solenoid', true), OUT('y', 'Y11', 'Swing parking brake solenoid'), OUT('y', 'Y12', 'Travel 2-speed solenoid'), OUT('y', 'Y13', 'Pressure boost solenoid'),
    ] },
    { title: 'Controller supplies, pilot cut-off, travel alarm, refuel pump', paths: [
      p('30', [F('F11', 'Machine controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Machine controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Pilot cut-off'), S('S10', 'Lock lever switch: lever DOWN = work', { term: 'work' }), Y('Y14', 'Pilot cut-off solenoid (no pilot oil with lever up)')]),
      p('15', [F('F14', 'Travel alarm'), PS('S15', 'Travel alarm pressure switch'), BZ('H10', 'Travel alarm')]),
      p('30', [F('F15', 'Refuel pump'), S('S16', 'Refuel pump switch'), M('M10', 'Refuelling pump')]),
    ] },
    lights({ n: 40, wiper: true, ac: true, beacon: true, workLabel: 'Boom and cab front work lights' }),
    can([{ id: 'A1', label: 'Engine ECU' }, { id: 'A2', label: 'Machine controller' }, { id: 'A3', label: 'Monitor panel' }]),
  ] });

add({ id: 'wheel-loader', code: 'LDR', family: 'plant', title: 'Wheel loader', volts: '24 V',
  subtitle: 'Electronic engine, powershift transmission controller, parking brake, lift kick-out and bucket positioner, ride control.',
  frames: [
    power({ volts: '24 V', preheat: 'grid', ecu: true, interlock: KC('K20', 'Neutral start relay contact (closed in N only)') }),
    engineEcu({ throttle: 'Accelerator pedal' }),
    { type: 'ecu', title: 'Transmission controller', ecu: { id: 'A2', label: 'Transmission controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      SWIN('S20', 'Direction lever: FORWARD'), SWIN('S21', 'Direction lever: REVERSE'), SWIN('S22', 'Range selector (coded inputs, one drawn)'), SWIN('S23', 'Kick-down button'), SWIN('S24', 'Declutch (left brake pedal) pressure switch', { sense: 'p' }),
      IND('B20', 'Transmission input speed'), IND('B21', 'Transmission output speed'), NTC('B22', 'Transmission oil temperature'),
      OUT('y', 'Y20', 'Forward clutch solenoid'), OUT('y', 'Y21', 'Reverse clutch solenoid'), OUT('y', 'Y22', 'Range clutch solenoids (one drawn per clutch)'),
      OUT('coil', 'K20', 'Neutral start relay'), OUT('buzzer', 'H20', 'Reverse alarm'),
    ] },
    { title: 'Supplies, parking brake, kick-out, positioner, ride control', paths: [
      p('30', [F('F11', 'Transmission controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Transmission controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Parking brake'), S('S25', 'Parking brake switch: OFF releases'), Y('Y23', 'Parking brake release solenoid (spring applied)')]),
      p('15', [F('F14', 'Parking brake lamp'), PS('S26', 'Parking brake pressure switch (closed when applied)'), L('H21', 'Parking brake lamp')]),
      p('15', [F('F15', 'Lift kick-out'), PX('S27', 'Boom kick-out proximity switch (opens at set height)', { nc: true }), KK('Y24', 'Lift detent coil (holds the lever in RAISE)')]),
      p('15', [F('F16', 'Bucket positioner'), PX('S28', 'Bucket positioner proximity switch', { nc: true }), KK('Y25', 'Tilt-back detent coil')]),
      p('15', [F('F17', 'Ride control'), S('S29', 'Ride control switch'), Y('Y26', 'Ride control solenoid')]),
    ] },
    lights({ n: 40, head: true, turn: true, brake: true, wiper: true, ac: true, beacon: true }),
    can([{ id: 'A1', label: 'Engine ECU' }, { id: 'A2', label: 'Transmission controller' }, { id: 'A3', label: 'Monitor / instrument panel' }]),
  ] });

add({ id: 'backhoe-loader', code: 'BHL', family: 'plant', title: 'Backhoe loader', volts: '12 V',
  subtitle: 'Electronic engine, powershuttle direction solenoids, 4WD and diff lock, auxiliary hydraulics, road lights.',
  frames: [
    power({ volts: '12 V', preheat: 'glow', ecu: true, interlock: S('S20', 'Shuttle lever neutral switch (closed in N)') }),
    engineEcu({ throttle: 'Hand throttle / accelerator pedal' }),
    { title: 'Powershuttle, 4WD, diff lock, auxiliary hydraulics', paths: [
      p('15', [F('F11', 'Shuttle'), S('S21', 'Shuttle lever FORWARD'), Y('Y20', 'Forward solenoid')]),
      p('15', [S('S22', 'Shuttle lever REVERSE'), Y('Y21', 'Reverse solenoid')], { from: 'from F11 (path {p:F11})' }),
      p('15', [S('S23', 'Transmission dump (declutch) button on the loader lever', { nc: true }), TO('in series with S21 / S22 supply')], { from: 'from F11 (path {p:F11})', gnd: false }),
      p('15', [F('F12', '4WD'), S('S24', '4WD switch'), Y('Y22', '4WD engage solenoid')]),
      p('15', [F('F13', 'Diff lock'), S('S25', 'Diff lock button'), Y('Y23', 'Diff lock solenoid')]),
      p('15', [F('F14', 'Auxiliary hydraulics'), S('S26', 'Auxiliary (hammer) switch'), Y('Y24', 'Auxiliary diverter solenoid')]),
      p('15', [F('F15', 'Boom lock'), S('S27', 'Road travel lock switch'), Y('Y25', 'Boom / swing lock solenoid')]),
      p('15', [F('F16', 'Parking brake warning'), S('S28', 'Parking brake lever switch'), L('H20', 'Parking brake lamp')]),
    ] },
    lights({ n: 40, head: true, turn: true, brake: true, wiper: true, beacon: true, reverse: S('S29', 'Reverse selected (shuttle lever)'), workLabel: 'Work lights front and rear' }),
  ] });

add({ id: 'dozer', code: 'DZR', family: 'plant', title: 'Crawler dozer', volts: '24 V',
  subtitle: 'Electronic engine, powershift transmission controller, work equipment lock, decelerator, backup alarm.',
  frames: [
    power({ volts: '24 V', preheat: 'grid', ecu: true, interlock: S('S20', 'Parking brake / safety lever switch: start only when locked') }),
    engineEcu({ throttle: 'Fuel control dial' }),
    { type: 'ecu', title: 'Power train controller', ecu: { id: 'A2', label: 'Power train controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      SWIN('S21', 'Direction: FORWARD'), SWIN('S22', 'Direction: REVERSE'), SWIN('S23', 'Gear up / down buttons (one drawn)'),
      POS('B20', 'Decelerator pedal position'), IND('B21', 'Transmission output speed'), NTC('B22', 'Power train oil temperature'), P3('B23', 'Steering / brake oil pressure'),
      OUT('y', 'Y20', 'Forward clutch solenoid'), OUT('y', 'Y21', 'Reverse clutch solenoid'), OUT('y', 'Y22', 'Speed range solenoids (one drawn)'),
    ] },
    { title: 'Supplies, work equipment lock, backup alarm', paths: [
      p('30', [F('F11', 'Power train controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Power train controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Work equipment lock'), S('S24', 'Work equipment lock lever (FREE)'), Y('Y23', 'Work equipment pilot / lock solenoid')]),
      p('15', [F('F14', 'Blade float'), S('S25', 'Blade float detent switch'), KK('Y24', 'Float detent coil')]),
      p('15', [F('F15', 'Backup alarm'), S('S26', 'Reverse selected (from A2)'), BZ('H20', 'Backup alarm')]),
    ] },
    lights({ n: 40, wiper: true, ac: true, beacon: true, workLabel: 'Front and ripper work lights' }),
    can([{ id: 'A1', label: 'Engine ECU' }, { id: 'A2', label: 'Power train controller' }, { id: 'A3', label: 'Monitor panel' }]),
  ] });

add({ id: 'grader', code: 'GRD', family: 'plant', title: 'Motor grader', volts: '24 V',
  subtitle: 'Electronic engine, direct-drive powershift with inching pedal, diff lock, blade float, full road lights.',
  frames: [
    power({ volts: '24 V', preheat: 'grid', ecu: true, interlock: KC('K20', 'Neutral start relay contact') }),
    engineEcu({ throttle: 'Accelerator pedal' }),
    { type: 'ecu', title: 'Transmission controller', ecu: { id: 'A2', label: 'Transmission controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      SWIN('S21', 'Gear lever position (coded inputs, one drawn)'), POS('B20', 'Inching pedal position'), IND('B21', 'Transmission output speed'), NTC('B22', 'Transmission oil temperature'),
      OUT('y', 'Y20', 'Direction clutch solenoids (one drawn)'), OUT('y', 'Y21', 'Speed clutch solenoids (one drawn)'), OUT('y', 'Y22', 'Inching (modulating) solenoid', true), OUT('coil', 'K20', 'Neutral start relay'),
    ] },
    { title: 'Supplies, diff lock, blade float, parking brake', paths: [
      p('30', [F('F11', 'Transmission controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Transmission controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Diff lock'), S('S22', 'Diff lock switch'), Y('Y23', 'Diff lock solenoid')]),
      p('15', [F('F14', 'Blade float'), S('S23', 'Blade float switch'), Y('Y24', 'Blade float lock solenoids (left and right)')]),
      p('15', [F('F15', 'Parking brake'), S('S24', 'Parking brake switch: OFF releases'), Y('Y25', 'Parking brake release solenoid')]),
      p('15', [F('F16', 'Parking brake lamp'), PS('S25', 'Parking brake pressure switch'), L('H20', 'Parking brake lamp')]),
    ] },
    lights({ n: 40, head: true, turn: true, brake: true, wiper: true, ac: true, beacon: true, reverse: S('S26', 'Reverse selected (gear lever)') }),
    can([{ id: 'A1', label: 'Engine ECU' }, { id: 'A2', label: 'Transmission controller' }, { id: 'A3', label: 'Instrument cluster' }]),
  ] });

add({ id: 'skid-steer', code: 'SSL', family: 'plant', title: 'Skid steer / compact track loader', volts: '12 V',
  subtitle: 'Seat bar and seat switch interlock, traction lock and lift/tilt lockout, two-speed, auxiliary hydraulics.',
  frames: [
    power({ volts: '12 V', preheat: 'glow', ecu: true, interlock: null }),
    engineEcu({ throttle: 'Hand and foot throttle' }),
    { type: 'ecu', title: 'Interlock controller', ecu: { id: 'A2', label: 'Interlock / machine controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      SWIN('S20', 'Seat switch (operator seated)'), SWIN('S21', 'Seat bar switch (bar DOWN)'), SWIN('S22', 'Press-to-operate button'),
      OUT('y', 'Y20', 'Traction lock (brake release) solenoid'), OUT('y', 'Y21', 'Lift and tilt lockout solenoid'), OUT('coil', 'K1', 'Start relay (start permitted)'),
      OUT('y', 'Y22', 'Two-speed solenoid'), OUT('y', 'Y23', 'Auxiliary hydraulics solenoids (one drawn)', true), OUT('y', 'Y24', 'Hydraulic quick coupler solenoid'),
    ] },
    { title: 'Controller supplies and switch inputs', paths: [
      p('30', [F('F11', 'Interlock controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Interlock controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Two-speed'), S('S23', 'Two-speed button'), TO('to A2 input')], { gnd: false }),
      p('15', [F('F14', 'Auxiliary hydraulics'), S('S24', 'Auxiliary switches (handle)'), TO('to A2 input')], { gnd: false }),
    ] },
    lights({ n: 40, beacon: true, reverse: S('S25', 'Reverse travel (from A2)'), workLabel: 'Front and rear work lights' }),
  ],
  note: 'The start relay K1 is energised by the interlock controller only when it is satisfied (seated, bar down), so the start interlock sits in the controller, not in a separate switch. Fuse numbers, wire colours and connector pins differ by make: take those from the machine\'s own diagram.' });

add({ id: 'compactor', code: 'CMP', family: 'plant', title: 'Single-drum vibratory roller', volts: '12 V',
  subtitle: 'Mechanical-governor engine with fuel shut-off, propel neutral start, vibration high/low amplitude, parking brake.',
  frames: [
    power({ volts: '12 V', preheat: 'glow', interlock: S('S20', 'Propel lever neutral switch') }),
    mechEngine(),
    { title: 'Vibration, parking brake, operator presence', paths: [
      p('15', [F('F11', 'Vibration'), S('S21', 'Vibration ON switch (on the propel lever)'), S('S22', 'Amplitude selector HIGH'), Y('Y20', 'Vibration solenoid, high amplitude')]),
      p('15', [S('S22', 'Amplitude selector LOW', { term: 'low' }), Y('Y21', 'Vibration solenoid, low amplitude')], { from: 'from S21 (path {p:S21})' }),
      p('15', [F('F12', 'Parking brake'), S('S23', 'Parking brake switch: OFF releases'), S('S24', 'Seat switch (operator present)'), Y('Y22', 'Brake release solenoid')]),
      p('15', [F('F13', 'Brake lamp'), PS('S25', 'Brake pressure switch'), L('H20', 'Parking brake lamp')]),
    ] },
    lights({ n: 40, beacon: true, reverse: S('S26', 'Propel lever in REVERSE') }),
  ] });

add({ id: 'dump-truck', code: 'DMP', family: 'plant', title: 'Dump truck (tipper)', volts: '24 V',
  subtitle: 'Electronic engine, automatic transmission controller, body hoist solenoids, body-up warning, exhaust brake, road lights.',
  frames: [
    power({ volts: '24 V', preheat: 'grid', ecu: true, interlock: KC('K20', 'Neutral start relay contact') }),
    engineEcu({ throttle: 'Accelerator pedal' }),
    { type: 'ecu', title: 'Transmission controller', ecu: { id: 'A2', label: 'Transmission controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      SWIN('S21', 'Shift selector (coded inputs, one drawn)'), IND('B20', 'Output speed'), NTC('B21', 'Transmission oil temperature'),
      OUT('y', 'Y20', 'Shift solenoids (one drawn)', true), OUT('coil', 'K20', 'Neutral start relay'), OUT('buzzer', 'H20', 'Reverse alarm'),
    ] },
    { title: 'Supplies, body hoist, exhaust brake', paths: [
      p('30', [F('F11', 'Transmission controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Transmission controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Body hoist'), S('S22', 'Hoist lever RAISE'), Y('Y21', 'Hoist valve RAISE solenoid')]),
      p('15', [S('S23', 'Hoist lever LOWER'), Y('Y22', 'Hoist valve LOWER solenoid')], { from: 'from F13 (path {p:F13})' }),
      p('15', [F('F14', 'Body-up warning'), PX('S24', 'Body-down proximity switch (opens when raised)', { nc: true }), L('H21', 'Body-up warning lamp')]),
      p('15', [F('F15', 'Exhaust brake'), S('S25', 'Exhaust brake switch'), S('S26', 'Accelerator released switch', { nc: true }), Y('Y23', 'Exhaust brake solenoid valve')]),
    ] },
    lights({ n: 40, head: true, turn: true, brake: true, wiper: true, beacon: true }),
    can([{ id: 'A1', label: 'Engine ECU' }, { id: 'A2', label: 'Transmission controller' }, { id: 'A3', label: 'Instrument cluster' }]),
  ] });

add({ id: 'forklift', code: 'FLT', family: 'plant', title: 'Forklift (diesel or LPG)', volts: '12 V',
  subtitle: 'Mechanical diesel with fuel shut-off (or LPG lock-off), operator presence, neutral start, direction solenoids, lights and alarm.',
  frames: [
    power({ volts: '12 V', preheat: 'glow', interlock: S('S20', 'Direction lever neutral switch') }),
    mechEngine({ extra: [p('15', [F('F10', 'LPG lock-off (LPG trucks)'), S('S6', 'Fuel selector / LPG'), Y('Y2', 'LPG lock-off solenoid')])] }),
    { title: 'Direction, operator presence, hydraulic lockout', paths: [
      p('15', [F('F11', 'Direction'), S('S21', 'Seat switch (operator present)'), S('S22', 'Direction lever FORWARD'), Y('Y20', 'Forward solenoid')]),
      p('15', [S('S22', 'Direction lever REVERSE', { term: 'rev' }), Y('Y21', 'Reverse solenoid')], { from: 'from S21 (path {p:S21})' }),
      p('15', [F('F12', 'Hydraulic lockout'), S('S23', 'Seat switch, second contact'), Y('Y22', 'Lift / tilt lockout solenoid (energised = levers work)')]),
      p('15', [F('F13', 'Seat belt warning'), S('S24', 'Seat belt switch', { nc: true }), L('H20', 'Seat belt lamp')]),
    ] },
    lights({ n: 40, head: true, turn: true, brake: true, beacon: true, reverse: S('S25', 'Direction lever in REVERSE') }),
  ] });

add({ id: 'tractor', code: 'TRC', family: 'plant', title: 'Farm tractor', volts: '12 V',
  subtitle: 'Mechanical diesel with fuel shut-off, clutch and neutral start safety, PTO engage, 4WD and diff lock, hitch control, trailer socket.',
  frames: [
    power({ volts: '12 V', preheat: 'glow', interlock: S('S20', 'Clutch pedal down switch') }),
    mechEngine(),
    { title: 'PTO, 4WD, diff lock and trailer socket', paths: [
      p('15', [F('F11', 'Neutral start (second interlock)'), S('S21', 'Gear lever neutral switch'), TO('in series with S20, start relay K1 (path {p:K1})')], { gnd: false }),
      p('15', [F('F12', 'PTO'), S('S22', 'PTO switch'), S('S23', 'PTO seat switch (operator present)'), Y('Y20', 'PTO clutch solenoid')]),
      p('15', [F('F13', '4WD'), S('S24', '4WD switch: ON = solenoid off (spring engaged)', { nc: true }), Y('Y21', '4WD disengage solenoid')]),
      p('15', [F('F14', 'Diff lock'), S('S25', 'Diff lock pedal / switch'), Y('Y22', 'Diff lock solenoid')]),
      p('15', [F('F15', 'Trailer socket'), S('S26', 'Light switch (trailer)'), L('E20', 'Trailer socket: tail, stop, indicators')]),
    ] },
    { type: 'ecu', title: 'Electronic hitch control (where fitted)', ecu: { id: 'A2', label: 'Hitch controller' }, paths: [
      sup('from F16 (rail 15)', ['KEY']), sup('Earth', ['GND'], true),
      POS('B20', 'Hitch position sensor (rock shaft)'), e('pos3', 'B21', 'Draft sensing pins (lower links), one drawn', ['5V', 'SIG', '0V']), POS('B22', 'Hitch control lever / depth knob'),
      SWIN('S27', 'Fender raise / lower buttons'), OUT('y', 'Y23', 'Hitch RAISE proportional solenoid', true), OUT('y', 'Y24', 'Hitch LOWER proportional solenoid', true),
    ] },
    lights({ n: 40, head: true, turn: true, brake: true, beacon: true, wiper: true }),
  ] });

add({ id: 'combine', code: 'CMB', family: 'plant', title: 'Combine harvester', volts: '12 V',
  subtitle: 'Electronic engine, separator and header engage, unloading auger, header height, reel speed, shaft speed monitors, grain loss and tank full.',
  frames: [
    power({ volts: '12 V', preheat: 'grid', ecu: true, interlock: S('S20', 'Separator and header OFF + neutral (start interlock)') }),
    engineEcu({ throttle: 'Engine speed switch / throttle' }),
    { type: 'ecu', title: 'Machine controller: harvesting functions', ecu: { id: 'A2', label: 'Machine controller' }, paths: [
      sup('from F11 (path {p:F11})', ['BAT+']), sup('from F12 (path {p:F12})', ['KEY']), sup('Earth', ['GND'], true),
      SWIN('S21', 'Separator engage switch'), SWIN('S22', 'Header engage switch'), SWIN('S23', 'Unload auger switch'), SWIN('S24', 'Seat switch (operator present)'),
      IND('B20', 'Drum / rotor speed'), IND('B21', 'Cleaning fan speed'), IND('B22', 'Clean grain elevator speed'), IND('B23', 'Returns elevator speed'),
      POS('B24', 'Header height sensor'), e('sig2', 'B25', 'Grain loss sensors (sieve and walkers), one drawn', ['SIG', '0V']), SWIN('B26', 'Grain tank full sensor (paddle / proximity)'),
      OUT('y', 'Y20', 'Separator engage (belt tensioner) actuator'), OUT('y', 'Y21', 'Header engage solenoid'), OUT('y', 'Y22', 'Unload auger engage solenoid'),
      OUT('y', 'Y23', 'Header RAISE / LOWER solenoids (one drawn)', true), OUT('y', 'Y24', 'Reel speed proportional solenoid', true), OUT('buzzer', 'H20', 'Shaft speed / tank full alarm'),
    ] },
    { title: 'Controller supplies, concave and sieve motors', paths: [
      p('30', [F('F11', 'Machine controller battery'), TO('to A2 battery supply')], { gnd: false }),
      p('15', [F('F12', 'Machine controller key-on'), TO('to A2 key-on')], { gnd: false }),
      p('15', [F('F13', 'Concave adjust'), S('S25', 'Concave OPEN / CLOSE switch (reverses polarity)'), M('M20', 'Concave adjust motor')]),
      p('15', [F('F14', 'Sieve adjust'), S('S26', 'Sieve OPEN / CLOSE switch (reverses polarity)'), M('M21', 'Sieve adjust motor')]),
      p('15', [F('F15', 'Unload auger swing'), S('S27', 'Auger swing OUT / IN switch'), M('M22', 'Auger swing motor or solenoid')]),
    ] },
    lights({ n: 40, head: true, turn: true, wiper: true, ac: true, beacon: true, workLabel: 'Header, unloader and grain tank lights' }),
    can([{ id: 'A1', label: 'Engine ECU' }, { id: 'A2', label: 'Machine controller' }, { id: 'A3', label: 'Cab display / monitor' }]),
  ] });

// Generator set: DC control with an AC sensing frame.
function genAC() {
  const w = 860, h = 430;
  return { type: 'custom', title: 'AC side: alternator, voltage regulator, sensing, current transformers and breaker', w, h, draw() {
    let s = ''; const ph = ['L1', 'L2', 'L3'], col = ['#8b4513', '#111', '#868e96'];
    s += `<circle cx="90" cy="160" r="52" fill="#fff" stroke="#111" stroke-width="2"/><text x="90" y="156" font-size="18" text-anchor="middle" font-weight="bold">G3</text><text x="90" y="176" font-size="11" text-anchor="middle">3 ~ alternator</text>`;
    ph.forEach((t, i) => {
      const y = 100 + i * 40;
      s += `<line x1="142" y1="${y}" x2="720" y2="${y}" stroke="${col[i]}" stroke-width="3"/><text x="730" y="${y + 4}" font-size="12" font-weight="bold">${t}</text>`;
      s += `<circle cx="${330}" cy="${y}" r="11" fill="none" stroke="#111" stroke-width="1.5"/><text x="${348}" y="${y - 8}" font-size="9">CT${i + 1}</text>`;
      s += `<line x1="${250 + i * 16}" y1="${y}" x2="${250 + i * 16}" y2="330" stroke="${col[i]}" stroke-width="1.5"/><circle cx="${250 + i * 16}" cy="${y}" r="3" fill="#111"/>`;
      s += `<path d="M${560} ${y - 10}l18 10" stroke="#111" stroke-width="2"/><circle cx="555" cy="${y}" r="3"/><circle cx="582" cy="${y}" r="3"/>`;
    });
    s += `<line x1="142" y1="220" x2="720" y2="220" stroke="#1864ab" stroke-width="3"/><text x="730" y="224" font-size="12" font-weight="bold">N</text><line x1="298" y1="220" x2="298" y2="330" stroke="#1864ab" stroke-width="1.5"/><circle cx="298" cy="220" r="3" fill="#111"/>`;
    s += `<rect x="530" y="76" width="80" height="160" fill="none" stroke="#495057" stroke-dasharray="6 4"/><text x="570" y="256" font-size="11" text-anchor="middle">Q1 breaker</text>`;
    s += `<rect x="230" y="330" width="320" height="56" rx="5" fill="#e7f5ff" stroke="#1864ab" stroke-width="1.6"/><text x="390" y="352" font-size="12" font-weight="bold" text-anchor="middle">A1 genset controller: AC sensing</text><text x="390" y="370" font-size="10" text-anchor="middle">voltage L1 L2 L3 N, current CT1 to CT3 (S1/S2), frequency</text>`;
    s += `<line x1="330" y1="138" x2="330" y2="300" stroke="#111" stroke-dasharray="3 3"/><line x1="330" y1="300" x2="420" y2="330" stroke="#111" stroke-dasharray="3 3"/>`;
    s += `<rect x="40" y="270" width="110" height="56" rx="5" fill="#fff4e6" stroke="#111" stroke-width="1.4"/><text x="95" y="292" font-size="12" font-weight="bold" text-anchor="middle">A2 AVR</text><text x="95" y="308" font-size="9.5" text-anchor="middle">sensing in, field out</text><line x1="90" y1="212" x2="90" y2="270" stroke="#111" stroke-width="1.5"/><text x="96" y="246" font-size="9.5">exciter field F+ F-</text>`;
    s += `<rect x="620" y="300" width="200" height="86" rx="5" fill="#fff" stroke="#111" stroke-width="1.4"/><text x="720" y="320" font-size="11" font-weight="bold" text-anchor="middle">Q1 control (DC side)</text><text x="720" y="338" font-size="9.5" text-anchor="middle">close / open (trip) coils from A1</text><text x="720" y="352" font-size="9.5" text-anchor="middle">auxiliary contact back to A1</text><text x="720" y="370" font-size="9.5" text-anchor="middle">paths in the DC frame</text>`;
    s += `<text x="20" y="420" font-size="10.5" fill="#333">CTs: never open-circuit a loaded CT secondary; short S1-S2 first. Phase rotation and voltage set at commissioning.</text>`;
    return s;
  } };
}
add({ id: 'generator-set', code: 'GEN', family: 'generator', title: 'Diesel generator set', volts: '24 V', rail15: 'after the emergency stop', rail15long: 'only while the emergency stop is released (it feeds the controller outputs)',
  subtitle: 'Genset controller with emergency stop, fuel and crank outputs, engine senders, AC sensing, breaker control, battery charger.',
  frames: [
    { title: 'DC supply, emergency stop and controller outputs', paths: [
      p('30', [{ t: 'battery', id: 'G1', label: 'Batteries, 2 x 12 V in series' }, S('S0', 'Battery isolator')]),
      p('30', [{ t: 'starter', id: 'M1', label: 'Starter motor, terminal 50 from path {p:K1c}' }]),
      p('30', [F('F1', 'Controller supply'), TO('to A1 DC supply (+)')], { gnd: false }),
      p('30', [F('F2', 'Emergency stop circuit'), S('S1', 'Emergency stop button (opens when pressed)', { nc: true }), TO('feeds rail 15 = A1 fuel and crank outputs')], { gnd: false }),
      p('15', [{ t: 'to', label: '' }, KK('K1', 'Crank relay')], { from: 'A1 crank output' }),
      p('30', [F('F3', 'Starter solenoid feed'), { ...KC('K1', 'Crank relay contact'), key: 'K1c' }, TO('to M1 terminal 50 (path {p:M1})')], { gnd: false }),
      p('15', [{ t: 'to', label: '' }, KK('K2', 'Fuel relay')], { from: 'A1 fuel output' }),
      p('30', [F('F4', 'Fuel solenoid'), KC('K2', 'Fuel relay contact'), Y('Y1', 'Fuel solenoid (or engine ECU run input)')]),
      p('30', [F('F5', 'Charge fusible link'), { t: 'alt', id: 'G2', label: 'Charge alternator, D+ to A1 charge input' }]),
      p('15', [{ t: 'to', label: '' }, KK('K3', 'Breaker close relay')], { from: 'A1 close output' }),
      p('15', [{ t: 'to', label: '' }, KK('K4', 'Breaker open (trip) relay')], { from: 'A1 open output' }),
    ] },
    { type: 'ecu', title: 'Genset controller: engine inputs', ecu: { id: 'A1', label: 'Genset controller' }, paths: [
      sup('from F1 (path {p:F1})', ['DC+']), sup('Earth (battery negative)', ['DC-'], true),
      { ...e('sig2', 'B1', 'Oil pressure sender (resistive, to earth)', ['SIG', 'EARTH']), item: { t: 'sig2', id: 'B1', label: 'Oil pressure sender (resistive, to earth)', glyph: 'p' } }, { ...e('sig2', 'B2', 'Coolant temperature sender (resistive)', ['SIG', 'EARTH']), item: { t: 'sig2', id: 'B2', label: 'Coolant temperature sender (resistive)', glyph: 't°' } }, { ...e('sig2', 'B3', 'Fuel level sender', ['SIG', 'EARTH']), item: { t: 'sig2', id: 'B3', label: 'Fuel level sender', glyph: 'L' } },
      IND('B4', 'Magnetic pick-up (engine speed, flywheel teeth)'),
      SWIN('S2', 'Low oil pressure switch', { sense: 'p' }), SWIN('S3', 'High coolant temperature switch', { sense: 't°' }), SWIN('S4', 'Low coolant level switch', { sense: 'L' }),
      SWIN('S5', 'Remote start contact (from the changeover)'), SWIN('S6', 'Breaker closed auxiliary contact'),
      { ...e('sig2', 'X2', 'CAN to an electronic engine ECU (instead of senders)', ['CAN H', 'CAN L']), item: { t: 'sig2', id: 'X2', label: 'CAN to an electronic engine ECU (instead of senders)', glyph: 'CAN' } },
    ] },
    { title: 'Battery charger and canopy', paths: [
      p('30', [F('F6', 'Battery charger output'), { t: 'res', id: 'U1', label: 'Battery charger (mains powered)' }]),
      p('15', [F('F7', 'Canopy light'), S('S7', 'Door switch'), L('E1', 'Canopy light')]),
      p('15', [F('F8', 'Alarm'), { t: 'to', label: '' }, HN('H1', 'Alarm sounder')], { from: 'A1 alarm output' }),
    ] },
    genAC(),
  ],
  note: 'Typical genset with a stand-alone controller. With an electronic engine, the senders and the fuel output are replaced by CAN and an ECU run input. Terminal numbers on controllers and AVRs differ by make: take them from the controller\'s own diagram.' });

add({ id: 'marine-inboard', code: 'MIB', family: 'marine', title: 'Marine inboard diesel', volts: '12 V',
  subtitle: 'Key panel, glow plugs, start with neutral safety switch, alarm panel with switches, gauges with senders, tachometer from the alternator.',
  frames: [
    power({ volts: '12 V', preheat: 'glow', interlock: S('S20', 'Gear lever neutral safety switch') }),
    { title: 'Instrument and alarm panel', paths: [
      p('15', [F('F8', 'Instruments'), GA('P1', 'Coolant temperature gauge'), SD('B1', 'Coolant temperature sender')]),
      p('15', [GA('P2', 'Oil pressure gauge'), SD('B2', 'Oil pressure sender')], { from: 'from F8 (path {p:F8})' }),
      p('15', [GA('P3', 'Tachometer'), TO('signal from G2 W terminal')], { from: 'from F8 (path {p:F8})', gnd: false }),
      p('15', [F('F9', 'Alarm'), BZ('H2', 'Alarm buzzer'), PS('S3', 'Low oil pressure switch', { nc: true })]),
      p('15', [BZ('H2', 'Alarm buzzer (same)'), TS('S4', 'High coolant temperature switch')], { from: 'from F9 (path {p:F9})' }),
      p('15', [L('H3', 'Exhaust / raw-water alarm lamp'), TS('S5', 'Exhaust temperature switch (raw-water flow lost)')], { from: 'from F9 (path {p:F9})' }),
      p('15', [F('F10', 'Stop solenoid'), Y('Y1', 'Engine stop solenoid (energise to stop)'), S('S6', 'STOP button')]),
    ] },
    { title: 'Boat services (from the DC panel)', paths: [
      p('30', [F('F11', 'Bilge pump, always live'), LS('S7', 'Bilge float switch'), M('M2', 'Bilge pump')]),
      p('30', [F('F12', 'Navigation lights'), S('S8', 'Nav light switch'), L('E1', 'Navigation lights')]),
      p('30', [F('F13', 'Fresh-water pump'), PS('S9', 'Water pump pressure switch'), M('M3', 'Fresh-water pump')]),
    ] },
  ],
  note: 'Typical inboard with an analogue panel. Engines with a stop solenoid may be energise-to-run or energise-to-stop; check which before testing. Fuse ratings, wire colours and pins differ by make: take them from the engine\'s own diagram. The boat\'s full AC and DC system is drawing MAR-04.' });

// Trim motor: two changeover relays form an H-bridge. At rest both motor leads sit on earth.
function trimMotor() {
  const w = 600, h = 330;
  const fr = { type: 'custom', title: 'Trim / tilt motor: relay contacts (both rest on earth)', w, h, extra: [{ id: 'F6', label: 'Trim motor fuse (high current)' }, { id: 'M3', label: 'Trim / tilt motor (reversing)' }], draw() {
    const R = 40, E = 290, ln = (x1, y1, x2, y2, c = '#111', sw = 1.6) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${sw}"/>`;
    const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#111"/>`;
    const t = (x, y, s, a = '') => `<text x="${x}" y="${y}" font-size="11" ${a}>${s}</text>`;
    let g = ln(20, R, w - 20, R, '#c92a2a', 2.2) + t(24, R - 6, '30', 'fill="#c92a2a"') + ln(20, E, w - 20, E, '#111', 2.2) + t(24, E - 6, '31');
    g += ln(300, R, 300, 62) + `<rect x="295" y="62" width="10" height="28" fill="#fff" stroke="#111" stroke-width="1.3"/>` + ln(300, 62, 300, 90, '#111', 1) + t(312, 76, '<tspan font-weight="bold">F6</tspan> Trim motor fuse') + ln(300, 90, 300, 110);
    g += ln(120, 110, 480, 110);
    const relay = (x, dir, id, name, coil) => {
      const cx = x + dir * 40; // common terminal
      return ln(x, 110, x, 135) + dot(x, 135) + t(x + 6 * -dir - (dir < 0 ? 0 : 16), 132, '87') +
        dot(x, 215) + ln(x, 215, x, E) + t(x + 6 * -dir - (dir < 0 ? 0 : 22), 222, '87a') +
        dot(cx, 175) + ln(cx, 175, x + dir * 3, 212) + t(cx + dir * 6 - (dir < 0 ? 18 : 0), 192, '30') +
        t(dir > 0 ? x - 135 : x + 12, 250, `<tspan font-weight="bold">${id}</tspan> ${name}`) + t(dir > 0 ? x - 135 : x + 12, 264, coil, 'fill="#1864ab" font-size="10"');
    };
    g += relay(170, 1, 'K2', 'UP relay contact', `coil: path ${((fr.refs || {}).K2 || ['?']).join(', ')}`) + relay(440, -1, 'K3', 'DOWN relay contact', `coil: path ${((fr.refs || {}).K3 || ['?']).join(', ')}`);
    g += ln(200, 175, 278, 175) + ln(322, 175, 400, 175) + `<circle cx="300" cy="175" r="22" fill="#fff" stroke="#111" stroke-width="1.6"/><text x="300" y="181" font-size="16" text-anchor="middle" font-weight="bold">M</text>`;
    g += t(268, 150, 'A') + t(326, 150, 'B') + t(240, 222, '<tspan font-weight="bold">M3</tspan> Trim / tilt motor');
    g += `<text x="24" y="${E + 26}" font-size="10.5" fill="#333">At rest both leads are on earth (87a). UP: K2 moves lead A to 30, current A to B. DOWN: K3 moves lead B to 30, current B to A.</text>`;
    return g;
  } };
  return fr;
}

add({ id: 'outboard', code: 'MOB', family: 'marine', title: 'Four-stroke outboard (EFI)', volts: '12 V',
  subtitle: 'Key switch and lanyard stop, neutral start, engine control unit with sensors, injectors and coils, trim and tilt relays, charging.',
  frames: [
    { title: 'Battery, starting, stop lanyard and charging', paths: [
      p('30', [{ t: 'battery', id: 'G1', label: 'Battery 12 V' }, S('S0', 'Battery switch')]),
      p('30', [{ t: 'starter', id: 'M1', label: 'Starter motor, terminal 50 from path {p:K1c}' }]),
      p('30', [F('F1', 'Main fuse'), S('S1', 'Key switch ON', { term: '15' }), TO('feeds rail 15')], { gnd: false }),
      p('30', [F('F2', 'Start'), S('S1', 'Key switch START', { term: '50' }), S('S2', 'Neutral start switch (in the control box)'), KK('K1', 'Starter relay')]),
      p('30', [F('F3', 'Starter feed'), { ...KC('K1', 'Starter relay contact'), key: 'K1c' }, TO('to M1 terminal 50 (path {p:M1})')], { gnd: false }),
      p('15', [S('S3', 'Lanyard stop switch (closes when the clip is pulled)'), TO('earths A1 stop input: engine stops')], { from: 'A1 stop input', gnd: true }),
      p('30', [F('F4', 'Charge'), { t: 'diode', id: 'U1', label: 'Rectifier / regulator: charge current flows up to the battery', up: true }, { t: 'alt', id: 'G2', label: 'Flywheel stator charging coils (AC)', pm: true }]),
    ] },
    { type: 'ecu', title: 'Engine control unit', ecu: { id: 'A1', label: 'Engine control unit (ECU)' }, paths: [
      sup('from rail 15 (main relay)', ['KEY', 'BAT+']), sup('Earth', ['GND'], true),
      e('hall', 'B1', 'Crankshaft position (flywheel)', ['5V', 'SIG', '0V']), HALL('B2', 'Camshaft position'),
      P3('B3', 'Manifold absolute pressure'), NTC('B4', 'Intake air temperature'), NTC('B5', 'Cylinder / coolant temperature'),
      POS('B6', 'Throttle position'), SWIN('S4', 'Oil pressure switch', { sense: 'p' }), SWIN('S5', 'Water in fuel switch'),
      OUT('inj', 'Y1', 'Injectors (one drawn)', true), OUT('coil', 'T1', 'Ignition coils (one drawn)', true), OUT('motor', 'M2', 'Electric fuel pump (vapour separator)'), OUT('y', 'Y2', 'Idle air control valve', true),
    ] },
    { title: 'Power trim and tilt', paths: [
      p('15', [F('F5', 'Trim control'), S('S6', 'Trim switch UP'), KK('K2', 'Trim UP relay (contacts: motor frame)')]),
      p('15', [S('S6', 'Trim switch DOWN', { term: 'down' }), KK('K3', 'Trim DOWN relay (contacts: motor frame)')], { from: 'from F5 (path {p:F5})' }),
      p('15', [GA('P1', 'Trim gauge'), SD('B7', 'Trim sender')], { from: 'from F5 (path {p:F5})' }),
    ] },
    trimMotor(),
  ],
  note: 'Typical EFI outboard. Each trim relay rests with its motor lead on earth; the energised relay puts 12 V on its lead, so the motor turns one way or the other. Pin numbers and wire colours differ by make: take them from the engine\'s own diagram.' });

// ---------------------------------------------------------------- cross references
function resolve(m) {
  let num = 1; const where = {}; const coils = {}; const contacts = {};
  for (const fr of m.frames) {
    if (fr.type === 'can' || fr.type === 'custom') continue;
    fr.paths.forEach((pt, i) => {
      const n = num + i; const its = pt.items || [pt.item];
      its.forEach((it) => {
        if (!it) return;
        if (it.id && !where[it.id]) where[it.id] = n;
        if (it.key) where[it.key] = n;
        if (it.id && it.t === 'coil' && /^K/.test(it.id)) (coils[it.id] = coils[it.id] || []).push(n);
        if (it.id && it.t === 'contact') (contacts[it.id] = contacts[it.id] || []).push(n);
      });
    });
    num += fr.paths.length;
  }
  for (const fr of m.frames) if (fr.type === 'custom') fr.refs = coils;
  const sub = (s) => String(s).replace(/\{p:([A-Za-z0-9]+)\}/g, (_, k) => where[k] || '?');
  for (const fr of m.frames) {
    for (const pt of fr.paths || []) {
      if (pt.from) pt.from = sub(pt.from);
      for (const it of pt.items || [pt.item]) {
        if (!it) continue;
        if (it.label) it.label = sub(it.label);
        if (it.t === 'coil' && contacts[it.id]) it.xref = `contacts → ${contacts[it.id].join(', ')}`;
        if (it.t === 'contact' && coils[it.id]) it.xref = `coil ← ${coils[it.id].join(', ')}`;
      }
    }
    for (const pt of fr.paths || []) pt.items = (pt.items || []).filter((x) => x); // drop null interlocks
  }
  const unresolved = JSON.stringify(m.frames.map((f) => (f.paths || []).map((x) => [x.from, (x.items || [x.item]).map((i) => i && i.label)]))).match(/\{p:|\?\)/g);
  return unresolved ? unresolved.length : 0;
}

module.exports = { MACHINES, resolve };
