/**
 * Sheet register (Building Suite Pro directive v2, stage 2.3, 2026-12-11).
 *
 * Reads the words on a sheet (PDF text layer, DXF text, or recognised text from a scan) and PROPOSES what the sheet
 * is: discipline, drawing type, drawing number, revision, date, scale(s) and the issue status printed on it. Every
 * field carries the words that led to it, and the user confirms or corrects it; nothing proposed here is used for a
 * quantity until confirmed. Across a set, it lists what is missing for a bill (for example: no structural drawings,
 * so concrete and reinforcement cannot be measured).
 *
 * The status is reported as printed on the drawing ("FOR CONSTRUCTION"); this tool never issues or certifies a sheet.
 */

export const SHEET_REGISTER_VERSION = 'qs-sheet-register 1.0.0 (2026-12-11)';

export type Discipline = 'Architectural' | 'Structural' | 'Civil' | 'Mechanical' | 'Electrical' | 'Plumbing and drainage' | 'Landscape' | 'Survey';
export type SheetType = 'Site plan' | 'Floor plan' | 'Foundation plan' | 'Roof plan' | 'Section' | 'Elevation' | 'Detail' | 'Schedule' | 'Reinforcement' | 'Layout' | 'Title / cover';

export interface Proposed<T> { value: T; evidence: string }
export interface SheetProposal {
  discipline: Proposed<Discipline> | null;
  type: Proposed<SheetType> | null;
  drawingNumber: Proposed<string> | null;
  revision: Proposed<string> | null;
  date: Proposed<string> | null;
  /** Every 1:n scale printed on the sheet, in order of first appearance (n only). */
  scales: number[];
  status: Proposed<string> | null;
  title: Proposed<string> | null;
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Discipline by drawing-number prefix (ISO 19650 / UK NA and common East African practice) or by words. */
const DISCIPLINE_WORDS: Array<[RegExp, Discipline]> = [
  [/\b(structural|reinforcement|rebar|bar bending|bar schedule|footing|foundation details?|column schedule|beam schedule|slab reinforcement|R\.?C\.?C?\b detail)/i, 'Structural'],
  [/\b(electrical|lighting layout|power layout|single[- ]line|distribution board|socket outlets?|luminaire)/i, 'Electrical'],
  [/\b(plumbing|drainage|sewer|manhole|inspection chamber|water supply|septic|soak ?pit|soakaway)/i, 'Plumbing and drainage'],
  [/\b(mechanical|hvac|air[- ]conditioning|ventilation|ductwork|fire fighting|sprinkler)/i, 'Mechanical'],
  [/\b(road|pavement|culvert|earthworks|cut and fill|storm ?water drain)/i, 'Civil'],
  [/\b(landscap|planting|hardscape|paving layout)/i, 'Landscape'],
  [/\b(survey|topographic|beacon|deed plan|cadastral|contours?)\b/i, 'Survey'],
  [/\b(architectural|floor plan|ground floor|first floor|elevation|section [a-z]-[a-z]|door schedule|window schedule|roof plan|site plan)/i, 'Architectural'],
];
const NUMBER_PREFIX: Array<[RegExp, Discipline]> = [
  [/^(A|AR|ARC|ARCH)[- _/.]?\d/i, 'Architectural'], [/^(S|ST|STR|SE)[- _/.]?\d/i, 'Structural'], [/^(C|CE|CV)[- _/.]?\d/i, 'Civil'],
  [/^(M|ME|MECH)[- _/.]?\d/i, 'Mechanical'], [/^(E|EE|EL|ELEC)[- _/.]?\d/i, 'Electrical'], [/^(P|PL|PD|DR)[- _/.]?\d/i, 'Plumbing and drainage'],
  [/^(L|LA)[- _/.]?\d/i, 'Landscape'],
];
const TYPE_WORDS: Array<[RegExp, SheetType]> = [
  [/\b(bar bending schedule|bar schedule|reinforcement (details?|layout)|slab reinforcement|rebar)\b/i, 'Reinforcement'],
  [/\bfoundation (plan|layout)\b/i, 'Foundation plan'],
  [/\broof (plan|layout)\b/i, 'Roof plan'],
  [/\b(site plan|location plan|block plan|site layout)\b/i, 'Site plan'],
  [/\b(door schedule|window schedule|finishes schedule|schedule of)\b/i, 'Schedule'],
  [/\bsection(s)? [a-z0-9]+[- ]?[a-z0-9]*\b|\bcross[- ]section\b|\bsections\b/i, 'Section'],
  [/\b(north|south|east|west|front|rear|side) elevation\b|\belevations\b/i, 'Elevation'],
  [/\bdetails?\b/i, 'Detail'],
  [/\b(ground|first|second|third|upper|lower|basement|typical|mezzanine) floor plan\b|\bfloor plan\b|\bplan\b/i, 'Floor plan'],
  [/\b(lighting|power|plumbing|drainage) layout\b/i, 'Layout'],
  [/\b(cover sheet|drawing list|drawing register)\b/i, 'Title / cover'],
];
const STATUS = /\b(preliminary|for (?:client )?approval|for planning|for tender|for construction|as[- ]built|not for construction|for information|draft)\b/i;

export function proposeSheet(texts: string[]): SheetProposal {
  const items = texts.map(norm).filter(Boolean);
  const all = items.join(' | ');
  const out: SheetProposal = { discipline: null, type: null, drawingNumber: null, revision: null, date: null, scales: [], status: null, title: null };

  // Scales: 1:100, 1 : 50, SCALE 1/100 (never a ratio inside a date or a time).
  for (const m of all.matchAll(/(?<![\d/.:])1\s*[:/]\s*(\d{1,5})(?![\d/.:])/g)) {
    const n = Number(m[1]);
    if ([1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 1250, 2000, 2500, 5000, 10000].includes(n) && !out.scales.includes(n)) out.scales.push(n);
  }

  // Drawing number: after a label, or a code shaped like A-101, S/02, ARC-GF-01, STR-003.
  const label = /\b(?:dwg|drg|drawing)\.?\s*(?:no|number|nr)\.?\s*[:.]?\s*([A-Z0-9][A-Z0-9_./-]{1,24})/i.exec(all);
  const shaped = items.map((t) => /^([A-Z]{1,4}[-_/.]?(?:[A-Z]{1,3}[-_/.])?\d{1,4}[A-Z]?)$/.exec(t)).find(Boolean);
  if (label) out.drawingNumber = { value: label[1].toUpperCase(), evidence: label[0] };
  else if (shaped) out.drawingNumber = { value: shaped[1].toUpperCase(), evidence: shaped[0] };

  const rev = /\b(?:rev(?:ision)?)\.?\s*[:.]?\s*([A-Z]?\d{0,2}[A-Z]?)\b/i.exec(all);
  if (rev && rev[1]) out.revision = { value: rev[1].toUpperCase(), evidence: rev[0] };

  const date = /\b(\d{1,2}[./-]\d{1,2}[./-](?:19|20)\d{2}|(?:19|20)\d{2}-\d{2}-\d{2}|\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (?:19|20)\d{2})\b/i.exec(all);
  if (date) out.date = { value: date[1], evidence: date[0] };

  const st = STATUS.exec(all);
  if (st) out.status = { value: st[1].toUpperCase(), evidence: st[0] };

  // Discipline: the drawing number prefix wins, then words.
  const byNumber = out.drawingNumber ? NUMBER_PREFIX.find(([re]) => re.test(out.drawingNumber!.value)) : undefined;
  if (byNumber) out.discipline = { value: byNumber[1], evidence: `drawing number ${out.drawingNumber!.value}` };
  else for (const [re, d] of DISCIPLINE_WORDS) { const m = re.exec(all); if (m) { out.discipline = { value: d, evidence: m[0] }; break; } }

  for (const [re, t] of TYPE_WORDS) { const m = re.exec(all); if (m) { out.type = { value: t, evidence: m[0] }; break; } }
  if (out.type?.value === 'Reinforcement' && !out.discipline) out.discipline = { value: 'Structural', evidence: out.type.evidence };

  // Title: the longest upper-case line that names the drawing (plan, section, elevation, detail, schedule).
  const titles = items.filter((t) => t.length <= 80 && /(plan|section|elevation|detail|schedule|layout)/i.test(t) && t === t.toUpperCase());
  if (titles.length) { const t = titles.sort((a, b) => b.length - a.length)[0]; out.title = { value: t, evidence: t }; }
  return out;
}

export interface ConfirmedSheet { sheetId: string; label: string; discipline: Discipline | ''; type: SheetType | ''; scale: number | null }

/** What a bill needs that the confirmed set does not contain. Each line says why it matters. */
export function missingForBill(sheets: ConfirmedSheet[]): string[] {
  const has = (d: Discipline) => sheets.some((s) => s.discipline === d);
  const hasType = (t: SheetType) => sheets.some((s) => s.type === t);
  const out: string[] = [];
  if (!sheets.length) return out;
  if (!has('Structural')) out.push('No structural drawings: foundations, concrete members and reinforcement cannot be measured or scheduled from this set; the structural engineer\'s drawings and bar schedules are needed.');
  else if (!hasType('Reinforcement')) out.push('Structural drawings but no reinforcement details or bar schedule: reinforcement cannot be quantified; ask the structural engineer for the bar bending schedule.');
  if (has('Structural') && !hasType('Foundation plan')) out.push('No foundation plan: excavation, foundation concrete and substructure walling depend on it.');
  if (!hasType('Section')) out.push('No sections: storey heights, wall heights and roof pitch cannot be confirmed from plans alone.');
  if (!hasType('Elevation')) out.push('No elevations: external finishes, openings in elevation and roof edges cannot be confirmed.');
  if (!hasType('Roof plan') && !hasType('Section')) out.push('No roof plan: roof covering and rainwater goods cannot be measured.');
  if (!has('Electrical')) out.push('No electrical layout: electrical points and runs cannot be counted.');
  if (!has('Plumbing and drainage')) out.push('No plumbing or drainage layout: sanitary fittings, pipework and manholes cannot be counted.');
  if (sheets.some((s) => s.scale === null)) out.push('Some sheets have no confirmed scale: calibrate each on two known dimensions before measuring.');
  return out;
}
