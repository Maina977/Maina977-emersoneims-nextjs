/**
 * The one "Data sources" credit line printed in every AquaScan report
 * (2026-11-29, FREE-DATA-SOURCES-2026-11-29.md §0). Built from the shared
 * credit registry so the wording matches the other tools.
 *
 * Lists the open datasets the engine queries whose licences ask for a credit
 * (CC BY, ODbL, OGL, Copernicus) plus NASA's requested citation.
 */
import { dataSourcesLine } from '../../../lib/data-sources/attribution';

export const AQUASCAN_DATA_SOURCES_LINE = dataSourcesLine([
  'nasaPower',
  'copernicusDem',
  'osm',
  'soilGrids',
  'wpdx',
  'igrac',
  'macrostrat',
  'bgsAfrica',
  'g3p',
  'ornlModis',
]);
