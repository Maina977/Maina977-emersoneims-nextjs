/**
 * Number hygiene shared by the Solar & UPS hub tools (2026-12-06 audit fixes).
 *
 * Every hub calculation takes user input, so nothing may reach the screen as
 * NaN, Infinity or a negative quantity that has no meaning. These helpers are
 * the one place that rule lives.
 */

/** x when it is a finite number, else the fallback. */
export function finite(x: unknown, fallback = 0): number {
  return typeof x === 'number' && Number.isFinite(x) ? x : fallback;
}

/** A finite number ≥ 0, else the fallback (default 0). */
export function nonNeg(x: unknown, fallback = 0): number {
  const v = finite(x, NaN);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

/** A finite number > 0, else null (the caller shows "enter a value"). */
export function positiveOrNull(x: unknown): number | null {
  const v = finite(x, NaN);
  return Number.isFinite(v) && v > 0 ? v : null;
}

export function clamp(x: number, lo: number, hi: number): number {
  if (!Number.isFinite(x)) return lo;
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Parse what a user typed into a number field. Empty, non-numeric or
 * non-finite input gives null, so a blank field is never read as 0.
 * Accepts "1,250" (thousands commas) and "1 250".
 */
export function parseNumber(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (raw == null) return null;
  const s = String(raw).trim().replace(/[\s,]/g, '');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Round to `dp` decimals, finite in, finite out. */
export function round(x: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(x * f) / f;
}

/** Display text: "—" for null / NaN / ±Infinity, else the value to `dp` decimals with an optional unit. */
export function show(x: number | null | undefined, dp = 1, unit = ''): string {
  if (x == null || !Number.isFinite(x)) return '—';
  const t = x.toLocaleString('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: dp });
  return unit ? `${t} ${unit}` : t;
}

/** KES display text, whole shillings, or "—". */
export function kes(x: number | null | undefined): string {
  if (x == null || !Number.isFinite(x)) return '—';
  return `KES ${Math.round(x).toLocaleString('en-KE')}`;
}
