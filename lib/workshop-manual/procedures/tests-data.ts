/**
 * Test sheets and test data (2026-12-14, owner gap list item 4): hydraulic flow and pressure test sheet,
 * oil analysis interpretation, injector trim codes and controller calibration steps. Each procedure's
 * measures become a live measurement sheet (maker's figure, reading, PASS/FAIL, job record, print).
 * No invented limits: lab flags, the machine's own trend and the maker's figures decide.
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

export const TEST_DATA_PROCEDURES: Procedure[] = [
  {
    id: 'hydraulic-test-sheet',
    title: 'Hydraulic system test sheet: pump flow, relief and pilot pressures, case drain and cycle times',
    area: 'hydraulic',
    families: ['plant'],
    when: ['Machine slow or weak', 'Before buying or selling a machine', 'After a pump, valve or motor repair', 'Yearly condition check'],
    tools: ['Calibrated pressure gauges of the right ranges with test hoses for the machine\'s test ports', 'In-line flow meter with load valve', 'Measuring container and stopwatch for case drain', 'Stopwatch and tape for cycle times', 'Infrared thermometer for oil temperature', 'Diagnostic tool where the machine shows pressures on its monitor'],
    safety: [
      'Test with the oil at the maker\'s test temperature, people clear of the machine and its working range.',
      'Release pressure and lower the equipment before fitting or removing any test hose; never loosen a fitting under pressure.',
      'Check gauge ranges before connecting: a gauge below the system pressure bursts.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Write down the machine, serial number and hours; note the complaint and when it happens (cold, hot, one function, all functions).',
        'Check the oil level and type, the filters and their bypass indicators, and take an oil sample before testing.',
        'Warm the oil to the maker\'s test temperature and set the engine to the test speed the maker gives (check it with a tachometer: a low engine speed looks like a weak pump).',
      ] },
      { name: 'Inspect and measure', steps: [
        'Pump flow: flow meter in the pump outlet (or the maker\'s test point), record flow at no load and at the maker\'s test pressure; the hydraulic pump calculator gives volumetric efficiency.',
        'Main relief: hold a function at the end of its stroke and read the gauge; repeat for each port relief the maker lists.',
        'Pilot pressure at the pilot supply test port; standby pressure with all levers in neutral (load-sensing systems: margin pressure).',
        'Case drain of each pump and motor into the measuring container over a timed period at the maker\'s test condition.',
        'Cycle times for each function (boom up and down, arm in and out, bucket, swing, travel), from end to end with the oil hot.',
        'Drift test for each cylinder (see the hydraulic cylinder procedure).',
      ] },
      { name: 'Repair', steps: [
        'Compare every line with the maker\'s figure: one low reading points to one component; all low points to the pump, the pump control or the engine speed. Never raise a relief setting to cover a worn pump.',
      ] },
      { name: 'Test and commission', steps: [
        'After repairs repeat the sheet and keep both sheets in the machine file: the next test compares against them.',
      ] },
    ],
    measures: [
      { what: 'Engine speed at test', how: 'Tachometer, full throttle, no load', limit: 'Maker\'s test speed' },
      { what: 'Oil temperature at test', how: 'Infrared thermometer at the tank or the monitor reading', limit: 'Maker\'s test temperature' },
      { what: 'Pump flow, no load', how: 'Flow meter, load valve open', limit: 'Maker\'s figure' },
      { what: 'Pump flow at test pressure', how: 'Flow meter, load valve set to the maker\'s pressure', limit: 'Maker\'s minimum' },
      { what: 'Main relief pressure', how: 'Gauge, function held at end of stroke', limit: 'Maker\'s figure and tolerance' },
      { what: 'Port relief pressures', how: 'Gauge, each function at end of stroke', limit: 'Maker\'s figures' },
      { what: 'Pilot pressure', how: 'Gauge on the pilot test port', limit: 'Maker\'s figure' },
      { what: 'Standby or margin pressure', how: 'Gauge, levers in neutral', limit: 'Maker\'s figure' },
      { what: 'Pump and motor case drain', how: 'Timed container at the maker\'s condition', limit: 'Maker\'s maximum' },
      { what: 'Cycle times', how: 'Stopwatch, oil hot, full lever', limit: 'Maker\'s figures' },
      { what: 'Cylinder drift', how: 'Measured over the maker\'s time with the maker\'s load', limit: 'Maker\'s maximum' },
    ],
    calcs: ['hyd-pump', 'hyd-motor', 'hyd-cylinder'],
    drawings: [WD('hydraulic-circuit'), WD('axial-piston-pump')],
    model3d: 'sys-hydraulic',
    mistakes: [
      'Testing with cold oil.',
      'Not checking the engine speed first.',
      'Using a gauge of the wrong range.',
      'Raising relief settings to hide wear.',
    ],
  },
  {
    id: 'oil-analysis',
    title: 'Oil analysis: taking the sample and reading the report (engine, hydraulic, transmission and axle oils)',
    area: 'engine',
    families: ['plant', 'generator', 'marine'],
    when: ['At every oil change, to build a trend', 'Before buying a used machine', 'After an overheat or a coolant loss', 'When a component is suspected of wearing'],
    tools: ['Clean sample bottles and labels from the laboratory', 'Vacuum sample pump with new tube for each sample', 'Sampling valve on the system where fitted', 'Clean rags; gloves'],
    safety: ['Hot oil burns: take samples with gloves and keep hands clear of moving parts.', 'Stop the engine before reaching near belts and fans unless the sample valve is clear of them.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Take the sample with the oil warm and mixed: from the sampling valve with the machine running, or with the pump from mid-depth of the sump or tank straight after stopping. Never from the drain plug (sludge) or from the top of a cold sump.',
        'Same point, same method, every time; a new tube for each sample.',
        'Label: machine, serial, component, hours on the machine, hours on the oil, oil brand and grade, top-ups since the last change.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Read the trend, not one result: compare with this machine\'s own earlier samples and with the flags the laboratory sets for this type of component.',
        'Wear metals: iron (liners, gears, crankshaft, shafts), chromium (piston rings), aluminium (pistons, some bearings, pump bodies), copper (bushes, oil cooler tubes, thrust washers), lead and tin (plain bearings).',
        'Dirt: silicon with aluminium rising together = dust getting in (air intake leak, breather, filler). Silicon alone can come from sealants or anti-foam additive.',
        'Coolant: sodium and potassium rising, or glycol found = coolant leaking into the oil (oil cooler, head gasket, liner seals). Stop and find it: coolant in oil destroys bearings.',
        'Fuel dilution: viscosity falling and fuel found = injector, injector seal or long idling problems.',
        'Soot (engines): high soot = poor combustion (air filter, turbo, injectors, timing) or extended oil intervals.',
        'Water (hydraulics, gearboxes, marine): from breathers, seals, washing or condensation.',
        'Oil condition: viscosity out of grade, oxidation and nitration high, base number low = oil worn out or overheated; shorten the interval or find the heat.',
        'Hydraulic oils: particle count (cleanliness code) above the maker\'s target = filtration or ingress problem; fine wear metals point to the pump or motors.',
      ] },
      { name: 'Repair', steps: [
        'Act on the finding: fix the dirt entry, the coolant leak or the fuel dilution first, then change the oil and filters. Resample sooner after any fix.',
      ] },
      { name: 'Test and commission', steps: [
        'Next sample at a shortened interval to confirm the trend has returned to the machine\'s normal.',
      ] },
    ],
    measures: [
      { what: 'Wear metals trend (iron, chromium, aluminium, copper, lead, tin)', how: 'Laboratory report, compared with this machine\'s earlier samples', limit: 'Laboratory flag and the machine\'s own baseline' },
      { what: 'Silicon (dirt)', how: 'Laboratory report', limit: 'Laboratory flag' },
      { what: 'Coolant indicators (sodium, potassium, glycol)', how: 'Laboratory report', limit: 'Laboratory flag (any glycol = act)' },
      { what: 'Viscosity, fuel dilution, soot, water', how: 'Laboratory report', limit: 'Laboratory flag and the oil grade' },
      { what: 'Hydraulic cleanliness code', how: 'Laboratory particle count', limit: 'Maker\'s target cleanliness' },
    ],
    mistakes: [
      'Sampling from the drain plug or from cold oil.',
      'Judging one sample without a trend.',
      'Missing hours and top-up details on the label.',
      'Changing the oil and ignoring a coolant or dirt finding.',
    ],
  },
  {
    id: 'injector-trim-ecu-calibration',
    title: 'Injector trim codes and engine controller calibration after parts are changed',
    area: 'fuel-air',
    families: ['plant', 'generator', 'marine'],
    when: ['New or reconditioned injectors fitted', 'Injectors moved between cylinders', 'Engine controller (ECU) replaced', 'High-pressure pump, rail pressure sensor or turbo actuator replaced', 'Rough running, smoke or balance codes after fuel system work'],
    tools: ['The engine maker\'s diagnostic tool and software with a current licence for the engine', 'Battery support charger (keeps the voltage steady during programming)', 'The engine serial number and the controller part and software numbers', 'Notepad or phone to photograph each injector\'s code before fitting'],
    safety: [
      'Never let the battery voltage drop during programming: a failed flash can leave the controller dead.',
      'Keep the engine stopped during programming unless the tool asks for it to run, with people clear.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Read and save all fault codes and the current controller data (calibration, parameters, trim codes) to the tool before changing anything.',
        'Each common-rail injector has a trim (correction) code printed on it as letters and numbers or a data matrix: it tells the controller how that injector differs from the nominal flow. Photograph and note the code with the cylinder number before fitting.',
      ] },
      { name: 'Repair', steps: [
        'Injectors: enter each new injector\'s trim code against its cylinder in the tool and send it to the controller. If injectors were swapped between cylinders, re-enter all codes in the new order.',
        'Controller replaced: program the new controller with the engine\'s calibration for its serial number, then restore the saved parameters (rated speed, options, protection settings, idle and governor settings) and the injector trim codes.',
        'Run the learn or adaptation routines the maker lists for the parts changed: high-pressure pump or metering valve learn, injector quantity adaptation, turbo actuator or throttle valve learn, EGR valve learn, and the aftertreatment resets after a filter or sensor change.',
      ] },
      { name: 'Test and commission', steps: [
        'Clear the codes, start and warm up; check the cylinder balance or injector contribution test and the rail pressure against the maker\'s figures; road or load test, then read the codes again.',
      ] },
    ],
    measures: [
      { what: 'Trim code entered for each cylinder', how: 'Tool screen against the photo of each injector', limit: 'Exact match' },
      { what: 'Cylinder balance or injector contribution', how: 'Diagnostic tool test, engine warm', limit: 'Maker\'s limit' },
      { what: 'Rail pressure, actual against desired', how: 'Diagnostic tool live data at idle and under load', limit: 'Maker\'s tolerance' },
    ],
    drawings: [WD('diesel-fuel-system')],
    model3d: 'sys-fuel',
    mistakes: [
      'Fitting injectors without recording the trim codes.',
      'Programming with a flat or disconnected battery charger.',
      'Not saving the old controller\'s parameters before replacing it.',
      'Skipping the learn routines after a pump or actuator change.',
    ],
  },
];
