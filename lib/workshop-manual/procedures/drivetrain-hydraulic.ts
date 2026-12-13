/**
 * Transmission, clutch, axle and hydraulic procedures for plant, tractors, combines and
 * forklifts (and marine gearboxes, which share the wet clutch method).
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

const D = (src: string, alt: string) => ({ src: `/images/workshop-manual/${src}.svg`, alt });

export const DRIVETRAIN_HYDRAULIC_PROCEDURES: Procedure[] = [
  {
    id: 'powershift-diagnose',
    title: 'Powershift transmission: pressure tests and stall test before you strip it',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Slipping in one or more gears', 'Delayed or harsh engagement', 'No drive', 'Transmission overheating', 'Transmission fault codes'],
    tools: ['Pressure gauges with hoses and adaptors for every test port', 'Infrared thermometer', 'Tachometer or scan tool', 'Scan tool for transmission codes and clutch calibration', 'Clean sample bottle'],
    safety: ['Chock the wheels, lower all attachments and apply the parking brake for every in-gear test.', 'Stall test only for the time the maker allows, then neutral at high idle to cool. Keep everyone clear of the machine.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Oil level at working temperature as the manual says (hot, engine running for most powershifts); oil smell (burnt) and colour; metal on the drain plug magnet.',
        'Cut open the filter: friction material (brown flakes) points to clutch wear; bright metal to gears or bearings; bronze to bushes or thrust washers.',
        'Read codes; on electronic transmissions check the clutch fill calibration has been done before suspecting hardware.',
        'Pressure test at every port the manual lists, at working temperature: main (system) pressure, converter in and out, lube, and each clutch pressure in every gear and direction. A clutch whose pressure is low only when engaged has a leaking piston seal or sealing ring; low pressure in all gears points to the pump, the main regulator or the filter.',
        'Stall test (torque converter machines): full throttle against the brakes in the gear the manual names, read engine speed. Too high = slipping clutch or converter fault; too low = low engine power or a converter stator fault.',
        'Cooler flow and temperature: high temperature with good pressures = cooler blocked or converter problem.',
      ] },
      { name: 'Repair', steps: [
        'Write down which pressures were wrong and in which gears; compare with the clutch application chart in the manual to find the one clutch common to the failed gears. That is the clutch pack to open.',
      ] },
    ],
    measures: [
      { what: 'Main, converter, lube and clutch pressures, each gear', how: 'Gauges at the test ports, oil at working temperature', limit: 'Maker\'s pressure table' },
      { what: 'Stall speed', how: 'Tachometer, full throttle, brakes on', limit: 'Maker\'s stall speed range' },
    ],
    drawings: [WD('torque-converter-powershift'), D('clutch-pack', 'Wet multi-plate clutch pack: section, parts and clearance check')],
    model3d: 'sys-powertrain',
    mistakes: ['Opening the transmission without pressure readings and replacing every clutch.', 'Stall testing too long and boiling the oil.', 'Checking the level cold when the manual says hot.'],
  },
  {
    id: 'clutch-pack-overhaul',
    title: 'Wet multi-plate clutch pack overhaul (powershift, tractor, forklift and marine gearboxes)',
    area: 'drivetrain',
    families: ['plant', 'marine'],
    when: ['Low pressure on one clutch', 'Slipping in the gears that use one clutch', 'Friction material in the filter'],
    tools: ['Spring compressor for the clutch drum', 'Snap-ring pliers', 'Feeler gauges', 'Dial indicator', 'Surface plate', 'Micrometer', 'Regulated low-pressure clean dry air with a rubber-tipped nozzle', 'Seal installation sleeves'],
    safety: ['Return springs are under load: release the compressor slowly.', 'Eye protection for air checks.'],
    stages: [
      { name: 'Strip down', steps: [
        'Before stripping, measure the pack clearance with a feeler (between the pressure plate and snap ring) or a dial indicator with air applied: it tells you how much has worn.',
        'Remove the snap ring, end (pressure) plate, then the friction discs and steel plates IN ORDER; lay them out as they came out and note any coned or wave plates and which way they faced.',
        'Compress the return springs, remove the retainer snap ring and the springs.',
        'Blow the piston out with low-pressure air at the feed hole, holding a cloth over it.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Friction discs: thickness with a micrometer against the minimum, grooves still present, no glazing, burning, flaking or broken teeth.',
        'Steel plates: flatness on a surface plate (feeler under the plate), heat blueing, scoring, tooth wear.',
        'Piston and its seals: cut, flattened or hardened seals; the check ball in the piston (if fitted) must move freely and seal.',
        'Drum and hub: spline wear (steps that catch the plates), seal bores and sealing ring grooves on the shaft, bushes.',
        'Return springs: free length or the spring pack height against the limit.',
      ] },
      { name: 'Assemble', steps: [
        'Soak new friction discs in the specified oil for the time the maker gives before fitting.',
        'New seals and sealing rings, lightly oiled; use the installation sleeves so lips are not rolled or cut. Rotating sealing rings must turn freely in their grooves.',
        'Piston in squarely (a seal compressor or a thin feeler-gauge band helps), springs, retainer, snap ring fully seated.',
        'Plates in the original order and orientation: steel, friction, steel... as the manual shows; coned plates facing the same way as before.',
        'Pressure plate and snap ring; measure the clearance. The clutch calculator tells you how much thicker or thinner the selective part must be.',
        'Air check: low-pressure air at the clutch feed port. You must hear a firm clunk as the pack applies and see it release when the air is removed, with no loud hiss (some leakage at rotating seal rings is normal; the manual says how much).',
      ] },
      { name: 'Test and commission', steps: [
        'After assembly, refill with the specified oil, run to temperature, repeat the pressure tests, and run the clutch calibration with the scan tool if the transmission is electronic.',
      ] },
    ],
    measures: [
      { what: 'Pack clearance (piston stroke)', how: 'Feeler at the snap ring or dial with air applied', limit: 'Maker\'s clearance range' },
      { what: 'Friction disc thickness', how: 'Micrometer, several points', limit: 'Maker\'s minimum' },
      { what: 'Steel plate flatness', how: 'Feeler under the plate on a surface plate', limit: 'Maker\'s maximum' },
    ],
    calcs: ['clutch-pack'],
    drawings: [WD('torque-converter-powershift'), D('clutch-pack', 'Clutch pack section: drum, piston and seals, return springs, plates, pressure plate, snap ring, clearance and air check')],
    model3d: 'clutch-pack',
    mistakes: ['Dry friction discs on assembly: they burn on the first engagement.', 'Coned plates fitted the wrong way: harsh engagement.', 'Not measuring clearance: too tight = drag and heat, too loose = slow engagement and slip.', 'Reusing the filter and cooler with friction debris in them.'],
  },
  {
    id: 'torque-converter',
    title: 'Torque converter: checks and when to renew',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Stall speed out of range', 'Overheating', 'Metal in the transmission oil'],
    tools: ['Dial indicator', 'Converter stator test tools from the maker', 'Flushing equipment'],
    safety: ['A converter is heavy and full of oil: lift it with the proper handles or a sling.'],
    drawings: [WD('torque-converter-powershift')],
    stages: [
      { name: 'Inspect and measure', steps: [
        'Converter end play with the maker\'s tool and a dial indicator.',
        'Stator one-way clutch: it must lock one way and turn freely the other.',
        'Pump drive hub: grooves where the seal runs, drive lugs or flats for wear.',
      ] },
      { name: 'Repair', steps: [
        'After any internal transmission failure, a converter cannot be cleaned of debris: renew or send for rebuild, and flush or renew the cooler and lines.',
      ] },
    ],
    model3d: 'sys-powertrain',
    mistakes: ['Refitting a converter full of metal from a failed clutch: the new transmission fails within hours.'],
  },
  {
    id: 'manual-gearbox-synchro',
    title: 'Manual gearbox and synchromesh (tractors, trucks and older plant)',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Jumps out of gear', 'Crunching on shifts', 'Hard to engage gear', 'Noise in one gear'],
    tools: ['Feeler gauges', 'Dial indicator', 'Bearing pullers and press', 'Micrometer'],
    safety: ['Support the tractor on stands and split it with the maker\'s splitting stands; never on a jack alone.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Adjust the clutch free play before blaming the gearbox for crunching (a dragging clutch makes every shift crunch).',
        'Which gear and when: jumping out under load = worn dog teeth, detent spring or fork; crunching on one gear = its synchro.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Synchro ring gap: ring pressed onto its gear cone, feeler gap between ring and gear dog teeth, against the minimum.',
        'Selector fork pads in the sleeve groove: clearance with a feeler; forks straight.',
        'Dog teeth: rounded or "backcut" faces worn away (the cause of jumping out).',
        'Detent balls and springs, interlock pins (they stop two gears engaging together).',
        'Gear end float on the shafts with a dial indicator; bearings for roughness; gear teeth for pitting.',
      ] },
      { name: 'Assemble', steps: [
        'Shim shaft bearings to the specified end float or preload (see differential for preload by rolling torque).',
        'Check every gear engages and the interlock stops two at once before closing the case.',
      ] },
    ],
    measures: [
      { what: 'Synchro ring to gear gap', how: 'Feeler, ring pressed on its cone', limit: 'Maker\'s minimum' },
      { what: 'Fork to sleeve groove clearance', how: 'Feeler', limit: 'Maker\'s maximum' },
      { what: 'Gear end float', how: 'Dial indicator', limit: 'Maker\'s range' },
    ],
    calcs: ['backlash'],
    model3d: 'tractor',
    mistakes: ['Ignoring clutch drag, then rebuilding the gearbox.', 'Leaving out an interlock pin.'],
  },
  {
    id: 'dry-clutch',
    title: 'Dry clutch overhaul: single and tractor dual (drive + PTO) clutches',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Clutch slips under load', 'Judder when moving off', 'Drag (gears crunch, tractor creeps with clutch down)', 'PTO will not stop or will not drive'],
    tools: ['Clutch alignment tool for the disc', 'Finger height gauge for the cover assembly', 'Dial indicator', 'Straightedge and feelers', 'Vernier caliper', 'Splitting stands (tractors)'],
    safety: ['Split tractors only on splitting stands or a frame designed for it.', 'Clutch dust: wet-wipe, never blow it with air.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Pedal free play: no free play causes slip (the release bearing holds the clutch partly out); too much causes drag. Adjust first.',
        'Oil on the clutch (rear crank seal or gearbox input seal leak) causes slip and judder: fix the leak during the repair.',
      ] },
      { name: 'Strip down', steps: [
        'Mark the cover to the flywheel; loosen the cover bolts evenly a turn at a time in a cross pattern.',
        'Note which way the disc (or each disc on a dual clutch) faces: "flywheel side" is usually stamped.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Disc: lining thickness or rivet head depth with a vernier against the minimum; no oil; damper springs tight; hub splines not worn.',
        'Pressure plate and flywheel faces: flatness with a straightedge, heat cracks, blueing; flywheel run-out with a dial.',
        'Diaphragm fingers or release levers: worn tips; on tractor dual clutches the release lever heights must be equal and set with the gauge.',
        'Release bearing turns smoothly; fork and pivot not worn; spigot (pilot) bearing or bush in the flywheel.',
      ] },
      { name: 'Assemble', steps: [
        'Disc(s) the right way round, centred with the alignment tool; cover bolts tightened evenly in steps to the torque.',
        'Dual clutches: set the main and PTO release lever heights exactly as the manual says; uneven levers cause judder.',
        'Light grease on the input splines and pivot points only; none on the faces.',
        'Adjust pedal free play and the PTO linkage; road test for slip, judder and full release.',
      ] },
    ],
    measures: [
      { what: 'Disc lining thickness / rivet depth', how: 'Vernier caliper', limit: 'Maker\'s minimum' },
      { what: 'Flywheel run-out', how: 'Dial indicator on the face', limit: 'Maker\'s maximum' },
      { what: 'Release lever / finger height', how: 'Height gauge', limit: 'Maker\'s setting and evenness' },
    ],
    drawings: [D('dry-clutch', 'Dry clutch: flywheel, disc, pressure plate, release bearing; measuring points')],
    model3d: 'tractor',
    mistakes: ['Fitting a new clutch without fixing the oil leak.', 'Disc backwards: the hub hits the flywheel bolts.', 'Unequal release lever heights on a dual clutch.'],
  },
  {
    id: 'differential-final-drive',
    title: 'Differential, bevel gear set and planetary final drives',
    area: 'drivetrain',
    families: ['plant'],
    when: ['Whine on drive or overrun', 'Clunk when taking up drive', 'Metal in the axle oil', 'Oil leak from a hub (duo-cone seal)'],
    tools: ['Dial indicator', 'Gear marking compound', 'Torque wrench or spring balance for rolling torque', 'Bearing pullers and installers', 'Duo-cone (floating) seal installation tool', 'Depth micrometer for pinion setting'],
    safety: ['Support the machine on stands rated for it; block the articulation joint or other axle before removing a hub.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Drain the oil into a clean pan: look for metal, water (milky) and friction material from wet brakes.',
        'Whine under drive only, or overrun only, points to the bevel set adjustment; rumble at all times points to bearings.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Before stripping: measure crown wheel backlash at several teeth with a dial at the outer end of a tooth, square to it. Readings that vary point to crown wheel run-out.',
        'Paint several crown wheel teeth with marking compound and turn the pinion both ways under a light load. Read the pattern on the drive and coast sides.',
        'Planetary hubs: sun, planet and ring gear teeth for pitting; planet pins and needle rollers; thrust washers; hub bearings.',
      ] },
      { name: 'Repair', steps: [
        'Pinion depth: set with the shim the manual calculates from the numbers etched on the pinion and housing.',
        'Pinion bearing preload: measured as the torque needed to keep the pinion turning (rolling torque) with no crown wheel fitted; adjust with shims or a collapsible spacer as designed.',
        'Backlash: move the crown wheel towards the pinion to reduce, away to increase (adjusting rings or shims), keeping the side bearing preload.',
        'Contact pattern rules: pattern towards the tooth TOP (face) = pinion too far out: move it in. Towards the ROOT (flank) = pinion too deep: move it out. Towards the TOE (small end) = increase backlash. Towards the HEEL (big end) = decrease backlash. Correct = centred on the tooth, slightly towards the toe on the drive side.',
        'Duo-cone (floating) seals: rubber toric rings clean and DRY (or with the evaporating fluid the maker specifies, never oil), installed with the tool so both seal rings sit at equal height; a film of clean oil on the metal faces only.',
      ] },
      { name: 'Assemble', steps: [
        'New gaskets and seals, locking devices on bearing adjusters, refill with the specified oil to the level plug, run and recheck for heat and noise.',
      ] },
    ],
    measures: [
      { what: 'Crown wheel backlash', how: 'Dial square to a tooth at its outer end, several teeth', limit: 'Maker\'s range' },
      { what: 'Pinion bearing rolling torque', how: 'Torque wrench or spring balance while turning', limit: 'Maker\'s range' },
      { what: 'Contact pattern', how: 'Marking compound, drive and coast sides', limit: 'Centred as the manual shows' },
    ],
    calcs: ['backlash'],
    drawings: [D('gear-contact', 'Bevel gear contact patterns and which way to adjust'), D('planetary-hub', 'Planetary final drive and duo-cone seal')],
    model3d: 'sys-powertrain',
    mistakes: ['Setting backlash without checking the contact pattern.', 'Oiling the rubber rings of a duo-cone seal: the seal turns in its housing and leaks.', 'Reusing a crushed collapsible spacer.'],
  },
  {
    id: 'hydraulic-cylinder',
    title: 'Hydraulic cylinder: drift test, strip, reseal and test',
    area: 'hydraulic',
    families: ['plant'],
    when: ['Boom or bucket drifts down', 'Oil leaking at the rod gland', 'Scored rod'],
    tools: ['Gland nut spanner (pin or C-spanner)', 'Seal pick set (brass or plastic)', 'Seal installation tools and sizing sleeves', 'Rod straightness rollers and dial indicator', 'Bore gauge', 'Bench and vice with soft jaws', 'Heat (for piston nuts with locking compound)'],
    safety: ['Lower the attachment to the ground and release trapped pressure before opening any line.', 'Support the cylinder and the boom before removing pins.', 'Oil under pressure goes through skin: never feel for leaks with your hand.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Drift test the machine as the manual describes (load, position, time). Then separate cylinder from valve: with the cylinder held, crack open the line to the opposite side. Continuous flow = piston seal bypass; no flow = the leak is in the control valve (spool or load-holding valve).',
      ] },
      { name: 'Strip down', steps: [
        'Clean the outside; cap every port. Clamp the barrel (not the tube walls) in soft jaws.',
        'Unscrew the gland, pull the rod straight out without scoring the bore.',
        'Remove the piston nut (heat if locked), the piston and gland from the rod; cut out the old seals with a non-metal pick.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Rod: chrome pitting, scoring, flaking; straightness on rollers with a dial.',
        'Barrel bore: scoring, ovality with a bore gauge.',
        'Piston and gland: wear ring (guide ring) grooves and the bores.',
      ] },
      { name: 'Repair', steps: [
        'Rods with damaged chrome: re-chrome or renew; a damaged rod destroys new seals in hours.',
        'Fit new seals in the right direction (lips face the pressure). Some seals must be stretched over the piston and then sized with a sizing sleeve before assembly.',
      ] },
      { name: 'Assemble', steps: [
        'Lubricate with clean hydraulic oil; feed the piston into the barrel with a chamfered entry or a sleeve.',
        'Tighten the piston nut and gland to the torque in the manual; apply the specified locking compound.',
        'Refit, bleed by cycling slowly through full stroke several times without load, then retest drift.',
      ] },
    ],
    measures: [
      { what: 'Drift over time', how: 'Measure cylinder rod movement or attachment drop over the maker\'s time', limit: 'Maker\'s drift limit' },
      { what: 'Rod run-out', how: 'Rollers and dial indicator', limit: 'Maker\'s maximum' },
    ],
    calcs: ['hyd-cylinder'],
    drawings: [WD('hydraulic-cylinder-section'), WD('hydraulic-circuit'), { src: '/images/plant-oracle/boom-drift-cylinder-or-valve.svg', alt: 'Boom drift: cylinder or valve?' }],
    model3d: 'sys-hydraulic',
    mistakes: ['Fitting seals the wrong way round.', 'Using a screwdriver to remove seals and scratching the grooves.', 'Not finding the dirt that scored the old seals.'],
  },
  {
    id: 'hydraulic-pump-relief',
    title: 'Hydraulic pump, motors and relief valves: flow, case drain and pressure settings',
    area: 'hydraulic',
    families: ['plant'],
    when: ['Slow functions', 'Weak digging or lifting', 'Hot oil', 'Noisy pump'],
    tools: ['Hydraulic flow meter with load valve', 'Pressure gauges', 'Case drain flow measuring container or meter', 'Infrared thermometer', 'Oil sample kit'],
    safety: ['Relieve pressure before connecting test equipment; use hoses rated above the system relief pressure.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Oil level, oil condition and cleanliness (the oil cleanliness code from an oil sample) first; a blocked suction strainer or air leak makes a good pump noisy and slow.',
        'Main relief pressure: gauge at the test port, function held over relief only for a few seconds, engine at rated speed.',
        'Pump flow test: flow meter in the pump outlet, read flow at increasing pressure up to the working pressure. Flow that falls away as pressure rises = internal wear.',
        'Case drain flow on piston pumps and motors: measure the drain flow at working pressure. Higher than the maker\'s limit = worn pump or motor.',
        'Circuit reliefs (port reliefs): test each with the function stalled.',
      ] },
      { name: 'Repair', steps: [
        'Set relief valves only with a gauge fitted and only to the maker\'s figure; lock the adjuster.',
        'After a pump failure: flush the system, renew filters, clean the tank and check the cooler before fitting the new pump; fill the pump case with clean oil before start-up.',
      ] },
    ],
    measures: [
      { what: 'Main relief pressure', how: 'Gauge at the test port', limit: 'Maker\'s setting' },
      { what: 'Pump flow at working pressure', how: 'Flow meter with load valve', limit: 'Maker\'s flow figure' },
      { what: 'Case drain flow', how: 'Measure over a timed period', limit: 'Maker\'s maximum' },
    ],
    calcs: ['hyd-pump', 'hyd-motor'],
    drawings: [WD('axial-piston-pump'), WD('hydraulic-circuit'), { src: '/images/plant-oracle/loader-transmission-pressure-test.svg', alt: 'Pressure test connection' }],
    model3d: 'sys-hydraulic',
    mistakes: ['Turning up the relief valve to "get more power": it overloads the pump and hoses.', 'Fitting a new pump into dirty oil.', 'Starting a piston pump with an empty case.'],
  },
];
