/**
 * Electrical procedures: reading schematics, wire codes, harness repair, sensors, CAN, starting,
 * charging and pre-heat. Terminal numbers, colour codes, CAN values and battery test values come
 * from ../standards (published standards, checked 2026-12-13).
 */
import type { Procedure } from '../types';

const ALL = ['generator', 'plant', 'marine'] as Procedure['families'];
const D = (src: string, alt: string) => ({ src: `/images/workshop-manual/${src}.svg`, alt });

export const ELECTRICAL_PROCEDURES: Procedure[] = [
  {
    id: 'elec-read-schematic',
    title: 'Reading an electrical schematic: terminal numbers, wire codes and connector views',
    area: 'electrical',
    families: ALL,
    when: ['Any electrical fault', 'Before cutting into a harness', 'Fitting an accessory'],
    tools: ['The machine\'s wiring diagram (electrical schematic) and connector location pages', 'Digital multimeter', 'Back-probe pins', 'Coloured pencils'],
    safety: ['Disconnect the battery negative before unplugging ECMs or working near the starter cable.', 'Never probe through wire insulation: the hole lets water in and corrodes the wire inside.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'A schematic shows how parts are connected, not where they are. Use it with the component location pages.',
        'Power flows from the top of the page (battery, terminal 30) through fuses and switches to the loads and down to ground (terminal 31) at the bottom.',
        'Switches and relays are drawn at rest: key OFF, relay coil not energised, pressure switches at zero pressure.',
        'Terminal numbers tell you what a wire does whatever its colour: 30 battery always live; 15 live with the key on; 31 ground; 50 start signal; 61 or D+ charge lamp; 85/86 relay coil; 87 relay output (see the terminal table below).',
        'Each wire is labelled with its circuit number and/or colour code and size, e.g. "W/R 0.85" = white with red stripe, 0.85 mm². Read the diagram\'s own colour key: letters differ between makers.',
        'Connector drawings say whether you are looking at the mating face or the wire side. Getting this wrong reverses the pin numbers.',
        'Splices (dots on the drawing) and ground points (G1, E2...) are where faults hide: find them on the location pages.',
        'Colour the circuit you are chasing on a copy: power feed in red, ground in black, signal in blue. Then plan your test points from the battery to the load.',
      ] },
      { name: 'Test and commission', steps: [
        'Voltage drop test, the fastest way to find a bad wire or joint: with the circuit switched ON and working, put the meter across one section at a time (battery + to the load + side, then the load ground side to battery −). A good wire or joint reads almost 0 V; a section that reads volts while current flows has resistance.',
        'Use resistance (ohms) only with the circuit unpowered and the part disconnected. A single strand can read 0 Ω and still fail under load: voltage drop finds it, ohms does not.',
      ] },
    ],
    calcs: ['voltage-drop'],
    drawings: [D('starting-circuit', 'Starting circuit schematic with terminal numbers'), D('charging-circuit', 'Charging circuit schematic')],
    model3d: 'sys-electrical',
    mistakes: ['Reading the connector from the wrong side.', 'Testing with ohms on a live circuit.', 'Assuming colours: two makers use the same colour for different jobs; the terminal number and circuit number are what count.'],
  },
  {
    id: 'elec-harness-repair',
    title: 'Wire harness: inspection, pin repair and splicing',
    area: 'electrical',
    families: ALL,
    when: ['Intermittent faults', 'Codes that come and go when the machine moves', 'Chafed, burnt or rodent-damaged wiring', 'Water in connectors'],
    tools: ['Ratchet crimp tool with the correct dies', 'Terminal release (pin extraction) tools', 'Adhesive-lined heat-shrink and a heat gun', 'Matching terminals and seals', 'Multimeter', 'Wire of the same size and type (tinned copper on boats)'],
    safety: ['Disconnect the battery before repairing; on machines with airbags or ECM-controlled safety systems follow the maker\'s isolation steps.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Walk the harness: chafing at clamps, where it crosses edges, at hinge points (boom, cab, articulation joint), near the exhaust, and anywhere rodents nest. Rodent damage in parked machines is very common.',
        'Wiggle test: watch the scan tool live value or the meter while you flex the harness and connectors section by section. The value jumps when you move the fault.',
        'Open each suspect connector: green or white corrosion, pushed-back pins, missing seals, spread terminals.',
        'Terminal fit (drag) test: push a matching male pin into each female terminal. It must have firm, even drag; a loose one causes intermittents. Never use a meter probe: it spreads the terminal.',
      ] },
      { name: 'Repair', steps: [
        'Pin repair: remove the secondary lock (TPA), release the terminal latch with the extraction tool from the mating face, pull the wire gently out the back. Crimp a new terminal (with its seal) on the wire and push it in until it clicks; refit the lock.',
        'Splice: cut out the damaged length. Use wire of the same cross-section or larger. Stagger splices so they are not side by side. Strip only the length the crimp barrel needs.',
        'Crimp with a ratchet tool and the correct die; then pull-test every crimp by hand. Seal with adhesive-lined heat-shrink.',
        'Soldering: if you solder, support the joint so the wire cannot flex where solder makes it stiff. On boats a solder joint is never the only mechanical connection: crimp first.',
        'CAN and sensor screened cables: keep the pair twisted right up to the joint, keep the untwisted length as short as possible, and connect the screen only at the end the maker shows.',
        'Never twist wires and tape them. Never use household connectors (twist-on caps or terminal blocks) on a machine or a boat.',
        'Re-tape or re-sleeve the harness, refit every clamp and route it away from heat and sharp edges.',
      ] },
      { name: 'Test and commission', steps: [
        'Voltage drop across the repair under load: almost 0 V.',
        'Clear codes, run the machine, flex the harness and recheck that no codes return.',
      ] },
    ],
    measures: [
      { what: 'Voltage drop across each joint, circuit loaded', how: 'Meter leads either side of the joint', limit: 'Near 0 V; compare with a known-good joint' },
    ],
    calcs: ['voltage-drop'],
    drawings: [D('harness-repair', 'Harness repair: pin extraction, crimp splice, staggered joints, sealed heat-shrink')],
    model3d: 'sys-electrical',
    mistakes: ['Probing through insulation.', 'Under-size repair wire: it heats and drops voltage.', 'Spreading female terminals with a meter probe.', 'Untwisting a CAN pair over a long length: network errors.'],
  },
  {
    id: 'elec-sensors',
    title: 'Testing sensors: temperature, pressure, speed, position and switches',
    area: 'electrical',
    families: ALL,
    when: ['Sensor fault codes (FMI 2, 3, 4, 5, 6, 8)', 'Gauge reads wrong', 'Engine derates or shuts down on a reading you do not believe'],
    tools: ['Multimeter with frequency (Hz) range', 'Back-probe pins and break-out leads', 'Master gauges (pressure and temperature)', 'Oscilloscope (best for speed sensors)', 'Scan tool live data', 'Thermometer and hot water for temperature sensors'],
    safety: ['Back-probe; do not pierce insulation.', 'Do not short the 5 V sensor supply to battery voltage: it can destroy the ECM.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Read the code\'s FMI: 3 = voltage high or short to a high source (often an open circuit on a sensor with a pull-up); 4 = voltage low or short to ground; 2 = erratic; 5 = current low / open; 6 = current high / grounded; 8 = wrong frequency.',
        'Compare the live value with reality: engine cold overnight, coolant and air temperature should read the same as the weather; engine stopped, oil pressure should read zero.',
      ] },
      { name: 'Inspect and measure', steps: [
        'TWO-WIRE TEMPERATURE SENSOR (thermistor, usually NTC: resistance falls as temperature rises). Unplugged: measure resistance and the temperature (thermometer next to it) and compare with the maker\'s table. Plugged in, key on: the ECM feeds 5 V through a pull-up resistor; the signal voltage falls as the engine warms. Sensor open-circuit = signal near 5 V (reads very cold, FMI 3); shorted = near 0 V (reads very hot, FMI 4).',
        'THREE-WIRE PRESSURE SENSOR (ratiometric): 5 V supply, ground, signal. Key on, back-probe at the sensor: supply should read the ECM reference (about 5 V); ground to battery negative should read almost 0 V; the signal should match the pressure (about 10 % of supply at zero, about 90 % at full scale). Use the sensor calculator for the expected value, then compare with a master gauge on the same port.',
        'If the supply is missing at the sensor, check it at the ECM pin. If it is low on every sensor, one sensor on the shared 5 V supply is pulling it down: unplug them one at a time until it recovers.',
        'ONE-WIRE SENDER (older gauges): its resistance to ground changes with pressure or temperature. Check with the maker\'s resistance table; a pressure SWITCH is simply open or closed at its set pressure.',
        'MAGNETIC SPEED PICKUP (two wires, no supply): resistance of the coil against the maker\'s range; AC voltage while cranking rises with speed; frequency = teeth × rpm ÷ 60 (pickup calculator). Check the tip for steel debris and set the air gap as the manual says (screw in to touch the gear tooth, back off the specified turn).',
        'HALL-EFFECT SPEED OR POSITION SENSOR (three wires: supply, ground, signal): it switches the signal between two levels. Check the supply and ground, then turn the shaft slowly and watch the signal switch, or read the frequency at speed.',
        'POSITION SENSORS (throttle, pedal, joystick, valve spool): sweep slowly through the full travel; the signal must change smoothly without drop-outs. Dual-track sensors have two signals that must stay in the fixed relationship the maker gives.',
        'SOLENOIDS AND ACTUATORS: coil resistance against the maker\'s figure; check the supply and the ECM-switched ground or PWM signal with a scope or test lamp.',
        'SMART SENSORS on CAN (NOx, particulate, some temperature sensors): check their power, ground and CAN connection; they report their own faults.',
      ] },
      { name: 'Repair', steps: [
        'Fix the wiring and connector first: most sensor codes are wiring faults. Renew the sensor only after its supply, ground and signal wire have been proved.',
        'Use thread sealant only where the maker specifies; some sensors ground through their thread.',
      ] },
    ],
    measures: [
      { what: 'Sensor 5 V supply at the connector', how: 'Back-probe supply to ground, key on', limit: 'ECM reference value (about 5 V)' },
      { what: 'Sensor ground', how: 'Back-probe sensor ground to battery negative, key on', limit: 'Near 0 V' },
      { what: 'Signal against a master gauge', how: 'Signal voltage and the calculator', limit: 'Within the sensor tolerance' },
    ],
    calcs: ['ratiometric', 'pickup'],
    drawings: [D('sensor-circuits', 'Sensor circuits: 2-wire thermistor with pull-up, 3-wire ratiometric, magnetic pickup, Hall-effect')],
    model3d: 'sys-electrical',
    mistakes: ['Renewing a sensor three times when the fault was its ground wire.', 'Testing a pressure sensor\'s signal without checking its 5 V supply.', 'Over-tightening a sensor into an aluminium housing.'],
  },
  {
    id: 'elec-can-bus',
    title: 'CAN (J1939) network: no-communication and data-link faults',
    area: 'electrical',
    families: ALL,
    when: ['Display shows "no communication"', 'Scan tool cannot connect', 'Several unrelated codes at once', 'Gauges drop out together'],
    tools: ['Multimeter', 'Diagnostic connector break-out lead', 'Oscilloscope (two channels) if available'],
    safety: ['Battery disconnected for resistance tests.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Most machines use one twisted pair: CAN_H and CAN_L (usually yellow and green on J1939 machines), with a 120 Ω terminating resistor at each end of the backbone.',
        'Battery disconnected, measure resistance between CAN_H and CAN_L at the diagnostic connector: about 60 Ω is correct (two 120 Ω in parallel). The CAN calculator explains other readings: about 120 Ω = one terminator missing or the backbone open; about 40 Ω = an extra terminator; near 0 = H and L shorted.',
        'Check CAN_H and CAN_L each to ground and to battery positive: they must not be shorted to either.',
        'Key on, bus talking: each line idles at about 2.5 V. On a meter CAN_H reads a little above 2.5 V and CAN_L a little below. On a scope CAN_H swings up to about 3.5 V and CAN_L down to about 1.5 V as mirror images.',
        'Unplug modules one at a time (key off) while watching the fault: the module that clears the bus when unplugged is faulty, or its stub wiring is.',
        'Check power and ground at every module: a module without power can drag the bus down.',
      ] },
      { name: 'Repair', steps: [
        'Repair breaks keeping the pair twisted; do not lengthen stubs beyond what the maker allows.',
        'Refit a missing terminator of the correct type (some are built into the ECM or the end connector).',
      ] },
    ],
    measures: [
      { what: 'CAN_H to CAN_L resistance, power off', how: 'Meter at the diagnostic connector', limit: 'About 60 Ω' },
      { what: 'CAN_H and CAN_L idle voltage, key on', how: 'Meter to ground', limit: 'About 2.5 V each' },
    ],
    calcs: ['can'],
    drawings: [D('can-bus', 'J1939 CAN backbone: terminators, stubs, diagnostic connector, 60 Ω check')],
    model3d: 'sys-electrical',
    mistakes: ['Adding a display with its own terminator (40 Ω bus).', 'Untwisting the pair over a long repair.', 'Renewing an ECM when one sensor\'s smart module was dragging the bus.'],
  },
  {
    id: 'elec-starting',
    title: 'Starting system: battery, cables, relay, solenoid and starter overhaul',
    area: 'electrical',
    families: ALL,
    when: ['Slow cranking', 'Click but no crank', 'No crank', 'Starter keeps running'],
    tools: ['Multimeter', 'Carbon-pile battery load tester or electronic battery tester', 'Clamp ammeter (DC)', 'Hydrometer for flooded batteries', 'Growler (starter overhaul)'],
    safety: ['Remove rings and watches: a battery short melts metal.', 'Disconnect the battery negative before removing the starter.', 'Batteries give off hydrogen: no sparks near the vent caps.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Battery: rested open-circuit voltage (the battery calculator reads the state of charge). Charge it fully before testing further.',
        'Load test: half the CCA rating for 15 seconds; the voltage must stay above the minimum for the battery temperature (9.6 V at 21 °C). Test 24 V systems one battery at a time.',
        'Voltage drop while cranking (fuel cut so it does not start): positive side = meter from battery + post to the starter B terminal; negative side = battery − post to the starter body. Each should read only a few tenths of a volt; more means a bad cable or joint. Test the posts themselves too (post to clamp).',
        'Click but no crank: check voltage at the starter B terminal and at the solenoid terminal 50 while the key is held at START. 50 live but no crank = starter or solenoid contacts. 50 dead = key switch, start relay, neutral or safety interlock, or its wiring.',
        'Clamp ammeter on the starter cable while cranking: high current with slow cranking = tight engine or a dragging starter; low current with slow cranking = high resistance in the circuit.',
      ] },
      { name: 'Repair', steps: [
        'Starter overhaul: brush length against the minimum, brush springs, commutator (clean, true, undercut mica if specified), armature on the growler for shorts, field windings to ground, solenoid contacts and plunger, pinion one-way clutch (turns one way only), bushes and the pinion teeth (and the flywheel ring gear teeth).',
        'Renew cables with corroded ends; crimp lugs with a hydraulic crimper; seal with heat-shrink.',
      ] },
      { name: 'Test and commission', steps: [
        'Cranking speed and cranking voltage at the starter; voltage drop retest on both sides.',
        'Check that every safety interlock (neutral start, seat, park brake) still prevents cranking when it should.',
      ] },
    ],
    measures: [
      { what: 'Battery rested voltage', how: 'Meter at the posts after 4 h rest', limit: '12.6 V or more = about full (flooded 12 V)' },
      { what: 'Load test at half CCA for 15 s', how: 'Carbon pile', limit: 'At or above the minimum for the battery temperature' },
      { what: 'Cranking voltage drop, + side and − side', how: 'Meter across each side while cranking', limit: 'Maker\'s figure; a few tenths of a volt at most' },
    ],
    calcs: ['battery', 'voltage-drop'],
    drawings: [D('starting-circuit', 'Starting circuit: battery, isolator, key switch 30/15/50, start relay 85/86/30/87, solenoid, starter, ground 31')],
    model3d: 'sys-electrical',
    mistakes: ['Renewing a starter when the ground strap was corroded.', 'Load testing a flat battery.', 'Bypassing a neutral start switch.'],
  },
  {
    id: 'elec-charging',
    title: 'Charging system: alternator output, warning lamp circuit and overhaul',
    area: 'electrical',
    families: ALL,
    when: ['Battery keeps going flat', 'Charge lamp stays on or never lights', 'Voltage too high (boiling batteries, blown bulbs)'],
    tools: ['Multimeter', 'Clamp ammeter (DC)', 'Oscilloscope for ripple', 'Belt tension gauge'],
    safety: ['Never disconnect the battery with the engine running: the voltage spike can destroy the alternator diodes and ECMs.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Belt tension and condition; pulley alignment.',
        'Engine running at fast idle with loads on: voltage at the battery posts against the maker\'s regulated voltage; current from the alternator B+ cable with a clamp meter.',
        'Voltage drop on the charging cable: alternator B+ to battery + while charging; alternator body to battery −.',
        'Charge lamp circuit (terminal 61 or D+): on many alternators the lamp current excites the regulator. Bulb blown or wire open = no charge at low speed. With the key on and engine stopped, the lamp must light; if not, check the bulb, then the wire to D+.',
        'Ripple: AC volts or a scope on B+ with the engine running. A failed diode shows as a large ripple and a lower output.',
        'Parasitic drain (battery flat after standing): key off, everything asleep, clamp meter or ammeter in series in the negative; pull fuses one at a time to find the circuit.',
      ] },
      { name: 'Repair', steps: [
        'Overhaul: brushes and slip rings (length and wear), regulator, rectifier diodes (each conducts one way only on the diode range), stator windings to ground, bearings.',
      ] },
    ],
    measures: [
      { what: 'Regulated voltage', how: 'Meter at the battery posts, engine at fast idle', limit: 'Maker\'s regulated voltage range' },
      { what: 'Output current', how: 'Clamp meter on B+ with loads on', limit: 'Alternator rating at the test speed' },
    ],
    calcs: ['voltage-drop', 'battery'],
    drawings: [D('charging-circuit', 'Charging circuit: alternator B+, D+/61 lamp circuit, regulator and battery')],
    model3d: 'sys-electrical',
    mistakes: ['Fitting a new alternator when the charge lamp bulb was blown (no excitation).', 'Disconnecting the battery to "test" the alternator.'],
  },
  {
    id: 'elec-preheat',
    title: 'Pre-heat: glow plugs and intake air heaters',
    area: 'electrical',
    families: ['generator', 'plant', 'marine'],
    when: ['Hard starting when cold', 'White smoke on cold start', 'Pre-heat lamp or code'],
    tools: ['Multimeter', 'Clamp ammeter'],
    safety: ['Glow plugs and grid heaters get red hot: do not touch after testing.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Check that the pre-heat relay closes (click, voltage at the plugs or heater during pre-heat).',
        'Glow plugs: unplug the feed, measure each plug\'s resistance to ground; an open plug is failed. Or clamp the current of each during pre-heat and compare: a plug drawing nothing is open.',
        'Intake grid heater: current draw during pre-heat with a clamp meter, and the feed cable and relay voltage drop.',
      ] },
      { name: 'Repair', steps: ['Renew failed plugs; clean the threads; torque exactly as specified (they break easily).', 'Check the relay and the timer or ECM output before blaming the plugs.'] },
    ],
    model3d: 'sys-electrical',
    mistakes: ['Over-torquing glow plugs and snapping the tip into the cylinder.'],
  },
];
