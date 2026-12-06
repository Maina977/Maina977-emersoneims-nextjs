/**
 * Monthly mean peak sun hours from NASA POWER daily ALLSKY_SFC_SW_DWN
 * (kWh/m²/day), as returned by /api/nasa/solar/[lat]/[lon] (the last 12
 * months, daily, community RE). Audit 2026-12-06 M13: Analytics labelled a
 * sun-angle proxy "Real NASA POWER seasonal data"; it now uses these measured
 * (satellite-derived) daily values, averaged per calendar month.
 *
 * Keys are YYYYMMDD. NASA's fill value (-999) and anything non-finite or
 * negative is dropped. A month with fewer than MIN_DAYS valid days gives null
 * (no stand-in value).
 *
 * Hand check: Jan days 6.0, 6.2, ... see tests/regression/solar-nasa-monthly-2026-12-06.test.ts.
 */
export const MIN_DAYS = 10;

export function monthlyPshFromDaily(daily: Record<string, number> | null | undefined): (number | null)[] {
  const sums = Array(12).fill(0) as number[];
  const counts = Array(12).fill(0) as number[];
  for (const [k, v] of Object.entries(daily ?? {})) {
    if (!/^\d{8}$/.test(k)) continue;
    const m = Number(k.slice(4, 6)) - 1;
    if (m < 0 || m > 11) continue;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v <= -900) continue;
    sums[m] += v;
    counts[m] += 1;
  }
  return sums.map((s, i) => (counts[i] >= MIN_DAYS ? s / counts[i] : null));
}

export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** kWh in each month = kW × monthly mean PSH × days × PR. Null month → null. */
export function monthlyKwh(systemKw: number, psh: (number | null)[], pr: number): (number | null)[] {
  if (!(systemKw > 0) || !(pr > 0 && pr <= 1)) return psh.map(() => null);
  return psh.map((p, i) => (p == null ? null : systemKw * p * DAYS_IN_MONTH[i] * pr));
}
