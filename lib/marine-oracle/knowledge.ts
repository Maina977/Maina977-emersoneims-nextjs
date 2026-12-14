/**
 * Marine Oracle knowledge (owner request 2026-12-13): yachts and boats in Kenya, their engines,
 * electrical and power systems. Makes are named only where their use in Kenya was checked on
 * 2026-12-13 (local supply, local listings or local job requirements); no dealer, supplier or
 * outside source is shown (owner rules 2026-12-12 and 2026-12-13).
 */

export interface VesselType { id: string; name: string; where: string; power: string; systems: string[]; drawing?: string }

export const VESSEL_TYPES: readonly VesselType[] = [
  {
    id: 'sailing-monohull', name: 'Sailing yacht (monohull)', where: 'Cruising and racing yachts on the coast, from the creeks north and south of Mombasa to Kilifi and Lamu.',
    power: 'Sails, with a small inboard diesel (shaft drive or saildrive) for harbours and calms.',
    systems: ['Mast, boom, standing and running rigging, winches', 'Inboard diesel with raw-water or freshwater cooling', 'House and engine-start battery banks, solar, sometimes a wind or water generator', 'Bilge pumps, seacocks, fresh-water and toilet systems'],
    drawing: 'sailing-yacht',
  },
  {
    id: 'sailing-catamaran', name: 'Sailing catamaran', where: 'Charter and private catamarans, including crewed charter boats on the coast and in the Lamu archipelago; Leopard 38 and 47 charter catamarans sail from Mombasa.',
    power: 'Sails, with one engine in each hull (saildrive or shaft) so the boat can turn on the spot.',
    systems: ['Two engines, two fuel systems, two steering links', 'Large house bank with inverter-charger, solar on the hard top, often a generator', 'Watermaker, fridges and air-conditioning on larger boats'],
    drawing: 'catamaran',
  },
  {
    id: 'sport-fisher', name: 'Sport-fishing boat (inboard)', where: 'Deep-sea fishing boats working out of Shimoni, Mombasa, Kilifi, Watamu, Malindi and Lamu.',
    power: 'Inboard diesels on shafts (usually twin) on the larger boats, about 7 to 12 m (24 to 40 ft); smaller boats use outboards.',
    systems: ['Twin diesels, gearboxes, shafts and propellers', 'Generator for air-conditioning, fridges and live-bait pumps', 'Chart plotter, autopilot, fish finder and VHF on the flybridge'],
    drawing: 'sport-fisher',
  },
  {
    id: 'centre-console', name: 'Centre-console or open boat (outboards)', where: 'Fishing, diving, ferry and tender boats all along the coast and on the lakes.',
    power: 'One to three outboard engines, petrol, mostly four-stroke on newer boats and two-stroke on older and working boats.',
    systems: ['Outboards with their own steering, controls and fuel lines', 'Start battery (sometimes a second house battery)', 'Bilge pump, navigation lights, VHF'],
    drawing: 'centre-console',
  },
  {
    id: 'motor-yacht', name: 'Motor yacht or cruiser', where: 'Private cruisers and day-charter boats at the coast marinas and creeks.',
    power: 'Twin inboard diesels (shafts, or sterndrives on smaller boats).',
    systems: ['Twin diesels and gearboxes or sterndrives', 'Generator, shore power, inverter-charger, air-conditioning', 'Bow thruster with its own battery'],
    drawing: 'motor-yacht',
  },
  {
    id: 'dhow', name: 'Dhow with an auxiliary engine', where: 'Traditional and restored dhows in Lamu, Malindi and Mombasa, for trade, fishing and guest cruises.',
    power: 'Lateen sail, with an inboard diesel and a long propeller shaft.',
    systems: ['Inboard diesel with a long shaft', 'Simple 12 V or 24 V system: start battery, lights, bilge pump', 'On guest dhows: house bank, inverter and solar'],
    drawing: 'dhow',
  },
];

export interface MakeRow { make: string; kind: 'outboard' | 'inboard'; note: string }

export const ENGINE_MAKES: readonly MakeRow[] = [
  { make: 'Yamaha', kind: 'outboard', note: 'Widely used on Kenyan boats, from small 15 hp engines to large four-strokes, two-stroke and four-stroke.' },
  { make: 'Honda', kind: 'outboard', note: 'Four-stroke outboards, sold and serviced in Mombasa; the same four-stroke checks apply (oil level on the dipstick, telltale stream, impeller and gearcase oil).' },
  { make: 'Suzuki', kind: 'outboard', note: 'Four-stroke outboards (DF range) and older two-strokes (DT range), from small tenders to large twin installations.' },
  { make: 'Tohatsu', kind: 'outboard', note: 'Two-stroke and four-stroke outboards, from small portable engines up to mid-size boats.' },
  { make: 'Mercury and Mariner', kind: 'outboard', note: 'Mariner is a Mercury brand; many parts are shared. Four-stroke and older two-stroke engines.' },
  { make: 'Chinese-built outboards', kind: 'outboard', note: 'Small two-stroke and four-stroke outboards for inflatables and canoes; many copy older Japanese designs, so parts sometimes cross over.' },
  { make: 'Volvo Penta', kind: 'inboard', note: 'Diesel inboards, saildrives and sterndrives on yachts, cruisers and sport-fishing boats.' },
  { make: 'Yanmar', kind: 'inboard', note: 'Small and mid-size marine diesels and saildrives, very common on sailing yachts and catamarans.' },
  { make: 'Perkins', kind: 'inboard', note: 'Marine and marinised diesels on fishing boats, dhows and older yachts.' },
  { make: 'Caterpillar', kind: 'inboard', note: 'Larger diesels on sport-fishing boats, workboats and motor yachts.' },
  { make: 'Cummins', kind: 'inboard', note: 'Diesels on sport-fishing boats, workboats and motor yachts.' },
  { make: 'MAN', kind: 'inboard', note: 'High-speed marine diesels (in-line six and V8 / V12) on motor yachts and large sport-fishing boats.' },
  { make: 'MTU', kind: 'inboard', note: 'High-speed marine diesels on large motor yachts, workboats and fast patrol craft.' },
  { make: 'Baudouin', kind: 'inboard', note: 'Marine diesels on workboats and larger fishing boats, with marine parts and service available in Mombasa.' },
];

export const MAKES_NOTE =
  'Visiting and imported boats bring other makes too. The checks on this page apply to all of them: read the engine plate (maker, model and serial) before ordering any part.';

export interface EngineFamily { id: string; name: string; how: string; daily: string[]; service: string[]; watch: string; drawing?: string }

export const ENGINE_FAMILIES: readonly EngineFamily[] = [
  {
    id: 'outboard-4s', name: 'Four-stroke outboard (petrol)',
    how: 'A car-type petrol engine stood on end: the crankshaft is vertical and drives a long driveshaft down to the gearcase, where bevel gears and a dog clutch give forward, neutral and reverse. The water pump in the lower leg pushes sea water up to cool the block; on most engines the exhaust leaves through the propeller hub.',
    daily: ['Fuel line connected, primer bulb firm, tank vent open', 'Kill-cord fitted to the driver', 'After starting: steady water stream from the tell-tale (pee hole)', 'Flush with fresh water after every trip in salt water'],
    service: ['Engine oil and filter', 'Gear oil (look for milky oil: water past the seals)', 'Water pump impeller', 'Spark plugs, fuel filters, anodes, thermostat', 'Grease the swivel, tilt tube and propeller shaft splines'],
    watch: 'No tell-tale stream means stop the engine at once: the impeller or the intake is failing and the engine will overheat in minutes.',
    drawing: 'outboard',
  },
  {
    id: 'outboard-2s', name: 'Two-stroke outboard (petrol)',
    how: 'Fires every turn, so it is light and strong for its size. The oil is mixed with the petrol (premix, often 50:1 on carburettor engines, or as the engine decal says) or pumped in by an oil-injection system, and burns with the fuel.',
    daily: ['Correct oil ratio in the tank, or oil tank full on injected engines', 'Tell-tale stream after starting', 'Flush with fresh water after use in salt water'],
    service: ['Spark plugs (fouled plugs are the commonest misfire)', 'Gear oil, water pump impeller, fuel filter', 'Carburettor cleaning if the engine stands for weeks', 'Decarbonising treatment as the maker advises'],
    watch: 'Too little oil seizes a two-stroke; too much fouls the plugs and smokes. Measure the oil, never guess.',
  },
  {
    id: 'inboard-diesel', name: 'Inboard marine diesel (shaft drive)',
    how: 'The engine drives a marine gearbox (forward, neutral, reverse and a reduction), a propeller shaft through a stern gland or shaft seal, and the propeller. Most are freshwater cooled: coolant circulates in the engine and gives its heat to sea water in a heat exchanger; a raw-water pump draws the sea water in and pushes it out through the wet exhaust.',
    daily: ['Engine oil and coolant levels, gearbox oil', 'Raw-water seacock open, strainer clean', 'Belt tension; no fresh leaks in the bilge', 'After starting: water coming out with the exhaust'],
    service: ['Oil and filter, fuel filters, air filter', 'Raw-water impeller and pump seals', 'Heat exchanger cleaning, anode (zinc) in the heat exchanger', 'Exhaust mixing elbow inspection', 'Gearbox oil, engine mounts, shaft alignment, stern gland'],
    watch: 'Little or no water at the exhaust means stop: raw-water flow also cools the exhaust hose, which can melt and flood the boat.',
    drawing: 'marine-diesel',
  },
  {
    id: 'saildrive', name: 'Saildrive',
    how: 'A diesel bolted to a leg that goes straight down through the hull, like the lower half of an outboard. A rubber diaphragm seals the hull opening around the leg. Many production yachts and catamarans built since the 1990s use one.',
    daily: ['Engine checks as for an inboard diesel', 'Saildrive oil level and colour (milky oil means water inside)'],
    service: ['Leg oil change', 'Leg anode: an aluminium leg corrodes fast without it', 'Diaphragm seal: replace at the interval the drive maker sets, commonly five to seven years', 'Propeller and leg paint: use antifouling made for aluminium (no copper)'],
    watch: 'Copper antifouling on an aluminium saildrive leg eats the leg. Never let the leg anode wear out.',
    drawing: 'saildrive',
  },
  {
    id: 'sterndrive', name: 'Sterndrive (inboard-outboard)',
    how: 'An inboard engine on the transom drives an outdrive leg outside the hull through a universal joint, with rubber bellows sealing the transom. The leg steers and tilts like an outboard.',
    daily: ['Engine checks as for an inboard', 'Look at the bellows and the leg for leaks or cracks'],
    service: ['Drive oil, bellows (replace when perished, before they split)', 'Universal joints and gimbal bearing', 'Anodes on the leg and transom plate', 'Raw-water impeller (often in the leg)'],
    watch: 'A split bellows lets the sea into the boat and water into the drive: replace them at the maker\'s interval.',
    drawing: 'sterndrive',
  },
];

export interface Topic { id: string; title: string; body: string[] }

export const ELECTRICAL_TOPICS: readonly Topic[] = [
  {
    id: 'banks', title: 'Battery banks: start, house and thruster',
    body: [
      'Keep the engine-start battery separate from the house bank so a flat house bank never stops you starting the engine.',
      'The engine alternator charges both through a voltage-sensitive relay (it joins the banks when the start battery reaches charging voltage and parts them when it falls) or through a battery-to-battery charger. A lithium house bank needs a battery-to-battery charger or a regulator set up for lithium: it can pull more current than the alternator can survive.',
      'A bow thruster or windlass has its own battery near it, charged from the house system, so heavy currents do not run the length of the boat.',
      'A battery monitor with a shunt on the negative counts amp-hours in and out: it is the only reliable fuel gauge for a lithium bank, whose voltage hardly moves until it is nearly empty.',
    ],
  },
  {
    id: 'chemistry', title: 'Battery types and their charging voltages',
    body: [
      'Flooded lead-acid: cheapest; top up with distilled water; vents hydrogen when charging. Absorption about 14.4 to 14.8 V, float about 13.2 to 13.5 V (12 V bank).',
      'AGM: sealed, no topping up, handles vibration. Absorption about 14.4 to 14.7 V, float about 13.5 to 13.8 V.',
      'Gel: sealed, damaged by over-voltage. Absorption about 14.1 to 14.4 V, float about 13.5 to 13.8 V.',
      'Lithium iron phosphate (LiFePO4): light, deep cycling, fast charging; needs a battery management system (BMS) that can disconnect it. Absorption about 14.2 to 14.6 V, float about 13.5 V or none. Never charge it below 0 °C.',
      'Double every figure for a 24 V bank. Always set chargers, alternator regulators and solar controllers to the battery maker\'s own figures.',
      'For long life, use about half of a lead-acid bank\'s capacity before recharging, and about 80 % of a lithium bank\'s.',
    ],
  },
  {
    id: 'soc', title: 'Reading a lead-acid battery by its voltage',
    body: [
      'Measure after the battery has rested with no charge or load for a few hours. On a 12 V battery: 12.7 V is full, 12.4 V about 75 %, 12.2 V about half, 12.0 V about 25 %, 11.9 V or less is flat. On 24 V, double the figures.',
      'A battery that reads full but dies under load has lost capacity: load-test it.',
    ],
  },
  {
    id: 'wiring', title: 'DC wiring that lasts at sea',
    body: [
      'Use tinned, multi-strand marine cable: plain copper turns black and breaks inside the insulation in salt air.',
      'Size the cable for voltage drop as well as current: about 3 % for navigation lights, bilge pumps and electronics, about 10 % is acceptable for lighting and less important loads. The cable calculator does the sum.',
      'Fuse every positive cable as close to the battery as possible (within about 18 cm), sized to protect the cable. A large bank needs a high-interrupt fuse (class T type) on its main positive.',
      'Crimp with the right tool and heat-shrink the joint; do not rely on solder alone where there is vibration.',
      'Colours: positive red, negative black (or yellow). Use one common negative busbar and one positive distribution panel.',
    ],
  },
  {
    id: 'shore', title: 'Shore power (230 V, 50 Hz in Kenya)',
    body: [
      'The shore lead feeds an inlet on the boat, then a double-pole main breaker and a residual-current device (30 mA) before any socket. Check the polarity indicator before switching on.',
      'A galvanic isolator in the earth wire (or an isolation transformer) stops the shore earth connecting your underwater metals to every other boat on the pontoon, which would eat your anodes.',
      'Never connect or disconnect a live shore lead: switch the shore pillar off first.',
      'Use the AC colours: brown live, blue neutral, green-and-yellow earth.',
    ],
  },
  {
    id: 'inverter', title: 'Inverters and inverter-chargers',
    body: [
      'An inverter turns battery DC into 230 V AC. Pure sine wave models run everything; modified sine wave models can make motors hum and damage some chargers and electronics.',
      'An inverter-charger also charges the batteries from shore or generator power and switches the boat\'s AC over to shore or generator automatically through its transfer relay. Some can add battery power to a weak shore supply (power assist).',
      'Size it for the largest load that runs at once, with headroom, and check the surge it can give for motors. The DC cable carries a very large current: 1,500 W on 12 V is about 140 A. Keep the cable short and fused.',
      'Common faults: low-battery shutdown, overload, over-temperature (blocked fan or hot locker), and a high ripple warning (cables too thin or connections loose).',
    ],
  },
  {
    id: 'generators', title: 'Generators: fixed-speed AC and variable-speed DC',
    body: [
      'A conventional marine generator runs at a fixed speed to hold 50 Hz: 1,500 rpm for a four-pole machine, 3,000 rpm for a two-pole one. Its fuel use does not fall in step with the load: lightly loaded it still burns a large share of its half-load fuel, and a diesel run lightly for long periods glazes its bores and soots up (wet stacking).',
      'A variable-speed DC generator (a "genverter") runs its engine only as fast as the load needs, makes DC to charge the battery bank, and an inverter supplies the AC. It is lighter, quieter at low load and saves fuel, but depends on the inverter and battery bank.',
      'Both are diesel engines with the same cooling, exhaust, fuel and oil needs as the main engine: impeller, heat exchanger, mixing elbow, filters and oil changes by the hour meter.',
      'Earth the generator neutral as its manual says, and never run it with the shore supply connected to the same circuits unless a proper transfer switch separates them.',
    ],
  },
  {
    id: 'pmg', title: 'Permanent-magnet generators (PMG)',
    body: [
      'A permanent-magnet generator has magnets on the rotor instead of a field winding, so it needs no excitation and no brushes. Its voltage and frequency rise with its speed.',
      'On boats they are found in wind generators, towed and transom-hung water (hydro) generators, many variable-speed DC generators and some engine-driven high-output alternators.',
      'Because the output changes with speed, a PMG always feeds a rectifier and a regulator or MPPT controller. Wind and water generators also need a dump load or brake so they cannot overspeed when the batteries are full.',
      'Faults: no output (open winding, failed rectifier diode, controller in brake mode), low output (slow speed, worn bearings), noise (bearings or a loose blade).',
    ],
  },
  {
    id: 'solar', title: 'Solar on a boat',
    body: [
      'Plan on about 5 hours of full sun a day in Kenya, then allow for heat, flat mounting and shade from the mast, boom and rigging: a shadow across one cell can halve a panel\'s output.',
      'Use an MPPT controller for larger arrays and where panels are wired in series; a PWM controller suits a small panel matched to a 12 V battery.',
      'Wire panels in parallel (or give each its own controller) when part of the array is often shaded; series strings lose most of their output when one panel is shaded.',
      'Fuse between the controller and the battery, and fit an isolator so the panels can be switched off for work on the system.',
    ],
  },
  {
    id: 'corrosion', title: 'Galvanic corrosion and anodes',
    body: [
      'Different metals in sea water form a battery: the less noble one (aluminium, zinc) corrodes to protect the more noble ones (bronze, stainless steel). Sacrificial anodes are the metal you choose to lose.',
      'Replace anodes when about half worn. Anodes that last for ever are not working (painted, poorly connected, or the wrong alloy); anodes that vanish in weeks point to stray current or a shore-power earth problem.',
      'Use the anode alloy that suits the water and the metal it protects; aluminium drives need aluminium or zinc anodes, never paint on them, and never copper antifouling near them.',
      'The protection can be measured with a silver/silver-chloride reference electrode and a meter: protected metal reads at least 200 mV more negative than its own natural potential. Aluminium drives must not be over-protected either: keep within the drive maker\'s limits.',
    ],
  },
];

export interface Operation { id: string; title: string; steps: string[]; note?: string }

/** Everyday operating procedures (owner asked for operations, 2026-12-13). General practice; the boat's and engine's manuals rule. */
export const OPERATIONS: readonly Operation[] = [
  {
    id: 'pre-departure', title: 'Before leaving the berth or mooring',
    steps: ['Check the weather and sea forecast, and tell someone ashore where you are going and when you will be back.', 'Fuel for the trip by the rule of thirds: a third out, a third back, a third in reserve.', 'Engine checks: oil, coolant, belt, sea-water strainer, fuel filter bowl free of water.', 'Bilge dry, and the bilge pump works when you lift its float.', 'Battery switches on and the bank charged; navigation lights and horn work.', 'A life jacket for everyone on board, the kill-cord on the driver, VHF or a charged phone in a waterproof bag, and the anchor ready to use.'],
  },
  {
    id: 'start-inboard', title: 'Starting and stopping an inboard diesel',
    steps: ['Open the sea-water seacock and switch on the battery isolator.', 'Gear lever in neutral, throttle a little open.', 'If the engine has glow plugs, heat them for the time the manual gives.', 'Start, and let go of the key as soon as the engine fires; never crank for more than about 10 to 15 seconds at a time.', 'Within a few seconds: oil-pressure and charging lights out, and water coming out with the exhaust. No water: stop at once and check the seacock, strainer and impeller.', 'Warm up at a fast idle for a few minutes before putting it under load.', 'To stop: run at idle for a few minutes so the turbo cools, shift to neutral, stop the engine, then switch off the ignition.'],
    note: 'Never turn the battery isolator off while the engine is running: the alternator can be damaged.',
  },
  {
    id: 'start-outboard', title: 'Starting and stopping an outboard',
    steps: ['Tilt the engine down so the water intakes are under water.', 'Open the tank vent, connect the fuel line and squeeze the primer bulb until firm.', 'Fit the kill-cord to the switch and to the driver.', 'Control in neutral; use the choke or the starting method in the manual (fuel-injected engines need none).', 'Start, then check for a steady tell-tale stream of water.', 'To stop: idle, neutral, stop. When moored, tilt the engine up out of the water and flush it with fresh water after use in salt water.'],
  },
  {
    id: 'shore-power', title: 'Connecting and disconnecting shore power',
    steps: ['Switch off the shore pillar and the boat\'s shore-power breaker.', 'Connect the lead to the boat first, then to the pillar, keeping the plugs out of the water.', 'Switch on at the pillar, then on the boat, and check the polarity indicator.', 'Keep the total load within the pillar rating; set the inverter-charger\'s shore current limit to match.', 'To disconnect: switch off on the boat and at the pillar, unplug at the pillar first, then at the boat.'],
    note: 'Never leave a live lead hanging in the water, and never plug or unplug a lead that is switched on.',
  },
  {
    id: 'generator', title: 'Running the generator and changing the AC source',
    steps: ['Switch off heavy AC loads (water heater, air-conditioning) first.', 'Open the generator\'s seacock, start it and let it settle; check for water at its exhaust.', 'Move the source selector or transfer switch to the generator. Shore power and the generator must never feed the panel at the same time.', 'Switch heavy loads back on one at a time.', 'Before stopping, switch the heavy loads off, let the generator run without load for a few minutes to cool, then stop it and close its seacock if you are leaving the boat.'],
  },
  {
    id: 'battery-switch', title: 'Using the battery switches',
    steps: ['On a 1-2-BOTH-OFF switch: run on one bank, normally the house bank, and keep the other for starting.', 'Use BOTH only to start the engine from the house bank when the start battery is flat, then go back to one bank.', 'With a charging relay or battery-to-battery charger, use the emergency parallel switch for the same job.', 'Leave the bilge pump wired so it still works when the main switches are off.'],
    note: 'Never switch a bank off while an engine is running.',
  },
  {
    id: 'refuel', title: 'Refuelling safely',
    steps: ['Stop the engines and generator, switch off the cooker and gas, and allow no smoking or naked flames.', 'Close hatches and ports near the filler so vapour cannot get below.', 'Keep the nozzle touching the filler neck to stop static sparks; fill slowly and do not overfill.', 'Wipe up any spill with an absorbent pad; do not wash fuel over the side.', 'On petrol boats, open the hatches, run the engine-space blower for the time on the boat\'s label (usually several minutes) and sniff the bilge for fuel before starting.'],
  },
  {
    id: 'leaving', title: 'Leaving the boat',
    steps: ['Engines and generator off, and the gas turned off at the bottle.', 'Close all seacocks except the cockpit drains.', 'Battery isolators off, leaving the bilge pump and the solar controller connected.', 'Shore lead secured and clear of the water, or disconnected.', 'Hatches closed, lines and fenders checked for the tide and wind.'],
  },
];

export interface Fix { check: string; how: string }
export interface Trouble { id: string; title: string; area: 'engine' | 'outboard' | 'electrical' | 'power' | 'hull'; checks: Fix[] }

export const TROUBLES: readonly Trouble[] = [
  {
    id: 'ob-no-start', title: 'Outboard cranks but will not start', area: 'outboard',
    checks: [
      { check: 'Kill-cord and neutral', how: 'The kill-cord clip must be on the switch and the control in neutral; most engines will not crank or fire otherwise.' },
      { check: 'Fuel reaching the engine', how: 'Tank vent open, fuel line clipped on at both ends, primer bulb squeezed until firm. A bulb that stays soft or collapses points to an air leak or a blocked pickup.' },
      { check: 'Old or watery fuel', how: 'Drain a sample from the filter bowl into a clear jar: water settles at the bottom. Petrol left for months goes stale; drain and refill.' },
      { check: 'Spark', how: 'Remove a plug, earth it on the block and crank (fuel-injected engines: disconnect the injectors first). A weak yellow spark or none: plug, cap, coil or the kill switch wiring.' },
      { check: 'Flooding', how: 'Fuel-wet plugs: open the throttle fully (if the engine allows) and crank, or dry the plugs. On carburettor engines, do not over-choke.' },
      { check: 'Fuel pump and filters', how: 'A blocked fine filter or a failed low-pressure pump starves the engine; four-stroke injected engines also have a high-pressure pump in a vapour separator tank.' },
    ],
  },
  {
    id: 'ob-overheat', title: 'Outboard overheat alarm or weak tell-tale stream', area: 'outboard',
    checks: [
      { check: 'Tell-tale outlet blocked', how: 'Push a thin wire or nylon line into the outlet with the engine running. If a strong stream comes, it was only salt or an insect.' },
      { check: 'Water intake blocked', how: 'Plastic bags and weed on the gearcase intakes. Stop, tilt up and clear them.' },
      { check: 'Water pump impeller', how: 'Worn, cracked or missing vanes: replace the impeller (and the wear plate if scored). Run the engine dry for even a few seconds and the impeller is damaged.' },
      { check: 'Thermostat and passages', how: 'A stuck thermostat or salt and sand in the cooling passages. Flush with fresh water after every trip.' },
    ],
  },
  {
    id: 'diesel-overheat', title: 'Inboard diesel overheating', area: 'engine',
    checks: [
      { check: 'Raw-water flow', how: 'Look at the exhaust: little or no water means the seacock is shut, the strainer blocked, the impeller failed or the intake fouled. Stop the engine.' },
      { check: 'Impeller', how: 'Open the raw-water pump; missing vanes must be found, usually in the heat exchanger inlet, or they block it.' },
      { check: 'Heat exchanger', how: 'Scale, impeller pieces and marine growth block the tubes. Remove the end caps and rod the tubes clean; check the anode in it.' },
      { check: 'Coolant side', how: 'Coolant level (cold), pressure cap, belt tension, thermostat. Bubbles in the header tank point to a head gasket.' },
      { check: 'Exhaust mixing elbow', how: 'Carbon and scale close the elbow on older engines; back pressure rises and water flow drops. Inspect it yearly.' },
      { check: 'Propeller and load', how: 'A fouled hull or propeller, or the wrong propeller, overloads the engine: it cannot reach its rated rpm and runs hot.' },
    ],
  },
  {
    id: 'diesel-no-start', title: 'Inboard diesel will not start', area: 'engine',
    checks: [
      { check: 'Battery and connections', how: 'Slow cranking: battery voltage under load, main switch, cable ends and the engine earth strap. A click with no crank: low voltage at the starter solenoid.' },
      { check: 'Stop solenoid or stop cable', how: 'A stop cable left pulled, or a failed stop solenoid, holds the fuel off.' },
      { check: 'Fuel and air in the fuel', how: 'Fuel tank level and valve, water in the separator bowl, a blocked filter. After running out or changing filters, bleed the air out at the filter and the injection pump.' },
      { check: 'Glow plugs', how: 'Engines with glow plugs need them heated before cranking; a failed relay or plug makes starting hard.' },
      { check: 'Water in the cylinders', how: 'Turns over then stops hard, or will not turn: sea water may have siphoned through the exhaust or raw-water circuit. Do not keep cranking; remove the injectors and turn the engine by hand to clear it. Check the anti-siphon valve.' },
    ],
  },
  {
    id: 'smoke', title: 'Exhaust smoke: black, white or blue', area: 'engine',
    checks: [
      { check: 'Black smoke', how: 'Too much fuel for the air: blocked air filter, turbo or intercooler fault, faulty injector, or the engine overloaded by a fouled hull or wrong propeller.' },
      { check: 'White smoke', how: 'Unburnt fuel when cold (normal briefly), or steam: a little steam is normal with a wet exhaust, but persistent white smoke with coolant loss means a head gasket, cracked head or a leaking exhaust elbow letting water in.' },
      { check: 'Blue smoke', how: 'Oil burning: worn rings or valve guides, turbo seals, or an over-full sump. Light running for long periods (bore glazing) also causes it.' },
    ],
  },
  {
    id: 'batt-drain', title: 'Batteries go flat overnight or will not hold charge', area: 'electrical',
    checks: [
      { check: 'Real use versus capacity', how: 'Add up the loads with the bank calculator. A fridge is usually the biggest daily load in the heat: measure it with a battery monitor.' },
      { check: 'Parasitic drain', how: 'Switch everything off, put a clamp meter (DC) on the main negative: any current with all switches off is a drain. Pull fuses one at a time to find the circuit.' },
      { check: 'Battery condition', how: 'Rested voltage and a load test. Lead-acid batteries left part-charged in the heat sulphate and lose capacity quickly.' },
      { check: 'Charging reaching the bank', how: 'With the engine or charger running, the bank should rise to about 14 V or more (12 V). If not, see the charging check.' },
    ],
  },
  {
    id: 'no-charge', title: 'Alternator or charger not charging', area: 'electrical',
    checks: [
      { check: 'Belt and connections', how: 'Belt tension and glazing; the main output cable and the earth at the alternator.' },
      { check: 'Voltage at the alternator and at the battery', how: 'More than about 0.5 V difference while charging means a bad cable, switch or relay between them.' },
      { check: 'Field (excitation) supply', how: 'Many marine alternators need the warning lamp or an ignition feed to start charging. A blown lamp or broken excite wire stops it.' },
      { check: 'Relay or battery-to-battery charger', how: 'A voltage-sensitive relay that never closes leaves the house bank uncharged; check its indicator and its voltage settings.' },
      { check: 'Charger settings', how: 'Battery type set wrong (lithium or gel on an AGM setting, or the reverse) stops charging early or overcharges.' },
    ],
  },
  {
    id: 'inverter-trip', title: 'Inverter shuts down or will not run a load', area: 'power',
    checks: [
      { check: 'Battery voltage under load', how: 'Low-battery shutdown: measure at the inverter terminals while loaded. Thin or long cables drop the voltage even with a full bank.' },
      { check: 'Overload and surge', how: 'Kettles, hair dryers, microwaves and motor starts can exceed the rating. Run big loads one at a time or use the generator.' },
      { check: 'Over-temperature', how: 'Fan blocked, locker too hot or closed. Inverters derate in the heat.' },
      { check: 'Earth leakage', how: 'A tripping residual-current device downstream points to a fault in an appliance or wet wiring, not the inverter.' },
    ],
  },
  {
    id: 'shore-trip', title: 'Shore power trips the pillar or the boat\'s RCD', area: 'power',
    checks: [
      { check: 'Polarity and the lead', how: 'Check the polarity indicator; look for water in the lead\'s plugs and burnt pins.' },
      { check: 'Earth leakage on board', how: 'Switch off all AC breakers, then switch them on one at a time to find the circuit that trips; a water heater element is a common culprit.' },
      { check: 'Too much load', how: 'Marina pillars are often only 16 A: water heater, air-conditioning and charger together can exceed it. Set the inverter-charger\'s shore current limit to the pillar rating.' },
    ],
  },
  {
    id: 'gen-no-output', title: 'Generator runs but gives no or low AC output', area: 'power',
    checks: [
      { check: 'Breakers and transfer switch', how: 'The generator breaker and the selector or transfer switch must be on the generator position.' },
      { check: 'Speed (fixed-speed sets)', how: 'Output frequency follows engine speed: 1,500 rpm for 50 Hz on a four-pole set. Low speed gives low volts and hertz.' },
      { check: 'Excitation', how: 'Brushless sets: the AVR and rotating diodes; brushed sets: brushes and slip rings. A set that lost its residual magnetism needs flashing as its manual describes.' },
      { check: 'Variable-speed DC sets', how: 'The output goes to the batteries; check the controller display, the DC fuse and that the inverter is switched on.' },
    ],
  },
  {
    id: 'solar-low', title: 'Solar not charging or charging weakly', area: 'power',
    checks: [
      { check: 'Shade and dirt', how: 'Boom, mast and rigging shadows, salt crust and bird droppings. Clean with fresh water.' },
      { check: 'Panel voltage', how: 'Open-circuit voltage of each panel in sun should be near its label. Zero: broken cable, connector or bypass diode.' },
      { check: 'Controller', how: 'Battery type and voltages set correctly; the controller fuse; the controller must be connected to the battery before the panels.' },
    ],
  },
  {
    id: 'bilge', title: 'Bilge pump runs often or the bilge keeps filling', area: 'hull',
    checks: [
      { check: 'Taste the water', how: 'Salt: a through-hull, stern gland, rudder seal, saildrive diaphragm or a hose. Fresh: the water tank or plumbing, or rain through deck fittings.' },
      { check: 'Stern gland or shaft seal', how: 'A packed gland should drip slowly while the shaft turns and stop when still; a dripless seal should not drip at all.' },
      { check: 'Hoses and clips', how: 'Every hose below the waterline needs two stainless clips, and every seacock must open and shut freely.' },
      { check: 'Pump float switch', how: 'A stuck switch runs the pump dry and flattens the battery.' },
    ],
  },
  {
    id: 'anodes-fast', title: 'Anodes wearing away very fast', area: 'hull',
    checks: [
      { check: 'Shore power earth', how: 'Fit a galvanic isolator or isolation transformer; check whether wear slows when the shore lead is unplugged.' },
      { check: 'Stray current', how: 'A DC fault leaking to the sea (a wet bilge pump connection, a chafed cable) destroys metal in weeks. Measure the current on the bonding system.' },
      { check: 'Wrong alloy or too few anodes', how: 'Use anodes of the right alloy for the water and the protected metal, and enough area for the hull.' },
    ],
  },
];

export interface Procedure { id: string; title: string; when: string; steps: string[] }

export const PROCEDURES: readonly Procedure[] = [
  {
    id: 'impeller-inboard', title: 'Change the raw-water pump impeller (inboard or generator)', when: 'At least once a year, at every overheating, and before a long passage.',
    steps: ['Close the raw-water seacock.', 'Remove the pump cover plate screws and the cover; note the gasket or O-ring.', 'Pull the impeller out with impeller pliers or two screwdrivers; count the vanes and find any missing pieces.', 'Smear the new impeller and the pump body with a little glycerine or washing-up liquid (not grease, which can swell the rubber).', 'Push it in turning in the pump\'s direction so the vanes lie the right way.', 'Fit a new gasket or O-ring and the cover; do not over-tighten.', 'Open the seacock, start the engine and check for water at the exhaust and for leaks.'],
  },
  {
    id: 'outboard-gearoil', title: 'Change outboard gear oil', when: 'At the maker\'s interval, usually every season or 100 hours, and after hitting anything.',
    steps: ['Stand the engine upright.', 'Remove the lower (drain) screw, then the upper (vent) screw.', 'Look at the oil: milky means water in the gearcase (seal leak); metal flakes on the magnet mean gear wear.', 'Pump new gear oil in from the bottom hole until it comes out of the top.', 'Fit the top screw first, then the bottom one, with new sealing washers.'],
  },
  {
    id: 'outboard-impeller', title: 'Change an outboard water pump impeller', when: 'Every season or as the maker sets, and whenever the tell-tale stream weakens.',
    steps: ['Disconnect the battery or remove the kill-cord; shift to neutral.', 'Mark and disconnect the shift linkage if the gearcase must come off; remove the gearcase bolts and lower the gearcase.', 'Remove the pump housing; take out the old impeller, key and wear plate.', 'Fit the new wear plate, key and impeller, turning the driveshaft in its normal direction as the housing goes down.', 'Refit the gearcase, aligning the driveshaft splines and the shift shaft; reconnect the shift and check forward, neutral and reverse before running.', 'Run in a test tank or on flushing muffs and check the tell-tale stream.'],
  },
  {
    id: 'heat-exchanger', title: 'Clean a heat exchanger', when: 'At the interval the engine manual sets (often every two years), and whenever the engine runs hotter than before.',
    steps: ['Close the seacock and drain the coolant if the stack must come out.', 'Remove the end caps and their O-rings.', 'Push a soft rod through each tube to clear scale and impeller pieces; a descaling solution recommended for marine cores can be circulated.', 'Replace the anode (zinc) in the exchanger if fitted.', 'Refit with new O-rings, refill and bleed the coolant, open the seacock and run up to temperature, checking for leaks.'],
  },
  {
    id: 'mixing-elbow', title: 'Inspect the exhaust mixing elbow', when: 'Yearly on older engines, and when back pressure or overheating rises.',
    steps: ['Engine cold, seacock closed.', 'Remove the elbow from the manifold or turbo.', 'Look inside the water and exhaust passages: carbon and scale narrowing the passage, or corrosion thinning the walls, means renewal.', 'Refit with a new gasket and check the hose clips on the exhaust hose.'],
  },
  {
    id: 'bleed-diesel', title: 'Bleed air from a diesel fuel system', when: 'After running out of fuel, changing filters or opening the fuel lines.',
    steps: ['Fill the new filters with clean fuel where possible.', 'Open the bleed screw on the filter head and work the hand primer (or lift pump lever) until fuel comes without bubbles; close it.', 'Repeat at the injection pump bleed screw.', 'If it still will not start, slacken an injector pipe nut at the injector and crank until fuel spurts, then tighten. Keep hands away from the spray.', 'Common-rail engines: use the electric priming pump or the maker\'s method; never crack the high-pressure pipes.'],
  },
  {
    id: 'lay-up', title: 'Lay-up for a long stay (rainy season or away from the boat)', when: 'Before leaving a boat for weeks or months.',
    steps: ['Change the engine oil (old oil holds acids), and fog the cylinders on outboards.', 'Flush the raw-water circuit with fresh water; remove the impeller or leave it with a note on the engine.', 'Fill the fuel tanks (less condensation) and add a diesel biocide if the fuel has given trouble.', 'Fully charge the batteries; leave solar connected with the controller set correctly, or disconnect the bank.', 'Close all seacocks except the cockpit drains, and tag the ignition.', 'Ventilate the boat to fight mould in the heat and humidity.'],
  },
  {
    id: 'top-end', title: 'Top-end overhaul of a small marine diesel (outline)', when: 'When compression is low on one or more cylinders, a head gasket fails, or at the hours the maker sets.',
    steps: ['Measure compression on each cylinder first, and record it.', 'Drain the coolant; remove the exhaust and intake manifolds, injectors, rocker gear and pushrods, keeping them in order.', 'Undo the head bolts in the reverse of the tightening sequence; lift the head.', 'Check the head for flatness and cracks; re-cut or replace valves and seats; replace valve stem seals.', 'Check the bores for scoring and glazing: if the bores are worn beyond the manual\'s limits, a full overhaul is needed.', 'Fit a new head gasket and tighten the bolts in the maker\'s sequence and stages to the maker\'s torque; set valve clearances.', 'Refit, refill, bleed the fuel, run in as the manual says and re-check the head bolts and clearances if the maker requires it.'],
  },
];

export interface Qa { q: string; a: string }

export const FAQ: readonly Qa[] = [
  { q: 'How often should I change the water pump impeller?', a: 'At least once a year on inboards and generators, every season on outboards, and immediately after any overheating or after running without water. Carry a spare and the tools on board.' },
  { q: 'Why is there no water coming out of my outboard\'s tell-tale?', a: 'Usually a blocked tell-tale outlet, a blocked intake on the gearcase, or a worn impeller. Stop the engine, clear the outlet with a wire, check the intakes, then the impeller.' },
  { q: 'Can I use car engine oil in my outboard or marine diesel?', a: 'Use the oil the engine manual specifies. Four-stroke outboards need oil rated for marine use; two-strokes need two-stroke outboard oil, not motorcycle or car two-stroke oil.' },
  { q: 'What size battery bank do I need?', a: 'Add up the daily amp-hours of every load, multiply by the days between charges, and divide by the usable fraction: about 0.5 for lead-acid, 0.8 for lithium. The bank calculator on this page does it.' },
  { q: 'Can I mix old and new batteries, or different types?', a: 'No. In a bank, the weakest battery drags the others down and different types need different charging voltages. Replace a bank all together.' },
  { q: 'Can I fit lithium batteries to my boat?', a: 'Yes, with a battery management system, chargers and alternator regulation set for lithium, a battery-to-battery charger from the alternator, a high-interrupt fuse, and a battery monitor. The engine-start battery normally stays lead-acid.' },
  { q: 'Pure sine or modified sine inverter?', a: 'Pure sine wave. It runs everything a shore supply runs; modified sine can overheat motors and damage some chargers and electronics.' },
  { q: 'What is a genverter (variable-speed DC generator)?', a: 'A generator whose engine speeds up and slows down with the load and charges the battery bank directly; an inverter makes the AC. It is quieter and uses less fuel at light load than a fixed-speed AC generator.' },
  { q: 'What is a PMG?', a: 'A permanent-magnet generator: magnets on the rotor make the field, so it has no brushes or exciter. Its voltage rises with speed, so it always works through a rectifier and regulator or MPPT controller. Wind and water generators use them.' },
  { q: 'How much solar can I fit, and how much will it give?', a: 'Plan about 5 hours of full sun a day in Kenya and allow about a quarter for heat, mounting and shade. A 400 W array gives roughly 1.5 kWh a day: about 125 Ah on 12 V.' },
  { q: 'Why are my anodes disappearing so quickly?', a: 'Usually the shore-power earth (fit a galvanic isolator), a stray current leak from a wet DC connection, or anodes of the wrong alloy. See the anode check list.' },
  { q: 'Why does water get into my diesel\'s cylinders?', a: 'On engines installed near or below the waterline, sea water can siphon through the raw-water circuit into the exhaust and back into the engine. A working anti-siphon valve (vented loop) above the waterline prevents it. Too much cranking with a water-filled exhaust does the same.' },
  { q: 'Is diesel bug a problem in Kenya?', a: 'Yes. Warm, humid air and water in the tank let microbes grow at the fuel-water boundary, making black slime that blocks filters. Keep tanks full, drain water from the separator, and use a diesel biocide when needed.' },
  { q: 'What does propeller slip tell me?', a: 'How far the boat travels compared with what the propeller pitch would give with no slip. Planing boats often show about 10 to 15 %, more on heavy boats; much more points to the wrong propeller, a damaged one, or a fouled hull. The prop calculator works it out.' },
  { q: 'What is my boat\'s top speed under sail or displacement power?', a: 'A displacement hull is limited to about 1.34 times the square root of its waterline length in feet, in knots: a 10 m waterline gives about 7.7 knots. Planing hulls are not limited this way.' },
  { q: 'How do I read a hull identification number (HIN)?', a: 'The 12-character number on the transom: a 3-letter maker code, a 5-character serial, a month letter (A = January), the last digit of the year built and the model year. European boats add a 2-letter country code. The HIN reader on this page splits it out.' },
  { q: 'How often should a saildrive diaphragm be changed?', a: 'At the interval the drive maker sets, commonly five to seven years, and after any grounding that may have moved the leg. It is the seal between the sea and the inside of the boat.' },
  { q: 'Can EmersonEIMS service my boat\'s engines and electrics?', a: 'Our engineers repair diesel engines, generators, alternators, inverters, battery and solar systems. Send the engine plate details and the fault through the contact page or WhatsApp, and we confirm the cost and turnaround before any work starts.' },
];
