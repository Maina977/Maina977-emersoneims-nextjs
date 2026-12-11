/**
 * One "Data sources" credit line per report or page (2026-11-29,
 * FREE-DATA-SOURCES-2026-11-29.md §0).
 *
 * Each entry is the minimum credit its licence asks for, written in
 * EmersonEIMS's own words where the licence allows, and word for word where it
 * prescribes the text (Copernicus DEM, OpenWeather). Facts and numbers from
 * these sources are restated in our own words in the tools; this line is what
 * the licences require on top of that.
 *
 * Exceptions the footer does NOT satisfy (they need the credit next to the
 * data): OSM map tiles (credit on the map itself) and OpenWeather (credit next
 * to the weather figures). The UI places those separately; they are also listed
 * here so the footer stays complete.
 */
import { COPDEM_ATTRIBUTION, COPDEM_LIABILITY } from './copernicusDemCredit';

export interface SourceCredit {
  /** The credit text. */
  text: string;
  /** Licence or terms, short. */
  licence: string;
  url: string;
}

export const SOURCE_CREDITS = {
  nasaPower: { text: 'Data from the NASA POWER Project, NASA Langley Research Center (no NASA endorsement implied)', licence: 'NASA open data, no restrictions', url: 'https://power.larc.nasa.gov/' },
  copernicusDem: { text: `${COPDEM_ATTRIBUTION}. ${COPDEM_LIABILITY}`, licence: 'Copernicus WorldDEM-30 Free & Open licence (worldwide, free of charge; notice required)', url: 'https://registry.opendata.aws/copernicus-dem/' },
  osm: { text: '© OpenStreetMap contributors', licence: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright' },
  metNorway: { text: 'Data from MET Norway', licence: 'CC BY 4.0 / NLOD 2.0', url: 'https://api.met.no/' },
  openWeather: { text: 'Weather data provided by OpenWeather', licence: 'OpenWeather free plan: attribution obligatory', url: 'https://openweathermap.org/' },
  ecbFx: { text: 'Euro foreign exchange reference rates of the European Central Bank, via Frankfurter', licence: 'ECB reference rates, free reuse', url: 'https://frankfurter.dev/' },
  inforEuro: { text: 'European Commission InforEuro monthly accounting rates, © European Union, CC BY 4.0 (converted to USD cross rates by EmersonEIMS)', licence: 'CC BY 4.0 (Commission reuse policy)', url: 'https://commission.europa.eu/funding-tenders/procedures-guidelines-tenders/information-contractors-and-beneficiaries/exchange-rate-inforeuro_en' },
  soilGrids: { text: 'SoilGrids 2.0, ISRIC – World Soil Information (Poggio et al. 2021)', licence: 'CC BY 4.0', url: 'https://soilgrids.org/' },
  wpdx: { text: 'Water Point Data Exchange (WPdx)', licence: 'CC BY 4.0', url: 'https://www.waterpointdata.org/' },
  igrac: { text: 'IGRAC Global Groundwater Information System (GGIS); each well record carries its provider licence', licence: 'per record, as stated by the data provider', url: 'https://ggis.un-igrac.org/' },
  macrostrat: { text: 'Macrostrat, with the original map source named for each unit', licence: 'CC BY 4.0', url: 'https://macrostrat.org/' },
  bgsAfrica: { text: 'British Geological Survey Africa groundwater maps (MacDonald et al. 2012). Contains data supplied by permission of the Natural Environment Research Council', licence: 'Open Government Licence', url: 'https://www.bgs.ac.uk/' },
  g3p: { text: 'G3P v1.12, GFZ Data Services (Güntner et al. 2024)', licence: 'CC BY 4.0', url: 'https://doi.org/10.5880/g3p.2024.001' },
  ornlModis: { text: 'ORNL DAAC MODIS/VIIRS Land Product Subsets (doi:10.3334/ORNLDAAC/1600)', licence: 'NASA open data', url: 'https://modis.ornl.gov/' },
  pvgis: { text: 'PVGIS © European Union, 2001-2026', licence: 'CC BY 4.0 (Commission reuse policy)', url: 'https://re.jrc.ec.europa.eu/pvg_tools/' },
  // Flood and riparian (Building Suite Pro stage 6, 2026-12-11); licences read from the providers' own files that day.
  glofas: { text: 'Global river flood hazard maps v2.1.2, Copernicus Emergency Management Service / JRC (Baugh et al. 2024), © European Union, 1995-2026; point values read by EmersonEIMS', licence: 'CC BY 4.0 (copyright.txt; README also lists ODbL 1.0)', url: 'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard/' },
  gsw: { text: 'Global Surface Water v1.5, EC JRC/Google (Pekel, Cottam, Gorelick and Belward, Nature 540, 418-422, 2016)', licence: 'Copernicus Programme, free of charge without restriction of use; acknowledgement required', url: 'https://global-surface-water.appspot.com/' },
  krcsFlood: { text: 'Kenya Red Cross Society, Kenya - Flood extent for Kilifi, Garissa and Tana River (HDX); simplified by EmersonEIMS', licence: 'CC BY (as listed on HDX)', url: 'https://data.humdata.org/dataset/43a7c291-1df5-43c9-afe0-ef99b5beac33' },
  unosatFlood: { text: 'UNOSAT satellite-detected flood water FL20231124KEN and FL20240426KEN (HDX); simplified by EmersonEIMS', licence: 'CC BY-SA (as listed on HDX)', url: 'https://data.humdata.org/dataset/cumulative-satellite-detected-waters-and-impact-in-kenya-between-24-to-28-april-2024' },
} as const satisfies Record<string, SourceCredit>;

export type SourceKey = keyof typeof SOURCE_CREDITS;

/** "Data sources: A; B; C." in a fixed order, each source once. */
export function dataSourcesLine(keys: readonly SourceKey[]): string {
  const order = Object.keys(SOURCE_CREDITS) as SourceKey[];
  const uniq = order.filter((k) => keys.includes(k));
  if (uniq.length === 0) return '';
  return `Data sources: ${uniq.map((k) => SOURCE_CREDITS[k].text).join('; ')}.`;
}

/** Structured form for API responses: the line plus links, so a UI can render it. */
export function dataSources(keys: readonly SourceKey[]) {
  const order = Object.keys(SOURCE_CREDITS) as SourceKey[];
  const uniq = order.filter((k) => keys.includes(k));
  return { line: dataSourcesLine(uniq), credits: uniq.map((k) => ({ key: k, ...SOURCE_CREDITS[k] })) };
}
