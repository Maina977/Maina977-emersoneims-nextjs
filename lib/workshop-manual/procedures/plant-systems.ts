/**
 * Plant systems procedures (2026-12-14, owner directive: fill every Plant & Equipment Oracle gap).
 * Exhaust aftertreatment (DPF, DEF dosing and SCR), travel final drive and motor, swing motor and slew
 * ring, control valve and pilot system, wet-disc and parking brakes, steering, planetary axle hubs,
 * undercarriage wear measurement, pins, bushes, line boring and crack repair, and cab air conditioning.
 *
 * Rules as for every procedure (../types): no invented figures; every pass/fail value is "the maker's
 * figure". No trade names: generic terms only (floating face seals, steering metering unit, diesel
 * exhaust fluid).
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

export const PLANT_SYSTEMS_PROCEDURES: Procedure[] = [
  {
    id: 'plant-dpf-regeneration',
    title: 'Diesel particulate filter (DPF): regeneration, frequent-regen faults, cleaning and sensors',
    area: 'fuel-air',
    families: ['plant'],
    when: ['DPF or soot warning lamp', 'Regeneration requested often or never completes', 'Engine power limited by the aftertreatment system', 'High exhaust back pressure fault', 'Ash service interval reached'],
    tools: ['Diagnostic tool for the machine (soot and ash load, differential pressure, forced regeneration)', 'Multimeter', 'Hand vacuum pump to test sensor hoses', 'Infrared thermometer', 'Exhaust gas and smoke check equipment'],
    safety: [
      'A regeneration runs the exhaust very hot: park on bare ground away from grass, fuel and timber, and keep people away from the outlet.',
      'Let the exhaust cool fully before removing the DPF or sensors.',
      'The system must be repaired, never removed or bypassed.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'How the filter clears itself: passive regeneration burns soot while the machine works hard and the exhaust is hot; active regeneration raises the exhaust temperature with extra fuel burned in the oxidation catalyst ahead of the filter; a parked (forced) regeneration does the same with the machine standing at high idle, started by the operator or with the diagnostic tool.',
        'Read soot load, ash load, differential pressure and the regeneration history with the diagnostic tool.',
        'Frequent regenerations mean the engine makes too much soot or the system reads soot that is not there. Check the engine first: air filter and intake leaks, boost leaks, injectors, the EGR valve and cooler, turbo, compression.',
        'Then the measurement: the differential pressure sensor and its two hoses (cracked, blocked with soot or swapped over give false readings), and the exhaust temperature sensors before and after the catalyst and filter.',
        'Duty cycle: long idling and short light-load jobs never get hot enough for passive regeneration. Teach operators to allow the regeneration to finish.',
      ] },
      { name: 'Strip down', steps: [
        'When the ash load reaches the maker\'s limit, remove the filter. Ash does not burn: it must be cleaned out off the machine with the cleaning process the maker approves, or the filter exchanged.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Filter face: cracks or melted spots (from an uncontrolled burn of an overloaded filter), black soot downstream of the filter (filter cracked), oil or coolant wetting (engine fault upstream).',
        'Sensor resistance and signal against the maker\'s figures; sensor hoses with the hand vacuum pump.',
      ] },
      { name: 'Repair', steps: [
        'Fix the engine cause first. Renew cracked hoses and failed sensors. Clean or exchange the filter.',
        'Use only the low-ash engine oil grade the maker specifies: high-ash oil fills the filter with ash early.',
      ] },
      { name: 'Assemble', steps: [
        'New gaskets and clamps; sensor hoses on the correct ports (upstream and downstream); reset the ash and soot values with the diagnostic tool after a filter exchange or clean, as the maker says.',
      ] },
      { name: 'Test and commission', steps: [
        'Run a parked regeneration with the diagnostic tool and watch the temperatures and differential pressure; check for exhaust leaks; clear the codes and confirm the regeneration interval after a working day.',
      ] },
    ],
    measures: [
      { what: 'DPF differential pressure at the maker\'s test speed', how: 'Diagnostic tool live data', limit: 'Maker\'s figure for a clean filter' },
      { what: 'Exhaust temperatures during a parked regeneration', how: 'Diagnostic tool live data', limit: 'Maker\'s figures' },
    ],
    model3d: 'sys-air',
    mistakes: [
      'Cleaning or changing the filter without finding why it loaded up.',
      'Swapping the two differential pressure hoses.',
      'Interrupting regenerations again and again.',
      'Using high-ash oil.',
    ],
  },
  {
    id: 'plant-scr-def',
    title: 'SCR and diesel exhaust fluid (DEF): dosing, crystals, contamination and NOx sensors',
    area: 'fuel-air',
    families: ['plant'],
    when: ['DEF quality, level or dosing fault', 'Power limited by the emissions system (inducement)', 'White crystals at the doser or in the exhaust', 'NOx sensor fault', 'Diesel put into the DEF tank by mistake'],
    tools: ['Diagnostic tool for the machine (dosing test, NOx readings)', 'DEF refractometer', 'Clean measuring cylinder for the dosing test', 'Clean containers that have only held DEF', 'Multimeter'],
    safety: [
      'DEF is mildly irritant: gloves and eye protection; rinse spills off with water (it corrodes aluminium and electrical connections).',
      'Let the exhaust cool before removing the doser.',
      'The system must be repaired, never removed or bypassed.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'How it works: the doser sprays DEF (a urea solution) into the exhaust ahead of the SCR catalyst, which turns nitrogen oxides into nitrogen and water. A NOx sensor after the catalyst (and on many machines one before it) tells the controller how well it works.',
        'Test the DEF concentration with the refractometer against the maker\'s figure. Diluted DEF (water added) or old DEF stored in sun and heat gives quality faults.',
        'Smell the tank: any diesel smell means contamination. Do not run the system: diesel destroys the pump, lines and doser seals.',
        'Run the dosing quantity test with the diagnostic tool into the measuring cylinder and compare with the maker\'s quantity.',
        'Look for crystals at the doser, lines and mixer: they come from small leaks or long low-temperature running.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the doser and clean crystals off with warm water (never scrape the nozzle). Remove the DEF pump filter.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Doser spray pattern and leak-back; pump pressure on the diagnostic tool; tank heater and temperature sensor; NOx sensor readings with the engine warm.',
      ] },
      { name: 'Repair', steps: [
        'Contaminated system: drain the tank, flush and renew the parts the maker lists (often pump, lines and doser) before refilling with fresh DEF.',
        'Renew the DEF filter, leaking lines, a clogged doser or a failed NOx sensor.',
      ] },
      { name: 'Assemble', steps: [
        'New doser gasket; lines clipped clear of hot parts; connectors dry and clean.',
      ] },
      { name: 'Test and commission', steps: [
        'Dosing test again; run the machine to working temperature and watch the NOx reading after the catalyst fall; clear the codes and confirm the inducement has cleared.',
      ] },
    ],
    measures: [
      { what: 'DEF concentration', how: 'Refractometer', limit: 'Maker\'s figure' },
      { what: 'Dosing quantity', how: 'Diagnostic tool test into a measuring cylinder', limit: 'Maker\'s quantity and tolerance' },
    ],
    model3d: 'sys-air',
    mistakes: [
      'Topping up with water or tap-water mixes.',
      'Using funnels or cans that once held diesel or oil.',
      'Storing DEF in the sun.',
      'Renewing NOx sensors before testing the dosing quantity.',
    ],
  },
  {
    id: 'plant-travel-final-drive',
    title: 'Crawler travel: final drive, travel motor, floating seals and the centre swivel joint',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Machine pulls to one side or one track is slow', 'Weak travel or travel stops on a slope', 'Oil leaking at the sprocket hub', 'Noise or heat at a final drive', 'Metal on the final drive drain plug'],
    tools: ['Stopwatch and tape for the travel speed test', 'Flow meter or measuring container for the motor case drain', 'Pressure gauges for the travel relief and brake release', 'Floating seal installation tool', 'Bearing pullers, press and torque wrench', 'Hoist and stands rated for the hub'],
    safety: [
      'Block the machine and lower all equipment before working on a track; never work under a raised track held only by the boom.',
      'Release hydraulic pressure before opening any line; travel motors hold pressure in the brake circuit.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Travel speed test: time each track over the maker\'s distance or number of turns, in both speed ranges and both directions. One side slow = that side\'s motor, its relief valves, the swivel joint passage or the brake; both slow = pump, pilot or engine speed.',
        'Tracking: drive straight on level ground and measure the drift over the maker\'s distance.',
        'Travel motor case drain flow at the maker\'s test condition (track locked or stalled as the maker says): high drain = internal wear (hydraulic motor calculator).',
        'Travel relief pressure on each side and the brake release pressure.',
        'Final drive oil: level, smell and the magnetic plug. Oil at the sprocket hub = floating seal.',
        'Centre swivel joint: internal leakage between passages gives weak travel on one or both sides; test as the maker describes.',
      ] },
      { name: 'Strip down', steps: [
        'Drain the oil, remove the cover, the planetary carriers and sun gears in order. Lift the hub to reach the floating seals; keep each pair of seal rings together and marked.',
        'Remove the travel motor separately if the tests pointed at it.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Gear teeth, planet bearings and pins, thrust washers; hub bearings.',
        'Floating seal faces: the shiny band should be even and at the outer part of the face; scratches across the band, uneven band or cracked rings = renew as a pair with new rubber rings.',
        'Motor: pistons and bores, swashplate, valve plate scoring, brake discs and springs.',
      ] },
      { name: 'Repair', steps: [
        'Renew worn gears, bearings and thrust washers; floating seals always as matched pairs; motor parts or the motor as the tests show.',
      ] },
      { name: 'Assemble', steps: [
        'Floating seals: faces and rubber rings clean and dry, ring seated evenly with the installation tool so it is not twisted; a light film of oil on the metal faces only.',
        'Set the hub bearing preload by the maker\'s method (rolling torque or shims) and torque everything to the maker\'s figures.',
        'Fill to the level plug with the oil the maker specifies.',
      ] },
      { name: 'Test and commission', steps: [
        'Travel speed and tracking tests again; feel the hub temperature after a run; check for leaks at the hub over the next working days.',
      ] },
    ],
    measures: [
      { what: 'Travel speed, each side and range', how: 'Time over the maker\'s distance or turns', limit: 'Maker\'s figure' },
      { what: 'Travel motor case drain', how: 'Flow meter or timed container', limit: 'Maker\'s maximum' },
      { what: 'Travel relief and brake release pressures', how: 'Gauges on the test ports', limit: 'Maker\'s figures' },
      { what: 'Hub bearing preload', how: 'Rolling torque or shim method', limit: 'Maker\'s figure' },
    ],
    calcs: ['hyd-motor'],
    drawings: [WD('undercarriage-exploded'), WD('axial-piston-pump')],
    model3d: 'excavator',
    mistakes: [
      'Changing the motor when the swivel joint or a relief valve was at fault.',
      'Mixing floating seal rings from different pairs.',
      'Oil or grease on the rubber rings of a floating seal (it twists and leaks).',
      'Overfilling the final drive.',
    ],
  },
  {
    id: 'plant-swing-slew',
    title: 'Excavator swing: swing motor, swing brake, swing gearbox and slew ring bearing wear',
    area: 'hydraulic',
    families: ['plant'],
    when: ['Slow or weak swing', 'Upper structure drifts on a slope', 'Clunk or rocking of the upper structure', 'Noise from the swing gearbox or slew ring', 'Swing brake not holding'],
    tools: ['Stopwatch', 'Dial indicator with magnetic base', 'Pressure gauges', 'Flow meter or timed container for case drain', 'Torque wrench and the maker\'s bolt tightening tool'],
    safety: [
      'Keep everyone out of the swing radius during tests.',
      'Never work under a raised boom; lower everything to the ground before opening swing lines.',
      'Lifting the upper structure off the slew ring is a crane job with a lifting plan.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Swing speed: time the maker\'s number of turns at full lever and full engine speed, both directions.',
        'Swing drift: park across the maker\'s slope with the bucket loaded as specified and measure the drift of the upper structure.',
        'Swing relief pressure and swing motor case drain (hydraulic motor calculator).',
        'Swing parking brake: spring applied, released by pilot pressure. Check that it holds with the engine off and that it releases fully.',
        'Slew ring bearing: put the dial indicator between the undercarriage and the upper frame near the boom foot. Raise the front of the tracks with the boom (load on the front of the bearing), then lower and lift with the arm in (load at the back). The difference in the dial reading is the tilting clearance. Compare with the maker\'s limit and with earlier readings.',
        'Slew ring bolts: any broken or loose bolt = stop the machine; the others are overloaded.',
      ] },
      { name: 'Strip down', steps: [
        'Swing motor and brake: remove from the swing gearbox; strip as the maker shows. Swing gearbox: planetary stages as on a final drive.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Motor pistons, valve plate and brake discs; gearbox gears and bearings; pinion and ring gear teeth; the ring gear grease bath for water and metal.',
      ] },
      { name: 'Repair', steps: [
        'Renew worn motor, brake and gear parts. A slew ring renewal: mark the position, lift the upper structure, renew ALL bolts (never reuse), seat the new ring with its soft spot where the maker says.',
      ] },
      { name: 'Assemble', steps: [
        'Slew bolts to the maker\'s torque in the maker\'s pattern; fill the gearbox oil and repack the ring gear grease to the maker\'s level.',
      ] },
      { name: 'Test and commission', steps: [
        'Swing speed and drift tests again; record the slew ring clearance as the new baseline; check bolt torque after the maker\'s running hours.',
      ] },
    ],
    measures: [
      { what: 'Swing speed', how: 'Time for the maker\'s number of turns', limit: 'Maker\'s figure' },
      { what: 'Slew ring tilting clearance', how: 'Dial indicator, front and rear loaded', limit: 'Maker\'s limit' },
      { what: 'Swing motor case drain', how: 'Flow meter or timed container', limit: 'Maker\'s maximum' },
    ],
    calcs: ['hyd-motor'],
    drawings: [WD('excavator-general-arrangement')],
    model3d: 'excavator',
    mistakes: [
      'Reusing slew ring bolts.',
      'Running on with one broken slew bolt.',
      'Not recording the bearing clearance, so the wear rate is unknown.',
      'Blaming the motor when the swing brake is dragging.',
    ],
  },
  {
    id: 'plant-control-valve-pilot',
    title: 'Main control valve and pilot system: slow, weak, drifting or dead functions',
    area: 'hydraulic',
    families: ['plant'],
    when: ['One function slow or weak', 'All functions slow', 'A function drifts or creeps in neutral', 'Jerky movement', 'No function when the lever is moved'],
    tools: ['Pressure gauges with test hoses for the main and pilot test ports', 'Flow meter', 'Oil sample bottle', 'Clean bench, lint-free cloths and caps for open ports', 'Torque wrench'],
    safety: [
      'Lower all equipment to the ground, stop the engine, operate the levers to release pressure and release the tank pressure before opening any line.',
      'Never search for leaks with a hand: use card. An oil injection injury needs hospital treatment at once.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'One function or all? All slow = pump, pump control, main relief, pilot supply or engine speed. One function = its spool section, port relief, cylinder or pilot lever.',
        'Before blaming the valve, do the cylinder drift test (see the hydraulic cylinder procedure): many "valve" drifts are piston seals.',
        'Pilot pressure at the pilot supply, then at the spool end with the lever fully moved: low at the spool end only = pilot lever valve or line.',
        'Machine dead on all hydraulics: check the lock lever switch, the pilot cut-off solenoid and its fuse first.',
        'Port relief valves of the same setting can be swapped between sections (check the maker allows it): if the fault moves, the relief valve is at fault.',
        'Take an oil sample: dirt makes spools stick.',
      ] },
      { name: 'Strip down', steps: [
        'Clean the valve outside thoroughly before opening. Remove one spool at a time and mark it to its bore: spools are matched to their bores and must never be swapped.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Spools and bores for scoring and varnish; centring springs; load check valves and their seats; port reliefs and anti-cavitation valves.',
      ] },
      { name: 'Repair', steps: [
        'New O-rings and seals; a scored spool or bore usually means a new section (they are matched). Clean the oil and renew the filters when dirt was the cause.',
      ] },
      { name: 'Assemble', steps: [
        'Spool caps to the maker\'s torque: overtightening distorts the bore and the spool sticks.',
      ] },
      { name: 'Test and commission', steps: [
        'Set the main and port relief pressures on the gauges to the maker\'s figures; cycle times for each function; drift tests.',
      ] },
    ],
    measures: [
      { what: 'Main relief pressure', how: 'Gauge on the test port, function held at end of stroke', limit: 'Maker\'s figure' },
      { what: 'Pilot pressure at supply and at the spool', how: 'Gauge', limit: 'Maker\'s figure' },
      { what: 'Cycle times', how: 'Stopwatch, oil at working temperature', limit: 'Maker\'s figures' },
    ],
    calcs: ['hyd-pump', 'hyd-cylinder'],
    drawings: [WD('hydraulic-circuit')],
    model3d: 'sys-hydraulic',
    mistakes: [
      'Swapping spools between sections.',
      'Raising a relief setting to cure a slow function (it hides a worn pump and overloads the machine).',
      'Opening the valve on a dirty machine.',
      'Skipping the cylinder drift test.',
    ],
  },
  {
    id: 'plant-wet-brakes',
    title: 'Wet multi-disc service brakes and spring-applied parking brakes',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Poor braking or long stopping distance', 'Brakes dragging or an axle running hot', 'Brake warning lamp or low accumulator pressure', 'Parking brake not holding or not releasing', 'Axle oil level rising (brake oil leaking into the axle)'],
    tools: ['Pressure gauges for the brake and accumulator test points', 'Nitrogen charging kit with gauge (for accumulator pre-charge)', 'Depth gauge or the maker\'s brake wear tool', 'Feeler gauges and micrometer', 'Wheel chocks and the articulation lock bar'],
    safety: [
      'Chock the wheels and fit the articulation lock bar before working on an articulated machine.',
      'Brake accumulators hold pressure with the engine stopped: discharge them by the maker\'s method before opening any brake line.',
      'Only charge accumulators with dry nitrogen, never with air or oxygen.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Brake test as the maker describes (stall test against the brakes in gear, or a stop on a slope).',
        'Brake apply pressure at the test point, and the accumulator: count the number of full brake applications with the engine off before the warning comes, and check the gas pre-charge with the charging kit.',
        'Disc wear: many axles have a check port where piston travel or stack height is measured with a gauge; use the maker\'s method.',
        'A rising axle oil level means brake oil passing the piston seals into the axle (where the brake circuit is separate).',
        'Parking brake (spring applied, hydraulically released): measure the release pressure; dragging = low release pressure; not holding = worn discs or broken springs.',
      ] },
      { name: 'Strip down', steps: [
        'Drain the axle oil, remove the wheel hub or planetary end as the maker shows, and lift out the brake pack in order.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Friction disc thickness and the whole stack (clutch-pack calculator); glazing; steel plates flat and not blue; piston seals and the piston bore.',
      ] },
      { name: 'Repair', steps: [
        'New friction and steel discs as a set; new piston seals; renew the accumulator bladder or re-charge it to the maker\'s pre-charge.',
      ] },
      { name: 'Assemble', steps: [
        'Set the stack clearance to the maker\'s figure; fill the axle with the oil the maker specifies (wet brakes need the friction-modified grade, or they chatter and squeal); bleed the brakes as the maker shows.',
      ] },
      { name: 'Test and commission', steps: [
        'Brake test and parking brake hold test again; check the axle temperature after a working run.',
      ] },
    ],
    measures: [
      { what: 'Brake apply pressure', how: 'Gauge on the test point', limit: 'Maker\'s figure' },
      { what: 'Accumulator pre-charge', how: 'Charging kit gauge, hydraulic pressure released', limit: 'Maker\'s figure' },
      { what: 'Disc wear / stack height', how: 'Maker\'s gauge or depth gauge', limit: 'Maker\'s limit' },
      { what: 'Parking brake release pressure', how: 'Gauge', limit: 'Maker\'s figure' },
    ],
    calcs: ['clutch-pack'],
    drawings: [WD('wheel-loader-arrangement')],
    model3d: 'wheel-loader',
    mistakes: [
      'Opening brake lines with the accumulators still charged.',
      'Wrong axle oil in wet-brake axles.',
      'Charging an accumulator with air.',
      'Changing discs without finding why the axle ran hot (a dragging parking brake).',
    ],
  },
  {
    id: 'plant-steering',
    title: 'Hydraulic steering: steering metering unit, priority valve, cylinders and articulation joint',
    area: 'hydraulic',
    families: ['plant'],
    when: ['Heavy steering', 'Wandering or free play', 'Steering wheel turns but the machine does not steer (wheel slip)', 'Machine steers by itself or kicks back', 'Slow steering one way'],
    tools: ['Pressure gauge for the steering test port', 'Stopwatch', 'Dial indicator', 'Flow meter', 'Seal kits'],
    safety: [
      'Fit the articulation lock bar before working between the frames; nobody between the frames when the engine runs.',
      'Lower the equipment and release pressure before opening lines.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Steering cycle time lock to lock at the maker\'s engine speed, both ways.',
        'Steering relief pressure at the test port; low = relief valve or the priority valve not giving steering its priority.',
        'Steering wheel slip: hold the steering at full lock and measure how fast the wheel can be turned at the maker\'s torque. High slip = worn metering unit or a leaking cylinder; test the cylinders for internal leakage to separate them.',
        'Kick-back or self-steering: a wrongly timed metering unit after a repair, or a faulty check valve.',
        'Articulated machines: play at the articulation pins and the steering cylinder pins with a pry bar and dial indicator.',
      ] },
      { name: 'Strip down', steps: [
        'Steering metering unit: on a clean bench; mark the rotor set and drive shaft before removing them.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Rotor set, spool and sleeve for scoring; centring springs; cylinder rods for pitting; pin and bush wear.',
      ] },
      { name: 'Repair', steps: [
        'Seal kit or a new metering unit; cylinder seals; new pins and bushes (see the pins, bushes and line boring procedure).',
      ] },
      { name: 'Assemble', steps: [
        'Time the rotor set to the drive shaft exactly as the maker shows: one tooth out makes the machine steer by itself or the wheel kick.',
      ] },
      { name: 'Test and commission', steps: [
        'Cycle time, relief pressure and wheel slip again; drive and check for wander and kick-back.',
      ] },
    ],
    measures: [
      { what: 'Steering cycle time', how: 'Stopwatch lock to lock', limit: 'Maker\'s figure' },
      { what: 'Steering relief pressure', how: 'Gauge on the test port', limit: 'Maker\'s figure' },
      { what: 'Steering wheel slip', how: 'Turns per minute at full lock with the maker\'s torque', limit: 'Maker\'s maximum' },
    ],
    calcs: ['hyd-cylinder'],
    drawings: [WD('wheel-loader-arrangement')],
    model3d: 'wheel-loader',
    mistakes: [
      'Mistiming the rotor set on assembly.',
      'Changing the metering unit when the priority valve was at fault.',
      'Ignoring worn articulation pins (they feel like steering free play).',
    ],
  },
  {
    id: 'plant-planetary-axle-hub',
    title: 'Wheeled-machine planetary axle hub: wheel bearings, hub seals and planetary gears',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Oil leaking at the wheel hub', 'Wheel wobble or bearing noise', 'Hot hub', 'Metal on the hub drain plug'],
    tools: ['Hub nut socket and torque wrench', 'Bearing pullers and drivers', 'Dial indicator', 'Seal installer', 'Wheel dolly or hoist for the wheel'],
    safety: ['Support the machine on rated stands, never only on the jack; chock the other wheels and fit the articulation lock bar.', 'Wheels and tyres are heavy: use a wheel dolly or hoist.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Wheel raised: rock it top and bottom with the dial indicator on the hub to measure bearing end play; spin it and listen.',
        'Drain the hub oil and check the magnetic plug for chips.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the wheel, the planetary cover, the sun gear and the planet carrier, then the hub nut and the hub with its bearings and seal.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Planet gears, pins and needle bearings; ring gear; bearing cups and cones; the seal running surface for grooves.',
      ] },
      { name: 'Repair', steps: [
        'Renew bearings as cup and cone sets, the hub seal, and worn planetary parts.',
      ] },
      { name: 'Assemble', steps: [
        'Set the wheel bearing preload by the maker\'s method (rolling torque or end play) and lock the hub nut as shown; fill the hub with the oil the maker specifies to the level mark with the hub turned as shown.',
      ] },
      { name: 'Test and commission', steps: [
        'Short run, feel the hub temperature, check for leaks; recheck the oil level.',
      ] },
    ],
    measures: [
      { what: 'Wheel bearing preload or end play', how: 'Rolling torque or dial indicator', limit: 'Maker\'s figure' },
    ],
    calcs: ['backlash'],
    drawings: [WD('wheel-loader-arrangement')],
    model3d: 'sys-powertrain',
    mistakes: ['Reusing the hub seal.', 'Setting preload with the old bearings mixed with new ones.', 'Filling the hub at the wrong position (wrong oil level).'],
  },
  {
    id: 'plant-undercarriage-wear',
    title: 'Undercarriage wear measurement: link pitch, bushings, link height, rollers, idlers, sprockets and track sag',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Planning undercarriage costs', 'Track jumping off or snaking', 'Sprocket teeth hooked', 'Track too tight or too slack'],
    tools: ['Steel tape and the maker\'s pitch measuring span', 'Outside calipers for bushings', 'Depth gauge for link height and grouser height', 'Sprocket tooth template', 'Straightedge for track sag', 'Grease gun for the track adjuster'],
    safety: [
      'The track adjuster holds grease at very high pressure: loosen only the relief valve, a little at a time, and never the grease fitting; keep your face and body away from it.',
      'Never stand in front of the idler or recoil spring housing while slackening a track.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Clean the undercarriage and park on level ground. Drive forward and stop without braking so the track sits naturally, as the maker\'s measurement method says.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Link pitch: measure over the maker\'s number of links on the upper run with the track tight, and divide by the number of links. Pitch grows as pins and bushings wear inside.',
        'Bushing outside diameter with calipers (wear is on the sprocket side).',
        'Link height from the rail to the shoe surface with the depth gauge; grouser height.',
        'Track and carrier roller tread diameter or rail depth; roller flange wear; idler tread and flange.',
        'Sprocket teeth with the template.',
        'Track sag: between the carrier roller and the idler (or the front idler and first roller) with the straightedge, at the maker\'s point.',
        'Per cent worn for each part: the wear used up (new size minus measured) divided by the wear allowed (new size minus the maker\'s limit). Record every measurement with the machine hours: the wear rate tells you when to act.',
      ] },
      { name: 'Repair', steps: [
        'Adjust track sag to the maker\'s figure for the ground (wetter, sticky ground needs more sag). Too tight a track wears every part fast.',
        'Turn pins and bushings at the point the maker recommends, before the bushings wear through; renew sprockets with new chains.',
      ] },
      { name: 'Test and commission', steps: [
        'Drive forward and back, recheck the sag after the track settles; record the readings in the machine file.',
      ] },
    ],
    measures: [
      { what: 'Link pitch', how: 'Tape over the maker\'s span', limit: 'Maker\'s new size and wear limit' },
      { what: 'Bushing diameter, link height, grouser height', how: 'Calipers and depth gauge', limit: 'Maker\'s new size and wear limit' },
      { what: 'Roller, idler and sprocket wear', how: 'Gauge and template', limit: 'Maker\'s wear limit' },
      { what: 'Track sag', how: 'Straightedge at the maker\'s point', limit: 'Maker\'s figure for the ground' },
    ],
    drawings: [WD('undercarriage-exploded')],
    model3d: 'dozer',
    mistakes: [
      'Running tracks too tight.',
      'Measuring pitch on the slack run.',
      'New chains on worn sprockets, or new sprockets on worn chains.',
      'Not recording readings with the hours.',
    ],
  },
  {
    id: 'plant-pins-bushes-line-boring-welding',
    title: 'Pins and bushes, line boring and structural crack repair by welding',
    area: 'hydraulic',
    families: ['plant'],
    when: ['Play at boom, arm, bucket or loader joints', 'Grease will not enter a joint', 'Ovalled bores that no longer hold a bush', 'Cracks in the boom, arm, frame or bucket'],
    tools: ['Pry bar and dial indicator for joint play', 'Pin puller or press', 'Bush drivers or a freezing agent for bush fitting', 'Portable line boring and bore welding machine', 'Crack detection kit (dye penetrant or magnetic particle)', 'Grinder, drill and low-hydrogen welding consumables kept dry', 'Preheat torch and temperature crayons or thermometer'],
    safety: [
      'Support the attachment with stands or blocks before removing a pin; never put fingers in a bore to line it up.',
      'Before welding: disconnect the batteries and the electronic control unit connectors, clamp the welding earth next to the weld so current never passes through bearings, pins, cylinders or gears, and remove or shield hydraulic hoses.',
      'Fire watch during and after welding; grinding sparks travel far.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Measure joint play with the pry bar and dial indicator; compare with the maker\'s limit.',
        'Clean suspected cracks to bare metal and use dye penetrant or magnetic particle testing to find where the crack ends; cracks are always longer than they look.',
        'Ask why it cracked: overload, a worn pin hammering the bore, or an earlier poor repair.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the pin and bushes; check whether the bore is ovalled or stepped.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Pin diameter and straightness; bush bore; housing bore in two directions at each end (bore calculator for ovality).',
      ] },
      { name: 'Repair', steps: [
        'Line boring: set the boring bar on the true centre line of both bores (from the unworn reference faces), weld up the worn bores with the bore welder, then bore them to the size the new bush needs for its interference fit, as the maker gives.',
        'Crack repair: drill a crack-stop hole at each end of the crack, grind a full-depth groove to sound metal (check with dye), preheat to the temperature the steel and thickness need (high-strength steels need controlled preheat and interpass temperature: follow the maker\'s repair welding instructions), weld in multiple passes with dry low-hydrogen consumables, and grind flush in the direction of the main stress.',
        'Reinforcing plates only where the maker allows; taper the ends and never end a weld square across the main stress.',
      ] },
      { name: 'Assemble', steps: [
        'Fit bushes with the driver or by freezing; new seals; grease until clean grease comes out; new pin retainers.',
      ] },
      { name: 'Test and commission', steps: [
        'Dye check the finished weld when it has cooled; paint; work the joint through its full travel; recheck for cracks after the first working days.',
      ] },
    ],
    measures: [
      { what: 'Joint play', how: 'Pry bar and dial indicator', limit: 'Maker\'s limit' },
      { what: 'Housing bore size and ovality', how: 'Bore gauge in two directions', limit: 'Maker\'s bush fit' },
    ],
    calcs: ['bore'],
    drawings: [WD('excavator-general-arrangement')],
    model3d: 'excavator',
    mistakes: [
      'Welding over a crack without grinding it out.',
      'No preheat on thick or high-strength steel.',
      'Welding earth clamped far from the weld (arcs through bearings and pins).',
      'Fitting a new pin in an ovalled bore.',
    ],
  },
  {
    id: 'plant-cab-air-conditioning',
    title: 'Cab air conditioning: no cooling, weak cooling, compressor, pressures, leaks and recharge',
    area: 'electrical',
    families: ['plant'],
    when: ['No cooling or weak cooling', 'Cooling comes and goes', 'Compressor clutch not engaging', 'Noisy compressor', 'Water dripping inside the cab'],
    tools: ['Manifold gauge set for the machine\'s refrigerant', 'Refrigerant recovery machine', 'Vacuum pump', 'Charging scale', 'Electronic leak detector or UV dye kit', 'Multimeter and thermometer'],
    safety: [
      'Refrigerant causes frostbite and eye injury: goggles and gloves.',
      'Never vent refrigerant to the air: recover it with the recovery machine. Only trained, licensed technicians handle refrigerant.',
      'Never heat a refrigerant cylinder.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Cab and fresh-air filters and the condenser fins first: on plant, dust is the commonest cause of weak cooling. Blow the condenser from the fan side backwards.',
        'Blower on every speed; water drain from the evaporator clear (blocked drain = water in the cab).',
        'Compressor clutch: is there voltage at the clutch? If not, follow the circuit: fuse, relay, the pressure switches and the evaporator frost sensor or thermostat.',
        'Gauges on the service ports with the engine at the maker\'s speed: compare low and high side with the maker\'s chart for the outside temperature. Both low = short of refrigerant (find the leak); high side high = condenser blocked, fan fault or overcharge; low side high and high side low = weak compressor; low side very low = restriction at the expansion valve or receiver-drier, or moisture freezing.',
      ] },
      { name: 'Strip down', steps: [
        'Recover the refrigerant before opening anything.',
      ] },
      { name: 'Repair', steps: [
        'Find leaks with the detector or dye; renew the failed part, O-rings lubricated with the system\'s oil.',
        'Renew the receiver-drier every time the system is opened.',
      ] },
      { name: 'Assemble', steps: [
        'Evacuate with the vacuum pump and hold the vacuum for the maker\'s time to prove the system tight and dry it.',
        'Charge by weight with the refrigerant and amount on the machine\'s label; add the oil type and quantity the maker gives for the parts renewed.',
      ] },
      { name: 'Test and commission', steps: [
        'Pressures against the chart; vent outlet temperature; clutch cycling; no leaks.',
      ] },
    ],
    measures: [
      { what: 'Low and high side pressures', how: 'Manifold gauges at the maker\'s engine speed', limit: 'Maker\'s chart for the outside temperature' },
      { what: 'Refrigerant charge', how: 'Charging scale', limit: 'Amount on the machine label' },
    ],
    calcs: ['voltage-drop'],
    model3d: 'sys-electrical',
    mistakes: [
      'Topping up without finding the leak.',
      'Charging by gauge reading instead of by weight.',
      'Not renewing the receiver-drier.',
      'Ignoring a blocked condenser.',
    ],
  },
];
