/**
 * Marine overhaul and repair procedures (2026-12-14, owner directive: fill every Marine Oracle gap).
 * Outboard powerhead, gearcase shimming, sterndrive bellows/gimbal/alignment, marine gearbox,
 * saildrive diaphragm seal, hydraulic steering, propeller sizing and engine mounts.
 *
 * Rules as for every procedure (../types): no invented figures. Every pass/fail value is "the maker's
 * figure", read from the engine's own manual and entered in the measurement sheet. Method and order of
 * work follow common marine workshop practice and the makers' published owner and service procedures
 * (kept internal; no names on screen).
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

export const MARINE_PROCEDURES: Procedure[] = [
  {
    id: 'marine-outboard-powerhead',
    title: 'Outboard powerhead overhaul: compression, strip-down, measure, rebuild and run-in',
    area: 'marine',
    families: ['marine'],
    when: ['Low compression on one or more cylinders', 'Knocking or a seized engine', 'Milky oil (water in the oil) or oil that smells of fuel', 'Blue smoke or high oil use', 'After an overheat or after the engine was submerged'],
    tools: ['Compression gauge and leak-down tester', 'Flywheel puller (never a hammer)', 'Bore gauge, micrometers and feeler gauges', 'Bearing clearance measuring strip', 'Valve spring compressor and piston ring compressor', 'Torque wrench and angle gauge', 'Engine hoist on the lifting eye', 'Full gasket and seal kit'],
    safety: [
      'Remove the kill cord, disconnect the battery and the spark plug leads, and drain the fuel lines before starting.',
      'Lift the powerhead only with a hoist on its lifting eye; it is top-heavy and slides off the midsection without warning.',
      'Use the flywheel puller: hammering the flywheel cracks its magnets and shears the key, and the timing is then wrong.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Compression test every cylinder, engine warm, all plugs out, throttle held wide open. Write each reading down: the spread between cylinders matters as much as the figure.',
        'Leak-down test the low cylinder: air at the intake = inlet valve, at the exhaust = exhaust valve, in the crankcase = rings, bubbles in the water jacket = head gasket or a crack.',
        'Look at the oil: milky = water (head gasket, cracked casting or a submersion); smells of fuel = a leaking injector or vapour separator float flooding the crankcase.',
        'Look into each cylinder with a borescope through the plug hole: scoring, melted piston crown, a broken ring land.',
        'If it overheated, find the cause before you strip it: water pump impeller, intake grilles, thermostat and pressure relief (poppet) valve. Otherwise the new engine overheats too.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the cowl, disconnect the harness, fuel, throttle and shift links. Photograph every connection.',
        'Set the engine at its timing marks and mark the belt or chain before removing it. Remove the flywheel with the puller, then the stator and the timing drive.',
        'Remove the head(s) and look at the gasket: the leak path shows as a clean or burnt track between a cylinder and a water passage.',
        'Remove the powerhead mounting bolts and lift it off the midsection. Split the crankcase, mark each rod and cap to its cylinder, remove pistons and the crankshaft. Keep every part in cylinder order.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Bores: measure at the top, middle and bottom of the ring travel, in two directions, for wear, taper and ovality (bore calculator).',
        'Pistons: skirt diameter at the maker\'s height; piston to bore clearance (clearance calculator). Ring end gap in the bore, square at the bottom of ring travel (ring-gap calculator).',
        'Crankshaft journals and crankpins with the micrometer (journal calculator); main and rod bearing clearance with the measuring strip.',
        'Head and block faces flat with a straightedge and feelers; valves, seats and guides; cam lobes and followers.',
        'Water jackets and passages: salt corrosion around the exhaust passages and at the head gasket faces is the usual cause of a repeat gasket failure.',
        'Two-stroke engines: reed valves (petals flat, no cracks), crankshaft seals and needle bearings as well.',
      ] },
      { name: 'Repair', steps: [
        'Hone, or rebore to the next oversize when wear is past the maker\'s limit. New rings always; new pistons when skirt clearance is out.',
        'Recut or lap valve seats, renew guides and stem seals as needed.',
        'Clean the water passages back to bare metal; renew the thermostat, the pressure relief valve and every gasket, O-ring and seal.',
        'Repair damaged threads with thread inserts; never reuse bolts the maker lists as stretch (torque-to-yield) bolts.',
      ] },
      { name: 'Assemble', steps: [
        'Everything washed and blown dry; assembly oil on every bearing and bore surface.',
        'Ring gaps set round the piston as the maker shows; rods and caps back on their own cylinders with the marks matching.',
        'Torque the crankcase, rods and head in the maker\'s sequence and stages.',
        'Timing marks aligned, belt or chain fitted, then turn the crank by hand two full turns and check the marks again.',
        'New flywheel key; flywheel nut to the maker\'s torque.',
      ] },
      { name: 'Test and commission', steps: [
        'Fill the oil, prime the fuel system, connect the flushing attachment or put the leg in a test tank; check the tell-tale stream at once.',
        'Warm up at idle, check the timing and look for oil, fuel and water leaks.',
        'Run-in as the maker says (varied throttle, no long full-throttle runs), change the oil and filter after the run-in and test compression again.',
      ] },
    ],
    measures: [
      { what: 'Compression, each cylinder', how: 'Warm engine, all plugs out, throttle wide open', limit: 'Maker\'s figure and the maker\'s maximum spread between cylinders' },
      { what: 'Bore wear, taper and ovality', how: 'Bore gauge at three depths, two directions', limit: 'Maker\'s service limit' },
      { what: 'Ring end gap', how: 'Feeler gauge, ring square in the bore', limit: 'Maker\'s figure' },
      { what: 'Main and rod bearing clearance', how: 'Measuring strip or micrometer and bore gauge', limit: 'Maker\'s figure' },
    ],
    calcs: ['bore', 'ring-gap', 'clearance', 'journal'],
    drawings: [WD('outboard-motor-cutaway')],
    model3d: 'outboard',
    mistakes: [
      'Rebuilding an overheated engine without fixing the water pump, intake or thermostat that caused it.',
      'Hammering the flywheel off.',
      'Mixing rod caps between cylinders.',
      'Reusing stretch bolts.',
      'Not flushing with fresh water after salt-water use, so corrosion starts again in the new passages.',
    ],
  },
  {
    id: 'marine-gearcase-shimming',
    title: 'Outboard and sterndrive gearcase: pinion height, backlash and bearing preload shimming',
    area: 'marine',
    families: ['marine'],
    when: ['After new gears, bearings, drive shaft or housing', 'Gear whine', 'Chipped teeth or a clunk on shifting', 'Rounded clutch dog edges'],
    tools: ['The maker\'s shimming gauge for the pinion height', 'Dial indicator with magnetic base and backlash indicator arm', 'Micrometer to measure shims', 'Bearing pullers and a press', 'Torque wrench and a low-range torque wrench for rolling torque', 'Gear marking compound', 'Gearcase pressure and vacuum tester'],
    safety: ['Remove the kill cord and disconnect the battery and plug leads before working near the propeller.', 'Wear eye protection when pressing bearings; support the gearcase so it cannot fall.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Drain and look at the oil: metal chips (not fine paste) mean a failing gear or bearing.',
        'Before stripping, lock the propeller shaft in gear and measure the existing backlash: it tells you whether the old setting had moved.',
        'Turn the drive shaft by hand: roughness or a tight spot points to a bearing.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the gearcase, the water pump, the propeller shaft bearing carrier, then the drive shaft and pinion, then the forward gear and its bearing cup.',
        'Keep every shim pack with the part it came from, labelled, and measure each pack with the micrometer.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Gear teeth: wear pattern, pitting and chips. Clutch dog edges rounded off come from slow or partial shifting: check the shift cable adjustment before you blame the gears.',
        'Bearings, the shift cam and plunger, and the propeller shaft for straightness.',
      ] },
      { name: 'Repair', steps: [
        'Renew gears as a matched set when the maker supplies them that way, and bearings in pairs.',
      ] },
      { name: 'Assemble', steps: [
        'Pinion height first: fit the drive shaft with its bearings and pinion, apply the load the maker specifies to seat the bearing, and measure the gap between the pinion face and the shimming gauge with feelers. Change the shim under the drive shaft bearing cup by the difference between your reading and the maker\'s figure.',
        'Forward gear backlash: with the drive shaft held under the specified load and the propeller shaft locked, rock the drive shaft and read the indicator arm at the maker\'s radius. Shims behind the gear\'s bearing cup move the gear towards the pinion and reduce backlash; removing shims increases it. Change in small steps and measure again.',
        'Reverse gear backlash the same way, in the bearing carrier.',
        'Bearing preload where the maker gives it: rolling torque of the shaft with the low-range torque wrench.',
        'Check the contact pattern with marking compound: it should sit in the middle of the tooth, not at the toe, heel, top or root.',
      ] },
      { name: 'Test and commission', steps: [
        'Turn by hand through both gears: smooth, no tight spots. Shift through forward, neutral and reverse.',
        'Pressure and vacuum test the gearcase, fill with oil from the bottom plug until it comes out of the vent, then test run.',
      ] },
    ],
    measures: [
      { what: 'Pinion height gap', how: 'Feelers between the pinion and the shimming gauge, drive shaft under load', limit: 'Maker\'s figure' },
      { what: 'Forward and reverse gear backlash', how: 'Dial indicator on the arm at the maker\'s radius', limit: 'Maker\'s range' },
      { what: 'Drive shaft rolling torque (preload)', how: 'Low-range torque wrench', limit: 'Maker\'s figure' },
      { what: 'Gearcase leak test', how: 'Pressure, then vacuum, for the maker\'s time', limit: 'Maker\'s hold figure' },
    ],
    calcs: ['backlash'],
    drawings: [WD('outboard-gearcase-exploded'), WD('outboard-motor-cutaway')],
    model3d: 'outboard',
    mistakes: [
      'Refitting the old shim packs after changing gears or bearings: the new parts are a different size.',
      'Measuring backlash without the specified load on the drive shaft.',
      'Setting backlash before the pinion height.',
      'Skipping the contact pattern check.',
    ],
  },
  {
    id: 'marine-sterndrive-bellows-gimbal',
    title: 'Sterndrive: bellows, gimbal bearing, U-joints and engine alignment',
    area: 'marine',
    families: ['marine'],
    when: ['Water in the bilge at the transom', 'Bellows due by age or cracked', 'Rumble from the gimbal bearing', 'Clicking or grinding from the U-joints', 'After the drive or the engine has been removed'],
    tools: ['The maker\'s engine alignment tool', 'Gimbal bearing puller and slide hammer', 'Bellows installation tools and the adhesive the maker specifies', 'Stainless marine hose clamps', 'Marine grease and a grease gun', 'Hoist or jack to support the drive'],
    safety: [
      'Work only with the boat ashore: with the drive off, the transom is open to the sea.',
      'Disconnect the battery and remove the key. Put the drive in neutral before disconnecting the shift cable.',
      'Support the drive\'s weight before removing the last fasteners.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Flex every bellows (U-joint, exhaust and shift cable boot) fully open and look into the folds: cracks start there.',
        'With the drive off, turn the gimbal bearing by hand: any roughness or noise = renew.',
        'Move each U-joint through its full angle: any play or notchy feel = renew.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the drive as the maker describes (neutral first; mark the shift cable setting). Remove the bellows clamps, the bellows and the shift cable boot. Pull the gimbal bearing with the puller.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Engine coupler splines and the drive input shaft splines for wear; the transom plate, gimbal ring and hinge pins for corrosion and play; the steering links.',
      ] },
      { name: 'Repair', steps: [
        'New bellows bonded to the flange with the maker\'s adhesive; clamps turned so the screw heads clear the drive; new gimbal bearing pulled in square and fully seated; U-joints renewed when any play is found.',
      ] },
      { name: 'Assemble', steps: [
        'Engine alignment: push the alignment tool through the gimbal bearing into the engine coupler. It must slide in and out with no force. If it binds, raise or lower the engine front mounts evenly and try again; lock the mounts.',
        'Grease the coupler and shaft splines as the maker says, refit the drive in neutral and adjust the shift cable.',
      ] },
      { name: 'Test and commission', steps: [
        'At launch, check the inside of the transom for leaks before leaving the dock.',
        'Shift through forward, neutral and reverse; check the steering lock to lock; run and listen for the U-joints and bearing.',
      ] },
    ],
    measures: [
      { what: 'Engine alignment', how: 'Alignment tool through the gimbal bearing into the coupler', limit: 'Slides in and out freely (pass/fail)' },
      { what: 'U-joint play', how: 'By hand through the full angle', limit: 'No play, no notchiness' },
    ],
    mistakes: [
      'Skipping the alignment check after a new gimbal bearing or engine mounts: the coupler and U-joints wear out quickly.',
      'Using clamps that are not marine stainless.',
      'Removing the drive while in gear.',
      'Leaving the boat afloat without checking the new bellows for leaks.',
    ],
    drawings: [WD('sterndrive-section')],
    model3d: 'sterndrive',
  },
  {
    id: 'marine-gearbox-overhaul',
    title: 'Marine gearbox (reverse and reduction) overhaul: clutches, bearings, oil cooler and damper plate',
    area: 'marine',
    families: ['marine'],
    when: ['Slipping in gear or slow engagement', 'No drive in one direction', 'Noise or a hot gearbox', 'Metal or burnt smell in the oil', 'Milky gearbox oil (oil cooler leak)', 'Rattle at idle (damper plate)'],
    tools: ['Pressure gauge for the clutch test port', 'Dial indicator and feeler gauges', 'Bearing pullers and a press', 'Clutch spring compressor', 'Torque wrench', 'Seal kit and the oil grade the maker specifies'],
    safety: [
      'Isolate the engine start before working on the gearbox or shaft.',
      'Support the gearbox weight before separating it from the engine.',
      'Close the raw-water seacock before removing the oil cooler.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'Check the oil level the way the maker says (some dipsticks are read screwed in, some resting on the thread) and the oil itself: burnt smell, metal, or milky from a cooler leak.',
        'Check that the shift cable moves the gearbox lever fully into its detent in both directions: a short cable is the commonest cause of slipping.',
        'Hydraulic gearboxes: measure the clutch pressure at the test port in each direction and compare with the maker\'s figure. Low in both = pump, filter or relief valve; low in one = that clutch\'s seals.',
        'Mechanical cone-clutch gearboxes: adjust as the maker describes before condemning the cones.',
      ] },
      { name: 'Strip down', steps: [
        'Disconnect the shaft coupling, separate the gearbox from the engine and check the damper plate (broken springs, worn splines).',
        'Open the case; remove the shafts and clutch packs, keeping each pack in order.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Friction plates for thickness and glazing; steel plates for flatness and blue heat marks; clutch pack clearance (clutch-pack calculator).',
        'Piston seals, bearings, gear teeth, the oil pump and the thrust bearing.',
        'Pressure test the oil cooler: a leak puts water into the gearbox oil or oil into the sea.',
      ] },
      { name: 'Repair', steps: [
        'Renew friction and steel plates as a set, all seals and O-rings, worn bearings and the damper plate if worn. Re-tube or renew a leaking cooler.',
      ] },
      { name: 'Assemble', steps: [
        'Set each clutch pack clearance and the shaft end float with the dial indicator and shims, to the maker\'s figures.',
        'Torque to the maker\'s figures and fill with the oil grade the maker specifies (some gearboxes take engine oil, some automatic transmission fluid).',
        'Refit to the engine and realign the shaft (see the shaft alignment procedure).',
      ] },
      { name: 'Test and commission', steps: [
        'Clutch pressure ahead and astern; engagement time; oil temperature after a run under load; no leaks.',
      ] },
    ],
    measures: [
      { what: 'Clutch pressure, ahead and astern', how: 'Gauge on the test port, engine at the maker\'s speed', limit: 'Maker\'s figure' },
      { what: 'Clutch pack clearance', how: 'Feelers or dial indicator', limit: 'Maker\'s range' },
      { what: 'Shaft end float', how: 'Dial indicator', limit: 'Maker\'s range' },
    ],
    calcs: ['clutch-pack', 'backlash'],
    drawings: [WD('marine-inboard-installation')],
    model3d: 'marine-diesel',
    mistakes: [
      'Overhauling the gearbox when the shift cable did not reach the detent.',
      'Wrong oil type.',
      'Ignoring a milky oil sample: the cooler leaks and the clutches fail next.',
      'Not realigning the shaft after refitting.',
    ],
  },
  {
    id: 'marine-saildrive-seal',
    title: 'Saildrive hull diaphragm seal renewal and leg removal',
    area: 'marine',
    families: ['marine'],
    when: ['The maker\'s renewal interval for the diaphragm seal is reached', 'Seal cracked, swollen or wet', 'Seal alarm (where a sensor is fitted between double seals)', 'Leg damage or a leaking lower leg'],
    tools: ['Engine hoist or the maker\'s lifting points', 'Jacks and timber to support the leg', 'New diaphragm seal, clamp ring fasteners and the sealant the maker specifies', 'Torque wrench', 'New engine mounts if due', 'New leg anode'],
    safety: [
      'Boat ashore only: the hull is open while the seal is out.',
      'Support the engine before the leg\'s weight is released; use rated lifting gear.',
    ],
    stages: [
      { name: 'Diagnose first', steps: [
        'From inside the bilge look at the seal: cracks, perishing, oil-swollen rubber, water weeping at the clamp ring. Check the seal sensor and its wiring where fitted.',
        'Drain a little leg oil: milky = a lower leg seal, which is done at the same time.',
      ] },
      { name: 'Strip down', steps: [
        'Drain the leg oil, remove the propeller and anode, disconnect the shift cable in neutral.',
        'Support the engine, release the mounts and lift or slide the engine as the maker describes; lower the leg out of the hull or remove the clamp ring. Remove the old diaphragm and clean the hull flange.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Hull flange: cracks, voids or soft laminate. Engine mounts: cracked or oil-soaked rubber. The aluminium leg: paint damage and corrosion.',
      ] },
      { name: 'Repair', steps: [
        'Fit the new diaphragm the right way round as the maker shows; renew the mounts if due; repaint the leg with an antifouling that is safe on aluminium (never a copper-based one).',
      ] },
      { name: 'Assemble', steps: [
        'Seat the seal evenly; tighten the clamp ring fasteners in a cross pattern to the maker\'s torque. Refit the engine on its mounts at the maker\'s height. New anode with clean metal contact. Fill the leg oil from the bottom.',
      ] },
      { name: 'Test and commission', steps: [
        'Afloat, check the seal at once and again after a run before leaving the boat; shift and drive ahead and astern.',
      ] },
    ],
    measures: [
      { what: 'Clamp ring torque', how: 'Torque wrench, cross pattern', limit: 'Maker\'s figure' },
      { what: 'Engine mount height', how: 'Measured at each mount', limit: 'Maker\'s figure' },
    ],
    drawings: [WD('saildrive-section')],
    model3d: 'saildrive',
    mistakes: [
      'Copper antifouling on the aluminium leg.',
      'Leaving the seal past its interval because it "looks fine".',
      'Reusing clamp fasteners the maker says to renew.',
      'Launching without checking the seal from inside straight away.',
    ],
  },
  {
    id: 'marine-hydraulic-steering',
    title: 'Hydraulic steering: bleeding, leaks, helm pump and cylinder seals',
    area: 'marine',
    families: ['marine'],
    when: ['Spongy steering or more turns lock to lock than normal', 'The wheel creeps when held', 'Hard steering', 'Fluid leaks', 'After any work that opened the system'],
    tools: ['Filler bottle and bleed tube kit', 'The fluid the maker specifies', 'Seal kits for the helm and cylinder', 'Spanners and a drip tray'],
    safety: ['Never run the engine or move the drive while lines are open.', 'Wipe up fluid at once: it makes the deck slippery.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Count the wheel turns lock to lock and compare with the maker\'s figure: more turns = air or a leak.',
        'Wheel creeps while held against a load = the helm pump\'s check valve (lock valve) is leaking.',
        'Look for leaks at the cylinder rod seal, the fittings and the helm shaft seal.',
        'Hard steering: disconnect the cylinder and move the engine or rudder by hand. If it is still stiff the cause is mechanical (corroded tilt tube or seized rudder stock), not hydraulic.',
      ] },
      { name: 'Strip down', steps: [
        'Remove the cylinder or the helm as needed and fit the maker\'s seal kit.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Cylinder rod for pitting and scoring (pitting cuts new seals at once); hoses for cracks; fittings for corrosion.',
      ] },
      { name: 'Repair', steps: [
        'New seals; a new rod when pitted; new hoses when cracked or hard.',
      ] },
      { name: 'Assemble', steps: [
        'Fill at the highest helm with the filler bottle. Bleed in the maker\'s order: turn the wheel to one lock and open the bleed screw on that side of the cylinder until fluid comes without bubbles, then the other side. With more than one helm, bleed from the lowest helm to the highest.',
        'Keep the filler bottle topped up throughout: if it runs dry, air goes back in and you start again. Set the final level as the maker says.',
      ] },
      { name: 'Test and commission', steps: [
        'Count the turns lock to lock again; hold the wheel against a load and check for creep; check for leaks; sea trial with turns at speed.',
      ] },
    ],
    measures: [
      { what: 'Turns lock to lock', how: 'Count from full port to full starboard', limit: 'Maker\'s figure' },
    ],
    mistakes: [
      'Using a fluid the maker does not list (the seals swell or shrink).',
      'Letting the filler bottle run dry during bleeding.',
      'Fitting new seals on a pitted rod.',
      'Blaming the hydraulics when the tilt tube or rudder stock is seized.',
    ],
  },
  {
    id: 'marine-propeller-sizing',
    title: 'Propeller sizing check: full-throttle rpm, pitch, slip and hull speed',
    area: 'marine',
    families: ['marine'],
    when: ['Engine does not reach its full-throttle rpm range', 'Engine over-revs', 'Poor acceleration onto the plane', 'After a change of engine, propeller or typical load', 'High fuel use, smoke or high temperature at full throttle (diesels)'],
    tools: ['Tachometer (the engine gauge checked against a hand-held optical one)', 'GPS for speed over ground', 'The propeller slip and hull speed calculators in the Marine Oracle calculators', 'Propeller pitch gauge'],
    safety: ['Full-throttle runs only in clear water, with a second person keeping lookout and the kill cord attached.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Load the boat as it is normally used (fuel, people, gear). In calm water, trim for best speed and run at full throttle. Record rpm and GPS speed.',
        'Run in both directions and average the speeds to cancel current and wind.',
        'Compare the rpm with the maker\'s full-throttle range. Below the range = too much pitch: the engine is overloaded (high temperature and smoke on diesels, damage over time). Above the range = too little pitch, or the propeller is ventilating or its hub is slipping.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Blades: bends, damaged tips and lost edge cup all change performance. A spun hub shows as rpm rising with no gain in speed.',
        'Check the pitch with the gauge if the propeller has been repaired.',
        'Slip: enter pitch, rpm, gear ratio and measured speed in the propeller slip calculator. Compare with similar boats; a sudden rise in slip points to blade damage, ventilation or a slipping hub.',
        'Displacement hulls: work out the hull speed from the waterline length. Extra pitch or power above that speed mostly buys fuel use and wake, not speed.',
      ] },
      { name: 'Repair', steps: [
        'Less pitch raises the full-throttle rpm, more pitch lowers it. Change one step at a time and test again. Diameter, blade count and cup also change the result: keep the rest the same while testing pitch.',
        'Repair or renew damaged propellers; renew a slipping hub insert.',
      ] },
      { name: 'Test and commission', steps: [
        'Repeat the loaded full-throttle test and record rpm, speed and slip in the boat\'s log for the next check.',
      ] },
    ],
    measures: [
      { what: 'Full-throttle rpm, loaded', how: 'Calibrated tachometer, both directions', limit: 'Maker\'s full-throttle range' },
      { what: 'Speed over ground', how: 'GPS, average of both directions', limit: 'Record' },
      { what: 'Propeller slip', how: 'Slip calculator from pitch, rpm, gear ratio and speed', limit: 'Compare with earlier records and similar boats' },
    ],
    drawings: [WD('marine-inboard-installation')],
    mistakes: [
      'Testing with an empty boat.',
      'Testing in one direction only.',
      'Choosing a propeller for top speed while the engine runs below its rpm range.',
      'Not checking the hub when rpm rises without speed.',
    ],
  },
  {
    id: 'marine-engine-mounts',
    title: 'Inboard engine mounts: inspection, renewal and re-alignment',
    area: 'marine',
    families: ['marine'],
    when: ['Vibration or a clunk when engaging gear', 'Engine moves visibly when shifting', 'Mount rubber cracked, oil-soaked or separated from its metal', 'Shaft alignment keeps drifting'],
    tools: ['Engine hoist or jacks with timber', 'Spanners and a torque wrench', 'Feeler gauges, straightedge and dial indicator', 'New mounts of the type and hardness the maker specifies, as a set'],
    safety: ['Support the engine weight on the hoist or blocks before removing any mount fastener; never put hands under a hanging engine.', 'Isolate the engine start.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Engine at idle: a helper shifts ahead and astern while you watch each mount. A mount that lifts or twists a lot has failed.',
        'Look at the rubber for cracks, separation from the metal and oil soaking (oil softens the rubber: fix the oil leak too). Check the mount fasteners and the engine bed for cracks or soft wood.',
      ] },
      { name: 'Strip down', steps: [
        'Disconnect the shaft coupling. Measure and record the height of each mount adjuster. Support the engine and remove one mount at a time where possible.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Engine bed, stringers and fasteners; brackets for cracks.',
      ] },
      { name: 'Repair', steps: [
        'Fit new mounts as a set, the same type and hardness both sides, set to the recorded heights.',
      ] },
      { name: 'Assemble', steps: [
        'Tighten to the maker\'s torque, then align the shaft at the coupling with the boat afloat (see the shaft alignment procedure) and lock the adjusters.',
      ] },
      { name: 'Test and commission', steps: [
        'Run in gear ahead and astern and watch the mounts; sea trial for vibration. Check the alignment again after the first few hours: new rubber settles.',
      ] },
    ],
    measures: [
      { what: 'Mount adjuster heights', how: 'Measured before removal and after fitting', limit: 'Same as recorded, then as alignment needs' },
      { what: 'Coupling alignment', how: 'Feelers at four points, two shaft positions', limit: 'Maker\'s alignment limit' },
    ],
    calcs: ['coupling'],
    drawings: [WD('marine-inboard-installation')],
    model3d: 'marine-diesel',
    mistakes: [
      'Renewing one mount only.',
      'Not re-aligning after new mounts.',
      'Leaving the oil leak that soaked the old mounts.',
      'Aligning with the boat ashore.',
    ],
  },
];
