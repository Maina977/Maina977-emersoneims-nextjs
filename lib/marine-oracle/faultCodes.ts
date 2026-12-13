/**
 * Marine fault codes and alarms (2026-12-14, owner: the Marine Oracle had no fault-code lookup).
 *
 * What is here, and where it comes from (sources kept internal, never shown on screen):
 * 1. VP_ALARMS: the alarm messages an electronic Volvo Penta diesel shows on its display, with what each
 *    means and what to check. Message names are reproduced as the maker prints them; meanings and
 *    checks are rewritten in our own words. src: Volvo Penta operator's manual 47709806 (09-2018),
 *    "Fault Code Register", published by the maker on its own publications server.
 * 2. OUTBOARD_WARNINGS: the warning systems every modern four-stroke outboard has (overheat, oil pressure,
 *    over-rev, charging, sensor fault, water in fuel, service reminder), how they show and what to check.
 *    src: maker owner's manuals (e.g. Suzuki DF9.9B/15A/20A owner's manual, caution and diagnostic
 *    systems); the behaviour is common to the makes, the exact lamp and buzzer patterns are per model.
 * 3. MAKE_READING: how each outboard and marine diesel make's codes are read, and the plain fact that the
 *    numeric outboard code lists are in the makers' dealer service documents, not published to owners
 *    (checked 2026-12-14: the Suzuki owner's manual says to see the dealer; no public list found for the
 *    others). We do not reproduce or guess those lists.
 * 4. Marine diesels with electronic controllers that report SPN/FMI or maker codes are searched in the
 *    same verified engine-code set as the Plant Oracle (MARINE_DIESEL_MAKES), through its API.
 */

export interface VpAlarm {
  /** Message as shown on the display. */
  msg: string;
  /** Severity: shutdown, warning (engine may derate) or a system/supply fault. */
  level: 'shutdown' | 'warning' | 'fault';
  meaning: string;
  checks: string[];
}

export const VP_ALARMS: readonly VpAlarm[] = [
  { msg: 'Sd Coolant Temp', level: 'shutdown', meaning: 'Coolant far too hot: the engine stops itself.', checks: ['Coolant level (only when cool)', 'Sea-water strainer clear', 'Sea-water pump impeller', 'Leaks; then the heat exchanger and thermostat'] },
  { msg: 'Sd Oil Pressure', level: 'shutdown', meaning: 'Engine oil pressure too low: the engine stops itself.', checks: ['Oil level on the dipstick', 'Oil leaks', 'Do not restart until the cause is found; then test the pressure with a gauge'] },
  { msg: 'Sd Gear Oil Press', level: 'shutdown', meaning: 'Reverse gear (gearbox) oil pressure too low: the engine stops itself.', checks: ['Gearbox oil level', 'Gearbox oil strainer', 'Gearbox oil cooler and hoses'] },
  { msg: 'Sd Overspeed SDU', level: 'shutdown', meaning: 'Engine over-speed detected by the shutdown unit: the engine stops itself.', checks: ['Propeller out of the water or ventilating', 'Throttle and governor control', 'Have the control system checked if it repeats'] },
  { msg: 'EngCool Temp Wrn', level: 'warning', meaning: 'Coolant temperature high; power is reduced.', checks: ['Coolant level', 'Sea-water strainer', 'Sea-water pump impeller', 'Leaks'] },
  { msg: 'EngOil Press Wrn', level: 'warning', meaning: 'Oil pressure low; power is reduced.', checks: ['Oil level', 'Leaks', 'Oil pressure with a test gauge if the level is right'] },
  { msg: 'EngineOilLevel Wrn', level: 'warning', meaning: 'Oil level low. It can trigger falsely in heavy head or following seas.', checks: ['Acknowledge, then check the dipstick when the boat is level', 'Leaks'] },
  { msg: 'Oil Level Wrn', level: 'warning', meaning: 'Oil level low (same as EngineOilLevel Wrn on some displays).', checks: ['Dipstick with the boat level', 'Leaks'] },
  { msg: 'Coolant Level Wrn', level: 'warning', meaning: 'Coolant level low.', checks: ['Leaks at hoses, pump seal and heat exchanger', 'Top up only when cool'] },
  { msg: 'SeaWater Press Wrn', level: 'warning', meaning: 'Sea-water pressure low; power is reduced.', checks: ['Sea-water inlet open and strainer clear', 'Sea-water pump impeller', 'Leaks in the sea-water circuit'] },
  { msg: 'Crankcase Press Wrn', level: 'warning', meaning: 'Crankcase pressure too high; power is reduced.', checks: ['Crankcase ventilation not blocked', 'If clear: blow-by test (rings, liners, turbo seals)'] },
  { msg: 'FuelDelPress Wrn', level: 'warning', meaning: 'Fuel delivery pressure low.', checks: ['Fuel level and tank valve', 'Fuel filters (renew if blocked)', 'Leaks and air in the fuel'] },
  { msg: 'Fuel Press Wrn', level: 'warning', meaning: 'Fuel pressure low.', checks: ['Fuel level', 'Fuel filters', 'Leaks'] },
  { msg: 'Water in fuel Wrn', level: 'warning', meaning: 'Water found in the fuel.', checks: ['Drain the water trap under the fuel pre-filter', 'Find where the water comes from (deck filler seal, tank vent, condensation)'] },
  { msg: 'BattPotential Wrn', level: 'warning', meaning: 'Battery voltage at the engine control unit is outside its range.', checks: ['Alternator belt tension', 'Battery condition', 'Charging voltage with the engine running'] },
  { msg: 'Primary Batt Fls', level: 'fault', meaning: 'Primary (start) battery poor or not charging.', checks: ['Battery rest voltage and load test', 'Charging voltage', 'Cable connections'] },
  { msg: 'Secondary Batt Fls', level: 'fault', meaning: 'Secondary battery poor or not charging.', checks: ['Battery rest voltage and load test', 'Charging voltage', 'Cable connections'] },
  { msg: 'Wrn Derate Alarm', level: 'warning', meaning: 'Engine power limited for protection.', checks: ['Battery voltage and belt', 'Fuel pressure (filters)', 'Oil level and pressure'] },
  { msg: 'Wrn', level: 'warning', meaning: 'General system warning: performance may be affected.', checks: ['Battery voltage', 'Fuel pressure', 'Oil level and pressure', 'Communication fault: the gear goes to neutral'] },
  { msg: 'Fls', level: 'fault', meaning: 'General system fault: performance may be affected.', checks: ['Battery voltage', 'Fuel pressure', 'Communication fault (gear set to neutral)', 'Oil pressure', 'A failed sensor: read the stored code with the diagnostic tool'] },
  { msg: 'Fls Throttle In', level: 'fault', meaning: 'No engine-speed demand reaching the system from the control lever.', checks: ['Control lever and its connector', 'Wiring from the helm to the engine'] },
  { msg: 'EMS supply Fls', level: 'fault', meaning: 'Over-current protection on the engine management supply has tripped.', checks: ['Emergency stop button (reset it)', 'Look for a short circuit', 'Reset with the main switch off, then on'] },
  { msg: 'Extra Supply Fls', level: 'fault', meaning: 'Over-current protection on the auxiliary supply has tripped.', checks: ['Short circuit on the auxiliary stop connections', 'Reset with the main switch off, then on'] },
  { msg: '30 supply Fls', level: 'fault', meaning: 'Over-current protection on the supply to the control cabinet has tripped: short circuit between engine and cabinet.', checks: ['Find and clear the short', 'Reset with the main switch off, then on'] },
  { msg: 'ExtSTOP Active Fls', level: 'fault', meaning: 'An emergency stop switch is active.', checks: ['Reset the emergency stop button', 'Check its wiring if no button is pressed'] },
  { msg: 'Wrn SD System Fail', level: 'fault', meaning: 'Fault inside the shutdown unit or a broken wire to one of its sensors: protection is limited or missing.', checks: ['Wiring and connectors to the shutdown sensors', 'Do not run unattended until fixed'] },
  { msg: 'Wrn Underspeed', level: 'warning', meaning: 'Engine speed lower than expected; the engine has been emergency stopped.', checks: ['Overload, fouled propeller or line round the shaft', 'Fuel supply'] },
];

export const VP_PREFIX_NOTE = 'Sd = the engine shuts itself down. Wrn = warning, power may be reduced. Fls = a system or supply fault. Acknowledge the alarm, bring the engine to idle, then work through the checks. Older displays show numbered codes instead: read them with the diagnostic tool and search the number below.';

export interface OutboardWarning {
  id: string;
  name: string;
  shows: string;
  engine: string;
  checks: string[];
}

export const OUTBOARD_WARNINGS: readonly OutboardWarning[] = [
  { id: 'overheat', name: 'Overheat (cooling water) warning', shows: 'Warning lamp and buzzer; on many models the tell-tale stream is weak or stops.', engine: 'Speed is limited until the temperature falls.',
    checks: ['Stop and look at the tell-tale: no stream means no cooling water', 'Water intake grilles on the gearcase blocked (weed, plastic bag)', 'Water pump impeller (change it if older than the maker\'s interval or if the engine ran dry)', 'Thermostat and the overheat sensor', 'Salt build-up in the water passages: flush'] },
  { id: 'oil-pressure', name: 'Low oil pressure warning', shows: 'Warning lamp and buzzer.', engine: 'Speed is limited; stop the engine as soon as it is safe.',
    checks: ['Oil level on the dipstick, engine upright', 'Oil grade and filter', 'Oil pressure switch: test it, then the real pressure with a gauge'] },
  { id: 'over-rev', name: 'Over-revolution (rev limiter)', shows: 'Warning lamp and buzzer; the engine misfires as the limiter cuts in.', engine: 'Sparks or fuel are cut to hold the speed down.',
    checks: ['Propeller ventilating or out of the water: trim down, check the engine height on the transom', 'Propeller pitch too low for the boat (top speed rpm above the maker\'s range)', 'Spun propeller hub', 'Damaged propeller blades'] },
  { id: 'charging', name: 'Low battery voltage or charging warning', shows: 'Warning lamp and buzzer, or a voltage message on the gauge.', engine: 'Runs; electronics may reset if the voltage falls further.',
    checks: ['Battery rest voltage and load test', 'Terminals and the main fuse', 'Rectifier/regulator output', 'Charging coils (stator): resistance and AC output'] },
  { id: 'sensor', name: 'Check engine / diagnostic code (sensor fault)', shows: 'Warning lamp flashing in a pattern (and buzzer on remote-control models), or a code on a multifunction gauge.', engine: 'Runs in a fail-safe mode, often at reduced speed.',
    checks: ['Read the code: count the flashes, read the gauge, or use the maker\'s diagnostic software', 'Test the sensor named by the code: supply, signal and earth at its plug (sensor tests in the workshop manual)', 'Connectors: corrosion and water in the plug', 'Clear the code and test run'] },
  { id: 'water-fuel', name: 'Water in fuel warning (where fitted)', shows: 'Warning lamp, buzzer or a gauge message.', engine: 'May be limited.',
    checks: ['Drain the water separator bowl', 'Find the water source: deck filler seal, tank vent, old fuel', 'Renew the filter element'] },
  { id: 'service', name: 'Service or oil-change reminder', shows: 'Lamp flashes or a message when the set running hours are reached.', engine: 'Runs normally.',
    checks: ['Do the service', 'Reset the reminder as the owner\'s manual describes (the reset does not check the oil)'] },
];

export interface MakeReading { make: string; kind: 'outboard' | 'diesel'; how: string }

export const MAKE_READING: readonly MakeReading[] = [
  { make: 'Yamaha', kind: 'outboard', how: 'Electronic models store numbered codes in the engine control unit. Read them with the maker\'s diagnostic software or on a multifunction gauge that shows codes. The numbered list is kept in the maker\'s service documents.' },
  { make: 'Mercury', kind: 'outboard', how: 'Faults show as warning horn patterns and as text on the digital gauges. Stored codes are read with the maker\'s diagnostic software. The numbered list is kept in the maker\'s service documents.' },
  { make: 'Suzuki', kind: 'outboard', how: 'The caution lamp flashes in a pattern (with a buzzer on remote-control models) that identifies the failed system. The owner\'s manual refers the owner to the dealer; the pattern list is in the dealer service documents.' },
  { make: 'Honda', kind: 'outboard', how: 'Fuel-injected models have warning lamps for the fuel injection system, overheat, oil pressure and charging. Stored codes are read with the maker\'s diagnostic tool.' },
  { make: 'Tohatsu', kind: 'outboard', how: 'Fuel-injected models have warning lamps and a buzzer; stored codes are read with the maker\'s diagnostic tool.' },
  { make: 'Volvo Penta', kind: 'diesel', how: 'Electronic engines show alarm messages on the display (list below). Older systems show numbered codes, read with the diagnostic tool; newer engines also report SPN/FMI pairs, which decode below.' },
  { make: 'Yanmar', kind: 'diesel', how: 'Electronic common-rail engines report SPN/FMI or maker codes: search them below. Mechanical engines have warning lamps for oil pressure, coolant temperature and charging only.' },
  { make: 'Cummins', kind: 'diesel', how: 'Electronic engines report SPN/FMI: search them below.' },
  { make: 'MTU', kind: 'diesel', how: 'Electronic engines report SPN/FMI: search them below.' },
  { make: 'MAN', kind: 'diesel', how: 'Electronic engines report SPN/FMI on the display: the SPN/FMI decoder below gives the standard meaning; maker-specific numbers need the maker\'s tool.' },
];

/** Engine makes in the verified engine-code set that are also used as marine diesels. */
export const MARINE_DIESEL_MAKES = ['Yanmar', 'Cummins', 'Daimler (Mercedes-Benz / MTU)', 'Deutz', 'John Deere'] as const;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Alarm messages and outboard warnings matching a query (message name, meaning or checks). */
export function searchMarineAlarms(query: string): { alarms: VpAlarm[]; warnings: OutboardWarning[] } {
  const q = norm(query);
  if (!q) return { alarms: [], warnings: [] };
  const compact = q.replace(/ /g, '');
  const words = q.split(' ').filter((w) => w.length > 2);
  const hit = (text: string) => {
    const t = norm(text);
    return t.replace(/ /g, '').includes(compact) || (words.length > 0 && words.every((w) => t.includes(w)));
  };
  const exact = VP_ALARMS.filter((a) => norm(a.msg).replace(/ /g, '') === compact);
  const alarms = exact.length ? exact : VP_ALARMS.filter((a) => hit(a.msg) || hit(a.meaning) || hit(a.checks.join(' ')));
  const warnings = OUTBOARD_WARNINGS.filter((w) => hit(w.name) || hit(w.shows) || hit(w.checks.join(' ')));
  return { alarms, warnings };
}
