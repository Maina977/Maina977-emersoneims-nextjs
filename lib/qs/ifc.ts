/**
 * IFC (open BIM) quantity reader (Building Suite Pro directive v2, stage 2, 2026-12-11).
 *
 * Reads an IFC2x3 or IFC4 STEP file (.ifc) in the browser and returns its building elements with the base quantities
 * the authoring program exported (IfcElementQuantity: lengths, areas, volumes, counts, weights), their storey and
 * material, converted to metres with the file's own units. Nothing is computed from geometry and nothing is
 * estimated: an element with no exported quantities is listed as such, with the export setting that adds them.
 * Model geometry is not drawn; IFC-XML and IFC-ZIP are refused with a message.
 */

export const IFC_READER_VERSION = 'qs-ifc 1.0.0 (2026-12-11)';

export class IfcError extends Error {}

type V = null | '*' | number | string | { ref: number } | { enum: string } | { typed: string; v: V } | V[];
interface Inst { id: number; type: string; args: V[] }

export type QtyKind = 'length' | 'area' | 'volume' | 'count' | 'weight';
export interface IfcQuantity { set: string; name: string; kind: QtyKind; value: number; unit: 'm' | 'm²' | 'm³' | 'No' | 'kg' }
export interface IfcElement { id: number; ifcClass: string; name: string; tag: string; storey: string; material: string; quantities: IfcQuantity[] }
/** `sum`: added over the elements (lengths of runs, areas, volumes, weights, counts) and billable.
 *  `each`: a size of each element (width, depth, height, thickness, cross-section, perimeter; a slab's length and
 *  width), never added: `value` is the common size, or `min`/`max` when the elements differ. Not billable. */
export interface IfcTotal { set: string; name: string; unit: IfcQuantity['unit']; value: number; elements: number; mode: 'sum' | 'each'; min: number; max: number }
export interface IfcGroupRow { ifcClass: string; storey: string; material: string; count: number; totals: IfcTotal[] }

const EACH_NAMES = /^(Width|Depth|Height|Thickness|CrossSectionArea|Perimeter|Radius|Diameter|NominalWidth|NominalHeight|NominalDepth|NominalLength)$/;
const SHEET_CLASSES = /^Ifc(Slab|Plate|Covering|Roof)(StandardCase)?$/;
/** True for a quantity that is a size of one element, which must never be added across elements (found on real
 *  buildingSMART sample models 2026-12-11, where three 0.2 m walls summed to "Width 0.6 m"). */
export function isEachSize(ifcClass: string, name: string): boolean {
  return EACH_NAMES.test(name) || (SHEET_CLASSES.test(ifcClass) && name === 'Length');
}
export interface IfcModel {
  schema: string;
  project: string;
  units: { length: string; metresPerLength: number; area: string; volume: string };
  elements: IfcElement[];
  withoutQuantities: number;
  warnings: string[];
}

export const IFC_QUANTITY_HELP =
  'Some elements carry no base quantities. In the authoring program, export IFC again with base quantities switched on (Revit: IFC export setup, "Export base quantities"; ArchiCAD: IFC translator, "Element quantities"), then open the new file.';

/** Building element classes read (IFC2x3 and IFC4 names). Spaces, openings and annotations are not bill items. */
const ELEMENT = /^IFC(WALL|WALLSTANDARDCASE|WALLELEMENTEDCASE|SLAB|SLABSTANDARDCASE|SLABELEMENTEDCASE|BEAM|BEAMSTANDARDCASE|COLUMN|COLUMNSTANDARDCASE|MEMBER|MEMBERSTANDARDCASE|PLATE|PLATESTANDARDCASE|FOOTING|PILE|ROOF|COVERING|CURTAINWALL|DOOR|DOORSTANDARDCASE|WINDOW|WINDOWSTANDARDCASE|STAIR|STAIRFLIGHT|RAMP|RAMPFLIGHT|RAILING|CHIMNEY|BUILDINGELEMENTPROXY|REINFORCINGBAR|REINFORCINGMESH|TENDON|FLOWSEGMENT|FLOWFITTING|FLOWTERMINAL|PIPESEGMENT|PIPEFITTING|DUCTSEGMENT|DUCTFITTING|CABLESEGMENT|CABLECARRIERSEGMENT|SANITARYTERMINAL|LIGHTFIXTURE|OUTLET|SWITCHINGDEVICE|ELECTRICDISTRIBUTIONBOARD|FURNISHINGELEMENT|SHADINGDEVICE)$/;

/** Upper-case STEP names to IFC class names; the *StandardCase / *ElementedCase variants are reported as their base class. */
const CLASS_NAME: Record<string, string> = Object.fromEntries(
  'Wall WallStandardCase WallElementedCase Slab SlabStandardCase SlabElementedCase Beam BeamStandardCase Column ColumnStandardCase Member MemberStandardCase Plate PlateStandardCase Footing Pile Roof Covering CurtainWall Door DoorStandardCase Window WindowStandardCase Stair StairFlight Ramp RampFlight Railing Chimney BuildingElementProxy ReinforcingBar ReinforcingMesh Tendon FlowSegment FlowFitting FlowTerminal PipeSegment PipeFitting DuctSegment DuctFitting CableSegment CableCarrierSegment SanitaryTerminal LightFixture Outlet SwitchingDevice ElectricDistributionBoard FurnishingElement ShadingDevice'.split(' ').map((n) => [`IFC${n.toUpperCase()}`, `Ifc${n.replace(/(StandardCase|ElementedCase)$/, '')}`]),
);

// ------------------------------------------------------------------ STEP parsing

/** IFC string escapes: '' quote, \S\ (ISO 8859 upper half), \X\hh, \X2\hhhh…\X0\ (UTF-16), \X4\…\X0\. */
export function decodeStepString(s: string): string {
  return s
    .replace(/\\X2\\([0-9A-F]+)\\X0\\/gi, (_, h: string) => String.fromCharCode(...(h.match(/.{4}/g) ?? []).map((x) => parseInt(x, 16))))
    .replace(/\\X4\\([0-9A-F]+)\\X0\\/gi, (_, h: string) => String.fromCodePoint(...(h.match(/.{8}/g) ?? []).map((x) => parseInt(x, 16))))
    .replace(/\\X\\([0-9A-F]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\S\\(.)/g, (_, c: string) => String.fromCharCode(c.charCodeAt(0) + 128))
    .replace(/''/g, "'");
}

function parseArgs(src: string, at: { i: number }): V[] {
  // at.i points just after '('.
  const out: V[] = [];
  const ws = () => { while (at.i < src.length && /\s/.test(src[at.i])) at.i++; };
  for (;;) {
    ws();
    const c = src[at.i];
    if (c === ')') { at.i++; return out; }
    if (c === ',') { at.i++; continue; }
    if (c === undefined) throw new IfcError('unexpected end of an entity');
    out.push(parseValue(src, at));
  }
}

function parseValue(src: string, at: { i: number }): V {
  const c = src[at.i];
  if (c === '$') { at.i++; return null; }
  if (c === '*') { at.i++; return '*'; }
  if (c === '#') { const m = /^#(\d+)/.exec(src.slice(at.i, at.i + 20)); if (!m) throw new IfcError('bad reference'); at.i += m[0].length; return { ref: Number(m[1]) }; }
  if (c === "'") {
    let j = at.i + 1, s = '';
    for (;;) {
      const k = src.indexOf("'", j);
      if (k < 0) throw new IfcError('unterminated string');
      if (src[k + 1] === "'") { s += src.slice(j, k + 2); j = k + 2; continue; }
      s += src.slice(j, k); at.i = k + 1; break;
    }
    return decodeStepString(s);
  }
  if (c === '.') { const k = src.indexOf('.', at.i + 1); const e = src.slice(at.i + 1, k); at.i = k + 1; return { enum: e }; }
  if (c === '(') { at.i++; return parseArgs(src, at); }
  if (c === '"') { const k = src.indexOf('"', at.i + 1); const v = src.slice(at.i + 1, k); at.i = k + 1; return v; } // binary: kept as text
  const m = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(src.slice(at.i, at.i + 40));
  if (m) { at.i += m[0].length; return Number(m[0]); }
  const t = /^[A-Z][A-Z0-9_]*/i.exec(src.slice(at.i, at.i + 80));
  if (t) {
    at.i += t[0].length;
    while (/\s/.test(src[at.i])) at.i++;
    if (src[at.i] !== '(') throw new IfcError(`bad typed value ${t[0]}`);
    at.i++;
    const inner = parseArgs(src, at);
    return { typed: t[0].toUpperCase(), v: inner[0] ?? null };
  }
  throw new IfcError(`unexpected character "${c}"`);
}

/** Split DATA into instance statements, honouring quoted strings (a ';' inside a string does not end a statement). */
function statements(data: string): string[] {
  const out: string[] = [];
  let start = 0, inStr = false;
  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    if (ch === "'") { if (inStr && data[i + 1] === "'") { i++; continue; } inStr = !inStr; }
    else if (ch === ';' && !inStr) { out.push(data.slice(start, i)); start = i + 1; }
  }
  return out;
}

export function parseStep(text: string): { schema: string; insts: Map<number, Inst> } {
  if (/^\s*<\?xml/.test(text)) throw new IfcError('This is IFC-XML. Export the model as an IFC (STEP, .ifc) file and open that.');
  if (!/^\s*ISO-10303-21;/.test(text)) throw new IfcError('The file is not an IFC STEP file (it should start with ISO-10303-21;). An .ifczip must be unzipped first.');
  const schema = /FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/i.exec(text)?.[1] ?? '';
  const d0 = text.search(/\bDATA\s*;/);
  if (d0 < 0) throw new IfcError('The file has no DATA section.');
  const body = text.slice(text.indexOf(';', d0) + 1);
  const end = body.search(/\bENDSEC\s*;/);
  const data = (end >= 0 ? body.slice(0, end) : body).replace(/\/\*[\s\S]*?\*\//g, '');
  const insts = new Map<number, Inst>();
  for (const st of statements(data)) {
    const m = /^\s*#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(/i.exec(st);
    if (!m) continue;
    const at = { i: m[0].length };
    try { insts.set(Number(m[1]), { id: Number(m[1]), type: m[2].toUpperCase(), args: parseArgs(st + ')', at) }); }
    catch { /* a damaged instance is skipped; counted below */ }
  }
  if (!insts.size) throw new IfcError('No instances were found in the DATA section.');
  return { schema, insts };
}

// ------------------------------------------------------------------ model

const isRef = (v: V): v is { ref: number } => typeof v === 'object' && v !== null && !Array.isArray(v) && 'ref' in v;
const isEnum = (v: V): v is { enum: string } => typeof v === 'object' && v !== null && !Array.isArray(v) && 'enum' in v;
const asStr = (v: V): string => (typeof v === 'string' ? v : '');
const asNum = (v: V): number | null => (typeof v === 'number' ? v : typeof v === 'object' && v !== null && !Array.isArray(v) && 'typed' in v ? asNum(v.v) : null);
const refs = (v: V): number[] => (Array.isArray(v) ? v.filter(isRef).map((r) => r.ref) : isRef(v) ? [v.ref] : []);

const PREFIX: Record<string, number> = { EXA: 1e18, PETA: 1e15, TERA: 1e12, GIGA: 1e9, MEGA: 1e6, KILO: 1e3, HECTO: 1e2, DECA: 10, DECI: 0.1, CENTI: 0.01, MILLI: 1e-3, MICRO: 1e-6, NANO: 1e-9 };

/** Factor to SI for a unit instance (IfcSIUnit or IfcConversionBasedUnit), and its kind. */
function unitInfo(insts: Map<number, Inst>, id: number, depth = 0): { kind: string; factor: number; name: string } | null {
  const u = insts.get(id);
  if (!u || depth > 4) return null;
  if (u.type === 'IFCSIUNIT') {
    // IfcSIUnit(Dimensions, UnitType, Prefix, Name)
    const kind = isEnum(u.args[1]) ? u.args[1].enum : '';
    const prefix = isEnum(u.args[2]) ? u.args[2].enum : '';
    const name = isEnum(u.args[3]) ? u.args[3].enum : '';
    const p = prefix ? PREFIX[prefix] ?? 1 : 1;
    const power = kind === 'AREAUNIT' ? 2 : kind === 'VOLUMEUNIT' ? 3 : 1;
    const factor = name === 'GRAM' ? p / 1000 : p ** power;
    return { kind, factor, name: `${prefix ? prefix.toLowerCase() : ''}${name.toLowerCase().replace('_', ' ')}` };
  }
  if (u.type === 'IFCCONVERSIONBASEDUNIT') {
    // IfcConversionBasedUnit(Dimensions, UnitType, Name, ConversionFactor → IfcMeasureWithUnit(ValueComponent, UnitComponent))
    const kind = isEnum(u.args[1]) ? u.args[1].enum : '';
    const mw = isRef(u.args[3]) ? insts.get(u.args[3].ref) : undefined;
    if (!mw) return null;
    const val = asNum(mw.args[0]);
    const base = isRef(mw.args[1]) ? unitInfo(insts, mw.args[1].ref, depth + 1) : null;
    if (val === null || !base) return null;
    return { kind, factor: val * base.factor, name: asStr(u.args[2]).toLowerCase() };
  }
  return null;
}

const QTY: Record<string, { kind: QtyKind; unitKind: string; unit: IfcQuantity['unit'] }> = {
  IFCQUANTITYLENGTH: { kind: 'length', unitKind: 'LENGTHUNIT', unit: 'm' },
  IFCQUANTITYAREA: { kind: 'area', unitKind: 'AREAUNIT', unit: 'm²' },
  IFCQUANTITYVOLUME: { kind: 'volume', unitKind: 'VOLUMEUNIT', unit: 'm³' },
  IFCQUANTITYCOUNT: { kind: 'count', unitKind: '', unit: 'No' },
  IFCQUANTITYWEIGHT: { kind: 'weight', unitKind: 'MASSUNIT', unit: 'kg' },
};

export function readIfc(text: string): IfcModel {
  const { schema, insts } = parseStep(text);
  const warnings: string[] = [];
  if (!/^IFC(2X3|4)/i.test(schema)) warnings.push(`File schema "${schema || 'not stated'}": read as IFC2x3/IFC4; check the quantities against the model.`);

  // Project units.
  const projectUnits: Record<string, { factor: number; name: string }> = {};
  for (const i of insts.values()) if (i.type === 'IFCUNITASSIGNMENT') for (const r of refs(i.args[0])) { const u = unitInfo(insts, r); if (u) projectUnits[u.kind] = { factor: u.factor, name: u.name }; }
  const len = projectUnits.LENGTHUNIT ?? { factor: 1, name: 'metre (not declared)' };
  if (!projectUnits.LENGTHUNIT) warnings.push('The file declares no length unit; metres are assumed by the IFC standard. Check one element against the drawings.');
  // IFC default for area/volume when undeclared: square/cubic metre.
  const area = projectUnits.AREAUNIT ?? { factor: 1, name: 'square metre' };
  const vol = projectUnits.VOLUMEUNIT ?? { factor: 1, name: 'cubic metre' };
  const mass = projectUnits.MASSUNIT ?? { factor: 1, name: 'kilogram' };
  const factorFor = (unitKind: string, unitRef: V): number => {
    if (isRef(unitRef)) { const u = unitInfo(insts, unitRef.ref); if (u) return u.factor; }
    return unitKind === 'LENGTHUNIT' ? len.factor : unitKind === 'AREAUNIT' ? area.factor : unitKind === 'VOLUMEUNIT' ? vol.factor : unitKind === 'MASSUNIT' ? mass.factor : 1;
  };

  const project = [...insts.values()].find((i) => i.type === 'IFCPROJECT');
  const elements = new Map<number, IfcElement>();
  for (const i of insts.values()) {
    if (!ELEMENT.test(i.type)) continue;
    elements.set(i.id, { id: i.id, ifcClass: CLASS_NAME[i.type] ?? i.type, name: asStr(i.args[2]), tag: asStr(i.args[7]), storey: '', material: '', quantities: [] });
  }

  for (const i of insts.values()) {
    if (i.type === 'IFCRELCONTAINEDINSPATIALSTRUCTURE') {
      const st = isRef(i.args[5]) ? insts.get(i.args[5].ref) : undefined;
      const sName = st ? asStr(st.args[2]) || asStr(st.args[7]) || st.type : '';
      for (const r of refs(i.args[4])) { const e = elements.get(r); if (e) e.storey = sName; }
    } else if (i.type === 'IFCRELASSOCIATESMATERIAL') {
      const m = materialName(insts, isRef(i.args[5]) ? i.args[5].ref : -1);
      for (const r of refs(i.args[4])) { const e = elements.get(r); if (e && m) e.material = m; }
    } else if (i.type === 'IFCRELDEFINESBYPROPERTIES') {
      const q = isRef(i.args[5]) ? insts.get(i.args[5].ref) : undefined;
      if (!q || q.type !== 'IFCELEMENTQUANTITY') continue;
      const setName = asStr(q.args[2]);
      const qs: IfcQuantity[] = [];
      for (const r of refs(q.args[5])) {
        const qi = insts.get(r);
        const spec = qi && QTY[qi.type];
        if (!qi || !spec) continue;
        // IfcPhysicalSimpleQuantity(Name, Description, Unit, Value[, Formula])
        const raw = asNum(qi.args[3]);
        if (raw === null) continue;
        qs.push({ set: setName, name: asStr(qi.args[0]), kind: spec.kind, value: raw * factorFor(spec.unitKind, qi.args[2]), unit: spec.unit });
      }
      for (const r of refs(i.args[4])) { const e = elements.get(r); if (e) e.quantities.push(...qs); }
    }
  }

  const list = [...elements.values()].sort((a, b) => a.ifcClass.localeCompare(b.ifcClass) || a.storey.localeCompare(b.storey) || a.id - b.id);
  const withoutQuantities = list.filter((e) => !e.quantities.length).length;
  if (!list.length) warnings.push('No building elements were found in the model.');
  if (withoutQuantities) warnings.push(`${withoutQuantities} of ${list.length} elements carry no exported quantities. ${IFC_QUANTITY_HELP}`);
  return {
    schema, project: project ? asStr(project.args[2]) || asStr(project.args[3]) : '',
    units: { length: len.name, metresPerLength: len.factor, area: area.name, volume: vol.name },
    elements: list, withoutQuantities, warnings,
  };
}

function materialName(insts: Map<number, Inst>, id: number, depth = 0): string {
  const m = insts.get(id);
  if (!m || depth > 5) return '';
  switch (m.type) {
    case 'IFCMATERIAL': return asStr(m.args[0]);
    case 'IFCMATERIALLIST': return refs(m.args[0]).map((r) => materialName(insts, r, depth + 1)).filter(Boolean).join(' + ');
    case 'IFCMATERIALLAYERSETUSAGE': return isRef(m.args[0]) ? materialName(insts, m.args[0].ref, depth + 1) : '';
    case 'IFCMATERIALLAYERSET': return asStr(m.args[1]) || refs(m.args[0]).map((r) => materialName(insts, r, depth + 1)).filter(Boolean).join(' + ');
    case 'IFCMATERIALLAYER': return isRef(m.args[0]) ? materialName(insts, m.args[0].ref, depth + 1) : '';
    case 'IFCMATERIALCONSTITUENTSET': return asStr(m.args[0]) || refs(m.args[2]).map((r) => materialName(insts, r, depth + 1)).filter(Boolean).join(' + ');
    case 'IFCMATERIALCONSTITUENT': return isRef(m.args[2]) ? materialName(insts, m.args[2].ref, depth + 1) : asStr(m.args[0]);
    case 'IFCMATERIALPROFILESETUSAGE': return isRef(m.args[0]) ? materialName(insts, m.args[0].ref, depth + 1) : '';
    case 'IFCMATERIALPROFILESET': return asStr(m.args[0]) || refs(m.args[2]).map((r) => materialName(insts, r, depth + 1)).filter(Boolean).join(' + ');
    case 'IFCMATERIALPROFILE': return isRef(m.args[2]) ? materialName(insts, m.args[2].ref, depth + 1) : asStr(m.args[0]);
    default: return '';
  }
}

/** Group elements by class, storey and material. Totals only add like with like, and sizes of single elements are never added. */
export function groupIfc(elements: IfcElement[]): IfcGroupRow[] {
  const rows = new Map<string, IfcGroupRow>();
  for (const e of elements) {
    const k = `${e.ifcClass}|${e.storey}|${e.material}`;
    let row = rows.get(k);
    if (!row) { row = { ifcClass: e.ifcClass, storey: e.storey, material: e.material, count: 0, totals: [] }; rows.set(k, row); }
    row.count++;
    // Within one element a quantity name can appear in two sets (e.g. a vendor set and the base set): keep the first.
    const seen = new Set<string>();
    for (const q of e.quantities) {
      const qk = `${q.set}|${q.name}|${q.unit}`;
      if (seen.has(qk)) continue;
      seen.add(qk);
      let t = row.totals.find((x) => x.set === q.set && x.name === q.name && x.unit === q.unit);
      if (!t) { t = { set: q.set, name: q.name, unit: q.unit, value: 0, elements: 0, mode: isEachSize(e.ifcClass, q.name) ? 'each' : 'sum', min: Infinity, max: -Infinity }; row.totals.push(t); }
      t.elements++; t.min = Math.min(t.min, q.value); t.max = Math.max(t.max, q.value);
      t.value = t.mode === 'sum' ? t.value + q.value : t.min;
    }
  }
  return [...rows.values()];
}
