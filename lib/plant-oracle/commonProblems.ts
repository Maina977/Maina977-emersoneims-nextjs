/**
 * The machine problems technicians and owners ask about most (owner directive
 * 2026-12-12), answered in our own words: why it happens, how to find the cause
 * with the tools a field technician carries, and the mistakes that waste time
 * or parts. Topics were chosen from the questions repeated across operator
 * forums, maker troubleshooting tables and trade articles. Values that differ
 * by machine (pressures, limits, times) are pointed to the manual, never
 * invented. No dealer or supplier is named (owner, 2026-12-12).
 */

export type ProblemArea = 'Hydraulics' | 'Swing and travel' | 'Undercarriage' | 'Engine and fuel' | 'Emissions (DPF / AdBlue)' | 'Electrical' | 'Loaders and backhoes' | 'Wear and greasing';

export interface CommonProblem {
  id: string;
  area: ProblemArea;
  q: string;                 // the question as people ask it
  machines: string;          // where it is most common
  why: string;               // the engineering behind it
  steps: string[];           // find the cause, in order
  mistakes: string[];        // what wastes time or parts
  drawings: string[];        // files in lib/plant-oracle/drawings.ts
  tree?: string;             // guided procedure id in diagnostics.ts
}

export const PROBLEM_AREAS: readonly ProblemArea[] = ['Hydraulics', 'Swing and travel', 'Undercarriage', 'Engine and fuel', 'Emissions (DPF / AdBlue)', 'Electrical', 'Loaders and backhoes', 'Wear and greasing'];

export const COMMON_PROBLEMS: readonly CommonProblem[] = [
  /* ---------------- hydraulics ---------------- */
  {
    id: 'whole-machine-slow', area: 'Hydraulics',
    q: 'Why is my excavator slow and weak on every function?',
    machines: 'Excavators of every make, especially older machines and machines after a pump or engine repair.',
    why: 'When every function is slow, the fault is shared by all of them: the engine speed, the main pump and its regulator, the main relief valve, the pilot supply or the oil itself. A single cylinder or valve section cannot slow everything.',
    steps: [
      'Check the engine reaches its rated speed under load (a tachometer or the monitor). A tired engine or a fuel restriction pulls the pump down: the hydraulics are blamed for an engine fault.',
      'Check the oil level and condition, and that the tank breather and suction strainer are not blocked. Thin, hot or foamy oil makes everything slow.',
      'Measure the main relief pressure at the pump test port with the function held at the end of its stroke, and compare with the manual.',
      'Measure the pilot pressure. Low pilot pressure means the spools only half open: slow on every lever.',
      'Do the cycle-time test (boom up, arm in, bucket curl, swing, travel) and compare with the manual. If all are slow by the same proportion, the pump or its regulator is next: measure flow, or the pump control pressures the manual lists.',
      'Check the work mode and power mode selections, and the engine speed dial: an economy mode or a faulty dial sensor feels like a weak pump.',
    ],
    mistakes: ['Changing the pump first: a worn pump is a common cause, but the engine, the pilot supply and the relief valve are cheaper and quicker to check.', 'Raising the main relief setting to "get more power": it adds heat and bursts hoses; it does not fix lost flow.'],
    drawings: ['control-valve-spool', 'troubleshooting-flow'], tree: 'all-slow',
  },
  {
    id: 'slow-when-hot', area: 'Hydraulics',
    q: 'The machine works fine in the morning but goes slow after an hour. Why?',
    machines: 'High-hour excavators and loaders; machines in hot climates or with blocked coolers.',
    why: 'Oil thins as it heats. Worn pumps, motors and valves leak more through their clearances when the oil is thin, so the loss only shows when hot. The heat itself usually comes from the same leakage, or from a cooler that cannot reject it.',
    steps: [
      'Measure the hydraulic oil temperature after an hour of work. If it is well above what the manual allows, treat the overheating first.',
      'Clean the oil cooler and radiator fins from the fan side outwards; check the fan speed and belt.',
      'Check the oil grade: a lighter oil than the manual names makes the hot loss worse.',
      'With the oil hot, repeat the cycle-time and relief tests. A pump or motor whose case drain flow rises sharply when hot is worn: measure the case drain flow into a container over a timed period and compare with the manual.',
    ],
    mistakes: ['Testing cold and declaring the machine healthy.', 'Adding a thicker oil to hide wear: it starves the pump at cold start.'],
    drawings: ['control-valve-spool'], tree: 'overheat',
  },
  {
    id: 'boom-drift', area: 'Hydraulics',
    q: 'Why does the boom (or arm, or bucket) drop by itself when the machine is off?',
    machines: 'Excavators and backhoe loaders; also loader lift arms and stabilisers.',
    why: 'Oil is escaping from the side of the cylinder that holds the load. It can pass the piston seal inside the cylinder, or go back to the tank through the control valve (a worn spool, a load-holding check valve or a port relief valve that does not seat). Some drift is normal; the manual gives the limit.',
    steps: [
      'Warm the oil to working temperature. Raise the boom to the position the manual describes, stop the engine, and mark the cylinder rod.',
      'Measure how far the mark moves over the time the manual sets. Within the limit: no fault.',
      'If only one function drifts, swap its port relief with an identical one from another circuit (where the manual allows). If the drift moves with the relief, the relief is leaking.',
      'If the valve is good, the cylinder seals are next: a workshop test with the rod-end line capped and the head end pressurised shows oil from the rod port if the piston seal leaks.',
      'Check the boom lock or hose-burst valve on machines that have one: they are designed to hold the load and can leak too.',
    ],
    mistakes: ['Resealing the cylinder first when the valve was leaking.', 'Working under a raised boom while testing: lower it or support it on rated stands before opening any line.'],
    drawings: ['boom-drift-cylinder-or-valve', 'cylinder-cutaway', 'exploded-parts-cylinder'], tree: 'one-slow',
  },
  {
    id: 'pump-noise', area: 'Hydraulics',
    q: 'The hydraulic pump whines or rattles and the oil looks foamy. What is wrong?',
    machines: 'All hydraulic machines, more often after a filter change, an oil change or a hose repair.',
    why: 'A whine that changes with load is usually cavitation: the pump cannot fill because the suction is restricted or the oil is too thick. A rattle with foam is usually air being drawn in through a loose suction clamp, a damaged hose or a low oil level. Both destroy a pump quickly.',
    steps: [
      'Check the oil level with the machine in the position the manual uses for checking (often cylinders retracted).',
      'Inspect the suction hose and clamps between tank and pump: tighten, and replace a soft or cracked hose. Air enters here without any visible oil leak.',
      'Clean the suction strainer in the tank; check the tank breather is not blocked (a blocked breather makes a vacuum in the tank).',
      'Check the oil grade and temperature: thick cold oil cavitates the pump until warm.',
      'After a pump change or oil change, bleed the pump as the manual says before running at speed: a dry pump fails in minutes.',
    ],
    mistakes: ['Overfilling to stop the foam: the cause is air getting in, not too little oil.', 'Running the engine at full speed right after a pump change without bleeding it.'],
    drawings: ['hose-construction-fittings', 'control-valve-spool'],
  },
  {
    id: 'milky-or-dark-oil', area: 'Hydraulics',
    q: 'My hydraulic oil is milky (or very dark and smells burnt). Can I keep working?',
    machines: 'Machines washed with pressure washers, parked in rain with an open breather, or run very hot.',
    why: 'Milky oil carries water: it corrodes pumps and valves and stops the oil from lubricating. Dark, burnt-smelling oil has overheated and lost its additives. Neither oil protects the system any more.',
    steps: [
      'Take a sample from the tank (or the sample valve) and let it stand: free water settles at the bottom.',
      'Find the water source: the breather and filler cap seals, a washed-down tank top, an oil cooler leak on machines with water-cooled oil coolers.',
      'Drain and replace the oil and filters; flush if the manual says so; replace the breather element.',
      'For burnt oil, find and fix the heat source before refilling, or the new oil goes the same way.',
      'Send a sample for analysis after the change to confirm water and wear metals are back to normal.',
    ],
    mistakes: ['Topping up instead of changing: the water stays in.', 'Ignoring the cause: water comes back with the next wash.'],
    drawings: [],
  },
  {
    id: 'nothing-moves', area: 'Hydraulics',
    q: 'Engine runs but no hydraulic function moves at all. Where do I start?',
    machines: 'Excavators and other machines with pilot (joystick) controls.',
    why: 'Pilot-controlled machines move their main spools with low-pressure pilot oil. If the pilot oil is cut off (by the safety lock lever and its solenoid) or never produced (pilot pump, pilot relief, pilot filter), no lever does anything even though the main pump is fine.',
    steps: [
      'Check the safety lock lever is fully down and the monitor shows it unlocked. The lever switch is a common fault.',
      'Check the lock solenoid: power at its plug with the lever down, and that it clicks. A blown fuse here stops everything.',
      'Measure the pilot pressure at its test port and compare with the manual. No pressure: pilot pump, pilot relief or a blocked pilot filter.',
      'Check the main pump drive: a broken coupling between engine and pump gives no flow at all, often with a new noise at the coupling.',
    ],
    mistakes: ['Condemning the main pump before checking the 12/24 V lock circuit.', 'Bypassing the lock solenoid: it is a safety device.'],
    drawings: ['sensor-circuits', 'control-valve-spool'],
  },
  {
    id: 'hoses-burst', area: 'Hydraulics',
    q: 'Why do my hydraulic hoses keep bursting in the same place?',
    machines: 'Excavator arm and bucket hoses, breaker lines, loader lift hoses.',
    why: 'A hose that fails repeatedly in one place is being damaged by its routing or its use: rubbing, twisting, a bend tighter than its rated radius, or pressure spikes above its rating. The replacement fails for the same reason.',
    steps: [
      'Look at the failed hose: a cut outer cover means rubbing; a burst at the fitting means twist or a short hose pulled tight at full stroke; bulging means pressure above its rating.',
      'Run the function through its full travel and watch the hose: it must not stretch, twist or rub.',
      'Check the hose rating (pressure and type) against the circuit; check the relief valve setting is not above the manual figure.',
      'Re-route with clamps and sleeves, or use the correct length and swivel fittings.',
    ],
    mistakes: ['Fitting a cheaper hose with a lower pressure rating.', 'Feeling for pinhole leaks with a hand: injected oil is a surgical emergency.'],
    drawings: ['hose-routing-rules', 'hose-construction-fittings'],
  },

  /* ---------------- swing and travel ---------------- */
  {
    id: 'swing-problems', area: 'Swing and travel',
    q: 'The swing knocks, is slow, or drifts on a slope. Is it the swing motor or the bearing?',
    machines: 'Excavators, mostly high-hour machines and those used with breakers.',
    why: 'Knocking when changing direction usually comes from play: worn swing bearing, loose bearing or motor bolts, or worn gear teeth. Slow swing is a hydraulic matter (swing relief, motor leakage). Drifting on a slope means the holding brake, the swing valve or the motor cannot hold.',
    steps: [
      'Measure the swing bearing play with a dial indicator (rock test) and compare with the manual limit.',
      'Check the bearing bolts and swing motor mounting bolts for looseness or breakage.',
      'Check the swing gear grease bath: level, water, metal flakes.',
      'For slow swing, measure the swing relief pressure at the motor and the motor case drain flow.',
      'For drift, check the holding brake release pressure and the brake solenoid; the brake should hold with the release pressure removed.',
    ],
    mistakes: ['Replacing the swing motor when the bearing bolts were loose.', 'Using a breaker sideways as a lever: it destroys swing bearings.'],
    drawings: ['swing-bearing-rock-test', 'planetary-final-drive', 'gear-types'],
  },
  {
    id: 'travel-weak-pulls', area: 'Swing and travel',
    q: 'The excavator will not track straight, or one track is weak. What should I check?',
    machines: 'Crawler excavators and dozers.',
    why: 'Each track has its own motor fed from its own pump section or valve. A weaker side means less oil reaches that motor, or the motor leaks it away, or something drags (track too tight, brake not releasing, final drive damage).',
    steps: [
      'Check both track tensions first: a tight track drags.',
      'Swap the travel hoses side to side at the swivel or valve (as the manual allows) and see if the weak side follows the hoses (supply problem) or stays (motor or final drive).',
      'Measure travel relief pressure for each side and each motor\'s case drain flow.',
      'Check the final drive oil level and for metal on the drain plug magnet; listen for grinding.',
      'Check travel speed solenoid and the travel brake release on that side.',
    ],
    mistakes: ['Ignoring a final drive that loses oil: a dry final drive fails fast and costly.', 'Adjusting one travel relief higher to "balance" the tracks.'],
    drawings: ['planetary-final-drive', 'undercarriage'], tree: 'travel',
  },
  {
    id: 'final-drive-leak', area: 'Swing and travel',
    q: 'Oil is leaking from the final drive (sprocket hub). What does it mean?',
    machines: 'Crawler excavators and dozers working in mud, rocks or wire.',
    why: 'The final drive is sealed by a pair of metal face seals (floating seals) running against each other. Wire, rope or rock wrapped around the hub, or wear, opens the seal faces; then oil leaks out and mud gets in. A different leak, from the travel motor, can fill the final drive with hydraulic oil.',
    steps: [
      'Clean the hub and see where the oil comes from: the seal gap between hub and frame, a drain plug, or the motor flange.',
      'Check the final drive oil level and smell: gear oil level falling means a seal leak out; level rising with hydraulic oil means the travel motor shaft seal leaks in.',
      'Remove any wire or debris from the seal area.',
      'Replace the face seal pair as a matched set, clean and with the faces lightly oiled as the seal maker says.',
    ],
    mistakes: ['Topping up for weeks: bearings and gears fail when mud enters.', 'Mixing a new seal ring with an old one.'],
    drawings: ['planetary-final-drive', 'undercarriage'],
  },

  /* ---------------- undercarriage ---------------- */
  {
    id: 'track-off', area: 'Undercarriage',
    q: 'Why does my track keep coming off?',
    machines: 'Crawler excavators, dozers and compact track loaders, especially on slopes and in rocky ground.',
    why: 'Most de-tracking comes from a track that is too loose: on a turn or a slope the chain climbs off the idler or sprocket. If the tension is right, look for worn roller and idler flanges, a damaged track guard, a bent frame or a worn sprocket.',
    steps: [
      'Clean packed mud and stones from the track frame.',
      'Measure the sag where and how the manual says, and set it with the adjuster grease fitting.',
      'If the track will not stay tight, grease is escaping: the adjuster seal or relief valve leaks. Replace them; never take the recoil spring apart in the field.',
      'Inspect roller and idler flanges, track guards, the sprocket teeth and the idler alignment.',
      'Teach the operator to turn in gentle steps on slopes and avoid turning on rocks or kerbs.',
    ],
    mistakes: ['Over-tightening to stop throwing: it wears pins, bushings, sprocket and idler fast and costs power.', 'Loosening the adjuster by removing the grease fitting: it can blow out.'],
    drawings: ['track-sag-and-adjuster', 'stages-track-separation', 'undercarriage'],
  },
  {
    id: 'undercarriage-wear', area: 'Undercarriage',
    q: 'How do I know when to change the track chain, rollers and sprocket?',
    machines: 'All crawler machines.',
    why: 'Undercarriage parts wear together. Pin and bushing wear stretches the chain pitch; the chain then rides badly on a worn sprocket. Measuring each part against its new size and wear limit shows the percentage worn and lets you plan one change instead of breakdowns.',
    steps: [
      'Measure the link pitch over four links, link height, grouser height, roller and idler tread, and sprocket teeth.',
      'Work out each part\'s percent worn with the calculator in the workshop tools on this page.',
      'Change the sprocket with the chain where the manual recommends it: a new chain on a worn sprocket wears fast.',
      'Record the readings with the hour meter to see the wear rate.',
    ],
    mistakes: ['Changing only the chain on a hooked sprocket.', 'Measuring with the track packed with mud.'],
    drawings: ['undercarriage', 'track-sag-and-adjuster'],
  },

  /* ---------------- engine and fuel ---------------- */
  {
    id: 'ran-out-of-fuel', area: 'Engine and fuel',
    q: 'We ran out of fuel and now the engine will not start. How do I bleed it?',
    machines: 'Every diesel machine; most troublesome on common-rail engines.',
    why: 'Air in the low-pressure side stops the supply pump from filling, so the rail never builds pressure and the controller does not inject. The air must be pushed out up to the supply pump; the high-pressure side bleeds itself when the engine cranks.',
    steps: [
      'Refill the tank well above the pick-up.',
      'Drain the water separator; check its bowl and the filter seals for air leaks.',
      'Open the bleed screw on the main filter (or the point the manual names) and pump the primer, or switch on the electric lift pump, until bubble-free fuel comes out. Close it.',
      'Pump until the primer is firm, then crank in short bursts with rests (many manuals say about 20 seconds cranking, then a minute or more of rest).',
      'Still no start: check the lift pump runs, the fuel reaches the filter, the tank vent is open and there is no water in the fuel.',
    ],
    mistakes: ['Cracking the high-pressure injector pipes like on old engines: common-rail pressure can pierce skin.', 'Cranking until the starter burns out.'],
    drawings: ['fuel-bleed-after-running-dry', 'common-rail-fuel'], tree: 'no-start',
  },
  {
    id: 'injectors-fail', area: 'Engine and fuel',
    q: 'Why do the injectors on my machine keep failing?',
    machines: 'Common-rail engines on all makes; worst where fuel is stored in drums or open tanks.',
    why: 'Common-rail injectors work with very fine clearances at very high pressure. Water and fine dirt in the fuel wear and corrode them; water also makes rust in the pump. Poor fuel storage, skipped water draining and filters of poor quality are the usual causes.',
    steps: [
      'Drain the water separator every day and note what comes out.',
      'Use the fuel filters the engine maker specifies, of genuine quality: filter efficiency matters more than price.',
      'Keep storage tanks closed and drained of water; filter fuel when transferring; never fill from an open drum.',
      'Diagnose an injector by its symptoms (rough running, smoke, knocking, fault codes) and by the cylinder contribution or cut-out test the service tool or manual describes.',
      'After injector replacement, enter the injector trim (correction) codes where the engine needs them.',
    ],
    mistakes: ['Replacing injectors without fixing the fuel quality: the new ones fail too.', 'Skipping the trim codes: smoke and rough running follow.'],
    drawings: ['common-rail-fuel', 'fuel-bleed-after-running-dry'],
  },
  {
    id: 'engine-overheats', area: 'Engine and fuel',
    q: 'The engine keeps overheating. Where is the fault?',
    machines: 'All machines, especially in dust, in hot weather, and on machines with stacked coolers.',
    why: 'Heat must flow from the engine to the coolant and out through the radiator. The usual blockers are dust packed between cooler cores, a slack belt or slipping fan drive, a stuck thermostat, low coolant from a leak, or a failing water pump. Combustion gas leaking into the coolant also overheats an engine.',
    steps: [
      'Check the coolant level cold. Never open a hot radiator cap.',
      'Clean all cooler cores (radiator, charge-air cooler, hydraulic oil cooler, air conditioning condenser) from the fan side outwards; look between them.',
      'Check the fan belt tension and the fan drive; check the fan speed if hydraulically driven.',
      'Check the thermostat opens (hot top hose) and the water pump for leaks at its weep hole.',
      'Bubbles in the coolant or coolant loss with no leak point to a head gasket or liner seal: pressure-test the cooling system.',
      'Confirm the temperature with an infrared thermometer: a faulty sensor gives false alarms.',
    ],
    mistakes: ['Running without a thermostat: the engine runs cold and wears.', 'Topping up with plain water: corrosion and lower boiling point.'],
    drawings: ['cooling-circuit'],
  },
  {
    id: 'smoke', area: 'Engine and fuel',
    q: 'What does black, white or blue smoke from my machine mean?',
    machines: 'All diesel machines.',
    why: 'Black smoke is fuel not burnt for lack of air (blocked air filter, turbo or boost leak) or too much fuel (leaking injectors). White smoke is unburnt fuel when cold or water/coolant burning. Blue smoke is engine oil burning: worn turbo seals, rings or valve guides.',
    steps: [
      'Black: check the air filter restriction, the intake and charge-air hoses for leaks, the turbo for damaged blades; then injectors.',
      'White when cold that clears when warm: often normal or glow-plug related. White that stays and smells sweet: coolant: check the coolant level and pressure-test.',
      'Blue: check the turbo shaft for oil at the compressor and exhaust sides, crankcase blow-by and the oil level (overfilled engines burn oil).',
      'Measure boost pressure under load and compare with the manual.',
    ],
    mistakes: ['Turning up fuel delivery to "get power" on an engine short of air.'],
    drawings: ['turbo-air-path', 'engine-systems'], tree: 'smoke',
  },
  {
    id: 'turbo-failure', area: 'Engine and fuel',
    q: 'Why did my turbocharger fail again so soon?',
    machines: 'All turbocharged machines.',
    why: 'Turbos rarely fail by themselves. They fail from lack of oil (low level, blocked feed line, starting and loading immediately), dirty oil, dust entering through a leaking intake, or heat soak when a hot engine is stopped at once. Foreign objects damage the blades.',
    steps: [
      'Before fitting a new turbo, find what killed the old one: blade damage (object or dust), shaft scoring (dirty oil), blue heat marks (oil starvation or hot shutdown).',
      'Replace the oil feed line if in doubt, clean the drain line, change the oil and filter.',
      'Prime the new turbo with oil before starting; idle for a short time before loading.',
      'Idle the engine to cool for the time the manual says before shutdown, especially after hard work.',
      'Check every intake hose and clamp after the air filter.',
    ],
    mistakes: ['Fitting the new turbo on the old oil feed line.', 'Stopping the engine straight after heavy work.'],
    drawings: ['turbo-air-path', 'lubrication-circuit'],
  },
  {
    id: 'low-power', area: 'Engine and fuel',
    q: 'The engine has lost power. Is it the engine or the hydraulics?',
    machines: 'All machines.',
    why: 'On an excavator the pump takes most of the engine power, so a weak engine looks like weak hydraulics and the reverse. Separate them by testing the engine alone: speed at no load, speed under a known load, boost, fuel supply. A derate set by the controller (temperature, emissions, a sensor) also cuts power.',
    steps: [
      'Read the fault codes: many low-power complaints are a deliberate derate.',
      'Check high idle speed with no load and compare with the manual.',
      'Measure boost and fuel supply pressure under load.',
      'Check the air filter, fuel filters, and for a sucking leak on the fuel side.',
      'If the engine holds its speed under load and the machine is still weak, move to the hydraulic tests.',
    ],
    mistakes: ['Ignoring a derate code and opening the engine.'],
    drawings: ['turbo-air-path', 'common-rail-fuel', 'troubleshooting-flow'], tree: 'low-power',
  },
  {
    id: 'oil-pressure', area: 'Engine and fuel',
    q: 'Low engine oil pressure warning: do I stop, and what do I check?',
    machines: 'All engines.',
    why: 'Oil pressure keeps a film between bearings and shafts. Low pressure can be real (low level, oil thinned by fuel, wrong grade, worn bearings, a stuck relief valve, a blocked pickup) or a false reading from a sensor or wiring fault. A real loss destroys the engine in minutes.',
    steps: [
      'Stop the engine. Check the oil level and smell: diesel smell or a rising level means fuel is diluting the oil (injector or pump seal leak).',
      'Check the grade is the one the manual names.',
      'Fit a mechanical gauge in place of the sender and measure at idle and rated speed, hot. If the gauge is good, the sender or wiring is at fault.',
      'If truly low: oil filter and pickup, relief valve, then bearings.',
    ],
    mistakes: ['Running on to finish the job.', 'Changing the sender without proving the pressure with a gauge.'],
    drawings: ['lubrication-circuit', 'sensor-circuits'],
  },

  /* ---------------- emissions ---------------- */
  {
    id: 'def-derate', area: 'Emissions (DPF / AdBlue)',
    q: 'The machine went into derate with a DEF (AdBlue) warning. Refilling did not fix it. Why?',
    machines: 'Tier 4 Final and Stage V machines with SCR.',
    why: 'The controller watches the DEF level, its quality (urea strength), the dosing system and the NOx it achieves. It derates when it cannot trust any of these. Refilling fixes only a low level; bad fluid, crystals, a blocked pump filter, a heater fault or a failed sensor keep the derate.',
    steps: [
      'Read the codes: they name level, quality, dosing, heater or NOx sensor.',
      'Check the fluid is genuine DEF (urea solution of the specified strength), clean, and stored out of sun. Drain and flush if water, diesel or the wrong fluid went in.',
      'Inspect the dosing injector and lines for white crystals; clean as the manual says.',
      'Replace the DEF pump filter at its interval; check the heater circuit in cold weather.',
      'Check the NOx sensors\' plugs, wiring and supply. Then let the controller re-check (some machines need a run period or a service tool).',
    ],
    mistakes: ['Topping up with water.', 'Disconnecting the SCR: unlawful in many markets, and the machine derates or stops anyway.'],
    drawings: ['aftertreatment-dpf-scr'],
  },
  {
    id: 'dpf-regen', area: 'Emissions (DPF / AdBlue)',
    q: 'Why does my machine keep asking for DPF regeneration?',
    machines: 'Machines with a diesel particulate filter that idle a lot or work lightly.',
    why: 'Soot burns off only when the exhaust is hot for long enough. Long idling and light work never get it hot, so the filter fills and the controller asks for regeneration. Frequent requests can also come from an engine making too much soot (injectors, air leaks, EGR) or a faulty pressure sensor.',
    steps: [
      'Let automatic regeneration finish; do not stop the engine during one.',
      'Run a parked (stationary) regeneration when the lamp asks, in a safe place away from anything that burns.',
      'Cut needless idling: use auto-idle and auto-shutdown.',
      'If requests are very frequent, check the differential pressure sensor and its hoses, then the cause of soot: air leaks, injectors, EGR.',
      'Ash builds up over time and does not burn: the filter needs cleaning or replacement at the interval the manual sets.',
    ],
    mistakes: ['Ignoring the request until the machine derates and needs a workshop clean.', 'Using the wrong low-ash oil class: it adds ash.'],
    drawings: ['aftertreatment-dpf-scr', 'engine-systems'],
  },

  /* ---------------- electrical ---------------- */
  {
    id: 'battery-flat', area: 'Electrical',
    q: 'The batteries go flat overnight, or the starter only clicks. What is wrong?',
    machines: 'All machines; worse on machines with telematics and radios.',
    why: 'Either something drains the batteries when off, the alternator does not recharge them, or a bad connection stops the current reaching the starter. A click without cranking is very often a poor terminal or ground strap.',
    steps: [
      'Clean and tighten the battery terminals and the main ground strap to the frame and engine.',
      'Measure each battery at rest and load-test it; a 24 V system has two 12 V batteries in series: test both.',
      'With the engine running, measure charging voltage at the batteries and compare with the manual.',
      'With everything off and the controllers asleep, measure the current drain with a clamp meter or an ammeter in series; pull fuses one at a time to find a high drain.',
      'If the starter clicks with good batteries: measure voltage at the starter terminal while cranking; then the solenoid and the starter.',
    ],
    mistakes: ['Jump-starting repeatedly without finding the drain.', 'Replacing only one of two batteries in series.'],
    drawings: ['sensor-circuits'], tree: 'no-crank',
  },
  {
    id: 'monitor-errors', area: 'Electrical',
    q: 'The monitor shows an error code and the machine goes into limp mode. What now?',
    machines: 'All electronically controlled machines.',
    why: 'Controllers protect the machine by limiting it when a sensor, actuator or the data network fails. The code names the circuit and the kind of failure; most are wiring and connector faults, not failed controllers.',
    steps: [
      'Write down every code, with when it appears (cold, hot, under load) and how often.',
      'Look the code up in the search at the top of this page; for SPN and FMI pairs, use the decoder.',
      'Follow the checks for that kind of failure: supply, ground and signal at the plug with a multimeter.',
      'For network (CAN) codes measure the resistance across the bus at the diagnostic plug with the key off (about 60 ohm with both end resistors fitted).',
      'Clear the code and test under the condition that set it.',
    ],
    mistakes: ['Replacing a controller for a corroded connector.', 'Clearing codes without recording them.'],
    drawings: ['sensor-circuits', 'troubleshooting-flow'],
  },

  /* ---------------- loaders and backhoes ---------------- */
  {
    id: 'loader-no-drive', area: 'Loaders and backhoes',
    q: 'The wheel loader (or backhoe) will not move forward or reverse, or slips. Why?',
    machines: 'Wheel loaders and backhoe loaders with powershift or power-shuttle transmissions.',
    why: 'Each direction and speed is a clutch pack applied by oil pressure through a solenoid valve. No drive in any direction points to the oil supply (level, screen, filter, pump, regulator) or an interlock; one direction missing points to that clutch\'s solenoid or seals; slipping points to low clutch pressure or worn plates.',
    steps: [
      'Read the transmission codes. Check the oil level hot, as the manual says.',
      'Check the interlocks: park brake, neutraliser (declutch) switch, the direction lever and the seat switch.',
      'Check the tow or disconnect valve is not engaged.',
      'Fit gauges at the main and clutch test ports; compare each with the manual with hot oil.',
      'All low: screen, filter, pump, regulator. One low: that clutch\'s seals. None when selected: solenoid power and wiring.',
      'Pressures right but weak: stall test, then dragging brakes or axles.',
    ],
    mistakes: ['Splitting the transmission before testing pressures.', 'Overfilling: the oil foams and pressure drops.'],
    drawings: ['loader-transmission-pressure-test'],
  },
  {
    id: 'brakes', area: 'Loaders and backhoes',
    q: 'The loader or backhoe brakes are weak, or the brakes drag and get hot.',
    machines: 'Wheel loaders and backhoe loaders with oil-immersed (wet) disc brakes.',
    why: 'Wet brakes are multi-plate packs inside the axle, applied by oil pressure. Weak brakes come from low brake pressure (accumulator, pump, valve), worn plates or the wrong axle oil; dragging comes from pressure that does not release or a park brake not releasing.',
    steps: [
      'Check the axle oil level and that it is the oil type the manual names: the wrong oil makes wet brakes chatter or slip.',
      'Check the brake accumulator charge (where fitted) and the brake pressure at the test port.',
      'For dragging: feel which wheel end is hot after a short drive; check the park brake release pressure and the pedal return.',
      'Measure brake wear as the manual describes (many axles have a wear check point).',
    ],
    mistakes: ['Adding gear oil with friction modifiers that the brake oil specification forbids.'],
    drawings: [],
  },
  {
    id: 'steering', area: 'Loaders and backhoes',
    q: 'The steering is heavy, slow or wanders.',
    machines: 'Articulated wheel loaders and backhoe loaders.',
    why: 'Steering is hydraulic: a pump (often shared through a priority valve), a steering unit (orbitrol) and cylinders. Heavy steering is low supply or a sticking priority valve; wander is leakage in the steering unit or cylinders, or worn pins and joints.',
    steps: [
      'Check the oil level and the steering filter.',
      'Measure steering relief pressure and compare with the manual.',
      'Check the steering cylinders for internal leakage (drift with the wheel held).',
      'Check the articulation pins, steering cylinder pins and tie-rod ends (backhoes) for play.',
    ],
    mistakes: ['Raising the steering relief setting.'],
    drawings: ['cylinder-cutaway'],
  },

  /* ---------------- wear and greasing ---------------- */
  {
    id: 'pins-bushings', area: 'Wear and greasing',
    q: 'Bucket pins and bushings wear out fast and the bucket is loose. How do I stop it?',
    machines: 'Excavators, backhoes and loaders.',
    why: 'Pins wear when grease does not reach them or is pushed out by dirt. Once clearance grows, shock loads hammer the bore oval, and then even new pins and bushings will not fit tight. Daily greasing and shimming the bucket linkage stop most of it.',
    steps: [
      'Grease every point on the greasing map at the interval the manual sets (bucket linkage often every 10 hours, in mud and water more often), until clean grease comes out.',
      'Replace any nipple that will not take grease; free a dry pin before it seizes.',
      'Shim the bucket side clearance as the manual describes.',
      'Measure pin and bore wear; when the bore is oval, line-bore and bush it before fitting new pins.',
    ],
    mistakes: ['Greasing only the points that are easy to reach.', 'Fitting new pins in oval bores.'],
    drawings: ['grease-excavator', 'grease-loader-backhoe', 'stages-bucket-removal'],
  },
  {
    id: 'wrong-oil', area: 'Wear and greasing',
    q: 'Can I use any engine oil or hydraulic oil if the grade looks the same?',
    machines: 'All machines.',
    why: 'Oils with the same viscosity number can have very different additives. Engines with a DPF need a low-ash class; wet brakes and transmissions need an oil made for friction parts; some hydraulic systems are filled with engine oil and should not be mixed with hydraulic oil. The wrong oil wears parts or makes brakes and clutches slip.',
    steps: [
      'Read the oil specification in the manual for each compartment, not only the viscosity.',
      'Match both the viscosity grade and the performance class (see the fluids table in the workshop tools).',
      'Do not mix types; if the wrong oil went in, drain and refill.',
      'Label the machine with the oil for each compartment.',
    ],
    mistakes: ['Choosing by price or by the drum colour.'],
    drawings: [],
  },
];
