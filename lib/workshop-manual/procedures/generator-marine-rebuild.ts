/**
 * Generator alternator and AVR, marine drive and boat systems, and the whole-machine rebuild
 * management procedure. Insulation limits and marine wiring rules come from ../standards.
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

const D = (src: string, alt: string) => ({ src: `/images/workshop-manual/${src}.svg`, alt });

export const GENERATOR_MARINE_REBUILD_PROCEDURES: Procedure[] = [
  {
    id: 'alternator-insulation',
    title: 'Generator alternator: insulation resistance and polarization index test',
    area: 'alternator',
    families: ['generator', 'marine'],
    when: ['Generator flooded, damp or stood for months', 'Earth fault trips', 'Before returning an overhauled alternator to service', 'Annual maintenance'],
    tools: ['Insulation resistance tester (500 V DC for windings rated below 1000 V)', 'Thermometer for winding temperature', 'Earthing lead for discharging the winding', 'Timer'],
    safety: ['Isolate and lock off the generator; prove dead.', 'DISCONNECT the AVR, the controller sensing leads, surge suppressors and any electronics before testing: the test voltage destroys them.', 'Discharge the winding to earth after every test for at least as long as the test lasted.'],
    stages: [
      { name: 'Inspect and measure', steps: [
        'Disconnect the neutral-to-earth link and the AVR; join the three phases and the neutral together (whole-winding test), or test each phase with the others earthed.',
        'Note the winding temperature. Apply the test voltage between the winding and the frame: read after 1 minute (IR1) and, for the polarization index, after 10 minutes (IR10).',
        'The insulation calculator corrects the 1-minute reading to 40 °C (resistance roughly halves for every 10 °C rise), compares it with the minimum for the winding type (5 MΩ for random-wound and form-wound windings below 1 kV, which covers most low-voltage generators) and works out PI = IR10 ÷ IR1 against the minimum for the insulation class (2.0 for class B, F and H).',
        'One phase tested with the other two earthed should read about twice the whole-winding minimum; tested with guarding, about three times.',
        'Test the exciter stator, the exciter rotor and the main rotor the same way (with the rotating diodes disconnected).',
      ] },
      { name: 'Repair', steps: [
        'Low readings: clean the windings of dust and oil, then dry them: anti-condensation heaters, a warm-air blower, or the maker\'s short-circuit current drying method. Retest at intervals until the readings rise and level off.',
        'Readings that stay low after drying, or a PI below the minimum, mean contaminated or failing insulation: send for cleaning and re-varnishing, or rewind.',
      ] },
    ],
    measures: [
      { what: 'IR at 1 minute, corrected to 40 °C', how: '500 V DC tester, winding to frame', limit: '5 MΩ minimum (random-wound or below 1 kV)' },
      { what: 'Polarization index IR10 ÷ IR1', how: 'Readings at 1 and 10 minutes', limit: '2.0 minimum for class B, F and H insulation' },
    ],
    calcs: ['insulation'],
    drawings: [WD('alternator-exploded'), D('alternator-avr', 'Brushless alternator: main stator, rotor, exciter, rotating diodes, AVR; insulation test connections')],
    model3d: 'alternator',
    mistakes: ['Testing with the AVR connected.', 'Not discharging the winding afterwards: it bites.', 'Judging a warm winding against a cold reading without temperature correction.'],
  },
  {
    id: 'alternator-overhaul',
    title: 'Generator alternator overhaul: windings, rotating diodes, exciter, bearings and AVR',
    area: 'alternator',
    families: ['generator', 'marine'],
    when: ['No voltage or low voltage', 'Voltage hunting', 'Overheating alternator', 'Bearing noise', 'After flooding or fire'],
    tools: ['Low-resistance ohmmeter (four-wire) for windings', 'Multimeter with diode test', 'Insulation tester', 'Bearing pullers and heater', 'Variable DC supply for field flashing', 'Load bank'],
    safety: ['Isolate and lock off; prove dead.', 'Residual voltage is present on a turning alternator even with no excitation: never touch terminals with the engine running.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'No voltage: check the residual voltage at the terminals with the AVR disconnected (a few volts is normal). None = lost residual magnetism or an open winding.',
        'Check the AVR supply and sensing wiring, the excitation output (F+ and F− to the exciter stator), and the AVR\'s volts, stability and under-frequency settings.',
        'Separate excitation test: disconnect the AVR, feed the exciter stator from a battery through a suitable resistor as the maker describes, run at rated speed. Output rises = alternator good, AVR faulty. Output stays low = alternator fault (diodes, exciter or main rotor).',
      ] },
      { name: 'Inspect and measure', steps: [
        'Winding resistances (main stator phases, exciter stator, exciter rotor, main rotor) with a four-wire low-resistance meter against the maker\'s table at the winding temperature. Compare phases: the phase-balance calculator gives the imbalance.',
        'Rotating diodes: disconnect each and test on the diode range: conducts one way only. Renew as a full matched set. Check the surge suppressor (varistor) across the rotor; a shorted one kills excitation.',
        'Insulation resistance and PI on every winding (see the insulation test).',
        'Bearings: noise, play, grease condition; check the end-shield bearing bores for wear; check rotor-to-stator air gap if the maker gives it.',
      ] },
      { name: 'Repair', steps: [
        'Renew bearings with a bearing heater (never by hammering on the outer race); grease with the quantity and grease type specified.',
        'Field flashing to restore residual magnetism: with the AVR disconnected, a brief DC supply to the exciter field with the correct polarity, engine stopped or at rest as the maker says.',
      ] },
      { name: 'Test and commission', steps: [
        'Set the AVR: voltage trim, stability (no hunting on load steps), under-frequency roll-off.',
        'Load bank test in steps up to rated load (and the time the maker specifies): record voltage, frequency, current per phase, power factor, alternator and engine temperatures, and the voltage dip and recovery on load steps.',
        'Frequency check: f = poles × rpm ÷ 120 (a 4-pole alternator gives 50 Hz at 1500 rpm).',
      ] },
    ],
    measures: [
      { what: 'Winding resistances and phase balance', how: 'Four-wire low-resistance meter', limit: 'Maker\'s values at the measured temperature' },
      { what: 'Rotating diodes', how: 'Diode test, each disconnected', limit: 'One-way conduction' },
      { what: 'Voltage and frequency on load', how: 'Load bank steps', limit: 'Maker\'s regulation and transient figures' },
    ],
    calcs: ['phase-balance', 'insulation', 'pickup'],
    drawings: [WD('alternator-exploded'), WD('generator-set-arrangement'), D('alternator-avr', 'Brushless alternator and AVR circuit')],
    model3d: 'alternator',
    mistakes: ['Renewing one diode of a set.', 'Flashing the field with reversed polarity.', 'Changing the AVR when the fault was a shorted varistor.'],
  },
  {
    id: 'marine-shaft-alignment',
    title: 'Marine engine to shaft alignment, cutless bearing and shaft seal',
    area: 'marine',
    families: ['marine'],
    when: ['Vibration at some speeds', 'Shaft seal leaking or overheating', 'After an engine change or new mounts', 'Cutless bearing wear'],
    tools: ['Feeler gauges', 'Straightedge', 'Dial indicator', 'Spanners for the engine mount adjusters'],
    safety: ['Isolate the engine start before turning the shaft by hand.', 'Close the seacocks before opening the shaft seal or the raw water side.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Align with the boat AFLOAT and settled (the hull changes shape when lifted), with fuel and water tanks at their normal levels.',
        'Check the cutless bearing: lift the shaft at the bearing and feel or measure the play; check the seal (stuffing box drip rate or dripless seal faces) for heat and leaks.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Separate the coupling halves. Push them together on their spigot without bolting. Measure the face gap with feelers at top, bottom, port and starboard; turn the shaft half and repeat to remove the effect of face run-out.',
        'Angular misalignment: the difference between opposite gaps; the coupling calculator converts it to mm per metre and says where the gap opens.',
        'Offset (parallel) misalignment: straightedge across the coupling rims top and side.',
      ] },
      { name: 'Repair', steps: [
        'Move the engine on its mount adjusters: raise or lower front or rear mounts to correct vertical angle and offset, slide sideways on the mount slots for horizontal. Recheck after every move, lock the adjusters.',
        'Renew the cutless bearing if worn; renew packing or the dripless seal bellows as the maker says.',
      ] },
      { name: 'Test and commission', steps: [
        'Bolt up the coupling, run in gear at the dock and at sea through the speed range; check vibration, seal temperature and drip rate.',
      ] },
    ],
    measures: [
      { what: 'Coupling face gap difference', how: 'Feelers at four points, repeated with the shaft turned half a turn', limit: 'Maker\'s alignment limit' },
    ],
    calcs: ['coupling'],
    drawings: [WD('marine-inboard-installation'), D('marine-dc-shaft', 'Shaft alignment at the coupling, and the boat DC system')],
    model3d: 'marine-diesel',
    mistakes: ['Aligning on the hard stand.', 'Ignoring coupling face run-out (always check at two shaft positions).'],
  },
  {
    id: 'marine-raw-water',
    title: 'Marine cooling: raw-water pump, heat exchanger, exhaust elbow and anodes',
    area: 'marine',
    families: ['marine'],
    when: ['Overheating at sea', 'Low cooling water flow from the exhaust', 'Steam in the exhaust', 'Salt crust around the exhaust elbow'],
    tools: ['Impeller puller', 'New impeller, gasket or O-ring', 'Tube rods for the heat exchanger', 'Descaler approved by the maker', 'New anodes'],
    safety: ['Close the raw-water seacock before opening the strainer or pump; reopen before starting.', 'Never run the engine with the seacock closed: the impeller is destroyed in seconds.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Seacock open and the strainer clean; raw-water flow at the exhaust outlet; the infrared thermometer along the raw-water path shows where the heat builds up.',
        'Missing impeller vanes go downstream: they usually lodge at the heat exchanger inlet.',
      ] },
      { name: 'Repair', steps: [
        'Impeller: renew at the interval in the manual or at any sign of set, cracking or missing vanes; check the cam and wear plate for scoring; lubricate the new impeller as the maker specifies and fit with the vanes bent the right way for rotation.',
        'Heat exchanger: remove end caps, rod the tubes, descale if needed, pressure test; renew O-rings and the anode pencil.',
        'Exhaust mixing elbow: remove and inspect; a partly blocked elbow (carbon and scale) restricts both water and exhaust. Renew when corroded or blocked.',
        'Anodes on the engine, shaft, saildrive or outdrive: renew when about half wasted or at the maker\'s interval; check that each has a clean metal-to-metal contact.',
      ] },
    ],
    drawings: [WD('raw-water-pump-exploded'), WD('marine-inboard-installation'), { src: '/images/plant-oracle/cooling-circuit.svg', alt: 'Cooling circuit' }],
    model3d: 'marine-diesel',
    mistakes: ['Leaving pieces of a broken impeller in the system.', 'Painting anodes.', 'Running a dry impeller after a refit.'],
  },
  {
    id: 'marine-outboard-lower-unit',
    title: 'Outboard lower unit and saildrive: gear oil, seals, water pump and gear set',
    area: 'marine',
    families: ['marine'],
    when: ['Milky or metallic gear oil', 'Clunking shift', 'Weak tell-tale stream (outboard)', 'Saildrive diaphragm seal due'],
    tools: ['Gear oil pump', 'Pressure and vacuum tester for the gearcase', 'Seal pullers and installers', 'Shim kit and dial indicator', 'Impeller kit'],
    safety: ['Remove the kill cord and disconnect the spark plug leads (petrol) or the start battery before working on the propeller.'],
    drawings: [WD('outboard-gearcase-exploded'), WD('outboard-motor-cutaway')],
    stages: [
      { name: 'Diagnose first', steps: [
        'Drain from the bottom plug with the vent plug out; look at the oil: milky = water through a seal; fine metal paste on the magnet is normal wear, chips are not.',
        'Pressure and vacuum test the empty gearcase at the maker\'s values before opening: it shows which seal leaks.',
      ] },
      { name: 'Repair', steps: [
        'Prop shaft and drive shaft seals: renew; check for fishing line wound round the prop shaft (it cuts the seal).',
        'Water pump: renew impeller, housing liner and plate as the kit provides.',
        'Gear set: pinion height and forward/reverse gear backlash shimmed as the maker describes with the dial indicator.',
        'Saildrive: inspect and renew the hull diaphragm seal at the maker\'s interval (it is the only barrier between the sea and the boat), and the leg anodes.',
      ] },
      { name: 'Test and commission', steps: [
        'Refill from the bottom until oil comes out of the vent, refit the vent then the drain plug; pressure test again; run in a test tank or afloat and check shift and tell-tale.',
      ] },
    ],
    calcs: ['backlash'],
    model3d: 'outboard',
    mistakes: ['Filling gear oil from the top (traps air, unit runs low).', 'Ignoring milky oil: the gears rust in weeks.'],
  },
  {
    id: 'marine-dc-system',
    title: 'Boat DC electrical system: batteries, cable sizes, colour codes and faults',
    area: 'marine',
    families: ['marine'],
    when: ['Batteries flat', 'Electronics resetting when the engine starts', 'Hot cables or burnt terminals', 'Corrosion on underwater metals (stray current)'],
    tools: ['Multimeter', 'Clamp ammeter (DC)', 'Battery tester', 'Hydraulic crimper for battery cables', 'Tinned copper cable and lugs'],
    safety: ['Fuse or circuit breaker at the battery end of every positive cable.', 'Turn the battery switch off before working on cables; batteries can deliver thousands of amps into a short.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Test each battery separately (rest voltage, then load test).',
        'Voltage drop under load on the main feeds and on the negative return to the shunt and battery.',
        'Stray current: with everything off, measure current in the battery negative; anything flowing with all loads off is a leak to find.',
      ] },
      { name: 'Repair', steps: [
        'Size cables for the current AND the voltage drop: no more than 3 % for panel feeders, bilge pumps, navigation lights and electronics, 10 % for cabin lighting and non-critical loads. The voltage-drop calculator uses the full out-and-back length.',
        'Colour code: red DC positive, black or yellow DC negative (yellow on newer boats so it is never confused with AC), green or green/yellow for the bonding (grounding) conductors. Engine wiring has its own colours (table below).',
        'Crimp every joint; solder is never the only mechanical connection on a boat; no twist-on connectors.',
        'Use tinned copper, heat-shrink every lug, support cables every so often so they do not hang on terminals.',
      ] },
    ],
    calcs: ['voltage-drop', 'battery'],
    drawings: [WD('boat-electrical-system'), D('marine-dc-shaft', 'Boat DC system: batteries, switch, fuses, bus bars, colour codes')],
    model3d: 'boat-electrical',
    mistakes: ['Untinned copper: it turns black and fails within a season at sea.', 'Fuse at the load end only: a chafed cable burns from the battery.', 'Measuring cable length one way only.'],
  },
  {
    id: 'whole-machine-rebuild',
    title: 'Managing a whole-machine rebuild: from intake to hand-over',
    area: 'rebuild',
    families: ['generator', 'plant', 'marine'],
    when: ['Full rebuild of a machine, engine, generator set or boat drive', 'Accident or fire repair', 'Machine returning from long storage'],
    tools: ['Job card and strip-down sheet (the rebuild planner prints them)', 'Numbered tags, bags, paint markers, camera', 'Parts racks and clean benches by system', 'Measuring tools with calibration dates', 'Torque log'],
    safety: ['Lift and support plan before splitting a machine: weights of the major assemblies from the manual.', 'Isolate batteries, release stored energy (hydraulic accumulators, springs, suspended attachments).'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Intake inspection with the customer: hours, history, what fails, what must be kept. Run it if it runs; record faults, pressures, temperatures, codes, leaks and noises. Take oil samples from engine, transmission, axles and hydraulics.',
        'Decide the scope by system and write it on the job card: engine, cooling, fuel, electrical, transmission, axles and brakes, hydraulics, structure, cab. Agree the cost and the turnaround before work starts.',
      ] },
      { name: 'Strip down', steps: [
        'Strip by system in the order the planner gives (outer parts first, then major assemblies). Every part gets a tag number written on the strip-down sheet with its location and condition (reuse / recondition / renew).',
        'Photograph each stage; photograph harness routes and clamp positions before removing them.',
        'Clean parts before inspection; keep clean and dirty areas apart.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Measure every wearing part against the manual and record it on the measurement sheet (the calculators do the arithmetic). Decide reuse or renew from the numbers, not by eye.',
        'Write the parts list from the measurement sheet and order everything before assembly starts; check new parts against the old ones before fitting.',
      ] },
      { name: 'Assemble', steps: [
        'Assemble in the reverse order of strip-down. Each fastener in the torque log: size, grade, torque and angle, who tightened it.',
        'Fill every system with the specified fluid and grade; prime engine, fuel, transmission and hydraulic pumps before the first start.',
      ] },
      { name: 'Test and commission', steps: [
        'First start and run-in as for the engine; then pressures, temperatures and speeds on every system against the manual.',
        'Functional test of every control, safety interlock, light and alarm; load test (load bank for generators, working load for plant, sea trial for boats).',
        'Recheck torque and levels after the run-in; second oil samples as a baseline.',
        'Hand-over sheet to the customer: work done, measurements, parts fitted, settings, first-service date, warranty terms.',
      ] },
    ],
    mistakes: ['Starting assembly before all the parts are in: half-built machines lose parts.', 'No tags: an afternoon lost on every unlabelled connector.', 'No measurement records: no proof of what was done when a warranty question comes.'],
  },
];
