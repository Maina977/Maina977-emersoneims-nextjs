/**
 * Cooling system overhaul, fuel injection and turbocharger procedures.
 */
import type { Procedure } from '../types';
import { WD } from '../drawings';

const ALL = ['generator', 'plant', 'marine'] as Procedure['families'];
const D = (src: string, alt: string) => ({ src: `/images/workshop-manual/${src}.svg`, alt });

export const COOLING_FUEL_PROCEDURES: Procedure[] = [
  {
    id: 'cooling-diagnose',
    title: 'Overheating: find the cause before changing parts',
    area: 'cooling',
    families: ALL,
    when: ['High coolant temperature alarm', 'Coolant loss', 'Coolant pushed out of the overflow', 'Engine runs cold'],
    tools: ['Cooling system pressure tester with cap adaptors', 'Infrared thermometer', 'Combustion-gas (block) test kit', 'Refractometer for coolant concentration', 'Coolant test strips', 'Master temperature gauge'],
    safety: ['Never open a hot pressurised system: the coolant flashes to steam. Let it cool, then open the cap slowly with a cloth.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Prove the reading: compare the dash gauge or ECM value with an infrared reading at the thermostat housing or a master gauge. A failed sender causes many "overheats".',
        'Outside airflow first: radiators on combines, tractors and plant clog with chaff, dust and grass. Shine a light through the core; blow it out from the engine side, against normal airflow.',
        'Fan: belt tension and glazing, viscous fan clutch locking up when hot, fan shroud and seals in place, fan blades the right way round.',
        'Pressure test the system (cold) at the pressure stamped on the cap and watch the gauge: a drop means a leak. Look at hoses, the water pump weep hole, the radiator, the heater core and the oil cooler.',
        'Test the cap on the tester: it must hold its stamped pressure and open above it.',
        'Combustion gas in the coolant: block test kit on the expansion tank with the engine running. Positive = head gasket, cracked head or injector sleeve leak.',
        'Infrared scan across the radiator with the engine hot: cold patches are blocked tubes.',
        'Thermostat: hot top hose and cold bottom hose with a hot engine = blocked radiator; both cold with a hot engine = thermostat stuck shut or pump not moving coolant.',
        'Coolant condition: refractometer for concentration, test strips for inhibitor level, look for oil (oil cooler leak) or rust.',
      ] },
    ],
    measures: [
      { what: 'System holds pressure', how: 'Pressure tester at the cap rating', limit: 'No drop over the time the maker gives' },
      { what: 'Thermostat opening temperature', how: 'Thermostat in heated water with a thermometer', limit: 'Temperature stamped on the thermostat; full lift as specified' },
    ],
    drawings: [D('cooling-overhaul', 'Cooling system tests: pressure tester, thermostat test, radiator flow')],
    model3d: 'sys-cooling',
    mistakes: ['Fitting a new radiator when the fan clutch was slipping.', 'Running without a thermostat "to keep it cool": coolant bypasses the radiator and it runs hotter.', 'Topping up with plain water: inhibitor drops and wet liners pit.'],
  },
  {
    id: 'cooling-overhaul',
    title: 'Cooling system overhaul: radiator, water pump, thermostat, hoses and coolers',
    area: 'cooling',
    families: ALL,
    when: ['Overheating traced to the system', 'Engine overhaul', 'Contaminated coolant (oil or rust)'],
    tools: ['Pressure tester', 'Water pump bearing and seal pullers and installers', 'Dial indicator', 'Feeler gauges', 'Flushing equipment', 'New hoses, clamps, gaskets, thermostat'],
    safety: ['Coolant is poisonous and sweet-tasting: keep it away from children and animals and dispose of it properly.'],
    stages: [
      { name: 'Strip down', steps: [
        'Drain the coolant from the radiator AND the block drain (the block holds a lot).',
        'Remove the radiator, the charge-air cooler if stacked with it, the thermostat housing, the water pump and all hoses.',
      ] },
      { name: 'Inspect and measure', steps: [
        'Radiator: pressure test it under water; check the tube rows for blockage (flow test or rod-out by removing the tanks).',
        'Water pump: shaft play by hand and with a dial, impeller erosion and its clearance to the housing, seal weep, bearing noise.',
        'Thermostat: test in heated water with a thermometer for the opening temperature and the full-open lift. Renew it at overhaul anyway.',
        'Oil cooler and any transmission or hydraulic cooler: pressure test each side separately.',
        'Hoses: soft, swollen, cracked inside the cuffs; renew all at overhaul.',
        'Wet-liner engines: look at the liner outsides for pitting (see block and liners).',
      ] },
      { name: 'Repair', steps: [
        'Flush the block with the thermostat out until the water runs clean; use a cleaner only if the maker allows it, then flush it out completely.',
        'Water pump: renew as a unit, or rebuild with a bearing and seal kit pressing only on the race being fitted; set the impeller clearance as the manual shows.',
        'Radiator: clean, rod out or recore; pressure test before refitting.',
      ] },
      { name: 'Assemble', steps: [
        'New gaskets and seals, the thermostat the right way round with its jiggle valve or vent at the top.',
        'Fill with the maker\'s coolant type at the specified concentration (premixed is best). Fill slowly with the bleed screws open; close each when coolant without bubbles comes out.',
        'Run the engine to full temperature with the heater (if fitted) on; top up when cold; recheck after the first day.',
      ] },
      { name: 'Test and commission', steps: [
        'Pressure test the completed system; check thermostat opening on the temperature gauge; run at full load and record the coolant temperature against ambient.',
      ] },
    ],
    measures: [
      { what: 'Water pump shaft play', how: 'Dial indicator on the hub', limit: 'Maker\'s limit' },
      { what: 'Coolant concentration', how: 'Refractometer', limit: 'Maker\'s range' },
    ],
    drawings: [D('cooling-overhaul', 'Cooling system tests and overhaul points')],
    model3d: 'sys-cooling',
    mistakes: ['Air lock left in the head after filling: local boiling and a cracked head.', 'Pressing a bearing in by its other race: brinelled bearing, early failure.', 'Mixing coolant types: some combinations form gel and block the radiator.'],
  },
  {
    id: 'fuel-injectors-pump',
    title: 'Injectors and fuel system: tests, overhaul and priming',
    area: 'fuel-air',
    families: ALL,
    when: ['Smoke', 'Misfire or knock on one cylinder', 'Hard starting', 'Low power', 'Fuel in the oil'],
    tools: ['Injector test bench (pop tester) for mechanical injectors', 'Common-rail return (leak-off) test kit with measuring tubes', 'Scan tool for injector balance and rail pressure', 'Fuel pressure gauges for the low-pressure side', 'Clear hose for seeing air in fuel', 'Blanking caps'],
    safety: ['Never put a hand near a spraying injector: diesel at injection pressure goes through skin. Treat any injection injury as a medical emergency.', 'Common-rail: wait for rail pressure to fall before opening the high-pressure side.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Low-pressure side first: water in the separator, filter restriction (vacuum gauge before the lift pump), air in the clear hose, lift pump pressure against the maker\'s figure.',
        'Common-rail: compare desired and actual rail pressure on the scan tool during cranking and under load; run the injector balance or contribution test.',
        'Return (leak-off) test: connect the tubes to every injector return, run the test the maker describes and compare the volumes. One injector returning much more than the others is worn internally.',
        'Mechanical injectors: on the pop tester check the opening pressure, the spray pattern, chatter, and that it does not drip below the opening pressure.',
        'Cylinder cut-out: the injector that makes no difference when cut, or that stops the knock, is the suspect.',
      ] },
      { name: 'Repair', steps: [
        'Mechanical injectors: clean, renew the nozzle, set the opening pressure with shims or the adjusting screw, retest spray and seat tightness.',
        'Common-rail injectors are serviced by a specialist bench or renewed. Enter the injector correction code (printed on the injector) into the ECM with the scan tool after fitting.',
        'Inline and rotary pumps: overhaul and calibrate on a pump test bench only.',
      ] },
      { name: 'Assemble', steps: [
        'New copper sealing washer under every injector; clean the seat in the head first. Only ONE washer.',
        'Tighten the clamp, then the pipe nuts, to the specified torque; renew pipes the maker lists as one-use.',
        'Prime: hand primer until bubble-free fuel at the filter vent, then at the pump. Common-rail: never crack a high-pressure joint to bleed.',
      ] },
    ],
    measures: [
      { what: 'Injector opening pressure (mechanical)', how: 'Pop tester', limit: 'Maker\'s setting and spread between injectors' },
      { what: 'Return (leak-off) volume per injector', how: 'Measuring tubes', limit: 'Maker\'s maximum and spread' },
      { what: 'Lift pump pressure and filter restriction', how: 'Gauges before and after the filter', limit: 'Maker\'s figures' },
    ],
    drawings: [WD('diesel-fuel-system'), { src: '/images/plant-oracle/common-rail-fuel.svg', alt: 'Common-rail fuel system: low and high pressure sides' }, { src: '/images/plant-oracle/fuel-bleed-after-running-dry.svg', alt: 'Bleeding the fuel system after running dry' }],
    model3d: 'sys-fuel',
    mistakes: ['Two sealing washers under an injector: wrong tip protrusion, smoke and a burnt piston.', 'Forgetting the injector code after a change: rough running and smoke.', 'Dirty work on a common-rail system: one grain of dirt can wreck an injector.'],
  },
  {
    id: 'turbocharger',
    title: 'Turbocharger: checks, failure causes and fitting',
    area: 'fuel-air',
    families: ALL,
    when: ['Low boost or low power', 'Whistling or siren noise', 'Oil in the intake or exhaust', 'Blue smoke'],
    tools: ['Dial indicator with a small base', 'Boost gauge', 'Smoke tester for intake leaks', 'Exhaust back-pressure gauge'],
    safety: ['Never run an engine with the turbo intake open: it will suck in cloth or fingers.'],
    stages: [
      { name: 'Diagnose first', steps: [
        'Check the intake (filter, restriction indicator) and intake leaks with a smoke tester; check the charge-air cooler and hoses under boost.',
        'Exhaust leaks before the turbo and a blocked aftertreatment both reduce boost.',
        'Remove the intake: look at the compressor blades (any touch marks, bent tips = foreign object or bearing wear).',
        'Measure shaft axial play (dial on the shaft end, push and pull) and radial play (dial on the shaft through the oil drain, or the maker\'s method).',
        'Oil in the intake: check the breather (crankcase pressure) and the oil drain (blocked or kinked drains force oil past the seals) before blaming the turbo.',
      ] },
      { name: 'Repair', steps: [
        'Find the cause before fitting a new turbo: oil starvation (blue bearing marks), dirty oil (scored bearings), foreign object (chipped blades), or excess exhaust temperature (cracked housing).',
        'Renew the oil feed pipe if there is any doubt about its cleanliness; clean or renew the drain.',
      ] },
      { name: 'Assemble', steps: [
        'Fill the bearing housing with clean oil through the feed port and turn the shaft by hand.',
        'Crank the engine with fuel cut until oil pressure shows before starting.',
        'Idle for a minute before load; always idle a hot engine before stopping so the turbo cools.',
      ] },
    ],
    measures: [
      { what: 'Shaft axial and radial play', how: 'Dial indicator', limit: 'Maker\'s limits' },
      { what: 'Boost at rated load', how: 'Boost gauge or scan tool', limit: 'Maker\'s figure' },
    ],
    drawings: [{ src: '/images/plant-oracle/turbo-air-path.svg', alt: 'Turbo air path' }],
    model3d: 'sys-air',
    mistakes: ['Fitting a new turbo to an engine with a blocked oil drain or a cracked feed pipe: it fails in hours.', 'Hot shutdown without idling: oil cokes in the bearing housing.'],
  },
];
