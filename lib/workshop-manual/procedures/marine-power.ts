/**
 * Boat AC power: inverter-charger, variable-speed DC generator and permanent-magnet generator (PMG)
 * (2026-12-14, yachts directive: "inverters, PMG, marine variable-speed DC generator + inverter").
 * Generic for the type: settings, limits and fault codes come from the unit's own manual.
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

export const MARINE_POWER_PROCEDURES: Procedure[] = [
  {
    id: 'marine-ac-power',
    title: 'Boat AC power: inverter-charger, variable-speed DC generator and PMG',
    area: 'marine',
    families: ['marine'],
    when: [
      'Inverter shuts down, alarms or will not run a load',
      'Charger not charging, or charging slowly',
      'AC loads drop out when shore power or the generator comes on or goes off',
      'Variable-speed generator runs but the battery bank does not charge',
      'RCD trips only while inverting, or only on shore power',
    ],
    tools: [
      'True-RMS multimeter',
      'DC clamp ammeter',
      'Infrared thermometer',
      'Insulation tester (only with the electronics disconnected)',
      'Low-resistance meter for the PMG windings',
      'Insulated tools',
      'The unit\'s manual and the record of its settings',
    ],
    safety: [
      'An inverter-charger is an AC source: its output is live whenever it is inverting, even with shore power off. Switch it off at its own switch and isolate the battery before working on the AC side.',
      'The capacitor bank holds charge after the battery is isolated: wait the time on the label and measure before touching.',
      'A PMG makes voltage whenever its shaft turns: stop the engine before opening the controller or the generator terminal box.',
      'Battery banks deliver very high fault currents: insulated tools, and rings and watches off.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Read the fault or alarm code on the remote panel and look it up in the unit\'s own manual before changing anything.',
        'Battery voltage at the unit\'s own DC terminals, under load. Low there but not at the battery means a bad cable, lug or fuse holder: the low-battery shutdown is the symptom, not the fault.',
        'Check the battery type and charge voltages set in the unit against the battery maker\'s figures. A wrong battery-type setting undercharges or overcharges the bank.',
        'Shore or generator AC at the unit\'s input: voltage and frequency must sit inside the window set in the unit. A supply that wanders outside it is rejected, and the unit keeps inverting.',
        'Earth-neutral bond: while inverting with shore power disconnected, neutral to earth at an outlet reads near 0 V and live to earth about 230 V. A floating or odd live-to-earth reading means the unit is not bonding. An RCD that trips in one mode only points here.',
        'Variable-speed generator: read the controller\'s DC output current and the engine speed together. High speed with low current points at the PMG or the rectifier; low speed with low current is normal when the bank is nearly full or the charge limit is set low.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Heat sink, fan and grilles: clean dust and salt off. The fan must run when the unit is hot. High-temperature shutdowns are usually airflow.',
        'DC cables and lugs under load with the infrared thermometer: a lug hotter than its cable is a bad crimp or a loose bolt.',
        'PMG, engine stopped and the leads disconnected from the rectifier: the three phase-to-phase resistances (U-V, V-W, W-U) must match each other. Running at a steady speed, the three open-circuit phase voltages must match.',
        'Insulation test of the PMG winding or the AC wiring only with the rectifier, controller and inverter disconnected: the test voltage destroys electronics.',
      ] },
      { name: 'Repair', steps: [
        'Renew burnt lugs and terminals with crimped, tinned lugs of the right size, and tighten terminals to the unit\'s figures.',
        'Correct the settings (battery type, charge voltages, and the input current limit to suit the shore pillar or the generator) and record them.',
        'PMG with unequal phase readings or low insulation: rewind or renew it. Rotor removal needs the maker\'s guide tool because the magnets pull the rotor hard against the stator.',
        'Faults inside the power stage, transformer or control board: repair or exchange of the unit. Do not open a sealed unit that is under warranty.',
      ] },
      { name: 'Test and commission', steps: [
        'Shore power on: the unit passes AC through and charges, with the current into the bank as set.',
        'Shore power off: the unit changes over to inverting within the time its manual gives, and the AC loads keep running. Press the RCD test button on shore power and again on inverter power: it must trip both times.',
        'Variable-speed generator: run it under charge load. Engine speed rises with the charge current and falls back as the bank fills.',
        'Record the readings and the settings on the job card.',
      ] },
    ],
    measures: [
      { what: 'DC voltage drop, battery to unit terminals, at full inverter load', how: 'Meter across the positive cable, then across the negative cable, at full load', limit: 'Design target 3 % of the battery voltage or less (cable sizing above); more means a cable, lug or fuse-holder fault' },
      { what: 'PMG phase-to-phase resistance (U-V, V-W, W-U)', how: 'Low-resistance meter, leads off the rectifier, engine stopped', limit: 'The three readings equal within the maker\'s tolerance; the value itself from the maker' },
      { what: 'Earth-neutral bond while inverting', how: 'Meter at an outlet, shore power disconnected, unit inverting', limit: 'Neutral to earth near 0 V; live to earth about 230 V' },
    ],
    calcs: ['voltage-drop', 'phase-balance', 'battery'],
    drawings: [WD('inverter-charger-internals'), WD('variable-speed-dc-generator'), WD('pmg-section'), WD('boat-electrical-system')],
    model3d: 'boat-electrical',
    mistakes: [
      'Insulation-testing with the electronics still connected.',
      'Setting the wrong battery type, then blaming the batteries.',
      'Joining neutral to earth again anywhere after the unit: the RCD trips, and neutral current runs in the earth wire.',
      'Chasing a low-battery shutdown inside the unit when the fault is a hot lug on the DC cable.',
    ],
  },
];
