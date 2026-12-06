/** Fixed-decimal formatting with a plain hyphen-free range, used by the data files. */
export function fx(n: number, d = 1): string {
  return n.toFixed(d);
}

export function range(lo: number, hi: number, d: number, unit: string): string {
  return `${fx(lo, d)} to ${fx(hi, d)} ${unit}`;
}
