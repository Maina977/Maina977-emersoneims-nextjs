// ═══════════════════════════════════════════════════════════════════════════════
// SHAOAN solar pump inverter (SA500 series) — alarm and fault codes, keypad, settings and limits
// (2026-12-18, owner: "under inverters we need to add SHAOAN solar pump inverter, complete with images,
// illustrations and animation including trouble shooting, fault codes complete with a simulator screen showing
// how to erase the various codes ... including replacing IGBT").
//
// Source: "MPPT solar pump inverter user manual", 52 pages, from the maker's own download page
// (shaoanenergy.com/download, "SHAOAN solar pump inverter user manual"; copy and text extract in
// EmersonEIMS-proposals/shaoan-2026-12-18/). Page numbers below are the manual's.
//   p6-7   keypad keys, indicator LEDs, fault reset ("STOP/RESET" or DI3 with P4-02 = 9)
//   p3-4   model table and MPPT voltage ranges; p10-12 terminals and wiring; p13 array sizing; p14 commissioning
//   p26-27 P9 group (auto reset P9-09/P9-11, fault record list P9-14..P9-16)
//   p36-41 PE group (solar pump control: sleep/wake, low frequency, dry run, over current, minimum power, tank)
//   p43-47 troubleshooting table (A.SLP..A.Prb, Err.98/99, Err01..Err42)
// Where the manual contradicts itself it is said in the entry (Err08 name; Err29 printed as a second "Err26";
// P9-09 default). "What to do" is our plain wording of the manual's countermeasure; nothing is added that the
// manual does not say except where marked as workshop practice.
// ═══════════════════════════════════════════════════════════════════════════════

export type ShaoanZone = 'pv' | 'acin' | 'bus' | 'igbt' | 'motor' | 'water' | 'cooling' | 'control';
/** auto = recovers by itself after its recovery time; reset = fix the cause then STOP/RESET (or DI3 / auto reset);
 *  workshop = a part or board must be replaced; dealer = run-time lock, only the distributor/maker can clear it. */
export type ShaoanClears = 'auto' | 'reset' | 'workshop' | 'dealer';

export interface ShaoanCode {
  /** exactly as the 5-digit display shows it */
  code: string;
  /** index used in the fault record (P9-14..P9-16) and Modbus U0-45 */
  index: number;
  kind: 'alarm' | 'fault';
  name: string;
  causes: string[];
  action: string;
  zone: ShaoanZone;
  clears: ShaoanClears;
  /** how it goes away, in one line */
  clearHow: string;
  owner: boolean;
  note?: string;
}

export const SHAOAN_ZONE_LABEL: Record<ShaoanZone, string> = {
  pv: 'Solar array and DC input',
  acin: 'AC supply input',
  bus: 'DC bus, rectifier and pre-charge',
  igbt: 'Output bridge (IGBT module)',
  motor: 'Pump, motor and cable',
  water: 'Well, tank and water sensors',
  cooling: 'Fan, air duct and heat sink',
  control: 'Control board, settings and communication',
};

export const SHAOAN_CLEARS_LABEL: Record<ShaoanClears, string> = {
  auto: 'Restarts by itself',
  reset: 'Fix, then STOP/RESET',
  workshop: 'Workshop repair',
  dealer: 'Distributor unlock',
};

const RESET = 'Fix the cause, then press STOP/RESET (or close DI3 to COM; P4-02 = 9). Automatic reset if P9-09 is above 0.';

export const SHAOAN_ALARMS: ShaoanCode[] = [
  { code: 'A.SLP', index: 81, kind: 'alarm', name: 'Sleep mode', zone: 'pv', clears: 'auto', owner: true,
    causes: ['DC voltage from the array below the sleep threshold PE-16 (default 250 V on 380 V models, 150 V on 220 V models)', 'Early morning, evening, heavy cloud or shading', 'Array too small or too few panels in series'],
    action: 'Normal at dawn and dusk. If it sleeps in good sun: the array should be at least 1.3 times the pump rating and its Vmp about 1.41 times the pump voltage; raise the MPPT gains PE-04/PE-05; check PE-16 is set right.',
    clearHow: 'Wakes by itself when the DC voltage is above PE-17 (default 350 V / 250 V) for PE-18 (default 60 s).' },
  { code: 'A.LFr', index: 82, kind: 'alarm', name: 'Low frequency protection', zone: 'pv', clears: 'auto', owner: true,
    causes: ['Output frequency stayed below PE-19 (default 10 Hz) for PE-20 (default 20 s): too little solar power to lift water', 'Pump head higher than the power available can reach'],
    action: 'Protects the pump from running too slowly to deliver water. Lower PE-19 only if the pump maker allows slower running.',
    clearHow: 'Restarts by itself after PE-21 (default 60 s).' },
  { code: 'A.LLd', index: 83, kind: 'alarm', name: 'Dry run / under-load protection', zone: 'water', clears: 'auto', owner: true,
    causes: ['Output current below PE-22 for PE-23 (default 10 s) while above PE-48: the pump is running without water', 'Water level in the well below the pump inlet', 'Blocked intake, broken shaft coupling or worn impeller', 'Dry-run probe on DI5 open (P4-04 = 52)'],
    action: 'Check the well level and the pump. Give the well time to recover; set PE-24 long enough for the well to refill. PE-22 = 0 turns the check off.',
    clearHow: 'Restarts by itself after PE-24 (default 60 s) and checks again.' },
  { code: 'A.OLd', index: 84, kind: 'alarm', name: 'Over current / overload protection', zone: 'motor', clears: 'auto', owner: true,
    causes: ['Output current above PE-25 for PE-26 (default 10 s)', 'Sand in the pump, tight or seized bearings, low motor voltage', 'PE-25 set lower than the motor rated current'],
    action: 'Check the pump and cable. Set PE-25 to the motor nameplate current (0 turns the check off).',
    clearHow: 'Restarts by itself after PE-27 (default 60 s).' },
  { code: 'A.LPr', index: 85, kind: 'alarm', name: 'Minimum power protection', zone: 'pv', clears: 'auto', owner: true,
    causes: ['Power from the array below PE-28 for PE-29 (default 10 s)'],
    action: 'Not enough solar power to pump usefully. Set PE-28 lower if the pump can still deliver water at that power.',
    clearHow: 'Restarts by itself when the power is above PE-28 for PE-30 (default 60 s).' },
  { code: 'A.FuL', index: 86, kind: 'alarm', name: 'Water tank full', zone: 'water', clears: 'auto', owner: true,
    causes: ['Float switch on DI4 closed (P4-03 = 51) or analogue level above PE-32', 'Float stuck or wiring shorted'],
    action: 'Normal when the tank is full. If the tank is not full, check the float and its cable.',
    clearHow: 'Restarts by itself PE-34 (default 60 s) after the level drops.' },
  { code: 'A.Prb', index: 87, kind: 'alarm', name: 'Analogue level sensor failure', zone: 'water', clears: 'reset', owner: true,
    causes: ['Analogue tank sensor (PE-31 = AI1/AI2) reading above the probe-damage threshold PE-35', 'Broken sensor or cable, wrong 24 V / AI1 loop (COM and GND must be linked)'],
    action: 'Check or replace the sensor and the loop wiring; set PE-35 correctly. The inverter stops while the sensor reads as broken.',
    clearHow: 'Clears once the sensor reading is valid again.' },
  { code: 'Err.98', index: 98, kind: 'fault', name: 'Distributor running time reached', zone: 'control', clears: 'dealer', owner: false,
    causes: ['A running-time limit set by the distributor has been reached'],
    action: 'Contact the distributor who supplied the unit. A reset does not clear it.',
    clearHow: 'Only the distributor can unlock it.' },
  { code: 'Err.99', index: 99, kind: 'fault', name: 'Factory running time reached', zone: 'control', clears: 'dealer', owner: false,
    causes: ['A running-time limit set at the factory has been reached'],
    action: 'Contact the manufacturer through your supplier. A reset does not clear it.',
    clearHow: 'Only the manufacturer can unlock it.' },
];

export const SHAOAN_FAULTS: ShaoanCode[] = [
  { code: 'Err01', index: 1, kind: 'fault', name: 'Inverter unit protection', zone: 'igbt', clears: 'reset', owner: false,
    causes: ['Short circuit on the output (cable or pump)', 'Cable from inverter to pump too long', 'IGBT module overheating', 'Loose wiring inside or outside', 'Control board fault', 'Damaged inverter module (IGBT)'],
    action: 'Disconnect the pump and test the cable and motor; fit an output reactor or filter on a long cable; clear the air duct; re-seat all connectors. If it returns with the pump disconnected, the module is suspect: see "Replacing the IGBT module".',
    clearHow: RESET },
  { code: 'Err02', index: 2, kind: 'fault', name: 'Over current in acceleration', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Motor to earth short', 'Motor auto-tuning not done', 'Acceleration time too short', 'Torque boost wrong', 'Supply voltage low', 'Load added suddenly while accelerating', 'Inverter too small for the pump'],
    action: 'Test motor insulation (pump disconnected from the inverter); run motor auto-tuning; increase the acceleration time; adjust torque boost or V/F; use a bigger inverter if undersized.',
    clearHow: RESET },
  { code: 'Err03', index: 3, kind: 'fault', name: 'Over current in deceleration', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Output short or output to earth', 'Auto-tuning not done in vector control', 'Deceleration time too short', 'Supply voltage low', 'Load added suddenly while decelerating', 'No braking unit or resistor'],
    action: 'Test the cable and motor; run auto-tuning; increase the deceleration time; fit a braking resistor if the load drives the motor.',
    clearHow: RESET },
  { code: 'Err04', index: 4, kind: 'fault', name: 'Over current at constant speed', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Output short or phase to earth', 'Auto-tuning not done in vector control', 'Supply voltage low', 'Sudden load while running (sand, jammed impeller)', 'Inverter too small for the pump'],
    action: 'Test the cable and motor; run auto-tuning; check the pump for sand or a jam; use a bigger inverter if undersized.',
    clearHow: RESET },
  { code: 'Err05', index: 5, kind: 'fault', name: 'Over voltage in acceleration', zone: 'bus', clears: 'reset', owner: true,
    causes: ['Input voltage too high (array open-circuit voltage above the model maximum)', 'Motor driven by an outside force while accelerating', 'Acceleration time too short', 'No braking unit or resistor'],
    action: 'Bring the input voltage into range (fewer panels in series); increase the acceleration time; fit a braking resistor if needed.',
    clearHow: RESET },
  { code: 'Err06', index: 6, kind: 'fault', name: 'Over voltage in deceleration', zone: 'bus', clears: 'reset', owner: true,
    causes: ['Input voltage too high', 'Motor driven by an outside force while decelerating (water column running back)', 'Deceleration time too short', 'No braking unit or resistor'],
    action: 'Bring the input voltage into range; check the non-return valve; increase the deceleration time; fit a braking resistor if needed.',
    clearHow: RESET },
  { code: 'Err07', index: 7, kind: 'fault', name: 'Over voltage at constant speed', zone: 'bus', clears: 'reset', owner: true,
    causes: ['Input voltage too high', 'Motor driven by an outside force while running'],
    action: 'Bring the input voltage into range; remove the outside force or fit a braking resistor.',
    clearHow: RESET },
  { code: 'Err08', index: 8, kind: 'fault', name: 'Control power supply fault / pre-charge resistor overload', zone: 'bus', clears: 'reset', owner: true,
    causes: ['Input voltage outside the limits'],
    action: 'Bring the input voltage into range. If it repeats with a correct input voltage, the pre-charge circuit or power board needs the workshop.',
    clearHow: RESET,
    note: 'The troubleshooting table names Err08 "fault of control section power supply"; the fault record list (P9-14) names code 8 "buffer resistance overload" (the DC bus pre-charge resistor). Both point at the input voltage.' },
  { code: 'Err09', index: 9, kind: 'fault', name: 'Under voltage', zone: 'bus', clears: 'reset', owner: true,
    causes: ['Momentary loss of supply', 'Input voltage outside the limits (DC bus below 250 V on 380 V models, 100 V on 220 V models)', 'DC bus voltage abnormal', 'Rectifier bridge or pre-charge resistor faulty'],
    action: 'Reset; bring the input voltage into range (check the array, isolator and DC cable joints); if it persists with a good supply, workshop.',
    clearHow: RESET },
  { code: 'Err10', index: 10, kind: 'fault', name: 'Inverter overload', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Load too big or the pump is blocked', 'Inverter too small for the pump'],
    action: 'Reduce the load; check the pump and motor; use a bigger inverter.',
    clearHow: RESET },
  { code: 'Err11', index: 11, kind: 'fault', name: 'Motor overload', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Motor protection gain P9-01 or motor rated current (P1 group) set wrong', 'Load too big or the pump is blocked', 'Inverter too small'],
    action: 'Set the P1 motor data from the nameplate and P9-01 correctly; check the pump; use a bigger inverter.',
    clearHow: RESET },
  { code: 'Err12', index: 12, kind: 'fault', name: 'Input phase loss', zone: 'acin', clears: 'reset', owner: true,
    causes: ['Three-phase AC input not normal (a phase missing)', 'Drive board fault', 'Lightning (surge) board fault', 'Main control board fault'],
    action: 'Check the AC supply phases, breaker and cable. On solar DC (R and T only) input phase loss protection P9-12 should be off, which is the solar default.',
    clearHow: RESET },
  { code: 'Err13', index: 13, kind: 'fault', name: 'Output phase loss', zone: 'igbt', clears: 'reset', owner: false,
    causes: ['Cable from inverter to pump damaged', 'Output unbalanced while the motor runs', 'Drive board fault', 'IGBT module fault'],
    action: 'Check the drop cable, joints and the three motor windings (equal resistance). If the cable and motor are good, the drive board or IGBT module is suspect.',
    clearHow: RESET },
  { code: 'Err14', index: 14, kind: 'fault', name: 'IGBT module over temperature', zone: 'cooling', clears: 'reset', owner: false,
    causes: ['Ambient temperature too high (above 50 °C or in direct sun)', 'Air duct blocked', 'Fan damaged', 'Module thermistor damaged', 'Inverter module damaged'],
    action: 'Shade and ventilate the unit; clean the duct and heat sink; replace the fan; replace the thermistor; replace the module if damaged.',
    clearHow: RESET },
  { code: 'Err15', index: 15, kind: 'fault', name: 'External device fault', zone: 'control', clears: 'reset', owner: true,
    causes: ['An external-fault signal on a DI terminal (function 11)', 'An external-fault signal through the virtual I/O function'],
    action: 'Find what drove the external-fault input (a pressure switch, a relay) and clear it; then reset.',
    clearHow: RESET },
  { code: 'Err16', index: 16, kind: 'fault', name: 'Communication failure', zone: 'control', clears: 'reset', owner: true,
    causes: ['Host (remote monitor, PLC) not working', 'RS485 cable fault (485+ / 485-)', 'Communication settings in group PD wrong'],
    action: 'Check the host, the RS485 cable and the PD group settings.',
    clearHow: RESET },
  { code: 'Err17', index: 17, kind: 'fault', name: 'Contactor failure', zone: 'bus', clears: 'workshop', owner: false,
    causes: ['Drive board or power supply fault', 'Contactor (pre-charge bypass) fault'],
    action: 'Workshop: replace the drive or power board, or the contactor.',
    clearHow: 'Clears after the repair, then STOP/RESET.' },
  { code: 'Err18', index: 18, kind: 'fault', name: 'Current detection failure', zone: 'control', clears: 'workshop', owner: false,
    causes: ['Hall current sensor fault', 'Drive board fault'],
    action: 'Workshop: replace the Hall sensor or the drive board.',
    clearHow: 'Clears after the repair, then STOP/RESET.' },
  { code: 'Err19', index: 19, kind: 'fault', name: 'Motor tuning fault', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Motor parameters not set from the nameplate', 'Parameter identification timed out'],
    action: 'Enter the motor nameplate data (P1-00 to P1-05) and tune again.',
    clearHow: RESET },
  { code: 'Err20', index: 20, kind: 'fault', name: 'Encoder fault', zone: 'motor', clears: 'reset', owner: false,
    causes: ['Encoder type does not match', 'Encoder wiring fault', 'Encoder damaged', 'PG card fault'],
    action: 'Only with an encoder fitted (closed-loop vector). Check the encoder settings and wiring; replace the encoder or PG card.',
    clearHow: RESET },
  { code: 'Err21', index: 21, kind: 'fault', name: 'EEPROM read / write failure', zone: 'control', clears: 'workshop', owner: false,
    causes: ['EEPROM chip faulty'],
    action: 'Workshop: replace the control board.',
    clearHow: 'Clears after the repair, then STOP/RESET.' },
  { code: 'Err22', index: 22, kind: 'fault', name: 'Inverter hardware failure', zone: 'bus', clears: 'reset', owner: false,
    causes: ['Over voltage', 'Over current'],
    action: 'Troubleshoot as for over voltage (Err05–07) and over current (Err02–04).',
    clearHow: RESET },
  { code: 'Err23', index: 23, kind: 'fault', name: 'Short to earth', zone: 'motor', clears: 'reset', owner: false,
    causes: ['Motor or cable shorted to earth'],
    action: 'Replace the cable or motor. Insulation test the motor and cable only with them disconnected from the inverter.',
    clearHow: RESET },
  { code: 'Err26', index: 26, kind: 'fault', name: 'Cumulative running time reached', zone: 'control', clears: 'reset', owner: false,
    causes: ['Total running time above the set limit'],
    action: 'Clear the record by parameter initialisation: PP-01 = 2 (clear record information).',
    clearHow: 'PP-01 = 2 clears the record, then STOP/RESET.' },
  { code: 'Err27', index: 27, kind: 'fault', name: 'User-defined fault 1', zone: 'control', clears: 'reset', owner: true,
    causes: ['User fault 1 signal on a multi-function terminal (function 44)', 'User fault 1 through the virtual I/O'],
    action: 'Find what drove the signal and clear it; reset.',
    clearHow: RESET },
  { code: 'Err28', index: 28, kind: 'fault', name: 'User-defined fault 2', zone: 'control', clears: 'reset', owner: true,
    causes: ['User fault 2 signal on a multi-function terminal (function 45)', 'User fault 2 through the virtual I/O'],
    action: 'Find what drove the signal and clear it; reset.',
    clearHow: RESET },
  { code: 'Err29', index: 29, kind: 'fault', name: 'Cumulative power-up time reached', zone: 'control', clears: 'reset', owner: false,
    causes: ['Total powered-up time above the set limit'],
    action: 'Clear the record by parameter initialisation: PP-01 = 2 (clear record information).',
    clearHow: 'PP-01 = 2 clears the record, then STOP/RESET.',
    note: 'The manual\'s troubleshooting table prints this one as a second "Err26"; its fault record list numbers it 29 (power-up time arrives).' },
  { code: 'Err30', index: 30, kind: 'fault', name: 'Load lost', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Running current below the load-loss level P9-64 (default 10 %)'],
    action: 'Check the load: a broken coupling, a dry pump, or an open motor connection.',
    clearHow: RESET },
  { code: 'Err31', index: 31, kind: 'fault', name: 'PID feedback lost', zone: 'water', clears: 'reset', owner: true,
    causes: ['PID feedback (pressure or level sensor) below PA-26'],
    action: 'Check the feedback sensor and its wiring, or set PA-26 correctly.',
    clearHow: RESET },
  { code: 'Err40', index: 40, kind: 'fault', name: 'Wave-by-wave current limit fault', zone: 'motor', clears: 'reset', owner: true,
    causes: ['Load too large', 'Inverter too small'],
    action: 'Check the load; use a bigger inverter.',
    clearHow: RESET },
  { code: 'Err41', index: 41, kind: 'fault', name: 'Motor switch-over fault', zone: 'control', clears: 'reset', owner: true,
    causes: ['Motor selection changed through a terminal while running'],
    action: 'Switch motors only with the inverter stopped.',
    clearHow: RESET },
  { code: 'Err42', index: 42, kind: 'fault', name: 'Speed deviation too large', zone: 'motor', clears: 'reset', owner: false,
    causes: ['Encoder settings wrong', 'Motor auto-tuning not done', 'Speed deviation settings P9-69 / P9-60 unsuitable'],
    action: 'Correct the encoder settings; auto-tune the motor; set P9-69 and P9-60 for the site.',
    clearHow: RESET },
];

/** In the fault record list (P9-14..P9-16) but with no troubleshooting entry in the manual. */
export const SHAOAN_RECORD_ONLY: { index: number; name: string }[] = [
  { index: 43, name: 'Motor over speed' },
  { index: 45, name: 'Motor over temperature' },
  { index: 51, name: 'Initial position error (permanent-magnet motors)' },
];

export const SHAOAN_ALL: ShaoanCode[] = [...SHAOAN_ALARMS, ...SHAOAN_FAULTS];
export const SHAOAN_TOTAL_CODES = SHAOAN_ALL.length;

export interface ShaoanKey { key: string; name: string; does: string }
export const SHAOAN_KEYS: ShaoanKey[] = [
  { key: 'PRG', name: 'Menu', does: 'Enter the menu; from a setting, go back without saving.' },
  { key: 'ENTER', name: 'Confirm', does: 'Go one menu level down; save the value shown.' },
  { key: '▲', name: 'Up', does: 'Increase the value or function code.' },
  { key: '▼', name: 'Down', does: 'Decrease the value or function code.' },
  { key: '»', name: 'Shift', does: 'On the running screen, step through output frequency, voltage, current, DC bus voltage, DC current and input power.' },
  { key: 'RUN', name: 'Run', does: 'Start the pump in keypad control (P0-02 = 0).' },
  { key: 'MF.K', name: 'Multi-function', does: 'Set by P7-01; no function by default.' },
  { key: 'STOP/RST', name: 'Stop / reset', does: 'Stop the pump when running; reset a fault when tripped.' },
];

export const SHAOAN_LEDS: [string, string][] = [
  ['RUN', 'Running forward'],
  ['DIR', 'Terminal control (P0-02 = 1): the pump starts from DI1'],
  ['LOCAL', 'Keypad control (P0-02 = 0)'],
  ['TRIP', 'Tripped on a fault'],
  ['Hz / A / V', 'Unit of the value on the display'],
];

export interface ShaoanSetting { code: string; name: string; range: string; def: string; link: string }
export const SHAOAN_SETTINGS: ShaoanSetting[] = [
  { code: 'P0-02', name: 'Command source', range: '0 keypad, 1 terminals', def: '0', link: 'Set 1 with DI1 closed to COM for automatic start every morning' },
  { code: 'P1-00…P1-05', name: 'Motor nameplate data', range: 'from the pump nameplate', def: '—', link: 'Err11, Err19, A.OLd' },
  { code: 'P4-02', name: 'DI3 function', range: '9 = fault reset', def: '9', link: 'Remote reset of Err codes' },
  { code: 'P4-03', name: 'DI4 function', range: '51 = tank full detect 1', def: '51', link: 'A.FuL' },
  { code: 'P4-04', name: 'DI5 function', range: '52 = tank full detect 2 / dry-run probe', def: '52', link: 'A.LLd (dry-run probe), A.FuL (2-point)' },
  { code: 'P9-09', name: 'Number of automatic resets', range: '0–20', def: '0 in the table; the manual\'s solar notes say automatic reset is on and 20 = unlimited', link: 'Err codes reset themselves' },
  { code: 'P9-11', name: 'Automatic reset interval', range: '0.1–100.0 s', def: '1.0 s', link: 'Err codes' },
  { code: 'P9-12 / P9-13', name: 'Input / output phase loss protection', range: '0 off, 1 on', def: 'off in solar mode', link: 'Err12, Err13' },
  { code: 'PP-01', name: 'Parameter initialisation', range: '1 factory settings (motor data kept), 2 clear records', def: '0', link: 'Err26, Err29; undo wrong settings' },
  { code: 'PE-00', name: 'Solar pump control', range: '0 off, 1 high efficiency, 2 high stability', def: '2', link: '0 = plain variable-speed drive' },
  { code: 'PE-01', name: 'Vmp mode', range: 'units: 0 CVT, 1 MPPT; tens: Voc manual / auto', def: 'MPPT', link: 'A.SLP, A.LFr' },
  { code: 'PE-02', name: 'CVT voltage', range: '0–100 %', def: '80 %', link: 'Use CVT if MPPT is unstable' },
  { code: 'PE-03', name: 'Array Voc', range: '0–1000 V', def: '650 V / 380 V', link: 'Set to U0-12 (measured Voc)' },
  { code: 'PE-04 / PE-05', name: 'DC bus stability gains (MPPT)', range: '0–999.9 %', def: '100 %', link: 'A.SLP in good sun' },
  { code: 'PE-16', name: 'Sleep voltage', range: '0–1000 V', def: '250 V / 150 V', link: 'A.SLP' },
  { code: 'PE-17', name: 'Wake-up voltage', range: '0–1000 V', def: '350 V / 250 V', link: 'A.SLP' },
  { code: 'PE-18', name: 'Wake-up wait', range: '0–30000 s', def: '60 s', link: 'A.SLP' },
  { code: 'PE-19 / PE-20 / PE-21', name: 'Low-speed stop: frequency / detect time / restart delay', range: 'Hz / s / s', def: '10 Hz / 20 s / 60 s', link: 'A.LFr' },
  { code: 'PE-22 / PE-23 / PE-24', name: 'Dry run: current / detect time / restart delay', range: 'A / s / s', def: '0 A (off) / 10 s / 60 s', link: 'A.LLd' },
  { code: 'PE-25 / PE-26 / PE-27', name: 'Over current: current / detect time / restart delay', range: 'A / s / s', def: '0 A (off) / 10 s / 60 s', link: 'A.OLd' },
  { code: 'PE-28 / PE-29 / PE-30', name: 'Minimum power: kW / detect time / restart delay', range: 'kW / s / s', def: '0 kW (off) / 10 s / 60 s', link: 'A.LPr' },
  { code: 'PE-31…PE-35', name: 'Tank level: method / analogue level / detect / exit delay / probe-damage level', range: '—', def: '1-point digital, 25 %, 10 s, 60 s, 0 %', link: 'A.FuL, A.Prb' },
  { code: 'PE-48', name: 'Dry-run start frequency', range: '0–320 Hz', def: '0 Hz', link: 'A.LLd only above this frequency' },
];

/** Model table, p3 (general type). */
export const SHAOAN_MODELS_380: { kw: number; amps: number }[] = [
  { kw: 0.75, amps: 2.3 }, { kw: 1.5, amps: 3.8 }, { kw: 2.2, amps: 5.1 }, { kw: 4, amps: 9 }, { kw: 5.5, amps: 13 },
  { kw: 7.5, amps: 17 }, { kw: 11, amps: 25 }, { kw: 15, amps: 32 }, { kw: 18, amps: 37 }, { kw: 22, amps: 45 },
  { kw: 30, amps: 60 }, { kw: 37, amps: 75 }, { kw: 45, amps: 93 }, { kw: 55, amps: 110 }, { kw: 75, amps: 150 },
  { kw: 90, amps: 180 }, { kw: 110, amps: 220 },
];

/** Voltage limits from the manual. 4T = 380 V class, 2S = 220 V class. */
export const SHAOAN_LIMITS = {
  t4: { dcMin: 250, dcMax: 800, mpptMin: 486, mpptMax: 750, vmpTypical: 540, sleep: 250, wake: 350, underVoltage: 250, vocDefault: 650 },
  s2: { dcMin: 150, dcMax: 450, mpptMin: 260, mpptMax: 375, vmpTypical: 310, sleep: 150, wake: 250, underVoltage: 100, vocDefault: 380 },
} as const;

/** DC needed for an AC pump: DC = 1.41 × AC (manual p13). */
export const dcForAc = (vac: number) => Math.round(vac * 1.41);

/** Open-circuit voltage of a string on a cold morning. */
export function stringVocCold(n: number, vocStc: number, betaPerC: number, tMinC: number): number {
  return Math.round(n * vocStc * (1 + betaPerC * (tMinC - 25)) * 10) / 10;
}

export interface ArrayCheck { vmp: number; vocCold: number; kwp: number; ratio: number; okVmp: boolean; okVoc: boolean; okPower: boolean }
/** Array check against the manual: Vmp inside the MPPT range, cold Voc below the model maximum, power ≥ 1.3 × pump. */
export function checkArray(o: { series: number; strings: number; panelW: number; vmp: number; voc: number; beta: number; tMin: number; pumpKw: number; cls: 't4' | 's2' }): ArrayCheck {
  const L = SHAOAN_LIMITS[o.cls];
  const vmp = Math.round(o.series * o.vmp * 10) / 10;
  const vocCold = stringVocCold(o.series, o.voc, o.beta, o.tMin);
  const kwp = Math.round(o.series * o.strings * o.panelW / 10) / 100;
  const ratio = Math.round((kwp / o.pumpKw) * 100) / 100;
  return { vmp, vocCold, kwp, ratio, okVmp: vmp >= L.mpptMin && vmp <= L.mpptMax, okVoc: vocCold <= L.dcMax, okPower: ratio >= 1.3 };
}

/** Centrifugal pump affinity law: power ∝ speed³, so with only P kW available the pump reaches f = f_rated × (P / P_rated)^(1/3). */
export function affinityHz(availableKw: number, pumpKw: number, ratedHz = 50): number {
  if (availableKw <= 0 || pumpKw <= 0) return 0;
  return Math.round(Math.min(ratedHz, ratedHz * Math.cbrt(availableKw / pumpKw)) * 100) / 100;
}

export interface SimIn {
  dcV: number;          // array voltage at the DC bus
  solarKw: number;      // power the array can give now
  pumpKw: number;       // pump rating
  pumpA: number;        // pump rated current
  wellDry: boolean;     // water below the pump intake
  tankFull: boolean;    // float closed
  jammed: boolean;      // sand / seized pump
  pe19: number;         // low-speed stop frequency, Hz
  pe22: number;         // dry-run current, A (0 = off)
  pe25: number;         // over-current, A (0 = off)
  cls: 't4' | 's2';
}
export interface SimOut { code: string | null; hz: number; amps: number; state: string; notes: string[] }

/**
 * What the display settles to, using only the manual's thresholds. Order: under voltage / sleep, tank full,
 * low power → low frequency, then current checks. Current: rated current × (f/50)² for a centrifugal pump
 * (torque ∝ speed²), 30 % of that when dry, 1.6 × rated when jammed — illustrative ratios, said so on the page.
 */
export function simulate(s: SimIn): SimOut {
  const L = SHAOAN_LIMITS[s.cls];
  const notes: string[] = [];
  if (s.dcV < L.sleep) {
    return { code: 'A.SLP', hz: 0, amps: 0, state: 'Asleep: not enough DC voltage', notes: [`DC ${s.dcV} V is below the sleep voltage PE-16 = ${L.sleep} V. It wakes above PE-17 = ${L.wake} V for PE-18 = 60 s. (Err09 under voltage is a supply that collapses while running.)`] };
  }
  if (s.dcV > L.dcMax) {
    return { code: 'Err07', hz: 0, amps: 0, state: 'Tripped: input voltage too high', notes: [`DC ${s.dcV} V is above the ${L.dcMax} V maximum input of this class. Over-voltage trips (Err05–07) and damage follow: take panels out of series.`] };
  }
  if (s.tankFull) return { code: 'A.FuL', hz: 0, amps: 0, state: 'Stopped: tank full', notes: ['The float on DI4 is closed. It restarts 60 s (PE-34) after the level drops.'] };
  const hz = affinityHz(s.solarKw, s.pumpKw);
  if (hz < s.pe19) {
    return { code: 'A.LFr', hz, amps: 0, state: 'Stopped: too slow to lift water', notes: [`With ${s.solarKw} kW for a ${s.pumpKw} kW pump the speed would be ${hz} Hz, below PE-19 = ${s.pe19} Hz. It tries again after PE-21 = 60 s.`] };
  }
  const base = s.pumpA * (hz / 50) ** 2;
  const amps = Math.round((s.jammed ? s.pumpA * 1.6 : s.wellDry ? base * 0.3 : base) * 10) / 10;
  if (s.jammed && s.pe25 > 0 && amps > s.pe25) return { code: 'A.OLd', hz, amps, state: 'Stopped: over current', notes: [`${amps} A is above PE-25 = ${s.pe25} A for 10 s. It restarts after PE-27 = 60 s; a jammed pump will trip again.`] };
  if (s.jammed) { notes.push('PE-25 is 0 (off): the inverter\'s own current limits act instead (Err02–04, Err10, Err11).'); return { code: 'Err10', hz, amps, state: 'Tripped: overload', notes }; }
  if (s.wellDry && s.pe22 > 0 && amps < s.pe22) return { code: 'A.LLd', hz, amps, state: 'Stopped: dry run', notes: [`${amps} A is below the dry-run current PE-22 = ${s.pe22} A for 10 s. It restarts after PE-24 = 60 s; give the well time to recover.`] };
  if (s.wellDry) notes.push('Dry-run protection is off (PE-22 = 0): the pump runs dry and the motor can burn. Set PE-22.');
  if (hz >= 50) notes.push('Full speed: the array gives the pump its full power.');
  else notes.push(`MPPT running at ${hz} Hz on the power the array gives now.`);
  return { code: null, hz, amps, state: 'Pumping', notes };
}
