/**
 * Strict by-example validation for saved sections (contract, procurement).
 * A template gives every field. Arrays hold one element template, and every
 * value is text. `choices` lists the allowed values for named fields. Extra
 * fields, missing fields, non-text values and unknown choices are refused.
 */
export class ShapeError extends Error {}
export function checkShape(v: unknown, t: unknown, path: string, choices: Record<string, readonly string[]> = {}, maxItems = 2000): unknown {
  const fail = (what: string): never => { throw new ShapeError(`${path} ${what}`); };
  if (Array.isArray(t)) {
    if (!Array.isArray(v)) return fail('is not a list');
    if (v.length > maxItems) return fail('is too long');
    return v.map((x, i) => checkShape(x, t[0], `${path}[${i}]`, choices, maxItems));
  }
  if (typeof t === 'string') {
    if (typeof v !== 'string') return fail('is not text');
    if (v.length > 2000) return fail('is too long');
    return v;
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail('is not an object');
  const o = v as Record<string, unknown>, tt = t as Record<string, unknown>;
  const extra = Object.keys(o).filter((k) => !Object.prototype.hasOwnProperty.call(tt, k));
  if (extra.length) return fail(`has fields this format does not have (${extra.join(', ')})`);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(tt)) {
    if (!Object.prototype.hasOwnProperty.call(o, k)) return fail(`is missing ${k}`);
    out[k] = checkShape(o[k], tt[k], `${path}.${k}`, choices, maxItems);
    if (Object.prototype.hasOwnProperty.call(choices, k) && typeof tt[k] === 'string' && !choices[k].includes(out[k] as string)) return fail(`.${k} is not an allowed value`);
  }
  return out;
}
