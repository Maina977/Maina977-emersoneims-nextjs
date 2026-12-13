/**
 * Parts register and request (2026-12-14, owner gap list item 5).
 *
 * The parts we supply and fit, grouped by system for each Oracle, with what the parts desk needs to
 * identify the exact part. No part numbers are listed: they change with the machine's serial number
 * and engine build, so the parts desk confirms the number, price, availability and lead time from the
 * maker's parts list for the machine in front of you. No stock is claimed here.
 *
 * The general reference values come only from lib/workshop-manual/standards.ts (each one sourced and
 * checked); they are labelled as general values and never replace the maker's figure.
 */
import type { Family } from './types';
import { BATTERY_12V, RATIOMETRIC, IR_MIN, PI_MIN, CAN, MARINE_VOLT_DROP } from './standards';

export interface PartItem { name: string; send: string }
export interface PartGroup { id: string; title: string; items: PartItem[] }

const PLATE = 'Machine make, model and serial number (or PIN)';
const ENG = 'Engine make, model and serial number from the engine plate';

const ENGINE_GROUP: PartGroup = { id: 'engine-service', title: 'Engine service parts', items: [
  { name: 'Oil, fuel, air and breather filters', send: `${ENG}; the old filter's printed number if readable` },
  { name: 'Fan and alternator belts', send: `${ENG}; belt width and length printed on the old belt` },
  { name: 'Coolant hoses and thermostat', send: `${ENG}; photo of the hose` },
  { name: 'Water pump', send: `${ENG}; number cast or stamped on the old pump` },
  { name: 'Gasket sets and seals (head, sump, timing cover, crank seals)', send: `${ENG}` },
] };

const ENGINE_OVERHAUL: PartGroup = { id: 'engine-overhaul', title: 'Engine overhaul parts', items: [
  { name: 'Pistons, rings and liners (standard or oversize)', send: `${ENG}; your bore and piston measurements` },
  { name: 'Main and big-end bearings (standard or undersize)', send: `${ENG}; your crankshaft journal measurements` },
  { name: 'Valves, guides, seats and springs', send: `${ENG}` },
  { name: 'Turbocharger (new or exchange)', send: `${ENG}; the turbo plate number` },
  { name: 'Injectors and high-pressure pump (new or exchange)', send: `${ENG}; the number on each injector and its trim code` },
] };

const ELECTRICAL: PartGroup = { id: 'electrical', title: 'Electrical parts', items: [
  { name: 'Starter motor and solenoid', send: `${ENG}; starter plate number and voltage` },
  { name: 'Alternator and regulator', send: `${ENG}; alternator plate (voltage and amps)` },
  { name: 'Sensors and switches (pressure, temperature, speed, level, position)', send: `${PLATE}; where it is fitted and the number on its body; the fault code` },
  { name: 'Relays, fuses, connectors and harness sections', send: `${PLATE}; photo of the connector or harness and its location` },
  { name: 'Batteries', send: 'Voltage, size (length, width, height), terminal type and the CCA rating on the old battery' },
  { name: 'Control units and displays (repair or replacement)', send: `${PLATE}; the part and software numbers on the unit label` },
] };

const HYDRAULIC: PartGroup = { id: 'hydraulic', title: 'Hydraulic parts', items: [
  { name: 'Cylinder seal kits', send: `${PLATE}; which cylinder; rod and bore diameters if the kit number is unknown` },
  { name: 'Hoses (made to length) and fittings', send: 'Old hose, or its length, size, pressure rating and both end fittings' },
  { name: 'Pump, motor and control valve parts or seal kits', send: `${PLATE}; the plate on the pump, motor or valve` },
  { name: 'Hydraulic filters and breathers', send: `${PLATE}` },
] };

const DRIVETRAIN: PartGroup = { id: 'drivetrain', title: 'Transmission, axle and brake parts', items: [
  { name: 'Clutch packs, friction and steel plates', send: `${PLATE}; transmission plate number` },
  { name: 'Bearings, seals and gaskets for transmissions, axles and final drives', send: `${PLATE}; numbers on the old bearings` },
  { name: 'Wet brake discs and parking brake parts', send: `${PLATE}; axle plate number` },
  { name: 'Floating face seals (as pairs)', send: `${PLATE}; which final drive or roller` },
] };

const WEAR: PartGroup = { id: 'wear', title: 'Wear and ground-engaging parts', items: [
  { name: 'Bucket teeth, adapters, pins and retainers', send: `${PLATE}; bucket width and the tooth system` },
  { name: 'Cutting edges and end bits', send: `${PLATE}; length, width, thickness and bolt hole pattern` },
  { name: 'Undercarriage: chains, rollers, idlers, sprockets and shoes', send: `${PLATE}; your undercarriage wear measurements` },
  { name: 'Pins and bushes', send: `${PLATE}; which joint; pin diameter and length` },
] };

const CAB: PartGroup = { id: 'cab', title: 'Cab and air conditioning parts', items: [
  { name: 'Cab air filters', send: `${PLATE}` },
  { name: 'Air conditioning compressor, condenser, receiver-drier and expansion valve', send: `${PLATE}; the refrigerant label` },
  { name: 'Glass, mirrors, wipers and seats', send: `${PLATE}; photo` },
] };

const GENERATOR: PartGroup = { id: 'generator', title: 'Generator alternator and control parts', items: [
  { name: 'Voltage regulator (AVR)', send: 'Alternator plate (make, model, serial, kVA, voltage) and the AVR label' },
  { name: 'Rotating diodes, surge suppressor and exciter parts', send: 'Alternator plate' },
  { name: 'Alternator bearings', send: 'Alternator plate; numbers on the old bearing' },
  { name: 'Controller (control module) and its sensors', send: 'Controller make and model on its label; the generator set plate' },
  { name: 'Breakers, contactors and transfer switch parts', send: 'Generator set plate; the label on the breaker or switch' },
  { name: 'Battery charger', send: 'Battery voltage and the old charger label' },
] };

const MARINE: PartGroup = { id: 'marine', title: 'Marine parts', items: [
  { name: 'Raw-water pump impellers and pump kits', send: `${ENG}; the number on the pump` },
  { name: 'Anodes (engine, shaft, saildrive, outboard and trim tab)', send: 'Engine or drive model; photo of the old anode' },
  { name: 'Outboard water pump kits, gear oil seals and service kits', send: 'Outboard make, model and serial number from the transom bracket plate' },
  { name: 'Sterndrive bellows and gimbal bearing', send: 'Drive model and serial number' },
  { name: 'Saildrive diaphragm seal and engine mounts', send: `${ENG}; saildrive model` },
  { name: 'Propellers', send: 'Engine or drive model; the diameter and pitch stamped on the old propeller; rotation' },
  { name: 'Exhaust mixing elbow, heat exchanger parts and hoses', send: `${ENG}` },
  { name: 'Hydraulic steering seal kits and fluid', send: 'The make and model on the helm pump and cylinder' },
] };

export const PART_GROUPS: Record<Family, readonly PartGroup[]> = {
  plant: [ENGINE_GROUP, ENGINE_OVERHAUL, HYDRAULIC, DRIVETRAIN, WEAR, ELECTRICAL, CAB],
  generator: [ENGINE_GROUP, ENGINE_OVERHAUL, GENERATOR, ELECTRICAL],
  marine: [ENGINE_GROUP, ENGINE_OVERHAUL, MARINE, ELECTRICAL],
};

export interface RequestDetails { make?: string; model?: string; serial?: string; engine?: string; hours?: string; note?: string }

/** The WhatsApp message for a parts request. Only the fields filled in are included. */
export function partsRequestMessage(family: Family, parts: string[], d: RequestDetails): string {
  const line = (k: string, v?: string) => (v && v.trim() ? `${k}: ${v.trim()}\n` : '');
  const label = family === 'plant' ? 'Plant Oracle' : family === 'marine' ? 'Marine Oracle' : 'Generator Oracle';
  return `Parts request (${label})\n${line('Make', d.make)}${line('Model', d.model)}${line('Serial or PIN', d.serial)}${line('Engine plate', d.engine)}${line('Hours', d.hours)}`
    + (parts.length ? `Parts:\n${parts.map((p) => `- ${p}`).join('\n')}\n` : '')
    + line('Notes', d.note)
    + 'Please confirm the part number, price, availability and lead time.';
}

const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** General reference values: every one comes from a sourced entry in standards.ts. */
export function generalReference(): { what: string; value: string }[] {
  const b = BATTERY_12V.value; const r = RATIOMETRIC.value;
  return [
    ...b.ocv.map((o) => ({ what: `12 V lead-acid battery, rested, ${o.v} V`, value: `charge ${o.soc}` })),
    { what: '12 V battery load test', value: `${b.loadTest.fractionOfCCA * 100} % of the CCA rating for ${b.loadTest.seconds} s; at least ${b.loadTest.minV[0].v} V at ${b.loadTest.minV[0].tempC} °C` },
    { what: 'Three-wire (ratiometric) sensor signal', value: `${r.supplyV} V supply; signal ${(r.supplyV * r.lowFrac).toFixed(1)} to ${(r.supplyV * r.highFrac).toFixed(1)} V across the range; outside it = wiring or sensor fault` },
    { what: 'CAN network resistance, power off', value: `about ${CAN.value.busOhm} Ω between CAN_H and CAN_L (two ${CAN.value.terminatorOhm} Ω terminators)` },
    { what: 'Winding insulation, minimum after one minute (random-wound or below 1 kV)', value: `${IR_MIN.value.randomWoundOrBelow1kV} MΩ, corrected to 40 °C` },
    { what: 'Polarization index, minimum (class F and H insulation)', value: `${PI_MIN.value.F}` },
    { what: 'Boat DC cables, maximum voltage drop', value: `${MARINE_VOLT_DROP.value.criticalPct} % for ${lc(MARINE_VOLT_DROP.value.critical)}; ${MARINE_VOLT_DROP.value.otherPct} % for ${lc(MARINE_VOLT_DROP.value.other)}` },
  ];
}
