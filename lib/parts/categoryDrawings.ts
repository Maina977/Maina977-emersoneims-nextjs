import type { SheetKey } from '@/components/reference/SheetSection';
import type { VisualTopic } from '@/components/repair-centre/reference/PageVisuals';

/**
 * Drawings per category (owner 2026-12-16: spare-parts pages must teach, with labelled drawings, formulas and
 * worked examples). Each category gets only the drawing that shows its own parts.
 */
const ENGINE_INTRO = 'Where these parts sit inside the engine and what each one does, the four-stroke cycle, the numbers an engine rebuild works to, and the symptoms that point to these parts.';
const LUBE_INTRO = 'Where the oil goes from the sump to every bearing, what the grade on the drum means, how to read the oil pressure gauge, and what the oil itself tells you.';
const COOL_INTRO = 'The cooling circuit, the belt drive and the turbocharged air path drawn as one, with the belt tension check, the pressure cap at altitude and the turbo pressure ratio worked out.';
export const CATEGORY_SHEETS: Record<string, { title: string; intro: string; sheets: SheetKey[] }> = {
  'pistons-rings': { title: 'Engine drawing: pistons, rings and liners', intro: ENGINE_INTRO, sheets: ['engine'] },
  'cylinder-liners': { title: 'Engine drawing: liners, pistons and rings', intro: ENGINE_INTRO, sheets: ['engine'] },
  'valves-train': { title: 'Engine drawing: valves, rockers and pushrods', intro: ENGINE_INTRO, sheets: ['engine'] },
  'crankshafts-rods': { title: 'Engine drawing: crankshaft, rods and bearings', intro: ENGINE_INTRO, sheets: ['engine'] },
  'bearings-seals': { title: 'Engine drawings: bearings and their oil supply', intro: ENGINE_INTRO, sheets: ['engine', 'lube'] },
  'engine-block': { title: 'Engine drawing: block, liners and crankcase', intro: ENGINE_INTRO, sheets: ['engine'] },
  'timing-gears': { title: 'Engine drawing: timing gears and camshaft', intro: ENGINE_INTRO, sheets: ['engine'] },
  'oil-pumps': { title: 'Lubrication drawing: pump, relief valve and oil circuit', intro: LUBE_INTRO, sheets: ['lube'] },
  lubricants: { title: 'Lubrication drawing: oil circuit and oil grades', intro: LUBE_INTRO, sheets: ['lube'] },
  filters: { title: 'Lubrication drawing: where the oil filter works', intro: LUBE_INTRO, sheets: ['lube'] },
  'cooling-system': { title: 'Cooling drawing: radiator, thermostat, pump and hoses', intro: COOL_INTRO, sheets: ['cooling'] },
  'belts-pulleys': { title: 'Belt drive drawing: pulleys, belt and tension check', intro: COOL_INTRO, sheets: ['cooling'] },
  'hoses-clamps': { title: 'Cooling and air drawing: where each hose runs', intro: COOL_INTRO, sheets: ['cooling'] },
  turbochargers: { title: 'Turbocharger drawing: air path, charge-air cooler and exhaust', intro: COOL_INTRO, sheets: ['cooling'] },
  'fuel-tanks': { title: 'Fuel tank drawing: day tank, bund and float levels', intro: 'How a bulk tank, transfer pump and day tank feed the set, sized with a worked example, with the float-switch levels and care points.', sheets: ['daytank'] },
  'safety-fire': { title: 'Fuel safety drawing: bund, fire valve and day tank', intro: 'The fire valve, bund and float alarms that keep a fuel leak from becoming a fire, drawn and sized with a worked example.', sheets: ['daytank'] },
  'exhaust-system': { title: 'Exhaust and canopy drawing: airflow, silencer and noise', intro: 'How the exhaust, cooling air and canopy work together, with the Kenya noise limits and a worked example of noise at distance.', sheets: ['canopy'] },
  enclosures: { title: 'Canopy drawing: airflow, clearances and noise', intro: 'What a canopy has to do: let cooling air through, keep the noise inside the Kenya limits and leave room for service, with worked examples.', sheets: ['canopy'] },
};
export const CATEGORY_VISUALS: Record<string, { topic: VisualTopic; sheets: boolean }> = {
  'injectors-fuel': { topic: 'maintenance', sheets: true },
  alternators: { topic: 'generators', sheets: false },
  'electrical-components': { topic: 'generators', sheets: false },
  'wiring-electrical': { topic: 'generators', sheets: false },
  'control-panels': { topic: 'generators', sheets: false },
  gauges: { topic: 'generators', sheets: false },
  batteries: { topic: 'generators', sheets: false },
  tools: { topic: 'safety', sheets: false },
};
