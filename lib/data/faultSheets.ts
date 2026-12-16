import type { SheetKey } from '@/components/reference/SheetSection';

/**
 * The system drawing behind each fault (owner 2026-12-16: fault pages must teach the system, not only the code).
 * Only codes whose cause sits in a drawn system get a sheet; electrical protection alarms (over/under voltage,
 * reverse power, earth fault), speed signals and data-link codes have no matching sheet and get none.
 */
const LUBE: SheetKey[] = ['lube'], COOL: SheetKey[] = ['cooling'], FUEL: SheetKey[] = ['daytank'], CORE: SheetKey[] = ['engine'];

export const FAULT_SHEETS: Record<string, { intro: string; sheets: SheetKey[] }> = {
  'SPN-100': { intro: 'Oil pressure is read in the main gallery. The drawing shows where the oil comes from and every part that can lower its pressure.', sheets: LUBE },
  'PERKINS-100': { intro: 'Oil pressure is read in the main gallery. The drawing shows where the oil comes from and every part that can lower its pressure.', sheets: LUBE },
  'DSE-LOW-OIL-PRESSURE': { intro: 'The controller shuts the engine down on the oil pressure sender in the main gallery. The drawing shows the oil circuit behind that reading.', sheets: LUBE },
  'COMAP-LOW-OIL-PRESSURE': { intro: 'The controller warns on the oil pressure sender in the main gallery. The drawing shows the oil circuit behind that reading.', sheets: LUBE },
  'SPN-110': { intro: 'Coolant temperature rises when heat is not carried away. The drawing shows the cooling circuit, the belt drive and the airflow that do that work.', sheets: COOL },
  'PERKINS-110': { intro: 'Coolant temperature rises when heat is not carried away. The drawing shows the cooling circuit, the belt drive and the airflow that do that work.', sheets: COOL },
  'DSE-HIGH-COOLANT-TEMPERATURE': { intro: 'The controller shuts down on the coolant temperature sender. The drawing shows the cooling circuit, the belt drive and the airflow behind that reading.', sheets: COOL },
  'COMAP-HIGH-COOLANT-TEMPERATURE': { intro: 'The controller shuts down on the coolant temperature sender. The drawing shows the cooling circuit, the belt drive and the airflow behind that reading.', sheets: COOL },
  'SPN-102': { intro: 'Boost pressure is made by the turbocharger compressor and measured in the intake manifold. The drawing shows the air path from filter to manifold, and the altitude effect on the pressure ratio.', sheets: COOL },
  'SPN-105': { intro: 'Intake manifold temperature depends on the charge-air cooler and the air reaching it. The drawing shows the air path from filter to manifold.', sheets: COOL },
  'SPN-94': { intro: 'Low fuel delivery pressure usually starts on the supply side: tank level, vent, water and filters. The drawing shows the supply from the bulk tank to the engine.', sheets: FUEL },
  'PERKINS-94': { intro: 'Low fuel delivery pressure usually starts on the supply side: tank level, vent, water and filters. The drawing shows the supply from the bulk tank to the engine.', sheets: FUEL },
  'DSE-LOW-FUEL-LEVEL': { intro: 'The low fuel alarm comes from the tank level switch. The drawing shows the day tank, its float levels and the transfer pump that keeps it full.', sheets: FUEL },
  'DSE-FAIL-TO-START': { intro: 'An engine that cranks but will not fire lacks fuel, air or compression. The drawing shows the cylinder, the four-stroke cycle and the parts that hold compression.', sheets: CORE },
  'COMAP-START-FAIL': { intro: 'An engine that cranks but will not fire lacks fuel, air or compression. The drawing shows the cylinder, the four-stroke cycle and the parts that hold compression.', sheets: CORE },
};

export const PROBLEM_SHEETS: Record<string, { intro: string; sheets: SheetKey[] }> = {
  'wont-start': { intro: 'A diesel fires on the heat of compression. The drawing shows the cylinder, the four-stroke cycle and the parts that hold compression.', sheets: CORE },
  overheating: { intro: 'Overheating is heat not carried away: the cooling circuit, the belt drive, the radiator airflow and the canopy all play a part.', sheets: ['cooling', 'canopy'] },
  'low-oil-pressure': { intro: 'The drawing shows the oil circuit from the sump to every bearing, how to read the gauge, and what the oil itself tells you.', sheets: LUBE },
  'exhaust-smoke': { intro: 'Smoke colour points to the cause: blue to oil past rings, liners or seals, black to too little air, white to low compression or cold running. The drawings show the cylinder and the air path.', sheets: ['engine', 'cooling'] },
};
