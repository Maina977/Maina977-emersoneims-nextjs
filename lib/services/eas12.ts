/**
 * Limits for TREATED potable water from EAS 12:2014 (Potable water - Specification), applied in Kenya as
 * KS EAS 12:2014. Read from the standard text on 2026-12-15 (Tables 1-3, treated column); pinned by
 * tests/regression/new-service-pages-2026-12-15.test.tsx. Used by /services/water-treatment.
 */
export const EAS12_TREATED: ReadonlyArray<readonly [string, string, string]> = [
  ['pH', '6.5 – 8.5', 'Corrosion of pipes and fittings below the range; scale and poor chlorination above it.'],
  ['Turbidity', '5 NTU max', 'Cloudiness that shields bacteria from disinfection.'],
  ['Colour', '15 TCU max', 'Often iron, manganese or organic matter.'],
  ['Total dissolved solids', '700 mg/L max', 'Salty or brackish taste, common in some coastal and northern boreholes.'],
  ['Total hardness (as CaCO₃)', '300 mg/L max', 'Scale in pipes, boilers, kettles and solar water heaters.'],
  ['Iron', '0.3 mg/L max', 'Orange-brown staining, metallic taste, blocked filters and pumps.'],
  ['Manganese', '0.1 mg/L max', 'Black staining and deposits.'],
  ['Fluoride', '1.5 mg/L max', 'Dental and skeletal fluorosis; high in many Rift Valley boreholes.'],
  ['Nitrate (as NO₃)', '45 mg/L max', 'Contamination from latrines, septic tanks or fertiliser.'],
  ['E. coli and coliforms', 'Absent', 'Faecal contamination: the water is not safe to drink untreated.'],
  ['Residual free chlorine', '0.2 – 0.5 mg/L', 'Where water is chlorinated, enough to protect it in the pipes.'],
];
