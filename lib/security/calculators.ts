/**
 * Security planning calculators (electric fencing, CCTV, backup power), 2026-12-05.
 *
 * Preliminary estimates for planning and quotation requests. They are NOT an installation
 * design: every result is confirmed by an EmersonEIMS site survey. All storage figures use
 * decimal units (1 TB = 1,000,000 MB), as drive makers label disks.
 *
 * Every assumption that is not a user input is a named constant below with its reason, so a
 * reviewer can check it and the UI can show it.
 */

// ─── CCTV storage and network ───────────────────────────────────────────────────────────────

/**
 * Typical average bitrates for continuous recording at 15–20 fps, medium scene activity.
 * Starting points only; the camera's own bitrate setting overrides them. H.265 is taken as
 * about half of H.264 for the same picture.
 */
export const TYPICAL_BITRATE_MBPS: Record<string, { h264: number; h265: number; label: string }> = {
  '2MP': { label: '2 MP (1080p)', h264: 4, h265: 2 },
  '4MP': { label: '4 MP (1440p)', h264: 6, h265: 3 },
  '5MP': { label: '5 MP', h264: 8, h265: 4 },
  '8MP': { label: '8 MP (4K)', h264: 12, h265: 6 },
};

export interface CctvStorageInput {
  cameras: number;
  /** Average bitrate per camera, Mbps. */
  bitrateMbps: number;
  /** Hours recorded per day (24 = continuous; less for motion or schedule recording). */
  hoursPerDay: number;
  retentionDays: number;
  /** Extra capacity on top of the raw figure, percent (file system, spare, growth). */
  allowancePct: number;
  /** PoE power per camera, watts (from the camera data sheet; IR on at night is the worst case). */
  poeWattsPerCamera?: number;
}

export interface CctvStorageResult {
  combinedMbps: number;
  dailyGB: number;
  rawTB: number;
  withAllowanceTB: number;
  /** Smallest common surveillance-drive arrangement that holds withAllowanceTB. */
  suggestedDrives: { count: number; sizeTB: number };
  /** Upstream bandwidth needed to view ALL cameras remotely at the recording bitrate, Mbps. */
  remoteViewAllMbps: number;
  /** Total PoE budget with 25 % switch headroom, watts (when poeWattsPerCamera is given). */
  poeBudgetW: number | null;
}

/** Common surveillance hard-drive sizes, TB. */
export const DRIVE_SIZES_TB = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
/** PoE switch budget headroom: a switch should not run at its full rated PoE budget. */
export const POE_HEADROOM = 1.25;

function pos(n: number, name: string): number {
  if (!Number.isFinite(n) || n < 0) throw new RangeError(`${name} must be a number ≥ 0`);
  return n;
}

export function cctvStorage(i: CctvStorageInput): CctvStorageResult {
  const cameras = Math.round(pos(i.cameras, 'cameras'));
  const mbps = pos(i.bitrateMbps, 'bitrate');
  const hours = Math.min(24, pos(i.hoursPerDay, 'hours per day'));
  const days = pos(i.retentionDays, 'retention days');
  const allowance = pos(i.allowancePct, 'allowance');
  const combinedMbps = cameras * mbps;
  // Mbps → MB/s (÷8) → per day (× 3600 × hours) → GB (÷1000)
  const dailyGB = (combinedMbps / 8) * 3600 * hours / 1000;
  const rawTB = (dailyGB * days) / 1000;
  const withAllowanceTB = rawTB * (1 + allowance / 100);
  const suggestedDrives = suggestDrives(withAllowanceTB);
  const poeBudgetW = i.poeWattsPerCamera != null ? cameras * pos(i.poeWattsPerCamera, 'PoE watts') * POE_HEADROOM : null;
  return { combinedMbps, dailyGB, rawTB, withAllowanceTB, suggestedDrives, remoteViewAllMbps: combinedMbps, poeBudgetW };
}

/** Fewest drives (up to 8 bays) of one common size that reach the target. */
export function suggestDrives(targetTB: number): { count: number; sizeTB: number } {
  if (targetTB <= 0) return { count: 0, sizeTB: 0 };
  for (let count = 1; count <= 8; count++) {
    const size = DRIVE_SIZES_TB.find((s) => s * count >= targetTB);
    if (size) return { count, sizeTB: size };
  }
  const biggest = DRIVE_SIZES_TB[DRIVE_SIZES_TB.length - 1];
  return { count: Math.ceil(targetTB / biggest), sizeTB: biggest };
}

// ─── Electric fence materials ─────────────────────────────────────────────────────────────

export type FenceType = 'wall-top' | 'free-standing';

export interface FenceInput {
  /** Total perimeter to be electrified, metres. */
  perimeterM: number;
  /** Number of live and earth wires (strands). */
  strands: number;
  type: FenceType;
  /** Corners and changes of direction (each needs a strain/corner post or bracket). */
  corners: number;
  /** Gates or openings the fence must go around or bridge. */
  gates: number;
  /** Independent alarm zones (one energiser output per zone on multi-zone units). */
  zones: number;
  /** Intermediate bracket/post spacing, metres. */
  spacingM?: number;
  /** Straight-run distance between strainers, metres. */
  strainSpacingM?: number;
  /** Wire waste and tie-off allowance, percent. */
  wastePct?: number;
}

/** Wall-top brackets are typically fixed every 2.5–3 m; free-standing intermediate posts 3–5 m apart. */
export const DEFAULT_SPACING_M: Record<FenceType, number> = { 'wall-top': 3, 'free-standing': 4 };
/** Long straight runs are strained in sections so the wire can be re-tensioned and faults isolated. */
export const DEFAULT_STRAIN_SPACING_M = 50;
/** Warning signs: IEC 60335-2-76 Annex BB asks for signs at intervals of not more than 10 m. */
export const WARNING_SIGN_INTERVAL_M = 10;
/** Earth spikes: at least three per energiser earth, spaced apart; one more set per extra zone here. */
export const MIN_EARTH_SPIKES = 3;

export interface FenceResult {
  wireM: number;
  intermediateSupports: number;
  strainSupports: number;
  /** One insulator per strand at every support. */
  insulators: number;
  /** One tensioner per strand per strained section. */
  tensioners: number;
  warningSigns: number;
  earthSpikes: number;
  /** HT cable for gate under-runs and energiser leads (2 per gate + 10 m per zone), metres. */
  htCableM: number;
  gateContacts: number;
  assumptions: string[];
}

export function fenceMaterials(i: FenceInput): FenceResult {
  const L = pos(i.perimeterM, 'perimeter');
  const strands = Math.max(1, Math.round(pos(i.strands, 'strands')));
  const corners = Math.round(pos(i.corners, 'corners'));
  const gates = Math.round(pos(i.gates, 'gates'));
  const zones = Math.max(1, Math.round(pos(i.zones, 'zones')));
  const spacing = i.spacingM && i.spacingM > 0 ? i.spacingM : DEFAULT_SPACING_M[i.type];
  const strainSpacing = i.strainSpacingM && i.strainSpacingM > 0 ? i.strainSpacingM : DEFAULT_STRAIN_SPACING_M;
  const waste = i.wastePct != null ? pos(i.wastePct, 'waste') : 10;

  const sections = Math.max(1, Math.ceil(L / strainSpacing));
  // Strainers: both ends of every section, shared between adjacent sections, plus corners and
  // both sides of every gate.
  const strainSupports = L > 0 ? sections + 1 + corners + gates * 2 : 0;
  const totalSupports = L > 0 ? Math.ceil(L / spacing) + 1 : 0;
  const intermediateSupports = Math.max(0, totalSupports - strainSupports);
  const wireM = Math.ceil(L * strands * (1 + waste / 100));
  return {
    wireM,
    intermediateSupports,
    strainSupports,
    insulators: (intermediateSupports + strainSupports) * strands,
    tensioners: (sections + corners) * strands,
    warningSigns: L > 0 ? Math.max(1, Math.ceil(L / WARNING_SIGN_INTERVAL_M)) : 0,
    earthSpikes: MIN_EARTH_SPIKES * zones,
    htCableM: gates * 2 * strands + zones * 10,
    gateContacts: gates,
    assumptions: [
      `Supports every ${spacing} m; strained sections of up to ${strainSpacing} m.`,
      `${waste} % wire allowance for ties, joins and tensioning.`,
      `Warning signs at least every ${WARNING_SIGN_INTERVAL_M} m (IEC 60335-2-76 Annex BB).`,
      `At least ${MIN_EARTH_SPIKES} earth spikes per zone; the site survey measures the earth and may add more.`,
      'The energiser rating is chosen from the manufacturer’s data for the fence length, strand count and vegetation, not from this estimate.',
    ],
  };
}

// ─── Backup power for security equipment ─────────────────────────────────────────────────

export type BatteryChemistry = 'lead-acid' | 'lithium';

/** Usable depth of discharge for a long life: ~50 % for lead-acid, ~80 % for lithium (LiFePO4). */
export const USABLE_DOD: Record<BatteryChemistry, number> = { 'lead-acid': 0.5, lithium: 0.8 };
/** Inverter / DC converter efficiency. */
export const CONVERSION_EFFICIENCY = 0.85;
/** Inverter sized 25 % above the continuous load. */
export const INVERTER_HEADROOM = 1.25;
/** Solar array derating for heat, dust, wiring and charge-controller losses. */
export const SOLAR_DERATE = 0.75;

export interface BackupInput {
  /** Continuous load of the security equipment, watts (cameras, NVR, switch, energiser, router). */
  loadW: number;
  /** Hours the system must run on battery. */
  autonomyH: number;
  batteryV: 12 | 24 | 48;
  chemistry: BatteryChemistry;
  /** Hours per day the load runs on solar alone (0 = no solar sizing). */
  solarHoursPerDay?: number;
  /** Site peak sun hours per day (site-specific; enter the survey figure). */
  peakSunHours?: number;
}

export interface BackupResult {
  energyWh: number;
  batteryAh: number;
  inverterW: number;
  solarArrayW: number | null;
  assumptions: string[];
}

export function backupPower(i: BackupInput): BackupResult {
  const load = pos(i.loadW, 'load');
  const hours = pos(i.autonomyH, 'autonomy');
  const dod = USABLE_DOD[i.chemistry];
  const energyWh = (load * hours) / CONVERSION_EFFICIENCY;
  const batteryAh = Math.ceil(energyWh / (i.batteryV * dod));
  const inverterW = Math.ceil(load * INVERTER_HEADROOM);
  let solarArrayW: number | null = null;
  if (i.solarHoursPerDay && i.solarHoursPerDay > 0) {
    const psh = i.peakSunHours && i.peakSunHours > 0 ? i.peakSunHours : null;
    if (psh) {
      const dailyWh = (load * Math.min(24, i.solarHoursPerDay)) / CONVERSION_EFFICIENCY;
      solarArrayW = Math.ceil(dailyWh / (psh * SOLAR_DERATE));
    }
  }
  return {
    energyWh: Math.round(energyWh),
    batteryAh,
    inverterW,
    solarArrayW,
    assumptions: [
      `Usable depth of discharge ${Math.round(dod * 100)} % (${i.chemistry}).`,
      `${Math.round(CONVERSION_EFFICIENCY * 100)} % conversion efficiency; inverter ${Math.round((INVERTER_HEADROOM - 1) * 100)} % above the load.`,
      ...(solarArrayW != null ? [`Solar array derated to ${Math.round(SOLAR_DERATE * 100)} % for heat, dust and wiring losses; no allowance for cloudy-day storage beyond the battery hours above.`] : []),
    ],
  };
}
