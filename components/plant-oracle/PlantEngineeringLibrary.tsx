/**
 * Plant Oracle engineering library (2026-12-12), server part.
 *
 * Works out the engine-code counts from the large code lists on the server and
 * hands them to PlantEngineeringLibraryView, which renders the whole library
 * into the page HTML (2026-12-14 split, to keep the plant page under 1 MB).
 */
import { allEngineMakes, engineStats, ENGINE_FAMILIES_IN_MACHINE_LISTS } from '@/lib/plant-oracle/engineCodes';
import { OEM_FAULT_CODES } from '@/lib/plant-oracle/oemFaultCodes';
import PlantEngineeringLibraryView from './PlantEngineeringLibraryView';

export default function PlantEngineeringLibrary() {
  const makes = allEngineMakes();
  const familyCodes = OEM_FAULT_CODES.filter((r) => ENGINE_FAMILIES_IN_MACHINE_LISTS.some((f) => f.brand === r.brand && f.family === r.family)).length;
  const st = engineStats();
  return <PlantEngineeringLibraryView makes={makes} familyCodes={familyCodes} st={st} />;
}
