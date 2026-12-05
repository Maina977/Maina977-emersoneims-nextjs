/**
 * No drilling depth without a drilling target (review of 8f5b2f75, B1, 2026-12-05).
 *
 * When drillingDepthTargetM(result) is null (no reviewed target), the modelled drilling depth
 * must not reach the screen or any export. Fixed at the source, in the analysis pipeline:
 *  - the driller brief and the ERT / survey / well-design drill instructions are REPLACED by
 *    DRILL_TARGET_PENDING (the whole field, not a phrase);
 *  - every other text field of the result that puts a metre figure next to drill, target,
 *    planned, depth or bore has that figure withheld.
 * Kept as they are: the customer's entered field data and the labelled statistics of other
 * boreholes (regional guidance, nearby records, open data), and instrument catalogue texts
 * (what an instrument can reach is not a depth at this site).
 * The JSON export applies redactDepthFigures again as a second layer.
 */
import { drillingDepthTargetM } from './evidenceGate';

export const DRILL_TARGET_PENDING = 'Drilling target: not yet supplied (needs a hydrogeologist\'s survey)';
export const DEPTH_WITHHELD = '[withheld: no drilling target]';

const NUM = String.raw`\b\d{1,4}(?:[.,]\d+)?(?:\s?[-–]\s?\d{1,4}(?:[.,]\d+)?)?\s?(?:m|metres|meters)\b(?!\s?(?:³|3|\/|²|2\b|bgl\b))`;
// Casing and screen depths are design depths of the same borehole, so they count too.
const KW = String.raw`(?:drill\w*|target\w*|planned|depth\w*|bore\w*|casing|screen\w*)`;
/** A metre figure within a clause of a drill / target / planned / depth / bore word (either side). */
export const DEPTH_FIGURE = new RegExp(`${KW}[^.;\\n"|]{0,30}?${NUM}|${NUM}[^.;\\n"|]{0,12}?${KW}`, 'gi');
const NUM_RE = new RegExp(NUM, 'gi');

/** The text with every metre figure next to those words withheld. */
export function redactDepthFigures(s: string): string {
  return s.replace(DEPTH_FIGURE, (m) => m.replace(NUM_RE, DEPTH_WITHHELD));
}

/** Result blocks kept as they are: entered evidence and labelled statistics of other boreholes. */
export const DEPTH_KEEP = new Set(['fieldData', 'fieldEvidence', 'siteEvidence', 'regionalGuidance', 'nearbyWells', 'boreholeRecords', 'openData', 'measuredNearby', 'evidenceRegister', 'threeDepths', 'pumpTestTimeSeries', 'pumpTestAnalysis', 'osmWaterPoints']);
/** Instrument catalogue texts (capability of a method, not a site depth). */
export const INSTRUMENT_KEYS = new Set(['limitations', 'advantage', 'features', 'depthCapability', 'capability', 'bestFor', 'specifications']);
/** Whole fields that are drilling instructions: replaced, not edited. */
const INSTRUCTION_KEYS = new Set(['drillerBrief']);
const INSTRUCTION_TEXT = /^\s*(drill (to|a|\d)|install (solid )?casing|target depth|planned depth|mobili[sz]e)/i;

export function withholdDrillingDepths(result: any): void {
  if (!result || drillingDepthTargetM(result) != null) return;
  const walk = (v: any, depth: number, key: string): any => {
    if (depth > 40 || v == null) return v;
    if (typeof v === 'string') {
      if (INSTRUCTION_KEYS.has(key) || (key === 'rationale' && /\bdrill\b/i.test(v) && new RegExp(NUM, 'i').test(v))) return DRILL_TARGET_PENDING;
      if (INSTRUCTION_TEXT.test(v) && new RegExp(NUM, 'i').test(v)) return DRILL_TARGET_PENDING;
      return redactDepthFigures(v);
    }
    if (typeof v !== 'object') return v;
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = walk(v[i], depth + 1, key); return v; }
    for (const k of Object.keys(v)) {
      if (DEPTH_KEEP.has(k) || INSTRUMENT_KEYS.has(k)) continue;
      v[k] = walk(v[k], depth + 1, k);
    }
    return v;
  };
  for (const k of Object.keys(result)) {
    if (DEPTH_KEEP.has(k) || INSTRUMENT_KEYS.has(k)) continue;
    result[k] = walk(result[k], 1, k);
  }
}
