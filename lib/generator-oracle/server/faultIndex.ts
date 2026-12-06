/**
 * Generator Oracle — Server-side fault-code index
 *
 * Wraps the client-safe data layer (controllerFaultCodes.ts) with server-only
 * helpers used by /api/generator-oracle/* routes.
 *
 * WHAT THE INDEX HOLDS (2026-10-18 tool audit)
 *  1. Hand-written controller alarm descriptions, one entry per brand + code
 *     (controllerFaultCodes.ts merges the per-model copies).
 *  2. The J1939 SPN/FMI engine-code reference (lib/data/j1939FaultCodes.ts) —
 *     the numbers an electronic diesel engine actually reports, with meanings
 *     composed from the standard's own SPN and FMI definitions.
 * The template expansion behind the old 451,593 figure is gone; nothing here
 * generates, mocks or pads data.
 *
 * Every result says what kind of number its code is (`codeKind`):
 *   'j1939'     — SAE J1939 SPN/FMI, as reported by the engine or controller
 *   'j1587'     — SAE J1587 MID/PID/FMI (older Volvo Penta EMS)
 *   'reference' — our own lookup number for a controller that displays a text
 *                 alarm; the customer should match by the alarm name.
 */

import 'server-only';

import {
  CONTROLLER_BRANDS,
  FAULT_CATEGORIES,
  getAllFaultCodes,
  getFaultCodesByBrand,
  type ControllerFaultCode,
} from '@/lib/generator-oracle/controllerFaultCodes';
import { J1939_FAULT_CODES, COOL_DOWN, type J1939FaultCode } from '@/lib/data/j1939FaultCodes';
import { FAULT_CODES as CURATED_ENGINE_CODES } from '@/lib/data/faultCodes';
import { REPAIR_ARTICLES, type RepairArticle } from '@/lib/repair-centre';
import { CITED_COUNTS } from '@/lib/generator-oracle/safety/citedCodes';

export const J1939_BRAND = 'J1939 engine codes';

/**
 * Resolve any user-supplied brand string (alias key like "DSE", "VODIA",
 * "POWERWIZARD", or display name fragment like "deepsea") to the canonical
 * display name used in the fault-code records (`record.brand`). Returns the
 * input lowercased when no match is found so callers fall back to fuzzy
 * .includes() matching against record.brand.
 */
function resolveBrandFilterText(input: string): string {
  const raw = input.trim();
  if (!raw) return '';
  const up = raw.toUpperCase();
  if (up === 'J1939' || up.startsWith('J1939 ')) return J1939_BRAND.toLowerCase();
  const direct = (CONTROLLER_BRANDS as Record<string, { name: string } | undefined>)[up];
  if (direct?.name) return direct.name.toLowerCase();
  const lower = raw.toLowerCase();
  for (const v of Object.values(CONTROLLER_BRANDS) as { name: string }[]) {
    if (v.name.toLowerCase().includes(lower)) return v.name.toLowerCase();
  }
  return lower;
}

// ──────────────────────────────────────────────────────────────────────────
// J1939 reference rows, shaped like controller entries so one search covers both
// ──────────────────────────────────────────────────────────────────────────
function j1939AsFaultCode(c: J1939FaultCode): ControllerFaultCode {
  const engines = c.model.split(',').map((s) => s.trim()).filter(Boolean);
  return {
    id: `J1939-SPN${c.spn}-FMI${c.fmi}`,
    code: `SPN${c.spn}-FMI${c.fmi}`,
    brand: J1939_BRAND,
    model: c.model,
    models: engines,
    firmwareVersions: [],
    category: c.category,
    subcategory: c.category,
    severity: c.severity,
    // A J1939 diagnostic reports a condition; whether the set trips is the
    // controller's configuration. Only codes that ARE a shutdown say so
    // (2026-10-25 audit: "Approaching Shutdown" was labelled a trip).
    alarmType: c.severity === 'shutdown' ? 'shutdown' : 'warning',
    title: c.title,
    description: c.description,
    triggerParameters: [],
    symptoms: [],
    // The reference does not rank its causes. PossibleCause requires a
    // likelihood, so each gets the neutral 'medium'. Do not display likelihood
    // for J1939 rows as if it were a ranking.
    possibleCauses: c.causes.map((cause) => ({ likelihood: 'medium' as const, cause, verification: '' })),
    diagnosticSteps: c.remedies.map((action, i) => ({ step: i + 1, action, expectedResult: '' })),
    resetPathways: [],
    solutions: [],
    // e.g. the hot-cap warning on every coolant code (2026-10-27 audit).
    safetyWarnings: c.safety,
    preventiveMeasures: [],
    verified: false, // SPN/FMI identity is SAE J1939; the notes are our own guidance (2026-10-20)
    lastUpdated: '2026-10-18',
  };
}

let _j1939Rows: ControllerFaultCode[] | null = null;
function j1939Rows(): ControllerFaultCode[] {
  // The same safety lines as controller alarms (audit 2026-10-31: 848 of 898
  // J1939 rows had none, including rail pressure and crankcase pressure).
  if (!_j1939Rows) _j1939Rows = J1939_FAULT_CODES.map(j1939AsFaultCode).map(withSafety);
  return _j1939Rows;
}

/**
 * Safety first on every entry, whichever brand file wrote it (2026-10-27
 * audit: coolant procedures said "check coolant level and top up" with no
 * warning to let the engine cool; low oil pressure did not say stop).
 */
const J1939_SEVERITY = new Map<string, J1939FaultCode['severity']>(J1939_FAULT_CODES.map((j) => [`SPN${j.spn}-FMI${j.fmi}`, j.severity]));
// The J1939 reference's safety notes by code, so a controller entry for the same
// SPN/FMI carries them too (2026-10-29 audit: PowerWizard SPN 168 had no battery
// gas warning and SPN 190 no overspeed note, while the J1939 rows did).
const J1939_SAFETY = new Map<string, string[]>(J1939_FAULT_CODES.map((j) => [`SPN${j.spn}-FMI${j.fmi}`, (j as { safety?: string[] }).safety || []]));
const ISOLATE = 'Before touching wiring or terminals: stop the set, select OFF/STOP, isolate and lock off the battery and controller supply, and prove the terminals dead with an approved voltage tester.';
const FAIL_TO_STOP = 'The engine is not stopping: keep clear, shut the fuel supply valve by hand or use the emergency stop, and do not restart until the stop circuit and fuel solenoid are found and fixed.';
const TOPIC_SAFETY: Array<[RegExp, string[]]> = [
  [/fail(ed|ure|s)?\s*to\s*stop/i, [FAIL_TO_STOP]],
  [/crankcase/i, ['Crankcase pressure faults can mean a hot-spot and explosion risk: stop the engine, let it cool for at least 10 minutes, and never open a crankcase door on a hot engine.']],
  [/\b(injector|fuel\s+rail|rail\s+pressure)\b/i, ['Fuel at injection pressure penetrates skin and can kill: never loosen an injector line or rail fitting with the engine running, and never feel for leaks by hand.']],
  [/\bearth\b|\bground\s+fault\b|\binsulation\b/i, [ISOLATE, 'An earth fault can leave exposed metalwork live: treat the frame and panel as live until tested. Insulation testing needs an insulation tester with the AVR and controller disconnected first.']],
  [/overspeed|over speed|over-speed/i, ['Overspeed can destroy the engine and alternator: keep clear and do not restart until the governor, actuator and fuel control are checked. Never bypass the overspeed protection.']],
  [/\bbatter(y|ies)\b|\bcharg(e|ing|er)\b/i, ['Batteries give off explosive gas: no sparks or flames near them, and disconnect the negative lead first. Wear eye protection.']],
  [/fuel|diesel/i, ['No flames near fuel; clean spills at once. Diesel under pressure can penetrate skin: never feel for leaks with your hands.']],
  [/voltage|current|frequency|phase|power|breaker|alternator|avr|excit|sync|mains|bus/i, [ISOLATE, 'Generator and mains terminals are lethal while live: measure only with approved, rated instruments.']],
];
const EMERGENCIES: Array<[RegExp, string]> = [
  [/run\s?-?away|ran\s+away|racing\s+out\s+of\s+control/, 'ENGINE RUNAWAY: clear everyone from the area. If you can do it safely from a distance, shut the fuel supply and block the air intake with a proper shut-off. Do not stand in line with the engine or alternator: it can fail violently.'],
  // "cranks but won't fire" is everyday diesel language; a fire pump is a load.
  [/(?<!(won'?t|wont|not|no|doesn'?t|never|fails?\s+to|mis)\s)\bfire\b(?!\s+pump)|\bflames?\b/, 'FIRE: press the emergency stop if you can reach it safely, shut the fuel supply, get everyone out and call the fire service. Use a CO2 or dry-powder extinguisher only on a small fire, and never water on live equipment.'],
  [/electric(al)?\s+shock|shock\s+from|\bshocked\b|got\s+a?\s*shock|electrocut|tingl|frame.*\blive\b|\blive\b.*frame/, 'ELECTRIC SHOCK RISK: treat the frame and panel as live. Keep everyone clear, stop the set and isolate it from a safe point before anyone touches it. If someone is being shocked, cut the power first; do not touch them.'],
  [/carbon\s+monoxide|\bco\s+(alarm|poison|leak)|\bfumes?\b|exhaust\s+(gas\s+)?leak/, 'EXHAUST GAS IS DEADLY: carbon monoxide has no smell. Stop the engine, get everyone out into fresh air and ventilate the room before going back in. Seek medical help for headache, dizziness or nausea. Repair the leak before running again.'],
  // Smoke or a burning smell from the alternator, AVR, panel or wiring is
  // insulation burning (audit 2026-11-05: "smoke from alternator" gave nothing).
  [/\b(smok\w*|burn\w*|smell\w*|scorch\w*)\b.*\b(alternator|winding|avr|panel|breaker|cable|wiring|terminal)s?\b|\b(alternator|winding|avr|panel|breaker|cable|wiring|terminal)s?\b.*\b(smok\w*|burn\w*|scorch\w*|melt\w*)\b/, 'ELECTRICAL BURNING: stop the set with the emergency stop if it is safe to reach, open the breaker and isolate it. Do not restart or open covers until it has cooled and a qualified electrician has tested the windings and wiring. If there are flames, treat it as a fire and call the fire service.'],
  [/\b(alternator|winding|stator|generator\s+end)s?\s+(is\s+)?(over[\s-]?heat\w*|hot|running\s+hot)|\b(over[\s-]?heat\w*|hot)\s+(alternator|winding|stator)/, 'HOT ALTERNATOR: reduce the load, check the cooling-air inlet and outlet screens are clear and the room is ventilated, and check for overload or unbalanced phases. A burning smell or smoke means stop the set and isolate it.'],
  [/\b(coolant|radiator|water\s+pump|antifreeze)\s+(leak\w*|spill\w*)|\bleak\w*\s+(coolant|radiator)\b/, 'HOT COOLANT: let the engine cool before opening the cap or touching hoses; coolant is under pressure and scalds. Stop the set if the level is dropping and find the leak.'],
  [/\b(fuel|diesel|oil)\s+(leak|spill)/, 'Hot oil and fuel burn and can catch fire on a hot exhaust: stop the engine and let it cool before tracing the leak, and clean spills at once.'],
];
// Engineering Apps directive §3 (2026-11-13 probe): suspected oil starvation,
// bearing failure, seizure, overheating and other damaging conditions must give
// stop-operation guidance. "engine seized" and "knocking after overhaul" got no
// answer at all, and "metal in the oil" or "bearing noise" no stop line. These
// lead the answer like an emergency, but the matching alarms stay listed: the
// technician still needs them to find the cause.
const STOP_CONDITIONS: Array<[RegExp, string]> = [
  [/\b(alternator|generator[\s-]end|stator|rotor|exciter)\b[^.]{0,30}\bbearing\w*|\bbearing\w*\b[^.]{0,30}\b(alternator|generator[\s-]end|stator|rotor|exciter)\b/i, 'STOP THE SET: a failing alternator bearing can let the rotor rub the stator and destroy the windings, or seize. Do not run it until the bearing is checked (noise, heat, play) and replaced if worn; check the coupling alignment too.'],
  [/^(?![^]*\b(alternator|generator[\s-]end|stator|rotor|exciter)\b[^.]{0,30}\bbearing)(?![^]*\bbearing\w*\b[^.]{0,30}\b(alternator|generator[\s-]end|stator|rotor|exciter)\b)[^]*\b(knock\w*|seiz\w*|bearing\w*|big[\s-]?end|main[\s-]?bearing|con(necting)?[\s-]?rod|spun|metal\s+(particles|filings|flakes|shavings|bits)|metal\s+in\s+(the\s+)?(oil|filter|sump)|glitter\w*\s+in\s+(the\s+)?oil|tight\s+engine|will\s+not\s+(turn|bar)\s+over|won'?t\s+(turn|bar)\s+over)\b/i, 'STOP THE ENGINE: knocking, bearing noise, metal in the oil or a seized or tight engine point to bearing or piston damage, often from oil starvation. Running on can wreck the crankshaft or break a connecting rod. Do not restart it or try to free it with the starter; check the oil level, the oil pressure with a mechanical gauge and the oil filter for metal, and have the engine inspected before it runs again.'],
  [/\b(after|since|post)[\s-]*(an?\s+|the\s+)?(overhaul\w*|rebuil\w*|re-?build\w*|top[\s-]?overhaul|engine\s+repair)|\b(overhaul\w*|rebuil\w*)\b.*\b(knock\w*|seiz\w*|smok\w*|pressure|hot|overheat\w*|noise)/i, 'NEWLY OVERHAULED ENGINE: low oil pressure, knocking, rising temperature or heavy breather fumes in the first hours mean stop at once. Typical causes are an unprimed oil pump or filter, a blocked oil gallery, wrong bearing or piston clearances, or debris left in the engine. Prime the lubrication system before the first start, watch the oil pressure from the first second, and do not run on to "bed it in" if a reading is wrong.'],
  [/^(?![^]*\b(alternator|winding|stator|generator[\s-]end)s?\b)[^]*(\boverheat\w*|\bhigh\s+(coolant|engine|water|jacket\s+water)\s+temp\w*|\b(coolant|engine|water)\s+temp\w*\s+(high|alarm|shutdown|rising)|\bboil\w*\s+over|\brunning\s+hot\b)/i, 'OVERHEATING: take the load off and stop the engine if the temperature keeps rising; running on can warp the head, blow the gasket and seize the pistons. Never pour cold water or coolant into a hot engine (it can crack the head or block): let it cool, then check the level.'],
  [/\b(oil|milky|mayonnaise)\b[^.]{0,25}\b(in|into)\s+(the\s+)?(coolant|radiator|water)\b|\bcoolant\b[^.]{0,20}\b(in|into)\s+(the\s+)?oil\b|\bmilky\s+oil\b|\bwhite\s+smoke\b[^.]{0,30}\bcoolant\s+(loss|missing|disappear\w*|dropping|low)\b|\bcoolant\s+(loss|missing|disappear\w*|dropping)\b[^.]{0,30}\bwhite\s+smoke\b/i, 'OIL AND COOLANT MIXING: stop the engine. Coolant in the oil destroys the bearings quickly, and coolant loss with white smoke can mean a failed head gasket or a cracked head or liner. Do not keep topping up and running; have the oil cooler, head gasket and liners checked and the oil changed first.'],
  [/\breverse\s+power\b|\bmotoring\b/i, 'REVERSE POWER: the set was being driven as a motor by the bus or mains. Do not reset and reclose the breaker until the cause is found (fuel starvation, governor fault, or a load-sharing or synchronising fault); repeated motoring can damage the engine.'],
];
// Checks a technician makes first for the fault itself, ahead of each controller
// file's menu steps (audit 2026-10-31: 50 ComAp alarms shared one step list, and a
// low-oil shutdown had no dipstick step).
const FAULT_FIRST_STEPS: Array<[RegExp, string[]]> = [
  // The controller's clock cell, not the starter battery (audit 2026-11-05).
  [/\b(clock|rtc|real.?time)\b/i, ['This is the small cell that keeps the controller clock, not the starting battery.', 'Replace the controller backup cell (see the controller manual for its type), then set the date and time.']],
  // Families that still shared one brand template (audit 2026-11-05, second pass).
  [/\b(sync\w*|synchron\w*|load\s*shar\w*|var\s*shar\w*|bus\s+(voltage|sensing)\w*|phase\s+angle)\b/i, ['Compare generator and bus voltage, frequency and phase rotation with a meter or sync scope before any further close attempt.', 'Check the governor and AVR respond to the controller (speed and voltage bias outputs), and the bus sensing fuses and wiring.', 'For load or VAr sharing: check the sharing lines or the communication link between sets, and that every set has the same droop or sharing settings.']],
  [/\b(mains|utility|grid)\b/i, ['Measure the mains voltage and frequency at the changeover with a meter to confirm the controller reading.', 'Check the mains sensing fuses and wiring, then the utility supply itself; this alarm is about the incoming supply, not the generator.']],
  [/\b(transfer\s+switch|ats|changeover)\b.*\b(fail\w*|fault)\b|\b(transfer\s+to\s+generator|return\s+to\s+mains)\b/i, ['Check the changeover position matches what the controller reports.', 'Check the changeover motor or coil supply, its auxiliary contacts and the interlock. Isolate both supplies before working on it.']],
  [/\b(cb|circuit\s+breaker)\b.*\b(close|open|trip)\w*\s*fail\w*|\b(trip|close)\s+circuit\s+supervision\b|\bbreaker\s+wear\b/i, ['Check the breaker control supply, closing coil or motor, and the shunt-trip circuit.', 'Check the breaker auxiliary contacts and wiring back to the controller; service the breaker if its operation counter is high.']],
  [/\bcranking\s+fail\w*|\bcrank\w*\s+fail\w*/i, ['Check battery voltage while cranking: it should stay above about 9.5 V on 12 V or 19 V on 24 V.', 'Check the starter motor, its solenoid and the crank relay output; then fuel and the fuel solenoid if it cranks but will not fire.']],
  [/\bcharge\s*alt\w*\s*fail\w*|\bcharging\s+fail\w*/i, ['Check the charge alternator belt and the D+/WL excitation wire to the controller.', 'Measure battery voltage running: about 13.5-14.5 V on 12 V or 27-29 V on 24 V when charging.']],
  [/\bmaintenance\s+(due|alarm|reminder)\b/i, ['Carry out the scheduled service (oil, filters, belts, coolant) for the running hours shown.', 'Reset the maintenance counter only after the service is done and recorded.']],
  [/\becu\b.*\b(warning|shutdown|alarm|fault)\b/i, ['Read the engine ECU fault code (SPN and FMI) on the controller or with the engine service tool, then look up that code.', 'Fix the cause the ECU reports; clearing this alarm without its code hides the real fault.']],
  [/\b(differential|distance|negative\s+sequence|over.?excitation|loss\s+of\s+field|protection)\b.*\b(trip|detect\w*|alarm|current)\b|\b(current|voltage)\s+transformer\b/i, ['Do not reset and reclose until the trip is understood: this protection operates on a real electrical fault.', 'Have a protection engineer read the relay fault record and test the CT and VT circuits and the protected plant.']],
  [/\btransformer\b|\bbuchholz\b/i, ['Isolate the transformer before inspection: gas, oil temperature and winding alarms can mean an internal fault.', 'Check oil level and temperature, cooling fans and the Buchholz gas collection; get the oil tested if gas has collected.']],
  [/\b(power\s+supply|supply)\s+(voltage\s+)?(low|fail\w*)\b|\bcontroller\s+power\b/i, ['Measure the controller DC supply at its terminals, including while cranking.', 'Check the battery, the supply fuse and the wiring to the controller.']],
  [/\b(binary|digital|analog(ue)?)\s+(input|output)\b.*\b(fail\w*|fault)\b|\boutput\s+relay\b.*\bfail\w*/i, ['Check the module supply and its connector; reseat the module with the controller powered off.', 'Test the affected input or output with a meter; replace the module if it does not respond.']],
  [/\b(heater|fuel\s+pump|ventilation|fan|louvre)\b.*\b(fail\w*|fault)\b/i, ['Check the supply and the breaker or fuse for that auxiliary.', 'Check the motor or heater element and its contactor; confirm the control signal reaches it.']],
  [/\b(time\s+sync\w*|iec\s*61850|rs485|ethernet|modbus)\b/i, ['Check the communication cable, connectors and network switch for that port.', 'Check the address and settings at both ends of the link.']],
  [/\b(over.?temperature|temperature\s+alarm)\b/i, ['Check what is hot: the controller or panel, or the engine. Check panel ventilation and filters.', 'Compare with an independent thermometer before replacing a sensor.']],
  [/\bfrequen\w*\s+(out\s+of\s+range|abnormal)\b/i, ['Measure the engine speed with a hand tachometer and compare with the controller.', 'Check the governor and actuator, and the load.']],
  [/\boil\s*press(ure)?\b.*\b(low|under|below)\b|\b(low|under)\b.*\boil\s*press(ure)?\b/i, ['Engine stopped: check the oil level on the dipstick and look for leaks.', 'Check the oil grade and filter, then confirm the pressure with a mechanical gauge before believing the sender.']],
  [/\b(high|over)\b.*\b(coolant|water|engine)\s*temp|\b(coolant|water|engine)\s*temp\w*\b.*\b(high|over)\b|\boverheat/i, ['Engine stopped and cool: check the coolant level, fan belt and radiator core for blockage.', 'Compare the reading with an infrared thermometer at the sender before replacing parts.']],
  [/\bfail(ed|ure|s)?\s*to\s*(start|crank)\b|\bstart(ing)?\s*fail/i, ['Check battery voltage while cranking: it should stay above about 9.5 V on 12 V or 19 V on 24 V.', 'Check there is fuel, the fuel solenoid energises, and the filters are not blocked; bleed air if the fuel system was opened.']],
  [/\bfail(ed|ure|s)?\s*to\s*stop\b/i, ['Shut the fuel supply by hand if the engine is still running.', 'With the engine stopped: test the fuel solenoid and the stop circuit from the controller output.']],
  [/\bover\s?-?speed\b/i, ['Do not restart until checked: inspect the actuator, governor linkage and fuel control for sticking.', 'Compare the speed sensor reading with a hand tachometer on the next controlled run.']],
  [/\bunder\s?-?speed\b/i, ['Check the load against the set rating, then the fuel filters and air filter.', 'Check the governor or actuator response under a stepped load.']],
  // The starting battery only: a controller's clock battery is another part.
  [/^(?!.*\b(clock|rtc|real.?time)\b).*\b(battery|charge\s*(fail|alternator)|charging)\b/i, ['Measure battery voltage engine off, then running: about 13.5-14.5 V on 12 V or 27-29 V on 24 V when charging.', 'Check terminals, the charge alternator belt and the mains charger.']],
  // The generator's own output: mains and bus alarms are about the grid.
  [/^(?!.*\b(mains|utility|grid|bus)\b).*(\bover\s?-?volt|\bunder\s?-?volt|\bhigh\s+volt|\blow\s+volt|\bloss\s+of\s+excit)/i, ['Measure the voltage at the alternator terminals with a meter rated for it, compared with the controller reading.', 'Check engine speed first, since voltage follows speed, then the AVR sensing leads and supply. Qualified electrician only: lethal voltage.']],
  [/\bover\s?-?current\b|\bshort\s+circuit\b|\boverload\b/i, ['Reduce the load and measure the current on each phase: look for imbalance or a shorted circuit.', 'Find the cause before resetting the breaker. Do not raise the trip setting to clear the alarm.']],
  [/\blow\s+fuel\b|\bfuel\s+level\s+(low|warning)\b/i, ['Dip the tank to confirm the level before trusting the sender.', 'Refuel with the engine stopped; check for leaks if the level dropped unexpectedly.']],
  // More alarm families with their own first checks (audit 2026-11-05: about half
  // the controller alarms shared one brand template of menu steps).
  [/\b(ground|earth)\s*(fault|leak\w*)\b/i, ['Isolate and lock off the set before touching anything: an earth fault can make metal parts live.', 'Insulation-test the alternator windings and each outgoing circuit with a megohmmeter (qualified electrician).', 'Inspect cables, glands and terminal boxes for damage, moisture or tracking.']],
  [/\bhigh\s+fuel\b|\bfuel\s+(level\s+high|overflow)\b/i, ['Stop the fuel transfer pump and check the day-tank float switch and overflow.', 'Dip the tank to confirm the level before trusting the sender.']],
  [/\b(coolant|water)\s+level\b/i, ['Let the engine cool before opening the cap; then check the coolant level.', 'Look for the leak (hoses, radiator, pump seal) and check the oil for a milky colour before topping up.']],
  [/\bemergency\s+stop\b|\be-?stop\b/i, ['Find which emergency stop was pressed and why before releasing it.', 'Release the button, then check the stop circuit wiring and the controller input if the alarm stays.']],
  [/\b(loss\s+of\s+)?(speed\s+signal|mpu|magnetic\s+pick.?up|speed\s+sensor)\b/i, ['Engine stopped: check the speed sensor gap to the flywheel teeth and its wiring.', 'Measure the sensor resistance and its AC output while cranking.']],
  [/\b(phase\s+(sequence|rotation)|rotation)\b/i, ['Do not close the breaker onto the load until the phase rotation is confirmed with a phase-rotation meter.', 'Check the alternator output and sensing connections after any rewiring. Qualified electrician only.']],
  [/\breverse\s+power\b/i, ['Check the engine is producing power: fuel supply, governor and actuator.', 'On paralleled sets check load sharing and the breaker; the set is being driven as a motor.']],
  [/\b(over|under)[\s-]?frequen\w*\b/i, ['Measure the engine speed with a hand tachometer and compare with the controller.', 'Check the governor and actuator, and the load: a large load step can pull frequency down.']],
  [/\b(loss\s+of\s+excitation|excitation|avr|field\s+fail\w*)\b/i, ['Isolate the load before testing: lethal voltage can return without warning.', 'Check the AVR supply and sensing fuses, the exciter field and residual magnetism. Qualified electrician only.']],
  [/\b(voltage\s+sensing|sensing\s+(fail|loss))\b/i, ['Check the voltage sensing fuses and wiring to the controller with the set isolated.', 'Compare the controller reading with a meter at the alternator terminals.']],
  [/\b(phase\s+)?(imbalance|unbalance\w*)\b/i, ['Measure the current in each phase and compare: move single-phase loads to balance them.', 'Check for an open phase or a loose connection at the breaker or terminals.']],
  [/\bbreaker\b.*\b(fail|trip|open|close)\w*|\b(fail|trip)\w*\b.*\bbreaker\b/i, ['Find why the breaker tripped or failed before resetting it: check the load and look for a short circuit.', 'Check the breaker motor or coil supply and its auxiliary contacts to the controller.']],
  [/\b(can|j1939|ecu|communication|comms?|modbus)\b.*\b(fail|fault|error|loss|lost|timeout)\b|\b(link|data)\s+(loss|lost|fail\w*)\b/i, ['Check the ECU has power and the communication cable connectors are tight and dry.', 'With the bus powered down, measure about 60 ohms between CAN-H and CAN-L (two 120 ohm terminators).']],
  [/\b(sensor|sender|transducer)\b.*\b(open|short|fail\w*|fault|circuit)\b|\b(open|short)\s+circuit\b/i, ['Check the sensor connector and wiring for damage, corrosion or a loose pin.', 'Measure the sensor resistance or signal against its specification; confirm the real value with a gauge.']],
  [/\bcontroller\s+(fault|fail\w*|error)\b/i, ['Check the controller DC supply at its terminals, including while cranking.', 'Power the controller off and on; if the fault returns, reload the configuration from a backup or return the module for repair.']],
  [/\b(internal|watchdog|memory|checksum|processor|self.?test|configuration|eeprom|firmware)\b/i, ['Check the controller DC supply voltage at its terminals, including while cranking.', 'Power the controller off and on; if the fault returns, reload the configuration from a backup or replace the controller.']],
];
// Menu steps every alarm of a brand shared; dropped once fault-specific checks
// lead the list (audit 2026-11-05).
const TEMPLATE_STEP = /^(navigate to|go to|open|access)\b.*\b(alarm|event|fault)\b.*\b(menu|list|log|page|screen)\b|^note (the )?(alarm|fault) (code|number|message)|^check (the )?relevant (sensor|input|output)|^review\b.*\b(software|toolkit|setpoint|configuration|parameters?)\b|^record the alarm and check the event log/i;
const GENERIC_SAFETY = /^follow standard (electrical )?safety procedures\.?$/i;
const CONDITION_WORDS: Record<string, string> = {
  engine_stopped: 'Engine stopped', fault_investigated: 'Cause found and fixed', fault_cleared: 'Cause found and fixed',
  cooldown_complete: 'Engine cooled down', breaker_open: 'Breaker open', mains_restored: 'Mains restored',
};
const conditionText = (c: string) => CONDITION_WORDS[c] ?? (/_/.test(c) ? c.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase()) : c);
/** No reset sequence ends by selecting AUTO without a MANUAL test and a warning (2026-10-29 audit). */
function safeResetSteps<T extends { stepNumber?: number; action: string; keySequence?: string[]; expectedResponse?: string }>(steps: T[]): T[] {
  const autoAt = steps.findIndex((s) => (s.keySequence || []).some((k) => /^auto$/i.test(k.trim())) || /\bselect (the )?auto\b|\bauto mode\b/i.test(s.action));
  if (autoAt < 0) return steps;
  const out = steps.slice(0, autoAt);
  const hasManualTest = out.some((s) => /manual/i.test(s.action));
  if (!hasManualTest) out.push({ ...steps[autoAt], action: 'Only after the cause is found and fixed: test in MANUAL and watch the reading that caused the alarm', keySequence: ['MANUAL', 'START'], expectedResponse: 'Runs normally with no alarm' });
  out.push({ ...steps[autoAt], action: 'Warn anyone near the set, then select AUTO: in AUTO it can start and take load at any moment without warning', keySequence: ['AUTO'], expectedResponse: 'Ready for automatic operation' });
  out.push(...steps.slice(autoAt + 1));
  return out.map((s, i) => ('stepNumber' in s ? { ...s, stepNumber: i + 1 } : s));
}
const OIL_STOP = 'Stop the engine: running with low oil pressure can destroy the bearings in minutes. Do not restart until the cause is found.';
function faultFirst(c: ControllerFaultCode, steps: ControllerFaultCode['diagnosticSteps']): ControllerFaultCode['diagnosticSteps'] {
  // J1939 rows carry their own remedies, keyed to the SPN; loose words in their
  // titles gave "check the battery" on a crankcase fault (re-audit 2026-10-31).
  if (/^SPN\d+/i.test(c.code)) return steps;
  const hit = FAULT_FIRST_STEPS.find(([re]) => re.test(c.title));
  if (!hit) return steps;
  const first = hit[1].map((action) => ({ action, expectedResult: '' }));
  const rest = (steps || []).filter((st) => !TEMPLATE_STEP.test(String(st.action || '').trim()));
  return [...first, ...rest, { action: "Read the controller's event log for what happened just before the alarm.", expectedResult: '' }].map((st, i) => ({ ...st, step: i + 1 })) as ControllerFaultCode['diagnosticSteps'];
}

export function withSafety(c: ControllerFaultCode): ControllerFaultCode {
  const text = `${c.title} ${c.subcategory}`.toLowerCase();
  const coolant = /coolant|radiator|water temp|engine temp|overheat|high temp/.test(text);
  const lowOil = /oil pressure/.test(text) && /\b(low|under|below)/.test(text);
  const add: string[] = [];
  const has = (re: RegExp) => (c.safetyWarnings || []).some((w) => re.test(w));
  if (coolant && !has(/cap|cool (down|first)|let it cool/i)) add.push(COOL_DOWN);
  if (lowOil && !has(/stop the engine/i)) add.push(OIL_STOP);
  for (const w of J1939_SAFETY.get(c.code.toUpperCase()) || []) if (!has(new RegExp(w.slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) && !add.includes(w)) add.push(w);
  // "Voltage Above Normal" and "Grounded Circuit" on a J1939 row describe the
  // sensor signal, not a lethal terminal (re-audit 2026-10-31: 148 rows warned of
  // mains voltage, 33 of a live frame). Only the component name picks the topic.
  const isJ1939 = /^SPN\d+/i.test(c.code);
  const topicText = isJ1939 ? c.title.split(/\s+[-\u2013\u2014]\s+/)[0] : `${c.title} ${c.subcategory} ${c.category}`;
  const topic = TOPIC_SAFETY.filter(([re]) => !(isJ1939 && /voltage\|current/.test(re.source))).find(([re]) => re.test(topicText));
  if (isJ1939 && !topic && !(c.safetyWarnings || []).length && !add.length && (c.severity === 'critical' || c.severity === 'shutdown')) add.push('Stop and find the cause before restarting: with this fault the engine protection or sensing may not work, and running on can cause damage.');
  // The isolation line is a duplicate when the entry already says to isolate
  // or lock off (2026-10-30 audit: two near-identical isolate warnings).
  const already = (w: string) => w === ISOLATE ? has(/isolat|lock(ed)? off|prove .*dead/i) : has(new RegExp(w.slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  if (topic) for (const w of topic[1]) if (!already(w) && !add.includes(w)) add.push(w);
  if (/\bcontroller\s+(fault|fail\w*|error)\b/i.test(c.title) && !has(/protection|unattended/i)) add.push('The controller protects the engine: with this fault its shutdowns may not work, so do not run the set unattended until it is cleared.');
  const touchesCoolant = (s: string) => /coolant level|top up|radiator cap|expansion tank|add coolant/i.test(s) && !/\bcool(ed)?\b.*(engine|first)|engine.*\bcool(ed)?\b|let .* cool/i.test(s);
  const seenStep = new Set<string>();
  const steps = (c.diagnosticSteps || [])
    // Near-duplicates too ("Record the alarm and check the event log" twice, worded apart).
    .filter((st) => { const k = String(st.action || '').trim().toLowerCase().replace(/[^a-z ]/g, '').split(/\s+/).slice(0, 7).join(' '); if (seenStep.has(k)) return false; seenStep.add(k); return true; })
    .map((st) => (touchesCoolant(st.action) ? { ...st, action: `With the engine stopped and cool: ${st.action}` } : st));
  // One severity per J1939 code: a controller entry written as an SPN/FMI
  // takes the reference row's severity (2026-10-27 audit: SPN 94 FMI 1 and
  // SPN 96 FMI 17/18 showed two severities in one result list).
  const j1939Severity = /^SPN\d+-FMI\d+$/i.test(c.code) ? J1939_SEVERITY.get(c.code.toUpperCase()) : undefined;
  // An engine that will not stop is critical on every controller (audit
  // 2026-10-31: DSE, ComAp and SmartGen rated it "warning").
  const failToStop = /fail(ed|ure|s)?\s*to\s*stop/i.test(c.title);
  return {
    ...c,
    ...(j1939Severity ? { severity: j1939Severity } : {}),
    ...(failToStop ? { severity: 'critical' as typeof c.severity } : {}),
    // The generic one-liner goes once a specific warning is present.
    safetyWarnings: [...add, ...(c.safetyWarnings || []).filter((w) => !(add.length && GENERIC_SAFETY.test(w.trim())))],
    // Near-duplicates are dropped after the fault-specific checks are merged in.
    diagnosticSteps: (() => { const seen = new Set<string>(); return (faultFirst(c, steps) || []).filter((st) => { const k = String(st.action || '').toLowerCase().replace(/[^a-z ]/g, '').split(/\s+/).slice(0, 7).join(' '); if (seen.has(k)) return false; seen.add(k); return true; }).map((st, i) => ({ ...st, step: i + 1 })) as ControllerFaultCode['diagnosticSteps']; })(),
    resetPathways: (c.resetPathways || []).map((p) => ({
      ...p,
      ...(p.requiresCondition ? { requiresCondition: p.requiresCondition.map(conditionText) } : {}),
      steps: safeResetSteps((p.steps || []).map((s) => cleanResetStep(s, c.brand))),
    })),
    // Repair times, difficulty and costs in the brand files were generated
    // from severity ("1-4 hours" for every shutdown), not from the fault, so
    // they are not shown (2026-10-27 audit).
    solutions: (c.solutions || []).map((s) => ({ ...s, timeEstimate: '', estimatedCost: { min: 0, max: 0, currency: '' } })),
    // "2024-01-15" was a template placeholder on every entry, not a review date.
    lastUpdated: c.lastUpdated === '2024-01-15' ? '2026-10-27' : c.lastUpdated,
  };
}

/**
 * Key sequences without invented hold times ("RESET (3s)", "hold for 5
 * seconds" were templated, not from the manuals), and DSE's reset named as
 * the module's Stop/Reset button (2026-10-27 audit).
 */
const HOLD = /\s*\(?\s*(?:hold\s*(?:for\s*)?)?\d+\s*(?:s|sec|secs|seconds)\b\s*(?:hold)?\s*\)?/gi;
function cleanResetStep<T extends { action: string; keySequence?: string[] }>(s: T, brand: string): T {
  const dse = /deepsea/i.test(brand);
  let action = s.action.replace(/press and hold\s+/i, 'Press ').replace(/\s+for\s+\d+\s*(?:s|sec|secs|seconds)\b/i, '').replace(HOLD, '');
  if (dse) action = action.replace(/\bRESET\b/g, 'Stop/Reset');
  const keySequence = s.keySequence?.map((k) => {
    const out = k.replace(HOLD, '').trim();
    return dse && /^RESET$/i.test(out) ? 'Stop/Reset' : out;
  });
  return { ...s, action, ...(keySequence ? { keySequence } : {}) };
}
let _controllers: ControllerFaultCode[] | null = null;
function controllersAll(): ControllerFaultCode[] {
  if (!_controllers) _controllers = getAllFaultCodes().map(withSafety);
  return _controllers;
}
function controllersByBrand(brand: string): ControllerFaultCode[] {
  return getFaultCodesByBrand(brand).map(withSafety);
}

let _all: ControllerFaultCode[] | null = null;
/** Controller alarms + J1939 reference. */
function indexAll(): ControllerFaultCode[] {
  if (!_all) _all = [...controllersAll(), ...j1939Rows()];
  return _all;
}

function indexByBrand(brand: string): ControllerFaultCode[] {
  if (resolveBrandFilterText(brand) === J1939_BRAND.toLowerCase()) return j1939Rows();
  return controllersByBrand(brand);
}

export type CodeKind = 'j1939' | 'j1587' | 'reference';

export function codeKindOf(c: Pick<ControllerFaultCode, 'brand' | 'code'>): CodeKind {
  if (/^SPN\d+-FMI\d+$/i.test(c.code)) return 'j1939';
  if (/^MID\d+-PID\d+-FMI\d+$/i.test(c.code)) return 'j1587';
  return 'reference';
}

/**
 * Technicians write codes many ways: "SPN 100 FMI 1", "spn100 fmi1",
 * "SPN 100 / FMI 1", "100-1", "100/1", "MID 128 PID 100 FMI 1". The index
 * stores "SPN100-FMI1" and "MID128-PID100-FMI1". Returns the canonical form
 * when the query is recognisably a J1939 / J1587 code, otherwise null.
 */
/** Words that describe how a fault shows rather than what it is. */
const GENERIC_TERMS = new Set(['shutdown', 'shut', 'alarm', 'fault', 'problem', 'warn', 'warning', 'trip', 'stop', 'error', 'issu', 'issue', 'morn', 'morning', 'start', 'run', 'high', 'low', 'too', 'very']);

/** Title words that mean the same thing to a technician (search ranking only). */
const TITLE_EQUIV: Record<string, string[]> = {
  overheat: ['overheat', 'temperature', 'temp'],
  signal: ['signal', 'sensor', 'pickup', 'mpu'],
  loss: ['loss', 'lost', 'fail'],
  lost: ['loss', 'lost', 'fail'],
  high: ['high', 'over'],
  low: ['low', 'under'],
  // "voltage drops / dips" is an under-voltage (2026-10-29 audit).
  drop: ['low', 'under'],
  dip: ['low', 'under'],
  speed: ['speed', 'rpm'],
  smoke: ['smoke', 'exhaust'],
};

export function normalizeCodeQuery(q: string): string | null {
  // A brand word typed with the code ("SPN 110 FMI 0 cummins") identifies the
  // engine, not the fault: read the code without it (2026-10-25 audit: the
  // brand word sent the query to word search, which returned SPN 612).
  const s = q.trim().toUpperCase()
    .replace(/\b(CUMMINS|PERKINS|CATERPILLAR|CAT|VOLVO(\s+PENTA)?|DEUTZ|JOHN\s+DEERE|DEERE|MTU|DOOSAN|WEICHAI|FPT|IVECO|SCANIA|KOHLER|FG\s+WILSON|ENGINE|GENERATOR|CODE|FAULT)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!s) return null;
  // "FMI 0 SPN 110": the same code written FMI first (2026-10-27 audit).
  const rev = s.match(/^FMI\s*[:#-]?\s*(\d{1,2})\s*[,/-]?\s*SPN\s*[:#-]?\s*(\d+)$/);
  if (rev) return `SPN${+rev[2]}-FMI${+rev[1]}`;
  // "110 0": a three-or-more-digit SPN and an FMI separated by a space.
  const sp = s.match(/^(\d{3,6})\s+(\d{1,2})$/);
  if (sp) return `SPN${+sp[1]}-FMI${+sp[2]}`;
  // "110.0": some service tools print SPN.FMI.
  const dot = s.match(/^(\d{2,6})\.(\d{1,2})$/);
  if (dot) return `SPN${+dot[1]}-FMI${+dot[2]}`;
  let m = s.match(/^MID\s*[:#-]?\s*(\d+)\s*[,/-]?\s*PID\s*[:#-]?\s*(\d+)\s*[,/-]?\s*FMI\s*[:#-]?\s*(\d+)$/);
  if (m) return `MID${+m[1]}-PID${+m[2]}-FMI${+m[3]}`;
  // "SPN629FMI12" (no separator) is written down as often as "SPN 629 FMI 12".
  m = s.match(/^SPN\s*[:#-]?\s*(\d+)\s*(?:[,/-]\s*|\s+|(?=FMI))(?:FMI\s*[:#-]?\s*)?(\d+)$/);
  if (m) return `SPN${+m[1]}-FMI${+m[2]}`;
  m = s.match(/^(\d{1,6})\s*[/-]\s*(\d{1,2})$/); // "100-1", "100/1"
  if (m) return `SPN${+m[1]}-FMI${+m[2]}`;
  m = s.match(/^SPN\s*[:#-]?\s*(\d+)$/); // "SPN 100" → every FMI of that SPN
  if (m) return `SPN${+m[1]}-`;
  return null;
}

export type Severity = ControllerFaultCode['severity'];

export interface SearchFilters {
  brand?: string;
  model?: string;
  severity?: Severity;
  category?: string;
  /** Kept for API compatibility; every indexed entry is hand-written now. */
  verifiedOnly?: boolean;
}

export interface SearchOptions extends SearchFilters {
  query?: string;
  page?: number;
  pageSize?: number;
}

export interface SearchResultItem {
  id: string;
  code: string;
  codeKind: CodeKind;
  brand: string;
  model: string;
  models: string[];
  category: string;
  subcategory: string;
  severity: Severity;
  alarmType: ControllerFaultCode['alarmType'];
  title: string;
  description: string;
  verified: boolean;
  source: 'hand-written' | 'j1939-reference';
}

const SLIM_FIELDS = (c: ControllerFaultCode): SearchResultItem => ({
  id: c.id,
  code: c.code,
  codeKind: codeKindOf(c),
  brand: c.brand,
  model: c.model,
  models: c.models ?? [c.model],
  category: c.category,
  subcategory: c.subcategory,
  severity: c.severity,
  alarmType: c.alarmType,
  title: c.title,
  description: c.description,
  verified: c.verified === true,
  source: c.brand === J1939_BRAND ? 'j1939-reference' : 'hand-written',
});

// ──────────────────────────────────────────────────────────────────────────
// Health
// ──────────────────────────────────────────────────────────────────────────
export interface HealthReport {
  ok: true;
  generatedAt: string;
  totals: {
    /** Everything searchable: controller alarms + J1939 SPN/FMI reference entries. */
    faultCodes: number;
    /** Distinct hand-written controller alarm descriptions (one per brand + code). */
    controllerAlarms: number;
    /** J1939 SPN/FMI reference entries. */
    j1939Codes: number;
    /** Distinct J1939 parameters (SPNs) those entries cover. */
    j1939Spns: number;
    /** Controller brands. */
    brands: number;
    /** Controller models the alarms are written for. */
    models: number;
    categories: number;
    /**
     * What the public lookup actually gives a meaning for (independent audit 2026-12-06, O2): J1939 SPNs and
     * FMIs named in the cited public sources, and controller alarms published in an OEM document we hold.
     * Pages show THESE counts. The totals above are index rows (hand-written guides, verified=false) that the
     * lookup does not serve as meanings, so they must not be shown to customers as coverage.
     */
    citedSpns: number;
    citedFmis: number;
    citedControllerAlarms: number;
  };
  byBrand: Record<string, number>;
  bySeverity: Record<string, number>;
  byCategory: Record<string, number>;
  notes: string[];
}

export function buildHealthReport(): HealthReport {
  const controllers = getAllFaultCodes();
  const j1939 = j1939Rows();
  const all = indexAll();

  const byBrand: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  for (const c of all) {
    byBrand[c.brand] = (byBrand[c.brand] || 0) + 1;
    bySeverity[c.severity] = (bySeverity[c.severity] || 0) + 1;
    byCategory[c.category] = (byCategory[c.category] || 0) + 1;
  }

  const models = new Set<string>();
  for (const c of controllers) for (const m of c.models ?? [c.model]) models.add(`${c.brand}::${m}`);

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    totals: {
      faultCodes: all.length,
      controllerAlarms: controllers.length,
      j1939Codes: j1939.length,
      j1939Spns: new Set(J1939_FAULT_CODES.map((c) => c.spn)).size,
      brands: new Set(controllers.map((c) => c.brand)).size,
      models: models.size,
      categories: Object.keys(byCategory).length,
      citedSpns: CITED_COUNTS.spn,
      citedFmis: CITED_COUNTS.fmi,
      citedControllerAlarms: CITED_COUNTS.alarms,
    },
    byBrand,
    bySeverity,
    byCategory,
    notes: [
      'The public code lookup gives a meaning only for the cited counts (citedSpns, citedFmis, citedControllerAlarms); every other code gets "no cited source".',
      'Controller alarm descriptions are written by EmersonEIMS in our own words, one entry per brand and code. They are not verified against manufacturer documents, are not served as code meanings, and the OEM manual is authoritative.',
      'J1939 entries pair a standard SPN (what is measured) with a standard FMI (how it is wrong), as reported by electronic diesel engines.',
      'Codes marked codeKind "reference" are our lookup numbers for controllers that show a text alarm; match those by the alarm name.',
    ],
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Search
// ──────────────────────────────────────────────────────────────────────────
function applyFilters(codes: ControllerFaultCode[], f: SearchFilters): ControllerFaultCode[] {
  let out = codes;
  if (f.brand) {
    const b = resolveBrandFilterText(f.brand);
    if (b) out = out.filter((c) => c.brand.toLowerCase().includes(b));
  }
  if (f.model) {
    const m = f.model.toLowerCase();
    out = out.filter((c) => (c.models ?? [c.model]).some((x) => x.toLowerCase().includes(m)));
  }
  if (f.severity) out = out.filter((c) => c.severity === f.severity);
  if (f.category) {
    const cat = f.category.toLowerCase();
    out = out.filter((c) => c.category.toLowerCase() === cat);
  }
  if (f.verifiedOnly) out = out.filter((c) => c.verified === true);
  return out;
}

function matchesQuery(c: ControllerFaultCode, q: string, canonical: string | null): boolean {
  const code = c.code.toLowerCase();
  if (canonical) {
    const cn = canonical.toLowerCase();
    return cn.endsWith('-') ? code.startsWith(cn) : code === cn;
  }
  // Our own reference numbers are not on any display, so a typed code never
  // matches them; those alarms are found by their text (2026-10-20 audit: "E001"
  // returned four unrelated alarms from four brands).
  // Whole code or a whole segment of it, never a substring: "12" matched
  // "MID128" and answered with an oil-pressure shutdown (2026-10-27 audit).
  const codeHit = codeKindOf(c) !== 'reference' && (code === q || code.split('-').includes(q));
  // A number is a code, not text: "42" matched the model name "HGM420" and
  // listed 44 SmartGen alarms (2026-10-29 audit).
  if (/^\d+$/.test(q)) return codeHit;
  return (
    codeHit ||
    c.title.toLowerCase().includes(q) ||
    c.description.toLowerCase().includes(q) ||
    c.brand.toLowerCase().includes(q) ||
    c.model.toLowerCase().includes(q) ||
    c.category.toLowerCase().includes(q) ||
    c.subcategory.toLowerCase().includes(q)
  );
}

// ── Multi-word queries (2026-10-19 re-audit) ────────────────────────────────
// "DSE low oil pressure" used to be matched as ONE substring, so it found
// nothing. Brand words become a brand filter; every other word must match.
const BRAND_ALIASES: Record<string, string> = {
  dse: 'deepsea electronics', deepsea: 'deepsea electronics', comap: 'comap', woodward: 'woodward',
  smartgen: 'smartgen', powerwizard: 'cat powerwizard', datakom: 'datakom', lovato: 'lovato electric',
  siemens: 'siemens', enko: 'enko', vodia: 'volvo penta vodia',
};
// "generator", "engine" and "genset" are in nearly every title, so they are
// not search words (2026-10-27 audit: "generator overheating" listed
// Generator Over Current and Generator Under Voltage).
const STOP_WORDS = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'on', 'in', 'my', 'is', 'it', 'to', 'for', 'with', 'fault', 'code', 'alarm', 'error', 'controller', 'generator', 'genset', 'gen', 'engine', 'set', 'our', 'has', 'have', 'keeps', 'keep']);

/** Light stemming so "starting" finds "start" and "pressures" finds "pressure". */
function searchStem(w: string): string {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s')) return w.slice(0, -1);
  return w;
}

interface ParsedQuery { brand: string | null; words: string[] }
function parseWords(q: string): ParsedQuery {
  let brand: string | null = null;
  const words: string[] = [];
  for (const w of q.split(/[^a-z0-9.+-]+/).filter(Boolean)) {
    if (!brand && BRAND_ALIASES[w]) { brand = BRAND_ALIASES[w]; continue; }
    if (STOP_WORDS.has(w) || w.length < 2) continue;
    words.push(searchStem(w));
  }
  return { brand, words };
}

function haystack(c: ControllerFaultCode): string {
  return [codeKindOf(c) === 'reference' ? '' : c.code, c.title, c.description, c.model, c.category, c.subcategory].join(' ').toLowerCase();
}

export interface SearchResponse {
  query: string;
  /** The code form the query was read as, when it was a J1939 / J1587 code. */
  interpretedAs: string | null;
  filters: SearchFilters;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  results: SearchResultItem[];
  source: 'index';
  /** Why nothing was searched, when the code cannot exist (e.g. FMI above 31). */
  notice?: string;
}

// Words technicians type that the alarm titles do not use (2026-10-20 audit):
// "overcrank" found nothing although every controller has a crank-fail alarm.
// Used only when the typed word itself matches nothing.
const SEARCH_SYNONYMS: Record<string, string> = {
  overcrank: 'crank', overcranking: 'crank', 'over crank': 'crank',
  overheating: 'temperature', overheat: 'temperature', 'over heating': 'temperature',
  'no start': 'fail to start', 'wont start': 'fail to start', "won't start": 'fail to start',
  fluctuating: 'voltage', hunting: 'speed', surging: 'speed',
};

/**
 * Engine-maker fault numbers ("Cummins 111") mapped to the J1939 SPN/FMI they
 * are reported as, from the curated table (lib/data/faultCodes.ts). Without
 * this, "Cummins 111" matched SPN 111 (coolant level) — a different fault
 * (2026-10-20 audit).
 */
/*
 * Common Cummins genset fault numbers and the J1939 SPN/FMI they are reported
 * as (Cummins electronic-engine fault code tables, QSB/QSL/QSK/QSX families).
 * 2026-10-27 audit: only 111 and 115 were mapped, so 151, 143, 415, 234 and
 * 1117 returned "not found". Only mappings we are sure of are listed.
 */
const CUMMINS_TO_J1939: Record<string, string> = {
  '111': 'SPN 629 FMI 12', '115': 'SPN 612 FMI 2',
  '122': 'SPN 102 FMI 3', '123': 'SPN 102 FMI 4', '124': 'SPN 102 FMI 16',
  '135': 'SPN 100 FMI 3', '141': 'SPN 100 FMI 4', '143': 'SPN 100 FMI 18', '415': 'SPN 100 FMI 1',
  '144': 'SPN 110 FMI 3', '145': 'SPN 110 FMI 4', '146': 'SPN 110 FMI 16', '151': 'SPN 110 FMI 0',
  '153': 'SPN 105 FMI 3', '154': 'SPN 105 FMI 4', '155': 'SPN 105 FMI 0',
  '195': 'SPN 111 FMI 3', '196': 'SPN 111 FMI 4', '197': 'SPN 111 FMI 18', '235': 'SPN 111 FMI 1',
  '234': 'SPN 190 FMI 0', '689': 'SPN 190 FMI 2',
  '418': 'SPN 97 FMI 15', '428': 'SPN 97 FMI 3', '429': 'SPN 97 FMI 4',
  '441': 'SPN 168 FMI 18', '442': 'SPN 168 FMI 16',
  '1117': 'SPN 627 FMI 2', '2215': 'SPN 94 FMI 18', '2973': 'SPN 102 FMI 2',
};

const MAKER_CODE_TO_J1939: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  for (const [n, j] of Object.entries(CUMMINS_TO_J1939)) out[`cummins ${n}`] = j;
  for (const c of CURATED_ENGINE_CODES) {
    const m = /^(CUMMINS|PERKINS)-(\d+)$/i.exec(c.code);
    const j = /SPN\s*(\d+)\s*FMI\s*(\d+)/i.exec(c.title);
    if (m && j) out[`${m[1].toLowerCase()} ${m[2]}`] = `SPN ${j[1]} FMI ${j[2]}`;
    // Perkins electronic engines report the J1939 SPN number itself
    // ("Perkins 100" = SPN 100, oil pressure): every FMI of that SPN.
    else if (m && m[1].toUpperCase() === 'PERKINS') out[`perkins ${m[2]}`] = `SPN ${m[2]}`;
  }
  return out;
})();

/** A 1-2 digit number or a negative number is not a fault code (as the chat says; 2026-10-29 audit). */
function tooShortCode(q: string): boolean {
  return /^-\d+$/.test(q) || /^\d{1,2}$/.test(q);
}
/**
 * Why a J1939 / J1587 code cannot exist, or null. SAE J1939 SPNs are 19-bit
 * (0-524287) and FMIs run 0-31; neither is ever negative. "SPN -5" was read
 * as SPN 5 and FMI 45 quietly found nothing (2026-10-29 audit).
 */
export function invalidCodeReason(q: string): string | null {
  const s = (q || '').trim().toUpperCase();
  // ONE validator for search, lookup, diagnose and chat (2026-10-30 audit:
  // each path treated impossible codes differently).
  if (/\b(SPN|FMI|PID|MID)\s+-\s*\d/.test(s) || /\b(SPN|FMI|PID|MID)\s*[:#]\s*-\s*\d/.test(s) || /^-\d+$/.test(s)) {
    return 'Fault code numbers (SPN, FMI, PID, MID) are never negative. Check the code on the display.';
  }
  const fmiOk = (n: number) => (n >= 0 && n <= 21) || n === 31; // J1939-73: 22-30 reserved
  const fmiReason = (n: number) => n > 31
    ? `FMI ${n} is not possible: J1939 FMIs run from 0 to 31. Check the code on the display.`
    : `FMI ${n} is not a defined failure mode: SAE J1939-73 uses FMI 0 to 21 and 31 (22-30 are reserved). Check the code on the display.`;
  const bareFmi = /^FMI\s*[:#-]?\s*(\d+)$/.exec(s);
  if (bareFmi) {
    const n = Number(bareFmi[1]);
    return fmiOk(n)
      ? `FMI ${n} on its own is only the failure type. Give the SPN as well (for example SPN 110 FMI ${n}).`
      : fmiReason(n);
  }
  const n = normalizeCodeQuery(q);
  const m = n ? /^SPN(\d+)-(?:FMI(\d+))?$/.exec(n) : null;
  if (m && Number(m[1]) > 524287) return `SPN ${m[1]} is not possible: J1939 SPNs run from 0 to 524287. Check the code on the display.`;
  if (m && m[2] != null && !fmiOk(Number(m[2]))) return fmiReason(Number(m[2]));
  const j = n ? /^MID\d+-PID\d+-FMI(\d+)$/.exec(n) : null;
  if (j && !fmiOk(Number(j[1]))) return fmiReason(Number(j[1]));
  return null;
}
/** The text when it is a fault code (J1939/J1587 forms, maker numbers, controller codes), else null. */
export function codeLikeQuery(text: string | undefined | null): string | null {
  const t = (text || '').trim();
  if (!t || t.length > 40 || tooShortCode(t) || invalidCodeReason(t)) return null;
  if (normalizeCodeQuery(t)) return t;
  if (/^(cummins|perkins)\s*(?:fault\s*)?(?:code\s*)?\d{2,4}$/i.test(t)) return t;
  if (/^[a-z]{0,3}[- ]?\d{3,5}$/i.test(t)) return t;
  return null;
}
function emptySearch(opts: SearchOptions): SearchResponse {
  const pageSize = Math.max(1, Math.min(100, Math.floor(opts.pageSize ?? 20)));
  return {
    query: (opts.query || '').trim(), interpretedAs: null,
    filters: { brand: opts.brand, model: opts.model, severity: opts.severity, category: opts.category, verifiedOnly: opts.verifiedOnly },
    page: 1, pageSize, total: 0, totalPages: 1, results: [], source: 'index',
  };
}

export function searchIndex(opts: SearchOptions): SearchResponse {
  const invalid = invalidCodeReason(opts.query || '');
  if (invalid) return { ...emptySearch(opts), notice: invalid };
  // Nothing typed and no filter chosen is no search, not the whole library
  // led by "Emergency Stop" (2026-10-30 audit). Browsing a brand still lists it.
  if (!(opts.query || '').trim() && !opts.brand && !opts.model && !opts.category && !opts.severity) return emptySearch(opts);
  if (tooShortCode((opts.query || '').trim())) return emptySearch(opts);
  const maker = /^(cummins|perkins)\s*(?:fault\s*)?(?:code\s*)?(\d{2,4})$/i.exec((opts.query || '').trim());
  if (maker) {
    const mapped = MAKER_CODE_TO_J1939[`${maker[1].toLowerCase()} ${maker[2]}`];
    if (mapped) return { ...searchIndex({ ...opts, query: mapped }), query: (opts.query || '').trim(), interpretedAs: `${maker[1]} ${maker[2]} = ${mapped}` };
    // A maker's fault number we have not mapped is "not found", never the whole
    // catalogue: "Cummins 146" returned 896 rows led by SPN 100 (2026-10-25 audit).
    const pageSize = Math.max(1, Math.min(100, Math.floor(opts.pageSize ?? 20)));
    return {
      query: (opts.query || '').trim(), interpretedAs: null,
      filters: { brand: opts.brand, model: opts.model, severity: opts.severity, category: opts.category, verifiedOnly: opts.verifiedOnly },
      page: 1, pageSize, total: 0, totalPages: 1, results: [], source: 'index',
    };
  }
  const typed = (opts.query || '').trim();
  // Digits that are only a duration ("after 10 minutes") still make a
  // description, not a code (audit 2026-11-05).
  const durationFree = typed.replace(/\b\d+(\.\d+)?\s*(-\s*\d+\s*)?(sec\w*|min\w*|hour\w*|hrs?)\b/gi, '');
  if (typed && /[a-z]/i.test(durationFree) && !/\d/.test(durationFree) && /\d/.test(typed) && !normalizeCodeQuery(typed)) {
    const r = searchByWords(typed, opts);
    if (r.total > 0) return r;
  }
  // Words with no digits are a description, not a code: rank them with the
  // same symptom engine the chat uses, so the page and the chat agree
  // (2026-10-27 audit: "generator overheating" was right in chat and listed
  // electrical alarms on the page; "Fail to start" the other way round).
  if (typed && /[a-z]/i.test(typed) && !/\d/.test(typed) && !normalizeCodeQuery(typed)) {
    const byWords = searchByWords(typed, opts);
    // A safety notice is kept even when no alarm matches (audit 2026-11-05).
    if (byWords.total > 0 || /^SAFETY FIRST/.test(byWords.notice || '')) return byWords;
    // Technicians' words the titles do not use ("surging", "overcrank"): retry
    // with the synonym (2026-10-29 audit: "surging" found nothing anywhere).
    const lower = typed.toLowerCase();
    const alt = SEARCH_SYNONYMS[lower] ?? lower.split(/\s+/).map((w) => SEARCH_SYNONYMS[w] ?? w).join(' ');
    if (alt !== lower) return { ...searchByWords(alt, opts), query: typed, interpretedAs: `read as "${alt}"` };
    return byWords;
  }
  const syn = SEARCH_SYNONYMS[typed.toLowerCase()];
  if (syn && opts.query !== syn && searchIndexRaw({ ...opts, page: 1, pageSize: 1 }).total === 0) {
    return { ...searchIndexRaw({ ...opts, query: syn }), query: typed };
  }
  const res = searchIndexRaw(opts);
  // Controller alarm numbers in this library are our own index numbers, not
  // what a display shows, so "DSE 200" finds nothing: say what to type instead
  // of an empty list (audit 2026-11-05).
  if (res.total === 0 && /\d/.test(typed) && !normalizeCodeQuery(typed) && !res.notice) {
    return { ...res, notice: 'No alarm with that number. Most controllers (DeepSea, ComAp, SmartGen, Datakom) show the alarm NAME, such as "Low Oil Pressure Shutdown": type the words on the display. Engine ECU codes are found as SPN and FMI, e.g. "SPN 100 FMI 1".' };
  }
  return res;
}

/**
 * Text search: controller alarms ranked by the symptom engine, then any
 * J1939 reference rows whose titles carry the same words. An alarm name
 * typed exactly ("Low Oil Pressure") ranks first because title words score
 * highest in the symptom engine.
 */
function searchByWords(typed: string, opts: SearchOptions): SearchResponse {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const pageSize = Math.max(1, Math.min(100, Math.floor(opts.pageSize ?? 20)));
  // A controller brand typed with the words ("DSE low oil pressure") filters
  // the results; a brand on its own lists that brand's alarms.
  const pw = parseWords(typed.toLowerCase());
  if (pw.brand && pw.words.length === 0) return searchIndexRaw(opts);
  const words = typed.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w && !BRAND_ALIASES[w]).join(' ');
  const d = diagnoseFromSymptoms({ symptoms: [words], brand: opts.brand, model: opts.model, category: opts.category, topN: 50 });
  const core = words.split(/[^a-z0-9]+/).filter((w) => w && !STOP_WORDS.has(w)).join(' ');
  const ranked = pw.brand ? d.ranked.filter((r) => r.brand.toLowerCase() === pw.brand) : d.ranked;
  const seen = new Set(ranked.map((r) => r.id));
  const merged: SearchResultItem[] = ranked.map(({ score: _s, matchedTerms: _m, ...r }) => r);
  if (core && !pw.brand) {
    const raw = searchIndexRaw({ ...opts, query: core, page: 1, pageSize: 100 });
    // Smoke is answered by colour, not by J1939 rows that merely mention it.
    if (!/\bsmoke|alternator|winding|oil\s+in\s+(the\s+)?coolant|coolant\s+in\s+(the\s+)?oil/.test(words) && !EMERGENCIES.some(([re]) => re.test(words))) for (const r of raw.results) if (r.source === 'j1939-reference' && !seen.has(r.id)) { merged.push(r); seen.add(r.id); }
  }
  // A part named in the words leads: "crankcase pressure high" with SPN 101,
  // not oil or fuel pressure sensors (audit 2026-11-05).
  if (/\bcrankcase\b/.test(words)) {
    const cc = searchIndexRaw({ ...opts, query: 'crankcase pressure', page: 1, pageSize: 20 }).results.filter((r) => /crankcase/i.test(r.title));
    for (const r of cc.reverse()) { const i = merged.findIndex((x) => x.id === r.id); if (i >= 0) merged.splice(i, 1); merged.unshift(r); }
  }
  const filtered = opts.severity ? merged.filter((r) => r.severity === opts.severity) : merged;
  const total = filtered.length;
  // The lookup box carries what the assistant says about a hazard, and points to
  // the guide for symptoms alarms do not answer (audit 2026-10-31).
  const hazard = [...EMERGENCIES, ...STOP_CONDITIONS].filter(([re]) => re.test(words)).map(([, l]) => l);
  const guideTitle = d.guides[0]?.title;
  const notice = hazard.length ? `SAFETY FIRST: ${hazard.join(' ')}` : guideTitle ? `GUIDE: see "${guideTitle}" in the Assistant tab for this symptom.` : undefined;
  return {
    ...(notice ? { notice } : {}),
    query: typed,
    interpretedAs: null,
    filters: { brand: opts.brand, model: opts.model, severity: opts.severity, category: opts.category, verifiedOnly: opts.verifiedOnly },
    page, pageSize, total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    results: filtered.slice((page - 1) * pageSize, page * pageSize),
    source: 'index',
  };
}

function searchIndexRaw(opts: SearchOptions): SearchResponse {
  const query = (opts.query || '').trim();
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const pageSize = Math.max(1, Math.min(100, Math.floor(opts.pageSize ?? 20)));
  const q = query.toLowerCase();
  const canonical = query ? normalizeCodeQuery(query) : null;

  const base = opts.brand ? indexByBrand(opts.brand) : indexAll();
  let filtered: ControllerFaultCode[];
  const parsed = !canonical && /\s/.test(q) ? parseWords(q) : null;
  if (parsed && (parsed.brand || parsed.words.length > 1)) {
    const pool = parsed.brand ? base.filter((c) => c.brand.toLowerCase() === parsed.brand) : base;
    // Title words count first: a word at the start of a title word ("speed" in
    // "Over Speed", not in "Underspeed") says what the alarm is; prose only
    // mentions it (2026-10-25 audit: "Loss of speed signal" led with an
    // overvoltage alarm, "Over speed" listed Underspeed second).
    const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordRes = parsed.words.map((w) => new RegExp(`\\b${esc(w)}`));
    const scored = pool.map((c) => {
      const h = haystack(c);
      const t = c.title.toLowerCase();
      // At a word start: "fire" must not match "misfire" (audit 2026-10-31).
      return { c, hits: wordRes.filter((re) => re.test(h)).length, titleHits: wordRes.filter((re) => re.test(t)).length };
    });
    const need = parsed.words.length;
    const byTitle = (a: { hits: number; titleHits: number }, b: { hits: number; titleHits: number }) => b.titleHits - a.titleHits || b.hits - a.hits;
    // Every word somewhere is not enough when none of them is in the title.
    const all = scored.filter((s) => s.hits === need && (s.titleHits > 0 || need === 1)).sort(byTitle);
    // Nothing matches every word: show the closest (at least half the words,
    // and at least one of them in the title).
    const best = all.length ? all : scored.filter((s) => need > 0 && s.hits >= Math.ceil(need / 2) && s.titleHits > 0).sort(byTitle);
    filtered = (need === 0 ? pool : best.map((s) => s.c));
  } else {
    filtered = query ? base.filter((c) => matchesQuery(c, q, canonical)) : base;
  }
  filtered = applyFilters(filtered, opts);

  // Exact code first, then code-prefix matches, then controller entries before
  // the generic J1939 reference (a brand-specific description says more).
  if (q) {
    const rank = (c: ControllerFaultCode) => {
      const code = c.code.toLowerCase();
      return code === q || (canonical && code === canonical.toLowerCase()) ? 0 : code.startsWith(q) ? 1 : 2;
    };
    // "low oil pressure" should list FMI 1/17/18 (below normal) before FMI 0
    // ("above normal"); "high …" the reverse (2026-10-19 re-audit).
    const wantsLow = /\blow\b/.test(q), wantsHigh = /\bhigh\b/.test(q);
    const direction = (c: ControllerFaultCode) => {
      if (wantsLow === wantsHigh) return 0;
      const m = /FMI(\d+)$/.exec(c.code);
      if (!m) return 0;
      const fmi = Number(m[1]);
      const low = fmi === 1 || fmi === 17 || fmi === 18 || fmi === 21;
      const high = fmi === 0 || fmi === 15 || fmi === 16 || fmi === 20;
      return (wantsLow ? low : high) ? 0 : (wantsLow ? high : low) ? 2 : 1;
    };
    // Title relevance, for one word or several, with the words technicians use
    // interchangeably (2026-10-25 audit: "overheating" listed Low Coolant Level
    // and Over Current first; "loss of speed signal" led with voltage sensing;
    // "generator high voltage" led with Sync Voltage Difference).
    const qWords = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'generator', 'engine'].includes(w));
    const alts = (w: string): string[] => TITLE_EQUIV[w] ?? Object.entries(TITLE_EQUIV).find(([k]) => w.startsWith(k))?.[1] ?? [w];
    const mentionsGrid = /\b(mains|sync|bus|utility|grid|battery|batt)\b/.test(q);
    const titleScore = (c: ControllerFaultCode) => {
      const t = c.title.toLowerCase();
      let s = qWords.filter((w) => alts(w).some((a) => new RegExp(`\\b${a}`).test(t))).length;
      if (!mentionsGrid && /\b(mains|sync\w*|bus|utility|battery)\b/.test(t)) s -= 1;
      return s;
    };
    filtered = [...filtered].sort(
      (a, b) => rank(a) - rank(b) || titleScore(b) - titleScore(a) || direction(a) - direction(b) || Number(a.brand === J1939_BRAND) - Number(b.brand === J1939_BRAND),
    );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const slice = filtered.slice(start, start + pageSize).map(SLIM_FIELDS);

  return {
    query,
    interpretedAs: canonical && !canonical.endsWith('-') ? canonical : canonical ? canonical.slice(0, -1) : null,
    filters: {
      brand: opts.brand,
      model: opts.model,
      severity: opts.severity,
      category: opts.category,
      verifiedOnly: opts.verifiedOnly,
    },
    page,
    pageSize,
    total,
    totalPages,
    results: slice,
    source: 'index',
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Exact fault-code lookup
// ──────────────────────────────────────────────────────────────────────────
export interface FaultLookupResponse {
  found: boolean;
  exactMatches: (ControllerFaultCode & { codeKind: CodeKind })[];
  partialMatches: SearchResultItem[];
  matchType: 'exact' | 'partial' | 'none';
  interpretedAs: string | null;
  /** Why the code cannot exist, when it cannot (the same reason as search). */
  notice?: string;
}

export function lookupFaultCode(code: string, brand?: string): FaultLookupResponse {
  let raw = code.trim();
  const bad = raw ? invalidCodeReason(raw) : null;
  if (bad) return { found: false, exactMatches: [], partialMatches: [], matchType: 'none', interpretedAs: null, notice: bad };
  if (!raw || tooShortCode(raw)) return { found: false, exactMatches: [], partialMatches: [], matchType: 'none', interpretedAs: null };
  // The same maker-number reading as search and chat (2026-10-29 audit:
  // "Cummins 151" found nothing here while search answered SPN 110 FMI 0).
  const maker = /^(cummins|perkins)\s*(?:fault\s*)?(?:code\s*)?(\d{2,4})$/i.exec(raw);
  let makerNote: string | null = null;
  if (maker) {
    const mapped = MAKER_CODE_TO_J1939[`${maker[1].toLowerCase()} ${maker[2]}`];
    if (!mapped) return { found: false, exactMatches: [], partialMatches: [], matchType: 'none', interpretedAs: null };
    makerNote = `${maker[1]} ${maker[2]} = ${mapped}`;
    raw = mapped;
  }
  const canonical = normalizeCodeQuery(raw);
  const wanted = (canonical && !canonical.endsWith('-') ? canonical : raw).toLowerCase();
  const withKind = (c: ControllerFaultCode) => ({ ...c, codeKind: codeKindOf(c) });

  const pool = brand ? indexByBrand(brand) : indexAll();

  const byId = pool.find((c) => c.id.toLowerCase() === raw.toLowerCase());
  if (byId) return { found: true, exactMatches: [withKind(byId)], partialMatches: [], matchType: 'exact', interpretedAs: canonical };

  // Our own reference numbers (E001 ...) are not on any display, so they are
  // never "exact" matches; partial matches are whole code segments, never
  // substrings (2026-10-29 audit: E001 gave 4 brands; "42" matched SPN3242).
  const real = pool.filter((c) => codeKindOf(c) !== 'reference');
  const exact = real.filter((c) => c.code.toLowerCase() === wanted);
  const interpretedAs = makerNote ?? canonical;
  if (exact.length > 0) {
    // Brand-specific descriptions before the generic J1939 reference.
    exact.sort((a, b) => Number(a.brand === J1939_BRAND) - Number(b.brand === J1939_BRAND));
    return { found: true, exactMatches: exact.slice(0, 25).map(withKind), partialMatches: [], matchType: 'exact', interpretedAs };
  }

  const prefix = canonical && canonical.endsWith('-') ? canonical.toLowerCase() : null;
  const partial = real
    .filter((c) => (prefix ? c.code.toLowerCase().startsWith(prefix) : c.code.toLowerCase().split('-').includes(wanted)))
    .slice(0, 25)
    .map(SLIM_FIELDS);

  return {
    found: partial.length > 0,
    exactMatches: [],
    partialMatches: partial,
    matchType: partial.length > 0 ? 'partial' : 'none',
    interpretedAs,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Brand & controller catalogues
// ──────────────────────────────────────────────────────────────────────────
export interface BrandSummary {
  key: string;
  name: string;
  models: string[];
  color: string;
  totalCodes: number;
  verifiedCodes: number;
}

export function listBrandSummaries(): BrandSummary[] {
  const byBrand: Record<string, number> = {};
  const verifiedByBrand: Record<string, number> = {};
  for (const c of getAllFaultCodes()) {
    byBrand[c.brand] = (byBrand[c.brand] || 0) + 1;
    // Only entries actually checked against the maker's manual (2026-10-30
    // audit: every code was reported verified).
    if (c.verified === true) verifiedByBrand[c.brand] = (verifiedByBrand[c.brand] || 0) + 1;
  }

  return Object.entries(CONTROLLER_BRANDS).map(([key, b]) => ({
    key,
    name: b.name,
    // CONTROLLER_BRANDS is `as const`, so b.models is a readonly tuple while
    // BrandSummary.models is string[]. Copy rather than widen the interface:
    // callers already treat this as an ordinary array.
    models: [...b.models],
    color: b.color,
    totalCodes: byBrand[b.name] || 0,
    verifiedCodes: verifiedByBrand[b.name] || 0,
  }));
}

export interface ControllerSummary {
  brand: string;
  model: string;
  totalCodes: number;
  verifiedCodes: number;
}

export function listControllers(brand?: string): ControllerSummary[] {
  const pool = brand ? getFaultCodesByBrand(brand) : getAllFaultCodes();
  const map = new Map<string, ControllerSummary>();
  for (const c of pool) {
    for (const model of c.models ?? [c.model]) {
      const key = `${c.brand}::${model}`;
      let entry = map.get(key);
      if (!entry) {
        entry = { brand: c.brand, model, totalCodes: 0, verifiedCodes: 0 };
        map.set(key, entry);
      }
      entry.totalCodes++;
      if (c.verified === true) entry.verifiedCodes++;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));
}

// ──────────────────────────────────────────────────────────────────────────
// Symptom-based diagnosis
// ──────────────────────────────────────────────────────────────────────────
export interface DiagnoseInput {
  symptoms?: string[];
  brand?: string;
  model?: string;
  category?: string;
  alarmText?: string;
  topN?: number;
}

export interface RankedFault extends SearchResultItem {
  score: number;
  matchedTerms: string[];
}

/** A published Repair Centre article that diagnoses the described symptoms. */
export interface RankedGuide {
  title: string;
  url: string;
  hub: string;
  summary: string;
  score: number;
  matchedTerms: string[];
  /** Every specific word in the title or symptom list (not only the body). */
  allKeyStrong?: boolean;
}

export interface DiagnoseResponse {
  input: DiagnoseInput;
  /** Repair Centre guides for the symptoms — the primary answer for mechanical symptoms. */
  guides: RankedGuide[];
  /** Controller alarms whose descriptions match the symptoms. */
  ranked: RankedFault[];
  considered: number;
  source: 'index';
  /** Safety lines for the hazard the symptoms point at (fuel, earth, battery, overspeed, coolant, live terminals). */
  safety?: string[];
  notes: string[];
}

const STOP = new Set([
  'the', 'a', 'an', 'and', 'or', 'is', 'on', 'off', 'in', 'with', 'for', 'of', 'to', 'at', 'by', 'no',
  'not', 'has', 'have', 'after', 'before', 'when', 'while', 'engine', 'generator', 'unit', 'system',
  'will', 'wont', 'won', 'does', 'doesn', 'very', 'too', 'keeps', 'keep', 'set', 'genset', 'my', 'our',
  'it', 'its', 'then', 'than', 'from', 'are', 'was', 'been', 'being', 'can', 'cannot', 'any', 'some',
]);

/**
 * Crude English stem so "starting"/"starts"/"started" meet "start" and
 * "overheating" meets "overheat" — while "hard" no longer matches inside
 * "hardware" (matching is by whole word, not substring).
 */
function stem(w: string): string {
  let s = w;
  for (const suf of ['ing', 'ed', 'es', 's']) {
    if (s.length > suf.length + 3 && s.endsWith(suf)) { s = s.slice(0, -suf.length); break; }
  }
  // "charge"/"charging" and "smoke"/"smoking" should meet: drop a final e.
  if (s.length > 4 && s.endsWith('e')) s = s.slice(0, -1);
  return s;
}

function words(s: string): string[] {
  return s.toLowerCase().split(/[^a-z0-9]+/g).filter(Boolean).map(stem);
}

// Tokens are stemmed before the stop check, so the stop list is stemmed too
// ("engine" becomes "engin").
const STOP_STEMS = new Set([...STOP].map(stem));
/** Words of a title or text without fillers, so "Fail to Start" holds the pair (fail, start) (2026-10-27). */
function contentWords(s: string): string[] {
  return words(s).filter((t) => !STOP_STEMS.has(t));
}

function tokenize(s: string): string[] {
  // "under load" says when the symptom happens, not that something is under
  // range: it must not pull in Under Frequency / Under Voltage (2026-10-25).
  const cleaned = s.replace(/\bunder\s+(?=(?:full\s+|heavy\s+|high\s+|light\s+)?load\b)/gi, '');
  return words(cleaned).filter((t) => t.length >= 3 && !STOP_STEMS.has(t));
}

/** Adjacent pairs from each symptom phrase, e.g. "white smoke", "hard start". */
function phrasePairs(symptoms: string[]): [string, string][] {
  const out: [string, string][] = [];
  for (const s of symptoms) {
    const t = tokenize(s);
    for (let i = 0; i + 1 < t.length; i++) out.push([t[i], t[i + 1]]);
  }
  return out;
}

function containsPair(seq: string[], [a, b]: [string, string]): boolean {
  for (let i = 0; i + 1 < seq.length; i++) if (seq[i] === a && seq[i + 1] === b) return true;
  return false;
}

/** Generator-side Repair Centre hubs; solar, UPS etc. are out of scope for the Oracle. */
const GENERATOR_HUBS = new Set(['generators', 'engine-systems', 'fuel-systems', 'controllers', 'fault-codes', 'ats-changeover']);

function rankGuides(terms: string[], pairs: [string, string][], expanded: Set<string> = new Set(), dir: 'high' | 'low' | null = null): RankedGuide[] {
  // Words that say how a fault shows, not what it is, cannot carry a guide on
  // their own (2026-10-25 audit: "overspeed shutdown" led with Low Oil
  // Pressure Shutdown on the word "shutdown").
  const specific = terms.filter((x) => !GENERIC_TERMS.has(x));
  const out: (RankedGuide & { titleHit: boolean })[] = [];
  for (const a of REPAIR_ARTICLES as RepairArticle[]) {
    if (!GENERATOR_HUBS.has(a.hub)) continue;
    const title = contentWords(a.header.title);
    const sym = Object.values(a.symptoms).flat().join(' ');
    const symWords = contentWords(sym);
    const body = contentWords(a.directAnswer);
    const titleSet = new Set(title);
    const symSet = new Set(symWords);
    const bodySet = new Set(body);
    let score = 0;
    const matched: string[] = [];
    for (const t of terms) {
      let hit = false;
      if (titleSet.has(t)) { score += 4; hit = true; }
      if (symSet.has(t)) { score += 2; hit = true; }
      if (bodySet.has(t)) { score += 1; hit = true; }
      if (hit) matched.push(t);
    }
    for (const p of pairs) {
      if (containsPair(title, p)) score += 6;
      else if (containsPair(symWords, p) || containsPair(body, p)) score += 4;
    }
    // Synonyms ("fluctuating" -> unstable, hunting) count at half weight.
    for (const x of expanded) {
      if (titleSet.has(x)) score += 2;
      else if (symSet.has(x)) score += 1;
    }
    // A guide must match more than one weak word to be worth showing, and
    // must name the problem in its title or symptom list, not only in its
    // body (2026-10-25 audit: "overheating" listed Low Oil Pressure Shutdown).
    const enough = matched.length >= Math.min(2, terms.length) || score >= 6;
    const key = specific.length ? specific : terms;
    // Several specific words typed: a guide needs two of them, or one in its title.
    const keyHits = key.filter((x) => titleSet.has(x) || symSet.has(x)).length;
    const enoughKey = key.length < 2 || keyHits >= 2 || key.some((x) => titleSet.has(x));
    const strong = key.some((x) => titleSet.has(x) || symSet.has(x))
      || pairs.some((p) => containsPair(title, p) || containsPair(symWords, p))
      || [...expanded].some((x) => titleSet.has(x));
    let titleHit = key.some((x) => titleSet.has(x)) || [...expanded].some((x) => titleSet.has(x)) || pairs.some((p) => containsPair(title, p));
    // Direction: "voltage too high" is not "Produces No Voltage".
    const rawTitle = a.header.title.toLowerCase();
    // A guide about another fluid is not an answer: "low coolant level" listed
    // the low-oil-pressure guide, "ComAp Sd Water Temp" a fuel guide (2026-10-27).
    const FLUIDS = ['coolant', 'oil', 'fuel', 'water'];
    const askedFluids = FLUIDS.filter((fl) => terms.includes(fl));
    const titleFluids = FLUIDS.filter((fl) => new RegExp(`\\b${fl}\\b`).test(rawTitle));
    if (askedFluids.length && titleFluids.length && !titleFluids.some((fl) => askedFluids.includes(fl))) continue;
    if (dir === 'high' && /\b(no|low|under|loss)\b/.test(rawTitle)) { titleHit = false; score -= 6; }
    // A dip or drop is not "no voltage" (2026-10-30 re-audit m6).
    if (terms.some((x) => /^(drop|dip)/.test(x)) && /\bno voltage\b|produces no\b/.test(rawTitle)) { titleHit = false; score -= 6; }
    if (dir === 'low' && /\b(over|high)\b/.test(rawTitle)) { titleHit = false; score -= 6; }
    if (score > 0 && enough && strong && enoughKey) {
      out.push({
        title: a.header.title,
        url: `/repair-centre/${a.hub}/${a.slug}`,
        hub: a.hub,
        summary: a.directAnswer.length > 280 ? `${a.directAnswer.slice(0, 277).replace(/\s+\S*$/, '')}…` : a.directAnswer,
        score,
        matchedTerms: matched,
        titleHit,
        // Every specific word is in the title or the symptom list, not only the body.
        allKeyStrong: key.every((x) => titleSet.has(x) || symSet.has(x))
          // ...and the title is about the question: one specific word or synonym in it.
          && (key.some((x) => titleSet.has(x)) || [...expanded].some((x) => titleSet.has(x))),
      });
    }
  }
  // Guides whose title names the problem lead ("Cranks But Will Not Start"
  // before "Valve Train and Clearances" for "hard starting").
  const sorted = out.sort((x, y) => Number(y.titleHit) - Number(x.titleHit) || y.score - x.score);
  // Only guides that are about the problem: when none names it in its title,
  // at most one strong match; otherwise the named ones plus close seconds
  // (2026-10-25 audit: "loss of speed signal" listed Abnormal Noise, No
  // Voltage and Valve Train).
  const top = sorted[0]?.score ?? 0;
  // When a guide names the problem in its title, only such guides are shown
  // (2026-10-27 audit: a turbocharger guide rode along on every oil-pressure query).
  const kept = sorted.some((g) => g.titleHit)
    ? sorted.filter((g) => g.titleHit)
    : sorted.filter((g) => g.score >= 8).slice(0, 1);
  void top;
  return kept
    .slice(0, 3)
    .map(({ titleHit: _t, ...g }) => g);
}

/**
 * Phrases a client types, rewritten into the words the alarms and guides use
 * (2026-10-27 audit: "no power" matched Reverse Power, "won't start" and
 * "fail to start" found Fail to Stop first, "knocking" missed Abnormal Noise).
 */
const PHRASES: [RegExp, string][] = [
  // Wording on ComAp displays (audit 2026-10-31).
  [/\bwrn\s+oil\s+press\b/gi, 'low oil pressure warning'],
  [/\bsd\s+oil\s+press\b/gi, 'low oil pressure shutdown'],
  [/\bsd\s+water\s+temp\b/gi, 'high coolant temperature shutdown'],
  [/\b(no|zero)\s+(power|output|electricity)\b/gi, 'no voltage output excitation'],
  [/\b(no|zero|lost|loss\s+of)\s+(excitation|field)\b/gi, 'loss of excitation no voltage output'],
  [/\bshut(s|ting)?\s+(down|off)\b/gi, 'shutdown'],
  [/\b(won'?t|wont|will\s+not|cannot|can'?t|does\s+not|doesn'?t|not)\s+start(ing)?\b/gi, 'fail to start crank'],
  [/\bfail(s|ed|ure)?\s+to\s+start\b/gi, 'fail to start crank'],
  [/\b(won'?t|wont|will\s+not|does\s+not|doesn'?t)\s+stop\b/gi, 'fail to stop'],
  // Words technicians use that the guides and alarm titles do not (2026-10-29 audit:
  // "surging" found nothing anywhere).
  [/\bsurg(e|es|ing)\b/gi, 'hunting speed unstable'],
  [/\b(keeps?\s+)?(dying|dies|dead|flat)\b/gi, 'not charging low'],
  // 2026-10-30 audit: "over speed" (two words) returned over-frequency and
  // over-voltage alarms; "overheating" missed most high-temperature alarms.
  [/\bover[\s-]+speed(ing)?\b/gi, 'overspeed'],
  [/\b(alternator|winding|stator|generator\s+end)s?\s+(is\s+)?(over[\s-]?heat(ing|s|ed)?|hot|running\s+hot|too\s+hot)\b|\b(over[\s-]?heat(ing|s|ed)?|hot)\s+(alternator|winding|stator)s?\b/gi, 'alternator overload over current imbalance'],
  [/\b(over[\s-]?heat(ing|s|ed)?|running\s+hot|too\s+hot)\b/gi, 'overheat high coolant temperature'],
];
function rewritePhrases(s: string): string {
  let out = s;
  for (const [re, to] of PHRASES) out = out.replace(re, to);
  return out;
}

export function diagnoseFromSymptoms(input: DiagnoseInput): DiagnoseResponse {
  const topN = Math.max(1, Math.min(50, input.topN ?? 10));
  // The words as typed, before rewriting: hazards are matched on these (audit
  // 2026-11-05: "alternator overheating" lost its HOT ALTERNATOR line).
  const typedRaw = [...(input.symptoms || []), input.alarmText || ''].join(' ').toLowerCase();
  input = { ...input, symptoms: (input.symptoms || []).map(rewritePhrases), alarmText: input.alarmText ? rewritePhrases(input.alarmText) : input.alarmText };
  const terms = Array.from(
    new Set(
      [
        ...(input.symptoms || []).flatMap(tokenize),
        ...(input.alarmText ? tokenize(input.alarmText) : []),
      ],
    ),
  );

  // Symptom words that alarm titles do not use expand to the words they do
  // (2026-10-20 audit: "overheating" ranked Generator Over Current first and
  // "voltage fluctuating" found nothing). Expanded words score at half weight
  // and do not count towards the two-word evidence threshold on their own.
  const EXPAND: Record<string, string[]> = {
    knock: ['nois', 'abnormal'],
    nois: ['abnormal'],
    overheat: ['coolant', 'temperatur'],
    hot: ['coolant', 'temperatur'],
    overcrank: ['crank', 'fail'],
    hard: ['crank'],
    fluctuat: ['unstabl', 'frequency', 'regulation', 'regulator', 'hunt'],
    unstabl: ['frequency', 'regulation', 'regulator', 'hunt'],
    hunt: ['speed', 'governor', 'unstabl'],
    surg: ['speed', 'governor', 'unstabl'],
    // "voltage drops / dips when a load starts" is an under-voltage (2026-10-29
    // audit: it led with Battery Voltage Low, then Mains Under Voltage).
    drop: ['under', 'low'],
    dip: ['under', 'low'],
  };
  const expanded = new Set<string>();
  for (const t of terms) for (const e of EXPAND[t] || []) if (!terms.includes(e)) expanded.add(e);

  const filters: SearchFilters = {
    brand: input.brand,
    model: input.model,
    category: input.category,
  };

  // Symptom diagnosis works on the controller alarm descriptions: they carry
  // symptoms and ranked causes. The J1939 reference has neither, so it would
  // only add keyword noise here; it is reached through code lookup instead.
  const pool = input.brand ? controllersByBrand(input.brand) : controllersAll();
  const filtered = applyFilters(pool, filters);
  const phrases = [...(input.symptoms || []), ...(input.alarmText ? [input.alarmText] : [])];
  const pairs = phrasePairs(phrases);

  // No words to match is no answer, not "the first N alarms" (2026-10-27
  // audit: "!!!???" and "0" returned Emergency Stop, Controller Internal Fault…).
  if (terms.length === 0) {
    return {
      input,
      guides: [],
      ranked: [],
      considered: filtered.length,
      source: 'index',
      notes: ['No symptom words to match. Describe what the generator is doing, or type the code shown on the display.'],
    };
  }

  // Score controller alarms against the symptom terms: whole-word (stemmed)
  // matches, with the title and listed symptoms weighted above the prose, and a
  // bonus when a whole symptom phrase ("low oil pressure") appears in order.
  const wantsGenVoltage = terms.some((x) => x.startsWith('voltag')) && !terms.some((x) => x.startsWith('batter'));
  const mentionsGrid = terms.some((x) => /^(main|sync|bus|utilit|grid|kplc)/.test(x));
  const typedText = phrases.join(' ').toLowerCase();
  const wantsHighDir = /\b(high|over|too high|excess)/.test(typedText) && !/\b(low|under)\b/.test(typedText);
  const wantsLowDir = /\b(low|under(?! load)|too low|drop)/.test(typedText) && !/\b(high|over)\b/.test(typedText);
  // "No voltage" is a loss of output, not an over-voltage (audit 2026-11-05:
  // Generator Over Voltage ranked second for "no voltage output").
  const wantsNoOutput = /\b(no|zero|nil|lost|loss\s+of)\s+(ac\s+)?(voltage|output|power|excitation)\b/.test(typedText);
  // A shutdown that comes only after running for a while points at heat, fuel
  // supply, oil or overload, not at alarms that trip within seconds of starting
  // (audit 2026-11-05: "shuts down after 10 minutes" led with Overspeed).
  const delayedShutdown = /\b(shut\w*|stop\w*|trip\w*|cut\w*|die\w*|dies)\b.*\b(after|within)\s+(some\s+time|a\s+while|running|warming|\d+\s*(sec\w*|min\w*|hour\w*|hrs?|h)\b)/.test(typedText);
  if (delayedShutdown) for (const e of ['coolant', 'temperatur', 'fuel', 'overload', 'pressur']) if (!terms.includes(e)) expanded.add(e);
  const rankPool = (codes: ControllerFaultCode[]): RankedFault[] => {
    const out: RankedFault[] = [];
    for (const c of codes) {
      const title = contentWords(c.title);
      const symptomWords = contentWords((c.symptoms || []).join(' '));
      const causeWords = contentWords((c.possibleCauses || []).map((p) => p.cause).join(' '));
      const prose = contentWords(`${c.description} ${c.subcategory} ${c.category}`);
      const titleSet = new Set(title);
      const symSet = new Set(symptomWords);
      const causeSet = new Set(causeWords);
      const proseSet = new Set(prose);

      const matched: string[] = [];
      let score = 0;
      for (const t of terms) {
        let hit = false;
        if (titleSet.has(t)) { score += 4; hit = true; }
        if (symSet.has(t)) { score += 2; hit = true; }
        if (causeSet.has(t)) { score += 1; hit = true; }
        if (proseSet.has(t)) { score += 1; hit = true; }
        if (hit) matched.push(t);
      }
      let expandedHits = 0;
      for (const t of expanded) {
        if (titleSet.has(t)) { score += 2; expandedHits++; }
        else if (symSet.has(t) || proseSet.has(t)) { score += 0.5; expandedHits++; }
      }
      for (const p of pairs) {
        if (containsPair(title, p)) score += 5;
        else if (containsPair(symptomWords, p) || containsPair(prose, p)) score += 3;
      }
      // One weak word in a long description is not evidence.
      if (score === 0 || matched.length + Math.min(1, expandedHits) < Math.min(2, terms.length + Math.min(1, expanded.size))) continue;
      // An alarm must name the problem in its title or listed symptoms, not
      // only in its prose (2026-10-20).
      if (!terms.some((x) => titleSet.has(x) || symSet.has(x)) && !pairs.some((p) => containsPair(title, p)) && !([...expanded].some((x) => titleSet.has(x)))) continue;
      // A voltage question that does not mention the battery is about the
      // generator's output first.
      // Titles are stemmed ("mains" -> "main"), so test the raw title text.
      const rawTitle = c.title.toLowerCase();
      // Battery and starting alarms answer a starting problem, not a running
      // voltage dip; a fixed -10 still left "Battery Voltage Low" first for
      // "voltage drops when AC starts" (2026-10-29 audit), so scale it down.
      if (wantsGenVoltage && /\b(battery|charge|fail to start|crank)/.test(rawTitle)) score = score * 0.2 - 10;
      // A voltage question is answered by voltage alarms first (2026-10-29 audit:
      // "voltage drops when AC starts" led with Battery Low and Fail to Start).
      if (wantsGenVoltage && !/\bvoltag/.test(rawTitle)) score *= 0.4;
      // "Power Supply Voltage" is the controller's DC supply, not the
      // generator's output (2026-10-29: it led "generator voltage low").
      if (wantsGenVoltage && /\bsupply\b/.test(rawTitle) && !/\bsupply\b/.test(typedText)) score = score * 0.2 - 5;
      // A sensor-circuit fault ("... Sensor - Voltage Below Normal", J1939 FMI
      // 3/4) is not the generator's output (2026-10-30 audit: a fuel-pressure
      // sensor ranked for "generator voltage low").
      if (wantsGenVoltage && /\bsensor\b|voltage (above|below) normal/.test(rawTitle) && !/\bsensor\b/.test(typedText)) score *= 0.2;
      if (wantsGenVoltage && /\bunder[\s-]?voltage\b/.test(rawTitle) && /\b(low|drop|dip|under)\b/.test(typedText)) score *= 1.5;
      // Transformer, turbine and steam alarms are not diesel-genset faults unless
      // asked about (2026-10-29 audit: "high oil consumption" led with a Siemens
      // transformer oil alarm).
      if (/\b(transformer|turbine|steam)\b/.test(rawTitle) && !/\b(transformer|turbine|steam)\b/.test(typedText)) score -= 20;
      // Nor about the mains or synchronising bus unless the user says so
      // (2026-10-25 audit: "voltage too high" led with Sync / Mains Over Voltage).
      // Proportional, so a high-scoring mains alarm cannot outrank the
      // generator's own (2026-10-30 re-audit: mains alarms 5th-8th).
      if (!mentionsGrid && /\b(mains|sync\w*|bus|utility|grid)\b/.test(rawTitle)) score = score * 0.3 - 10;
      // A sensor-circuit fault is not the condition itself unless the user
      // says sensor (re-audit m5: "Temperature Sensor Fault" for overheating).
      if (/\bsensor\b/.test(rawTitle) && !/\bsensor\b/.test(typedText) && /temperatur|overheat|pressure|voltage|speed/.test(typedText)) score *= 0.4;
      // "Reverse power" is a specific protection, not "no power" (2026-10-27).
      if (/\breverse\b/.test(rawTitle) && !/\breverse\b/.test(typedText)) score -= 10;
      if (wantsNoOutput) {
        if (/\bover[\s-]?(voltag|excit)/.test(rawTitle)) score = score * 0.3 - 5;
        if (/\b(loss\s+of|under|fail|excit|sensing|avr|no\s+voltage)/.test(rawTitle)) score += 3;
      }
      if (delayedShutdown) {
        if (/\b(over[\s-]?speed|over[\s-]?voltag|over[\s-]?frequen|fail\s+to\s+start|emergency\s+stop|crank)/.test(rawTitle)) score = score * 0.3 - 3;
        if (/\b(coolant|temperatur|oil\s+press|fuel|overload|over[\s-]?current|air\s+filter)/.test(rawTitle)) score += 4;
      }
      // "high" favours over-/high- titles and "low" under-/low- titles.
      const tl = c.title.toLowerCase();
      const titleHigh = /\b(over|high)/.test(tl), titleLow = /\b(under|low)/.test(tl);
      if (wantsHighDir) score += titleHigh ? 3 : titleLow ? -3 : 0;
      if (wantsLowDir) score += titleLow ? 3 : titleHigh ? -3 : 0;
      // A two-word symptom ("black smoke") the alarm never mentions is a
      // weaker match than one it does.
      if (pairs.length && !pairs.some((p) => containsPair(title, p) || containsPair(symptomWords, p) || containsPair(prose, p))) score *= 0.5;
      if (score <= 0) continue; // penalised below any real match
      out.push({ ...SLIM_FIELDS(c), score, matchedTerms: matched });
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  };

  // Report matches in the words the user typed ("smoke"), not the internal
  // stems ("smok").
  const typed = new Map<string, string>();
  for (const p of phrases) for (const w of p.toLowerCase().split(/[^a-z0-9]+/g)) if (w && !typed.has(stem(w))) typed.set(stem(w), w);
  const show = (list: string[]) => list.map((t) => typed.get(t) ?? t);

  // Only guides that really answer the question: a weak top match (below 11)
  // and runners-up under 70% of the best are left out (2026-10-29 audit:
  // "earth fault" got a CAN-bus guide at 10, "fuel leak" a contamination guide
  // at 9, and a turbocharger guide rode along with oil and charging alarms).
  const guidesAll = rankGuides(terms, pairs, expanded, wantsHighDir ? 'high' : wantsLowDir ? 'low' : null);
  const GENERIC = /^(fault|failur|fail|problem|generat|engin|low|high|alarm|error|warn|issu|keep|not|no)/;
  const specific = terms.filter((x) => !GENERIC.test(x));
  const top = guidesAll[0];
  const topMatched = new Set(top?.matchedTerms ?? []);
  // A weak match must name every specific word in its title: body text alone
  // ("earth" in a CAN-bus guide, "leak" in a contamination guide) is not enough.
  void specific;
  // A problem word the user typed (leak, smoke, earth, knock) must be in the
  // guide's title: "fuel leak" got the fuel-contamination guide (2026-10-30 audit).
  // (Knock and vibration are covered by the noise guide's synonyms, so they are not listed.)
  const problemWords = ['leak', 'smoke', 'earth'].filter((w) => typedText.includes(w));
  const titleHasProblem = !top || problemWords.every((w) => top.title.toLowerCase().includes(w));
  const topOk = !!top && [...topMatched].some((x) => !GENERIC.test(x)) && titleHasProblem &&
    (top.score >= 11 || !!(top as { allKeyStrong?: boolean }).allKeyStrong);
  const guides = (topOk ? guidesAll.filter((g, i) => i === 0 || g.score >= 0.7 * top!.score) : [])
    .map((g) => ({ ...g, matchedTerms: show(g.matchedTerms) }));
  let ranked = rankPool(filtered).map((r) => ({ ...r, matchedTerms: show(r.matchedTerms) }));
  let considered = filtered.length;
  const notes = [
    'Repair Centre guides are listed first: smoke, hard starting, overheating and similar symptoms are mechanical, and a controller only shows the alarm they eventually cause.',
    'Controller alarms are matched by keyword against our hand-written alarm descriptions. Treat them as a starting point, not a confirmed fault; confirm with the controller\'s event log and the OEM manual.',
  ];

  // BRAND-FALLBACK FIX (2026-07-17 Oracle audit): the fault index is keyed by
  // CONTROLLER brand (DSE, ComAp, PowerWizard…), but users naturally type their
  // ENGINE brand (Perkins, Cummins, Volvo). That filtered the pool to empty and
  // returned zero results for common symptoms — the tool looked broken. When a
  // brand filter yields no ranked matches, retry brand-agnostically so the
  // symptom evidence still surfaces, and say why honestly.
  if (ranked.length === 0 && input.brand) {
    const allRanked = rankPool(applyFilters(controllersAll(), { model: input.model, category: input.category }))
      .map((r) => ({ ...r, matchedTerms: show(r.matchedTerms) }));
    if (allRanked.length > 0) {
      ranked = allRanked;
      considered = allRanked.length;
      notes.unshift(
        `No fault codes are indexed under the brand "${input.brand}". The fault database is organised by CONTROLLER brand (DeepSea, ComAp, CAT PowerWizard, SmartGen, Woodward, Datakom, Lovato, Siemens, ENKO, VODIA), not engine brand — results below are matched across all controllers by symptom. Identify your controller model for brand-specific codes.`,
      );
    }
  }

  // Safety lines for the hazard the symptom points at, on every answer, not
  // only on a code lookup (2026-10-30 audit: "fuel leak" had no fire warning).
  const safety: string[] = [];
  // Emergencies come first and are not left to keyword matching (audit
  // 2026-10-31: "runaway engine" and "fire in generator" had no warning).
  const emergency = EMERGENCIES.filter(([re]) => re.test(typedText) || re.test(typedRaw));
  for (const [, line] of emergency) if (!safety.includes(line)) safety.push(line);
  for (const [re, line] of STOP_CONDITIONS) if ((re.test(typedText) || re.test(typedRaw)) && !safety.includes(line)) safety.push(line);
  const addSafety = (lines: string[]) => { for (const l of lines) if (!safety.includes(l)) safety.push(l); };
  for (const [re, lines] of TOPIC_SAFETY) if (re.test(typedText) && !/voltage|current|frequency|phase|power/.test(re.source)) addSafety(lines);
  if (/overheat|coolant|radiator|temperatur|hot/.test(typedText)) addSafety(['Never open a hot radiator or expansion-tank cap: scalding coolant under pressure. Stop the engine and let it cool first.']);
  if (/no voltage|voltage|output|alternator|avr|breaker/.test(typedText)) addSafety([ISOLATE]);
  // Low oil pressure, starting and speed problems (2026-10-30 re-audit: no
  // safety line at all for "low oil pressure", the most damaging to run on).
  if (/\boil\b/.test(typedText) && /low|pressure|drop|under/.test(typedText)) addSafety([OIL_STOP]);
  // "crankcase" is not "crank" (audit 2026-11-05).
  if (/\b(start\w*|crank(s|ing|ed)?)\b/.test(typedText) && !/\bcrankcase\b/.test(typedText)) addSafety(['The set can crank or start at any moment: keep hands and clothing clear of the fan and belts, and select OFF before working on it. Batteries give off explosive gas: no sparks near them.']);
  if (/surg|hunt|speed|rpm/.test(typedText)) addSafety(['If the speed runs away (overspeed), shut down at once with the emergency stop and do not restart until the governor and fuel control are checked.']);
  if (/burn|scorch|melt|smell/.test(typedText) && /wir|cable|harness/.test(typedText)) addSafety([ISOLATE, 'Burnt wiring is a fire risk: isolate, keep a CO2 or dry-powder extinguisher at hand, and replace the damaged section before running.']);
  if (/\bleak/.test(typedText)) addSafety(['Hot oil, coolant and fuel burn and can catch fire on a hot exhaust: stop the engine and let it cool before tracing a leak, and clean spills at once.']);
  // Smoke is read from its colour (the guide), not from controller alarms:
  // only alarms about the exhaust, air intake or boost are kept (2026-10-30
  // re-audit: an unrelated fuel-rail alarm was the only "match").
  if (/\bsmoke/.test(typedText)) ranked = ranked.filter((r) => /smoke|exhaust|air filter|intake|boost|turbo/i.test(r.title));
  if (emergency.length && !/leak|spill/.test(typedText)) ranked = []; // an emergency is not a fault-finding exercise
  if (/alternator|winding/.test(typedText) && /overheat|hot|temperatur/.test(typedText)) {
    ranked = ranked.filter((r) => /alternator|winding|generator (over|high) ?temp/i.test(r.title));
    notes.unshift('Alternator overheating: check the load against the rating, blocked air inlets and screens, the cooling fan and the winding temperature sensor. Engine coolant alarms are a different fault.');
  }
  if (/oil\s+in\s+(the\s+)?coolant|coolant\s+in\s+(the\s+)?oil|mayonnaise|milky\s+oil/.test(typedText)) {
    ranked = [];
    notes.unshift('Oil and coolant mixing usually means a failed oil cooler or head gasket. Stop the engine, do not run it until the source is found, and have the oil and coolant changed after repair.');
  }
  if (/\bleak/.test(typedText)) notes.unshift('No controller alarm detects a leak directly: find it by inspection (dry the area, run the engine, look for fresh wetting). Alarms below are what a leak can eventually cause, such as a low fuel or coolant level.');

  return {
    input: { ...input, topN },
    guides,
    ranked: ranked.slice(0, topN),
    considered,
    source: 'index',
    safety,
    notes,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Categories (for filter UIs)
// ──────────────────────────────────────────────────────────────────────────
export function listCategories(): { key: string; name: string; subcategories: string[] }[] {
  return Object.entries(FAULT_CATEGORIES).map(([key, c]) => ({
    key,
    name: c.name,
    // As above: FAULT_CATEGORIES is `as const`, so this is a readonly tuple.
    subcategories: [...c.subcategories],
  }));
}
