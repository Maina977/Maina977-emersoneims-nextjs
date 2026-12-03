/**
 * J1939 SPN/FMI FAULT CODE REFERENCE
 *
 * Every modern electronic diesel genset engine we service — Cummins (QSB, QSL,
 * QSK, QSX), Caterpillar (C-series), Perkins (1200/2000/4000), Volvo Penta
 * (TAD), Deutz (TCD), Doosan, MTU, John Deere, Weichai — reports faults over a
 * SAE J1939 CAN bus as a Suspect Parameter Number (SPN) plus a Failure Mode
 * Identifier (FMI). This is the code a technician actually reads off the
 * controller or a service tool, which is why it belongs in a diagnostic
 * database in a way that invented per-brand identifiers never can.
 *
 * WHY THIS IS ACCURATE AND COPYRIGHT-SAFE
 * =======================================
 * - SPN and FMI numbers are industry-standard numeric identifiers published in
 *   SAE J1939-71 (parameters) and J1939-73 (diagnostics). Numbers are facts.
 * - The meaning of a fault is COMPOSITIONAL BY DESIGN: the SPN names the
 *   parameter, the FMI names the failure mode. "SPN 100 / FMI 1" means the
 *   engine oil pressure parameter is valid but below its normal operating
 *   range, most severe. That is the standard's own semantics, not an
 *   invention, and any engineer can verify it against their service tool.
 * - Every description, cause and remedy below is written in our own words.
 *   Nothing is transcribed from an OEM service manual.
 * - Severity is derived from the FMI's own defined severity class — never from
 *   the digits of a code number.
 *
 * SCOPE AND HONESTY
 * =================
 * 2026-10-18: SPN 609, 615, 634, 638, 640, 644, 1043 and 1132 were removed —
 * their names could not be confirmed against a published J1939 source. Add an
 * SPN back only with its J1939-71 / J1939DA definition in hand.
 *
 * Only SPNs whose parameter definition is well established are listed, and each
 * SPN is paired only with the FMIs that are physically meaningful for it: a
 * pressure sensor can read high, low, open-circuit or short-circuit; it cannot
 * meaningfully report "abnormal update rate" in the same way a network address
 * can. Where a manufacturer overlays its own proprietary code on top of the
 * J1939 pair, the OEM manual remains authoritative and the UI says so.
 */

export interface J1939FaultCode {
  code: string;          // canonical "SPN 100 / FMI 1"
  spn: number;
  fmi: number;
  brand: string;         // 'J1939 (all electronic diesel engines)'
  model: string;
  category: string;
  severity: 'info' | 'warning' | 'critical' | 'shutdown';
  title: string;
  description: string;
  causes: string[];
  remedies: string[];
  /** Safety warnings to show before any check (2026-10-27 audit: none on any J1939 row). */
  safety: string[];
}

/** SAE J1939-73 failure mode identifiers. */
interface FmiDef {
  fmi: number;
  label: string;
  meaning: string;
  severity: 'info' | 'warning' | 'critical' | 'shutdown';
  kind: 'range' | 'electrical' | 'signal' | 'device';
  causes: string[];
  remedies: string[];
}

const FMI: FmiDef[] = [
  { fmi: 0, label: 'Above normal — most severe', meaning: 'The measurement is trustworthy and is above the normal operating range, at the most severe level.', severity: 'critical', kind: 'range',
    causes: ['Genuine over-range condition in the monitored system', 'Loss of regulation or control of the parameter', 'Restriction, blockage or overload driving the value up'],
    remedies: ['Treat as a real over-range event until measurement is disproved', 'Compare the broadcast value against an independent gauge or meter', 'Correct the underlying system condition before clearing'] },
  { fmi: 1, label: 'Below normal — most severe', meaning: 'The measurement is trustworthy and is below the normal operating range, at the most severe level.', severity: 'critical', kind: 'range',
    causes: ['Genuine under-range condition in the monitored system', 'Loss of supply, level or pressure feeding the parameter', 'Leakage or consumption exceeding supply'],
    remedies: ['Treat as a real under-range event until measurement is disproved', 'Verify with an independent instrument before dismissing as a sensor fault', 'Correct the underlying system condition before clearing'] },
  { fmi: 2, label: 'Data erratic or incorrect', meaning: 'The signal is present but implausible or unstable.', severity: 'warning', kind: 'signal',
    causes: ['Intermittent connector or harness fault', 'Electrical interference on the sensor circuit', 'Sensor beginning to fail'],
    remedies: ['Inspect and reseat the connector; check for corrosion and spread pins', 'Wiggle-test the harness while monitoring live data', 'Check screen/shield continuity and separation from power cabling'] },
  { fmi: 3, label: 'Voltage above normal or shorted high', meaning: 'The circuit voltage is higher than the valid measuring window.', severity: 'warning', kind: 'electrical',
    causes: ['Signal wire shorted to a supply voltage', 'Open circuit on the sensor return/ground', 'Failed sensor with an internal short to supply'],
    remedies: ['Disconnect the sensor and re-read: a value pinned high with the sensor unplugged points at the harness', 'Check the sensor ground/return for continuity', 'Inspect for chafing where the loom crosses metalwork'] },
  { fmi: 4, label: 'Voltage below normal or shorted low', meaning: 'The circuit voltage is lower than the valid measuring window.', severity: 'warning', kind: 'electrical',
    causes: ['Signal wire shorted to ground or chassis', 'Open circuit on the sensor supply', 'Failed sensor with an internal short to ground'],
    remedies: ['Disconnect the sensor and re-read to separate harness from sensor', 'Verify the sensor supply voltage is present at the connector', 'Inspect for a trapped or pinched loom'] },
  { fmi: 5, label: 'Current below normal or open circuit', meaning: 'Less current is flowing than expected, or the circuit is open.', severity: 'warning', kind: 'electrical',
    causes: ['Broken conductor or disconnected plug', 'Failed actuator, solenoid or injector winding', 'Corroded terminal raising circuit resistance'],
    remedies: ['Measure the winding resistance of the driven device against its specification', 'Check continuity end to end with the connector released', 'Clean and re-terminate corroded pins'] },
  { fmi: 6, label: 'Current above normal or grounded circuit', meaning: 'More current is flowing than expected, or the circuit is grounded.', severity: 'critical', kind: 'electrical',
    causes: ['Short to ground in the driven circuit', 'Shorted actuator, solenoid or injector winding', 'Chafed harness contacting the block or frame'],
    remedies: ['Isolate the driven device and re-test to separate device from harness', 'Do not repeatedly reset a grounded output — the driver stage can be damaged', 'Inspect harness routing at every clamp and pass-through'] },
  { fmi: 7, label: 'Mechanical system not responding', meaning: 'The actuator was commanded but the system did not respond as expected.', severity: 'critical', kind: 'device',
    causes: ['Seized, stuck or obstructed mechanism', 'Linkage or drive failure between actuator and load', 'Actuator electrically healthy but mechanically failed'],
    remedies: ['Confirm the actuator is receiving its command with a service tool', 'Check the mechanism moves freely by hand where it is safe to do so', 'Inspect for contamination, carbon build-up or wear at the moving element'] },
  { fmi: 8, label: 'Abnormal frequency or pulse width', meaning: 'A frequency or pulse-width signal is outside its expected pattern.', severity: 'warning', kind: 'signal',
    causes: ['Damaged tone wheel, reluctor or trigger teeth', 'Incorrect sensor air gap', 'Interference on the speed or timing circuit'],
    remedies: ['Inspect the trigger wheel for damaged or missing teeth and for debris', 'Set the sensor air gap to the engine specification', 'Route the signal pair away from injector and starter cabling'] },
  { fmi: 9, label: 'Abnormal update rate', meaning: 'Expected messages are arriving too slowly or not at all.', severity: 'warning', kind: 'signal',
    causes: ['Intermittent CAN communication with the source device', 'Source module powering down or resetting', 'Bus loading or wiring fault'],
    remedies: ['Check power and ground at the source module', 'Verify bus termination is 60 ohms across CAN-H and CAN-L with power off', 'Look for a device that resets under vibration or load'] },
  { fmi: 10, label: 'Abnormal rate of change', meaning: 'The value moved faster than the system considers physically plausible.', severity: 'warning', kind: 'signal',
    causes: ['Intermittent connection producing signal jumps', 'Sensor failing intermittently', 'Genuine rapid transient in the system'],
    remedies: ['Log live data through a start and load cycle to capture the event', 'Inspect connectors for intermittent contact under vibration', 'Establish whether a real transient explains the change before replacing parts'] },
  { fmi: 11, label: 'Root cause not known', meaning: 'A fault is detected but the controller cannot classify it.', severity: 'warning', kind: 'device',
    causes: ['Fault outside the controller diagnostic model', 'Multiple simultaneous faults confusing the diagnosis', 'Marginal condition at a detection threshold'],
    remedies: ['Record all active and inactive codes before clearing anything', 'Resolve clearly-identified faults first, then re-assess', 'Consult the OEM service tool for the manufacturer-specific detail'] },
  { fmi: 12, label: 'Bad device or component', meaning: 'The device reports itself as failed.', severity: 'critical', kind: 'device',
    causes: ['Internal hardware failure of the module or sensor', 'Supply voltage excursion damaging the device', 'Water ingress or thermal damage'],
    remedies: ['Check supply voltage quality and grounding at the device', 'Inspect for moisture ingress and heat damage', 'Replace the device where self-test continues to fail'] },
  { fmi: 13, label: 'Out of calibration', meaning: 'The device is functioning but its calibration is outside limits.', severity: 'warning', kind: 'device',
    causes: ['Calibration lost or never performed after replacement', 'Component drift with age', 'Wrong calibration file loaded'],
    remedies: ['Re-run the calibration procedure with the correct service tool', 'Verify the calibration part number matches the engine build', 'Replace the component if it will not hold calibration'] },
  { fmi: 14, label: 'Special instructions', meaning: 'A manufacturer-specific condition; the OEM manual defines it.', severity: 'warning', kind: 'device',
    causes: ['Condition defined by the engine manufacturer rather than the standard'],
    remedies: ['Refer to the OEM service documentation for this SPN and FMI combination', 'Do not assume a generic meaning for this failure mode'] },
  { fmi: 15, label: 'Above normal — least severe', meaning: 'Trustworthy measurement above normal, at the least severe level. An early warning.', severity: 'info', kind: 'range',
    causes: ['Early drift above the normal band', 'Operating condition approaching a limit'],
    remedies: ['Record and trend the value rather than reacting immediately', 'Investigate at the next scheduled service if the trend continues'] },
  { fmi: 16, label: 'Above normal — moderately severe', meaning: 'Trustworthy measurement above normal, at a moderate level.', severity: 'warning', kind: 'range',
    causes: ['Sustained operation above the normal band', 'Developing restriction, overload or cooling deficiency'],
    remedies: ['Reduce load and investigate before the condition escalates', 'Verify the value independently, then address the system cause'] },
  { fmi: 17, label: 'Below normal — least severe', meaning: 'Trustworthy measurement below normal, at the least severe level. An early warning.', severity: 'info', kind: 'range',
    causes: ['Early drift below the normal band', 'Level or supply beginning to fall'],
    remedies: ['Record and trend the value', 'Check levels and supply at the next scheduled service'] },
  { fmi: 18, label: 'Below normal — moderately severe', meaning: 'Trustworthy measurement below normal, at a moderate level.', severity: 'warning', kind: 'range',
    causes: ['Sustained operation below the normal band', 'Developing leak, consumption or supply restriction'],
    remedies: ['Investigate before the condition reaches the most-severe threshold', 'Verify independently, then correct the supply or leak'] },
  { fmi: 19, label: 'Received network data in error', meaning: 'The value arrived over the network but was flagged invalid by its sender.', severity: 'warning', kind: 'signal',
    causes: ['Source module reporting its own sensor fault', 'CAN bus errors corrupting the message', 'Mismatched software between modules'],
    remedies: ['Diagnose the SOURCE module rather than the receiving one', 'Check bus health and termination', 'Verify module software levels are compatible'] },
  { fmi: 20, label: 'Data drifted high', meaning: 'The value has moved gradually above where it should sit.', severity: 'warning', kind: 'signal',
    causes: ['Sensor ageing and drifting', 'Increasing circuit resistance from corrosion', 'Slowly developing system condition'],
    remedies: ['Compare against an independent instrument', 'Clean and re-terminate connections before condemning the sensor', 'Trend the value across several runs'] },
  { fmi: 21, label: 'Data drifted low', meaning: 'The value has moved gradually below where it should sit.', severity: 'warning', kind: 'signal',
    causes: ['Sensor ageing and drifting', 'Poor ground reference for the sensor circuit', 'Slowly developing system condition'],
    remedies: ['Compare against an independent instrument', 'Verify the sensor ground reference against the engine block', 'Trend the value across several runs'] },
  { fmi: 31, label: 'Condition exists', meaning: 'The named condition is present. Used where the condition is itself the message.', severity: 'warning', kind: 'device',
    causes: ['The stated condition is genuinely active'],
    remedies: ['Address the named condition directly', 'Confirm with live data that the condition is still present'] },
];

/** Suspect Parameter Numbers grouped by subsystem, with the FMIs that are meaningful for each. */
interface SpnDef {
  spn: number;
  name: string;
  category: string;
  note: string;
  /** Note for a below-normal reading (FMI 1/17/18/21), when it differs. */
  noteLow?: string;
  /** Note for an above-normal reading (FMI 0/15/16/20), when it differs. */
  noteHigh?: string;
  /** The note describes the code itself, so keep it for every FMI (e.g. SPN 612 = Cummins 115). */
  noteAlways?: boolean;
  fmis: number[];
}

/*
 * Parameter-specific causes and checks for the codes technicians meet most,
 * by direction (2026-10-27 audit: every J1939 row showed the FMI's generic
 * text, e.g. "Genuine over-range condition in the monitored system").
 * Written from standard diesel-generator practice in our own words.
 */
interface SpnGuidance { causes: string[]; checks: string[] }
const SPN_GUIDANCE: Record<number, { high?: SpnGuidance; low?: SpnGuidance }> = {
  // Critical and shutdown readings that still showed the FMI's generic causes
  // (audit 2026-11-05). Standard diesel-generator practice, in our own words.
  98: { low: {
    causes: ['Oil leak: sump plug, filter seal, gaskets, turbo oil lines', 'Oil burnt through worn rings, valve guides or the turbo seals', 'Oil not topped up after a service', 'Level sensor dirty or failed'],
    checks: ['Stop the engine, wait a few minutes, then read the dipstick with the set level', 'Look under and around the engine for leaks', 'Compare oil added against running hours to measure consumption'],
  } },
  175: { high: {
    causes: ['Engine overloaded or running hot', 'Oil cooler blocked or its coolant side fouled', 'Low oil level or the wrong grade', 'Coolant temperature also high (cooling system problem)'],
    checks: ['Reduce the load and compare with coolant temperature', 'Check the oil level and grade', 'Inspect and clean the oil cooler'],
  } },
  109: { low: {
    causes: ['Coolant leak: hoses, clamps, radiator core or pump seal', 'Pressure cap not sealing', 'Head gasket leak pushing gas into the coolant', 'Low coolant level'],
    checks: ['Let the engine cool before opening the cap; then check the level', 'Pressure-test the cooling system and the cap', 'Look for bubbles in the expansion tank (gasket leak)'],
  } },
  157: { low: {
    causes: ['Blocked fuel filters or water in the fuel', 'Air in the fuel or a failing lift pump', 'Low tank or a restricted fuel pickup', 'High-pressure pump worn, or rail pressure relief valve leaking', 'Injector leaking back to the return'],
    checks: ['Check the tank level and the water separator', 'Change the fuel filters and bleed the system', 'Measure supply pressure to the high-pressure pump', 'Have the injector back-leak tested by a fuel-system specialist'],
  } },
  1349: { low: {
    causes: ['Blocked fuel filters or air in the fuel', 'High-pressure pump worn on this bank', 'Rail pressure relief valve leaking', 'Injector on this bank leaking back'],
    checks: ['Change the filters and bleed the system', 'Compare rail 1 and rail 2 pressures', 'Have the injector back-leak tested by a fuel-system specialist'],
  } },
  164: { low: {
    causes: ['Low oil level or aerated oil feeding the injection pump', 'Injection pressure regulator valve sticking', 'High-pressure oil pump worn', 'Leak in the high-pressure oil rail or an injector O-ring'],
    checks: ['Check the oil level and condition', 'Check the injection pressure regulator', 'Leak-test the high-pressure oil circuit with a specialist tool'],
  } },
  173: { high: {
    causes: ['Engine overloaded', 'Air filter or intake restricted', 'Exhaust restricted (silencer, aftertreatment)', 'Injector or timing fault causing poor combustion', 'Turbocharger or intercooler fault'],
    checks: ['Reduce the load and compare with the rating', 'Check the air filter restriction indicator', 'Check exhaust back-pressure', 'Compare cylinder exhaust temperatures to find a bad injector'],
  } },
  1180: { high: {
    causes: ['Engine overloaded', 'Air filter or intake restricted', 'Intercooler blocked or leaking boost', 'Poor combustion from injectors or timing', 'Exhaust restricted'],
    checks: ['Reduce the load', 'Check the air filter and intake for restriction', 'Check boost pressure and the intercooler', 'Check exhaust back-pressure'],
  } },
  3251: { high: {
    causes: ['Particulate filter loaded with soot (regeneration not completing)', 'Long running at light load, so the filter never gets hot enough', 'Ash build-up needing filter cleaning', 'Pressure sensor lines blocked or swapped'],
    checks: ['Run a controlled regeneration under load if the controller allows it', 'Check the sensor lines for blockage', 'Have the filter cleaned or replaced if regeneration does not clear it'],
  } },
  3719: { high: {
    causes: ['Regeneration not completing: too little load or too short running', 'Excess soot from poor combustion (injectors, air filter)', 'Regeneration inhibited by a switch or another fault'],
    checks: ['Run the set under load, or start a manual regeneration', 'Clear any fault that inhibits regeneration first', 'Check the air filter and injectors if soot builds quickly'],
  } },
  1136: { high: {
    causes: ['Engine room or canopy too hot (poor ventilation)', 'ECU mounted near a hot surface or its cooling plate blocked', 'Fuel used to cool the ECU running hot or low'],
    checks: ['Check room ventilation and canopy louvres', 'Check the ECU cooling plate and mounting', 'Check fuel level and fuel temperature'],
  } },
  412: { high: {
    causes: ['EGR cooler fouled with soot', 'EGR cooler coolant flow low', 'EGR valve stuck open'],
    checks: ['Check coolant flow and level', 'Inspect and clean the EGR cooler', 'Check the EGR valve for sticking'],
  } },
  101: { high: {
    causes: ['Blow-by from worn piston rings or liners', 'Crankcase breather blocked or frozen', 'Turbocharger seal leaking into the crankcase', 'Overheating or a hot spot causing scuffing'],
    checks: ['Stop the engine if the pressure keeps rising: there is a risk of a crankcase explosion', 'Check and clear the breather', 'Measure blow-by and check the turbo for oil leaks', 'Do a compression or leak-down test'],
  } },
  104: { low: {
    causes: ['Low engine oil level or pressure', 'Turbo oil feed line blocked, kinked or leaking', 'Oil filter blocked', 'Sensor or wiring fault'],
    checks: ['Stop the engine: a turbo without oil fails in seconds', 'Check engine oil level and pressure', 'Inspect the turbo oil feed and drain lines'],
  } },
  110: {
    high: {
      causes: ['Radiator core blocked by dust or debris, or hot air recirculating to the radiator', 'Low coolant from a leak (hoses, pump seal, core)', 'Fan belt slipping or broken, or fan not engaging', 'Thermostat stuck closed or water pump failing', 'Engine overloaded, or a hot enclosure with poor ventilation'],
      checks: ['Let the engine cool before opening anything; then check the coolant level in the expansion tank', 'Inspect the radiator fins for blockage and the room or canopy for hot-air recirculation', 'Check the fan belt tension and the fan', 'Compare the reading with an independent thermometer on the outlet housing', 'Check the load against the set rating'],
    },
    low: {
      causes: ['Thermostat stuck open or missing', 'Engine running cold or lightly loaded, or a cold ambient', 'Sensor or wiring fault reading low'],
      checks: ['Compare with an independent thermometer once the engine is warm', 'Check the thermostat if the engine never reaches normal temperature under load'],
    },
  },
  100: {
    low: {
      causes: ['Low oil level, or a leak', 'Oil diluted with fuel or coolant, or the wrong grade', 'Blocked oil filter or pickup screen', 'Worn oil pump or bearings, or a stuck relief valve', 'Faulty sender (confirm with a mechanical gauge)'],
      checks: ['Stop the engine; check the oil level on the dipstick with the set level', 'Smell and look at the oil for fuel or coolant contamination', 'Fit a mechanical gauge and compare with the displayed pressure', 'Change the filter if it is overdue'],
    },
    high: {
      causes: ['Cold oil just after a start', 'Relief valve stuck closed', 'Wrong oil grade', 'Sensor or wiring fault'],
      checks: ['Re-check once the engine is at operating temperature', 'Compare with a mechanical gauge before replacing parts'],
    },
  },
  190: {
    high: {
      causes: ['Sudden loss of load (breaker trip or load rejection)', 'Governor or actuator fault, or a sticking fuel rack', 'Wrong speed setting or controller configuration', 'Speed signal reading high (sensor or wiring)'],
      checks: ['Do not restart until the cause is found: an overspeed can destroy the engine and alternator', 'Check the governor, actuator and fuel linkage for free movement', 'Check the speed setting and the controller event log for what happened at the trip'],
    },
    low: {
      causes: ['Load above what the engine can carry', 'Fuel starvation: blocked filters, air in the fuel, failing lift pump, low tank', 'Slow or faulty governor or actuator', 'Air intake restriction'],
      checks: ['Check the load against the rating', 'Check fuel filters, the water separator and the tank level; bleed air from the fuel system', 'Check the air filter restriction indicator'],
    },
  },
  111: {
    low: {
      causes: ['Coolant leak: hoses, clamps, radiator core, water pump seal', 'Head gasket leaking coolant into the oil or exhaust', 'Coolant level sensor dirty or failed'],
      checks: ['Let the engine cool before opening the cap; then check the level', 'Look for leaks and wet patches, and check the oil for a milky appearance', 'Find the leak; a repeating low-level alarm is not a top-up task'],
    },
  },
  97: {
    high: {
      causes: ['Water in the fuel from tank condensation, a leaking tank or a contaminated delivery', 'Water separator full and not drained'],
      checks: ['Drain the water separator until clean fuel flows', 'Check the tank bottom for water and its vents and fill cap for leaks', 'Replace the fuel filters if water has passed them'],
    },
  },
  168: {
    low: {
      causes: ['Battery charger or alternator not charging', 'Old or sulphated battery', 'Loose or corroded battery terminals', 'Parasitic drain while standing'],
      checks: ['Measure the battery voltage at rest and while charging', 'Check the charger or charge alternator output and its fuse', 'Clean and tighten the terminals; load-test the battery'],
    },
    high: {
      causes: ['Charger or alternator regulator over-charging', 'Wrong charger setting for the battery type'],
      checks: ['Measure the charging voltage against the battery maker\'s limit', 'Check the regulator or charger setting'],
    },
  },
  94: {
    low: {
      causes: ['Blocked primary fuel filter or water separator', 'Air leak on the suction side', 'Failing lift pump', 'Low tank level or a closed valve'],
      checks: ['Replace or check the fuel filters and drain the separator', 'Check suction-side fittings for air leaks and bleed the system', 'Check the tank level and every valve between tank and engine'],
    },
  },
  102: {
    low: {
      causes: ['Leak in the charge-air pipework or charge-air cooler', 'Turbocharger damaged or its controls faulty', 'Blocked air filter'],
      checks: ['Check the charge-air hoses and clamps for leaks under load', 'Check the air filter restriction', 'Inspect the turbocharger for shaft play and oil leaks'],
    },
    high: {
      causes: ['Wastegate or variable-geometry control stuck', 'Boost sensor or wiring fault'],
      checks: ['Check the wastegate or VGT actuator movement', 'Compare with a gauge on the intake manifold'],
    },
  },
  105: {
    high: {
      causes: ['Charge-air cooler blocked or dirty', 'Hot engine room or enclosure air', 'High load in a high ambient temperature'],
      checks: ['Clean the charge-air cooler fins', 'Check the room or canopy ventilation and hot-air recirculation'],
    },
  },
};

/** Safety warnings by parameter and direction ('any' = every FMI). */
export const COOL_DOWN = 'Do not open the radiator or expansion-tank cap while the engine is hot: the coolant is under pressure and can scald. Stop the engine and let it cool first.';
const SPN_SAFETY: Record<number, { high?: string[]; low?: string[]; any?: string[] }> = {
  110: { any: [COOL_DOWN] },
  111: { any: [COOL_DOWN] },
  109: { any: [COOL_DOWN] },
  100: { low: ['Stop the engine: running with low oil pressure can destroy the bearings in minutes. Do not restart until the cause is found.'] },
  98: { low: ['Stop the engine and check the oil level before running it again.'] },
  190: { high: ['Do not restart after an overspeed until the governor, actuator and fuel control are checked.'] },
  168: { any: ['Batteries give off explosive gas: no sparks or flames near them, and disconnect the negative lead first.'] },
  97: { any: ['Collect drained fuel and water in a container; do not drain it onto the ground.'] },
};

/** Severity set by the code's meaning rather than the FMI class (key `spn-fmi`). */
const SEVERITY_OVERRIDE: Record<string, J1939FaultCode['severity']> = {
  // Cummins 115: both speed/position signals lost, the engine stops or will not start.
  '612-2': 'critical',
};

const RANGE_AND_ELEC = [0, 1, 2, 3, 4, 15, 16, 17, 18];
const ACTUATOR = [2, 5, 6, 7, 11, 12, 13, 31];
const SPEED = [0, 1, 2, 8, 10, 12, 16, 18];
const NETWORK = [2, 9, 12, 13, 19, 31];

const SPN: SpnDef[] = [
  // Lubrication
  { spn: 100, name: 'Engine Oil Pressure', category: 'Lubrication', note: 'Check the sender and its wiring against a mechanical gauge before replacing parts.', noteLow: 'Low oil pressure is a shutdown condition on a diesel engine — never run on to investigate. Check the oil level first, then confirm with a mechanical gauge.', noteHigh: 'High oil pressure is usually a cold start, a sensor fault or a stuck relief valve.', fmis: RANGE_AND_ELEC },
  { spn: 98, name: 'Engine Oil Level', category: 'Lubrication', note: 'Read with the set stopped and level; a running reading is not comparable.', fmis: RANGE_AND_ELEC },
  { spn: 175, name: 'Engine Oil Temperature', category: 'Lubrication', note: 'Rising oil temperature with normal coolant temperature points at the oil cooler or excessive load.', fmis: RANGE_AND_ELEC },
  // Cooling
  { spn: 110, name: 'Engine Coolant Temperature', category: 'Cooling', note: 'On a genset, sustained high coolant temperature is usually a ventilation or radiator restriction problem rather than an engine fault.', fmis: RANGE_AND_ELEC },
  { spn: 111, name: 'Engine Coolant Level', category: 'Cooling', note: 'A repeating low-level alarm is a leak, not a top-up task.', fmis: RANGE_AND_ELEC },
  { spn: 109, name: 'Engine Coolant Pressure', category: 'Cooling', note: 'Loss of pressure points at the cap, hoses or the core.', fmis: RANGE_AND_ELEC },
  // Fuel
  { spn: 94, name: 'Fuel Delivery Pressure', category: 'Fuel', note: 'Check the primary filter and water separator before the pump.', fmis: RANGE_AND_ELEC },
  { spn: 97, name: 'Water In Fuel Indicator', category: 'Fuel', note: 'Drain the separator and investigate tank condensation and storage practice.', noteHigh: 'Water has been detected in the fuel: drain the water separator, then find where the water is coming from (tank condensation, a leaking tank or a contaminated delivery).', fmis: [0, 3, 4, 15, 16, 31] },
  { spn: 174, name: 'Fuel Temperature', category: 'Fuel', note: 'Hot fuel returning to a day tank reduces power and reveals return-line routing faults.', fmis: RANGE_AND_ELEC },
  { spn: 157, name: 'Injector Metering Rail 1 Pressure', category: 'Fuel', note: 'Common-rail pressure faults can be supply, control valve or relief valve related.', fmis: RANGE_AND_ELEC },
  { spn: 1347, name: 'Fuel Pump Pressurizing Assembly 1', category: 'Fuel', note: 'Control-side fault on the high-pressure pump.', fmis: ACTUATOR },
  { spn: 1348, name: 'Fuel Pump Pressurizing Assembly 2', category: 'Fuel', note: 'Control-side fault on the second pressurizing assembly where fitted.', fmis: ACTUATOR },
  { spn: 5571, name: 'High Pressure Common Rail Fuel Pressure Relief Valve', category: 'Fuel', note: 'An open relief valve dumps rail pressure and causes power loss.', fmis: [7, 11, 31] },
  { spn: 183, name: 'Engine Fuel Rate', category: 'Fuel', note: 'Useful for trending consumption against load rather than as a fault in isolation.', fmis: [2, 9, 19] },
  // Air and boost
  { spn: 102, name: 'Intake Manifold 1 Pressure (Boost)', category: 'Air Intake', note: 'Compare the reading with a gauge on the intake manifold before replacing the sensor.', noteLow: 'Low boost with black smoke points at the turbo, its controls or an intake leak.', noteHigh: 'High boost points at a stuck wastegate or VGT control.', fmis: RANGE_AND_ELEC },
  { spn: 105, name: 'Intake Manifold 1 Temperature', category: 'Air Intake', note: 'High intake temperature reduces available power and is often a charge-air-cooler or room-ventilation issue.', fmis: RANGE_AND_ELEC },
  { spn: 107, name: 'Air Filter 1 Differential Pressure', category: 'Air Intake', note: 'Rising differential pressure is the correct trigger for filter replacement, not the calendar.', fmis: RANGE_AND_ELEC },
  { spn: 106, name: 'Air Inlet Pressure', category: 'Air Intake', note: 'Compare against barometric pressure at site altitude.', fmis: RANGE_AND_ELEC },
  { spn: 172, name: 'Air Inlet Temperature', category: 'Air Intake', note: 'On a genset this largely reflects engine-room ventilation.', fmis: RANGE_AND_ELEC },
  { spn: 108, name: 'Barometric Pressure', category: 'Air Intake', note: 'Affects derating at altitude; a wrong reading skews fuelling.', fmis: RANGE_AND_ELEC },
  { spn: 1172, name: 'Turbocharger 1 Compressor Inlet Temperature', category: 'Air Intake', note: 'Used in charge-air and derate calculations.', fmis: RANGE_AND_ELEC },
  { spn: 1188, name: 'Turbocharger 1 Wastegate Drive', category: 'Air Intake', note: 'Control-side fault on boost regulation.', fmis: ACTUATOR },
  { spn: 641, name: 'Variable Geometry Turbocharger Actuator', category: 'Air Intake', note: 'VGT actuators fail both electrically and mechanically — distinguish the two before replacing.', fmis: ACTUATOR },
  // Exhaust
  { spn: 173, name: 'Exhaust Gas Temperature', category: 'Exhaust', note: 'High EGT indicates overload, poor combustion or restricted exhaust.', fmis: RANGE_AND_ELEC },
  { spn: 3242, name: 'Aftertreatment 1 DPF Intake Temperature', category: 'Exhaust', note: 'Applies to Tier 4 / Stage IV engines with particulate filters.', fmis: RANGE_AND_ELEC },
  { spn: 3246, name: 'Aftertreatment 1 DPF Outlet Temperature', category: 'Exhaust', note: 'Compared against inlet temperature to assess regeneration.', fmis: RANGE_AND_ELEC },
  { spn: 3251, name: 'Aftertreatment 1 DPF Differential Pressure', category: 'Exhaust', note: 'The primary indicator of soot loading and blockage.', fmis: RANGE_AND_ELEC },
  { spn: 3719, name: 'Aftertreatment 1 DPF Soot Load Percent', category: 'Exhaust', note: 'Drives regeneration demand and derate.', fmis: [0, 15, 16, 31] },
  { spn: 4364, name: 'Aftertreatment 1 SCR Conversion Efficiency', category: 'Exhaust', note: 'Low efficiency points at dosing, catalyst condition or reductant quality.', fmis: [1, 17, 18, 31] },
  // Speed and position
  { spn: 190, name: 'Engine Speed', category: 'Speed & Position', note: 'Overspeed is a shutdown event and must be investigated before restarting.', noteHigh: 'Overspeed is a shutdown event and must be investigated before restarting: check the governor, actuator and fuel rack, and any sudden loss of load.', noteLow: 'Underspeed usually means the engine cannot hold speed: overload, fuel starvation (filters, air in the fuel, lift pump) or a slow governor or actuator. Check the load first, then the fuel supply.', fmis: SPEED },
  { spn: 636, name: 'Engine Position Sensor', category: 'Speed & Position', note: 'A failed position signal typically prevents starting entirely.', fmis: [2, 3, 4, 5, 6, 8, 10, 12] },
  { spn: 637, name: 'Engine Timing Sensor', category: 'Speed & Position', note: 'Check air gap and trigger wheel condition before replacing the sensor.', fmis: [2, 3, 4, 5, 6, 8, 10, 12] },
  { spn: 612, name: 'System Diagnostic Code #2 (Cummins: engine speed/position signals)', category: 'Speed & Position', note: 'Cummins reports fault 115, both speed/position signals lost, on this SPN: the engine stops or cranks but will not start. Check both sensors, their air gaps and the harness.', noteAlways: true, fmis: [2] },
  { spn: 723, name: 'Engine Speed Sensor 2', category: 'Speed & Position', note: 'Backup speed signal; loss of both stops the engine.', fmis: [2, 3, 4, 5, 6, 8, 10, 12] },
  // Electrical supply
  { spn: 168, name: 'Battery Potential / Power Input 1', category: 'Electrical', note: 'On standby sets, charging faults are the most common cause of a failure to start on demand.', fmis: RANGE_AND_ELEC },
  { spn: 158, name: 'Keyswitch Battery Potential', category: 'Electrical', note: 'Distinguish switched supply problems from main battery condition.', fmis: RANGE_AND_ELEC },
  { spn: 620, name: '5 Volt DC Supply', category: 'Electrical', note: 'A collapsed sensor supply produces multiple simultaneous sensor faults — diagnose the supply first.', fmis: [3, 4, 12] },
  { spn: 1079, name: 'Sensor Supply Voltage 1', category: 'Electrical', note: 'Shorted sensor harness commonly pulls this rail down.', fmis: [3, 4, 12] },
  { spn: 1080, name: 'Sensor Supply Voltage 2', category: 'Electrical', note: 'Isolate sensors one at a time to find the short.', fmis: [3, 4, 12] },
  { spn: 627, name: 'Power Supply (ECU)', category: 'Electrical', note: 'Voltage excursions here damage control electronics over time.', fmis: [2, 3, 4, 12] },
  { spn: 677, name: 'Start Relay / Starter Motor Relay', category: 'Starting', note: 'Distinguish relay drive faults from starter and battery condition.', fmis: ACTUATOR },
  { spn: 729, name: 'Inlet Air Heater 1', category: 'Starting', note: 'Cold-start aid; failure shows as hard starting and white smoke when cold.', fmis: ACTUATOR },
  { spn: 626, name: 'Start Enable Device 1', category: 'Starting', note: 'The cold-start aid (intake heater, glow plugs or ether injection). A fault shows as hard starting and white smoke when cold.', fmis: ACTUATOR },
  // Controller and network
  { spn: 629, name: 'Controller 1 (Engine ECU)', category: 'Control', note: 'A self-reported controller fault should not be cleared without recording the history first.', fmis: [2, 11, 12, 13, 31] },
  { spn: 630, name: 'Calibration Memory', category: 'Control', note: 'Verify the calibration matches the engine build after any module replacement.', fmis: [2, 12, 13, 31] },
  { spn: 639, name: 'J1939 Network 1', category: 'Control', note: 'Check termination is 60 ohms across the bus with power off before chasing modules.', fmis: NETWORK },
  { spn: 1569, name: 'Engine Protection Torque Derate', category: 'Control', note: 'A derate is a symptom — find the protecting fault that caused it.', fmis: [31] },
  { spn: 611, name: 'System Diagnostic Code 1', category: 'Control', note: 'Often indicates an injector harness short on many engine families.', fmis: [3, 4, 31] },
  { spn: 1136, name: 'Engine ECU Temperature', category: 'Control', note: 'High ECU temperature indicates a mounting or engine-room cooling problem.', fmis: RANGE_AND_ELEC },
  // Injectors
  { spn: 651, name: 'Injector Cylinder 1', category: 'Injection', note: 'Cylinder 1 injector: the FMI says whether it is the circuit or the injector itself.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 652, name: 'Injector Cylinder 2', category: 'Injection', note: 'Electrical fault on the cylinder 2 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 653, name: 'Injector Cylinder 3', category: 'Injection', note: 'Electrical fault on the cylinder 3 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 654, name: 'Injector Cylinder 4', category: 'Injection', note: 'Electrical fault on the cylinder 4 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 655, name: 'Injector Cylinder 5', category: 'Injection', note: 'Electrical fault on the cylinder 5 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 656, name: 'Injector Cylinder 6', category: 'Injection', note: 'Electrical fault on the cylinder 6 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 633, name: 'Fuel Control Valve', category: 'Injection', note: 'Metering control on the high-pressure pump.', fmis: ACTUATOR },
  // EGR
  { spn: 411, name: 'EGR Differential Pressure', category: 'Emissions', note: 'Applies to engines fitted with exhaust gas recirculation.', fmis: RANGE_AND_ELEC },
  { spn: 412, name: 'EGR Temperature', category: 'Emissions', note: 'High EGR temperature suggests cooler fouling.', fmis: RANGE_AND_ELEC },
  { spn: 2791, name: 'EGR Valve Control', category: 'Emissions', note: 'Carbon build-up causes mechanical sticking that reads as a control fault.', fmis: ACTUATOR },
  // Ambient
  { spn: 171, name: 'Ambient Air Temperature', category: 'Ambient', note: 'Used in derate calculations; a wrong reading affects available power.', fmis: RANGE_AND_ELEC },

  // ── Lubrication and crankcase ──────────────────────────────────────────────
  { spn: 101, name: 'Crankcase Pressure', category: 'Lubrication', note: 'Rising crankcase pressure is the classic indicator of ring or liner blow-by.', fmis: RANGE_AND_ELEC },
  { spn: 104, name: 'Turbocharger Lube Oil Pressure', category: 'Lubrication', note: 'Turbo bearing failures usually begin as an oil supply problem.', fmis: RANGE_AND_ELEC },

  // ── Fuel system ───────────────────────────────────────────────────────────
  { spn: 96, name: 'Fuel Level 1', category: 'Fuel', note: 'On standby sets a level fault often masks a theft or leak problem rather than a sender fault.', fmis: RANGE_AND_ELEC },
  { spn: 38, name: 'Fuel Level 2', category: 'Fuel', note: 'Second tank or day-tank level where fitted.', fmis: RANGE_AND_ELEC },
  { spn: 156, name: 'Injector Timing Rail 1 Pressure', category: 'Fuel', note: 'Applies to engines with a separate timing rail.', fmis: RANGE_AND_ELEC },
  { spn: 1349, name: 'Injector Metering Rail 2 Pressure', category: 'Fuel', note: 'Second rail on larger V-configuration engines.', fmis: RANGE_AND_ELEC },
  { spn: 164, name: 'Injection Control Pressure', category: 'Fuel', note: 'Hydraulically actuated injection systems regulate this actively.', fmis: RANGE_AND_ELEC },
  { spn: 632, name: 'Fuel Shutoff Valve', category: 'Fuel', note: 'A failed shutoff valve prevents starting or prevents stopping — both are serious.', fmis: ACTUATOR },
  { spn: 250, name: 'Engine Total Fuel Used', category: 'Fuel', note: 'Cumulative counter, useful for consumption trending against load.', fmis: [2, 9, 19] },

  // ── Air, boost and turbocharger ───────────────────────────────────────────
  { spn: 103, name: 'Turbocharger 1 Speed', category: 'Air Intake', note: 'Overspeed or erratic turbo speed precedes bearing failure.', fmis: RANGE_AND_ELEC },
  { spn: 132, name: 'Engine Air Mass Flow Rate', category: 'Air Intake', note: 'Used for fuelling and emissions control; a drifting reading skews both.', fmis: RANGE_AND_ELEC },
  { spn: 1127, name: 'Turbocharger 1 Boost Pressure', category: 'Air Intake', note: 'Compare against the engine spec card at full load.', fmis: RANGE_AND_ELEC },
  { spn: 1176, name: 'Turbocharger 1 Compressor Inlet Pressure', category: 'Air Intake', note: 'A low reading points at intake restriction upstream of the turbo.', fmis: RANGE_AND_ELEC },
  { spn: 1180, name: 'Turbocharger 1 Turbine Inlet Temperature', category: 'Exhaust', note: 'The most direct indicator of thermal overload on the turbine.', fmis: RANGE_AND_ELEC },
  { spn: 1184, name: 'Turbocharger 1 Turbine Outlet Temperature', category: 'Exhaust', note: 'Compared with inlet temperature to assess turbine work.', fmis: RANGE_AND_ELEC },
  { spn: 2629, name: 'Turbocharger 1 Compressor Outlet Temperature', category: 'Air Intake', note: 'High outlet temperature with normal boost suggests compressor inefficiency.', fmis: RANGE_AND_ELEC },
  { spn: 52, name: 'Engine Intercooler Temperature', category: 'Air Intake', note: 'Charge-air cooling directly limits available power in hot engine rooms.', fmis: RANGE_AND_ELEC },

  // ── Exhaust and aftertreatment ────────────────────────────────────────────
  { spn: 1209, name: 'Exhaust Gas Pressure', category: 'Exhaust', note: 'High back-pressure raises EGT and fuel consumption; check silencer and ducting.', fmis: RANGE_AND_ELEC },
  { spn: 3241, name: 'Aftertreatment 1 Exhaust Gas Temperature 1', category: 'Exhaust', note: 'Upstream aftertreatment temperature measurement.', fmis: RANGE_AND_ELEC },
  { spn: 3216, name: 'Aftertreatment 1 Intake NOx', category: 'Exhaust', note: 'Feeds SCR dosing; a drifting sensor causes over- or under-dosing.', fmis: RANGE_AND_ELEC },
  { spn: 3226, name: 'Aftertreatment 1 Outlet NOx', category: 'Exhaust', note: 'Used to verify conversion efficiency.', fmis: RANGE_AND_ELEC },
  { spn: 3720, name: 'Aftertreatment 1 DPF Ash Load Percent', category: 'Exhaust', note: 'Ash does not burn off in regeneration — high ash means service cleaning.', fmis: [0, 15, 16, 31] },
  { spn: 1761, name: 'Aftertreatment 1 DEF Tank Level', category: 'Exhaust', note: 'Running a DEF tank empty triggers an operator inducement derate.', fmis: RANGE_AND_ELEC },
  { spn: 3031, name: 'Aftertreatment 1 DEF Tank Temperature', category: 'Exhaust', note: 'DEF freezes below about minus 11 degrees C; tank heating matters in cold sites.', fmis: RANGE_AND_ELEC },
  { spn: 4334, name: 'Aftertreatment 1 DEF Doser Absolute Pressure', category: 'Exhaust', note: 'Dosing pressure faults are commonly crystallisation in the injector.', fmis: RANGE_AND_ELEC },
  { spn: 3361, name: 'Aftertreatment 1 DEF Dosing Unit', category: 'Exhaust', note: 'Control-side fault on the dosing unit.', fmis: ACTUATOR },
  { spn: 3556, name: 'Aftertreatment 1 Hydrocarbon Doser', category: 'Exhaust', note: 'Used to raise exhaust temperature for regeneration.', fmis: ACTUATOR },
  { spn: 5246, name: 'Aftertreatment SCR Operator Inducement Severity', category: 'Exhaust', note: 'Indicates an active emissions-related derate; find the originating fault.', fmis: [0, 15, 16, 31] },
  { spn: 4094, name: 'NOx Limits Exceeded — Derate', category: 'Exhaust', note: 'A derate is a consequence; diagnose the aftertreatment fault behind it.', fmis: [31] },
  { spn: 2659, name: 'EGR Mass Flow Rate', category: 'Emissions', note: 'Low flow usually means a fouled cooler or a stuck valve.', fmis: RANGE_AND_ELEC },
  { spn: 27, name: 'EGR Valve Position', category: 'Emissions', note: 'Position feedback disagreeing with command indicates sticking.', fmis: RANGE_AND_ELEC },
  { spn: 81, name: 'Particulate Trap Inlet Pressure', category: 'Exhaust', note: 'Rising inlet pressure indicates loading or blockage.', fmis: RANGE_AND_ELEC },

  // ── Load, torque and speed control ────────────────────────────────────────
  { spn: 92, name: 'Engine Percent Load At Current Speed', category: 'Load', note: 'The number to check before accepting a customer report of low power.', fmis: [0, 2, 9, 16, 19] },
  { spn: 513, name: 'Actual Engine Percent Torque', category: 'Load', note: 'Compare against demanded torque to identify a derate.', fmis: [2, 9, 19] },
  { spn: 512, name: 'Driver Demand Engine Percent Torque', category: 'Load', note: 'The commanded value from the governing device.', fmis: [2, 9, 19] },
  { spn: 515, name: 'Engine Desired Operating Speed', category: 'Speed & Position', note: 'Mismatch against actual speed indicates a governing problem.', fmis: [2, 9, 19] },
  { spn: 189, name: 'Engine Rated Speed', category: 'Speed & Position', note: 'Configuration parameter; a wrong value affects the whole control model.', fmis: [2, 13, 19] },
  { spn: 188, name: 'Engine Idle Speed', category: 'Speed & Position', note: 'Configuration parameter for the low idle point.', fmis: [2, 13, 19] },
  { spn: 3464, name: 'Engine Throttle Actuator Control', category: 'Control', note: 'Distinguish an electrical actuator fault from a mechanically stuck throttle.', fmis: ACTUATOR },

  // ── Misfire and combustion ────────────────────────────────────────────────
  { spn: 1322, name: 'Engine Misfire — Multiple Cylinders', category: 'Injection', note: 'Multiple-cylinder misfire points at fuel supply or air rather than one injector.', fmis: [7, 11, 31] },
  { spn: 1323, name: 'Engine Misfire — Cylinder 1', category: 'Injection', note: 'Single-cylinder misfire: injector, compression or valve clearance on that cylinder.', fmis: [7, 11, 31] },
  { spn: 1324, name: 'Engine Misfire — Cylinder 2', category: 'Injection', note: 'Single-cylinder misfire: injector, compression or valve clearance on that cylinder.', fmis: [7, 11, 31] },
  { spn: 1325, name: 'Engine Misfire — Cylinder 3', category: 'Injection', note: 'Single-cylinder misfire: injector, compression or valve clearance on that cylinder.', fmis: [7, 11, 31] },
  { spn: 1326, name: 'Engine Misfire — Cylinder 4', category: 'Injection', note: 'Single-cylinder misfire: injector, compression or valve clearance on that cylinder.', fmis: [7, 11, 31] },
  { spn: 1327, name: 'Engine Misfire — Cylinder 5', category: 'Injection', note: 'Single-cylinder misfire: injector, compression or valve clearance on that cylinder.', fmis: [7, 11, 31] },
  { spn: 1328, name: 'Engine Misfire — Cylinder 6', category: 'Injection', note: 'Single-cylinder misfire: injector, compression or valve clearance on that cylinder.', fmis: [7, 11, 31] },
  { spn: 657, name: 'Injector Cylinder 7', category: 'Injection', note: 'Electrical fault on the cylinder 7 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 658, name: 'Injector Cylinder 8', category: 'Injection', note: 'Electrical fault on the cylinder 8 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 659, name: 'Injector Cylinder 9', category: 'Injection', note: 'Electrical fault on the cylinder 9 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 660, name: 'Injector Cylinder 10', category: 'Injection', note: 'Electrical fault on the cylinder 10 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 661, name: 'Injector Cylinder 11', category: 'Injection', note: 'Electrical fault on the cylinder 11 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },
  { spn: 662, name: 'Injector Cylinder 12', category: 'Injection', note: 'Electrical fault on the cylinder 12 injector circuit.', fmis: [2, 5, 6, 7, 11, 12] },

  // ── Electrical, charging and starting ─────────────────────────────────────
  { spn: 167, name: 'Charging System Potential', category: 'Electrical', note: 'A charge-fail alarm on a standby set is the most common reason it will not start on demand.', fmis: RANGE_AND_ELEC },
  { spn: 678, name: 'ECU 8 Volt DC Supply', category: 'Electrical', note: 'Another sensor supply rail; a short pulls several sensors down together.', fmis: [3, 4, 12] },
  { spn: 3509, name: 'Sensor Supply Voltage 1', category: 'Electrical', note: 'Diagnose the rail before replacing the sensors that report faults on it.', fmis: [3, 4, 12] },
  { spn: 3510, name: 'Sensor Supply Voltage 2', category: 'Electrical', note: 'Diagnose the rail before replacing the sensors that report faults on it.', fmis: [3, 4, 12] },
  { spn: 3511, name: 'Sensor Supply Voltage 3', category: 'Electrical', note: 'Diagnose the rail before replacing the sensors that report faults on it.', fmis: [3, 4, 12] },
  { spn: 3597, name: 'ECU Power Output Supply Voltage 1', category: 'Electrical', note: 'Supply feeding driven outputs from the controller.', fmis: [3, 4, 12] },
  { spn: 676, name: 'Glow Plug Relay', category: 'Starting', note: 'Cold-start aid relay; failure shows as hard starting and white smoke.', fmis: ACTUATOR },
  { spn: 1675, name: 'Engine Starter Mode', category: 'Starting', note: 'Reports the starting state; useful when diagnosing a failure to crank.', fmis: [2, 9, 19, 31] },
  { spn: 1081, name: 'Engine Wait To Start Lamp', category: 'Starting', note: 'Indicates pre-heat in progress on cold-start systems.', fmis: [2, 3, 4, 31] },

  // ── Protection, lamps and status ──────────────────────────────────────────
  { spn: 1109, name: 'Engine Protection System Approaching Shutdown', category: 'Protection', note: 'A warning that a protective shutdown is imminent — act before it trips.', fmis: [31] },
  { spn: 1110, name: 'Engine Protection System Has Shutdown Engine', category: 'Protection', note: 'The engine was stopped by its own protection. Find the originating fault before restarting.', fmis: [31] },
  { spn: 970, name: 'Engine Auxiliary Shutdown Switch', category: 'Protection', note: 'External shutdown input; check the field wiring and the device driving it.', fmis: [2, 3, 4, 11, 31] },
  { spn: 971, name: 'Engine External Fuel Derate Input', category: 'Protection', note: 'External request to reduce fuelling; verify the requesting device.', fmis: [2, 3, 4, 11, 31] },
  { spn: 1237, name: 'Engine Shutdown Override Switch', category: 'Protection', note: 'Override circuits must be proven before they are relied upon in an emergency.', fmis: [2, 3, 4, 11, 31] },
  { spn: 623, name: 'Red Stop Lamp', category: 'Protection', note: 'Indicates a stop-now condition is active.', fmis: [3, 4, 5, 6, 11, 31] },
  { spn: 624, name: 'Amber Warning Lamp', category: 'Protection', note: 'Indicates a non-critical fault is active.', fmis: [3, 4, 5, 6, 11, 31] },
  { spn: 1213, name: 'Malfunction Indicator Lamp', category: 'Protection', note: 'Emissions-related fault indicator on regulated engines.', fmis: [3, 4, 5, 6, 11, 31] },

  // ── Cooling auxiliaries ───────────────────────────────────────────────────
  { spn: 647, name: 'Engine Fan Clutch Output', category: 'Cooling', note: 'A fan that will not engage presents as overheating under load only.', fmis: ACTUATOR },
  { spn: 975, name: 'Engine Fan Speed', category: 'Cooling', note: 'Compare commanded against actual fan speed when investigating overheating.', fmis: RANGE_AND_ELEC },

  // ── Controller, memory and network ────────────────────────────────────────
  { spn: 628, name: 'Program Memory', category: 'Control', note: 'Memory faults after a firmware operation usually mean an interrupted flash.', fmis: [2, 12, 13, 31] },
  { spn: 631, name: 'Calibration Module', category: 'Control', note: 'Verify the calibration part number matches the engine build.', fmis: [2, 12, 13, 31] },
  { spn: 625, name: 'Proprietary Data Link', category: 'Control', note: 'Manufacturer-specific link between modules.', fmis: NETWORK },
  { spn: 1231, name: 'J1939 Network 2', category: 'Control', note: 'Second CAN segment; check termination independently of network 1.', fmis: NETWORK },
  { spn: 1235, name: 'J1939 Network 3', category: 'Control', note: 'Third CAN segment where fitted.', fmis: NETWORK },
  { spn: 234, name: 'Software Identification', category: 'Control', note: 'Mismatched software between modules causes intermittent, hard-to-trace faults.', fmis: [2, 13, 19, 31] },
  { spn: 247, name: 'Engine Total Hours of Operation', category: 'Control', note: 'The number every maintenance and overhaul decision should reference.', fmis: [2, 9, 19] },
];

/*
 * Severity for "most severe" readings (FMI 0 high / FMI 1 low) depends on the
 * parameter AND the direction (2026-10-19 re-audit): every FMI 0/1 used to be
 * "shutdown", so a low barometric or battery reading looked like an engine
 * protection trip, and high oil pressure carried the low-pressure warning.
 */
const SHUTDOWN_WHEN_LOW = new Set([100, 111, 98]);   // oil pressure, coolant level, oil level
const SHUTDOWN_WHEN_HIGH = new Set([110, 190]);      // coolant temperature, engine speed (overspeed)
/** Measurements that inform fuelling or derating but do not protect the engine. */
const ADVISORY_SPN = new Set([108, 171, 172, 106, 1172, 96, 38, 168, 158, 174, 183, 250, 92]);

/** Coolant and oil temperature: the only temperatures a thermostat controls. */
const THERMOSTAT_SPN = new Set([110, 175]);
/** Data links. */
const NETWORK_SPN = new Set([639, 1231, 1235, 625]);
/** Driven devices: injectors, valves, relays and actuators. */
const ACTUATOR_SPN = new Set([651, 652, 653, 654, 655, 656, 657, 658, 659, 660, 661, 662, 633, 632, 677, 676, 2791, 1188, 641, 3464, 647, 729, 626, 1347, 1348, 5571, 3361, 3556]);
/** Directions that are harmful but not normally an automatic shutdown. */
const CRITICAL_WHEN_HIGH = new Set([173, 175, 1136, 101, 3251, 3719, 1180, 412]);
const CRITICAL_WHEN_LOW = new Set([94, 157, 104, 109, 1349, 164]);
const HIGH_FMI = [0, 15, 16];
const LOW_FMI = [1, 17, 18];
const HIGH_WORDS = /\b(high|rising|sustained|overload|back-?pressure|overspeed|over-?temperature|overheat\w*|overboost)\b/i;
const LOW_WORDS = /\b(low|leak\w*|loss|consumption|drop\w*|starv\w*|underspeed)\b/i;

/**
 * The note must fit the failure mode (2026-10-25 audit): a sensor-signal FMI
 * on SPN 190 said "Overspeed is a shutdown event", an erratic coolant signal
 * talked about radiator restriction, and coolant level ABOVE normal said "a
 * repeating low-level alarm is a leak".
 */
function noteFor(s: SpnDef, f: FmiDef, isHigh: boolean, isLow: boolean, isTemp: boolean): string {
  if (s.noteAlways) return s.note;
  if (isHigh) {
    if (s.noteHigh) return s.noteHigh;
    if (!LOW_WORDS.test(s.note)) return s.note;
    return 'Confirm the reading with an independent gauge; if it is real, find what is driving the value above its normal range before clearing.';
  }
  if (isLow) {
    if (s.noteLow) return s.noteLow;
    if (!HIGH_WORDS.test(s.note)) return s.note;
    return isTemp && THERMOSTAT_SPN.has(s.spn)
      ? 'A low reading usually means a stuck-open or missing thermostat, a sensor or wiring fault, or a cold or lightly loaded engine. Check with an independent thermometer before replacing parts.'
      : isTemp
      ? 'A below-normal temperature here is most often cold weather, a light load or a sensor or wiring fault. Check with an independent thermometer before replacing parts.'
      : 'A below-normal reading on this parameter is most often a sensor, wiring or reference fault. Verify with an independent gauge before replacing parts.';
  }
  if (f.fmi === 31) return s.note;
  const name = s.name.toLowerCase();
  // Data links: a communication fault, not a reading to check with a gauge.
  if (NETWORK_SPN.has(s.spn) || f.fmi === 9 || f.fmi === 19) {
    return `A communication fault on ${name}: check the CAN wiring and connectors, the two 120-ohm terminators (60 ohms across the bus with power off) and whether the sending module is powered.`;
  }
  // Driven devices (injectors, valves, relays, actuators): the circuit or the device.
  if (ACTUATOR_SPN.has(s.spn)) {
    if (f.fmi === 7) return `The ${name} was commanded but did not respond: check it for sticking, seizure, contamination or a broken linkage before replacing electrical parts.`;
    if (f.kind === 'electrical' || f.kind === 'signal') return `A fault in the ${name} circuit: measure the device's resistance against its specification and check the harness and connector for opens, shorts and corrosion.`;
  }
  if (f.kind === 'electrical' || f.kind === 'signal') {
    return `This reports a fault in the ${name} signal or its circuit, not a confirmed high or low value. Check the wiring and sensor, and confirm the actual value with an independent gauge or meter before acting on it.`;
  }
  return HIGH_WORDS.test(s.note) || LOW_WORDS.test(s.note) ? '' : s.note;
}

function build(): J1939FaultCode[] {
  const out: J1939FaultCode[] = [];
  for (const s of SPN) {
    for (const f of FMI) {
      if (!s.fmis.includes(f.fmi)) continue;

      // Severity follows the FMI class, then — for real over/under-range
      // readings — the parameter and the direction that actually harms the
      // engine (2026-10-25 audit: high oil pressure, water-in-fuel and coolant
      // level ABOVE normal were "critical/trip"; SPN 100 FMI 17 was "info").
      const isHigh = HIGH_FMI.includes(f.fmi);
      const isLow = LOW_FMI.includes(f.fmi);
      const isTemp = /temperature/i.test(s.name);
      let severity = f.severity;
      if (isHigh || isLow) {
        const protect = (isLow && SHUTDOWN_WHEN_LOW.has(s.spn)) || (isHigh && SHUTDOWN_WHEN_HIGH.has(s.spn));
        const harmful = (isLow && CRITICAL_WHEN_LOW.has(s.spn)) || (isHigh && CRITICAL_WHEN_HIGH.has(s.spn));
        const most = f.fmi === 0 || f.fmi === 1, moderate = f.fmi === 16 || f.fmi === 18;
        if (protect) severity = most ? 'shutdown' : moderate ? 'critical' : 'warning';
        else if (harmful) severity = most ? 'critical' : 'warning';
        else severity = most || moderate ? 'warning' : 'info';
        if (ADVISORY_SPN.has(s.spn) && severity !== 'info') severity = 'warning';
      }
      // "Has shut down" is a shutdown and "approaching shutdown" is critical (2026-10-20 audit).
      if (f.fmi === 31 && s.spn === 1110) severity = 'shutdown';
      if (f.fmi === 31 && s.spn === 1109) severity = 'critical';
      severity = SEVERITY_OVERRIDE[`${s.spn}-${f.fmi}`] ?? severity;
      const note = noteFor(s, f, isHigh, isLow, isTemp);
      // Parameter-specific causes and checks for a real high/low reading.
      const guide = isHigh ? SPN_GUIDANCE[s.spn]?.high : isLow ? SPN_GUIDANCE[s.spn]?.low : undefined;
      const sf = SPN_SAFETY[s.spn];
      const safety = [...(sf?.any ?? []), ...((isHigh && sf?.high) || []), ...((isLow && sf?.low) || [])];

      out.push({
        code: `SPN ${s.spn} / FMI ${f.fmi}`,
        spn: s.spn,
        fmi: f.fmi,
        brand: 'J1939 (all electronic diesel engines)',
        model: 'Cummins, Caterpillar, Perkins, Volvo Penta, Deutz, Doosan, MTU, John Deere, Weichai',
        category: s.category,
        severity,
        title: `${s.name} — ${f.label}`,
        description: `${s.name}: ${f.meaning} ${note}`,
        causes: guide ? guide.causes
          : isLow && isTemp && THERMOSTAT_SPN.has(s.spn) ? ['Thermostat stuck open or missing', 'Sensor or wiring fault reading low', 'Engine running cold, unloaded or in low ambient temperature']
          : isLow && isTemp ? ['Cold ambient conditions or a light load', 'Sensor or wiring fault reading low'] : f.causes,
        remedies: guide ? guide.checks : f.remedies,
        safety,
      });
    }
  }
  return out;
}

export const J1939_FAULT_CODES: J1939FaultCode[] = build();
export const J1939_FAULT_CODE_COUNT = J1939_FAULT_CODES.length;
export const J1939_SPN_COUNT = SPN.length;
export const J1939_FMI_COUNT = FMI.length;

/**
 * The FMI failure modes in our own words (label + meaning), for the cited fault-code lookup
 * (lib/generator-oracle/safety/citedCodes.ts, 2026-11-29). Each FMI number is traced to public
 * sources in data/generator-oracle/references/j1939-public-sources-2026-11-29.json.
 */
export const J1939_FMI_TEXT: ReadonlyArray<{ fmi: number; label: string; meaning: string }> = FMI.map(({ fmi, label, meaning }) => ({ fmi, label, meaning }));
