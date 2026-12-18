/**
 * Plant Oracle machine identification (2026-12-12).
 *
 * Reads what is on a machine's plates (typed in, or read from a photo by the
 * on-device OCR in lib/qs/ocr.ts) and works out what the machine is:
 *
 *  - PIN (ISO 10261 product identification number, 17 characters on machines
 *    built to the standard): characters 1-3 are the World Manufacturer Code
 *    (WMC), 4-8 the machine descriptor (on many makes it holds the model),
 *    9 a check character, 10-17 the machine indicator (serial). The WMC is
 *    looked up in the public WMC register kept by the Association of
 *    Equipment Manufacturers (data/wmc.json, retrieved 2026-12-12).
 *  - Make words, model, serial and engine model/number from the plate text.
 *
 * Pure functions; the WMC table is passed in so the browser can load it only
 * when the plate reader is used. No guessing: a field is filled only when the
 * text actually contains it, and every result says how it was found.
 */

export interface WmcTable { source: { title: string; url: string; publisher: string; retrieved: string }; codes: Record<string, { n: string; b: string }> }

export interface PinDecode {
  pin: string;
  wmc: string;
  manufacturer: string | null; // registered name in the WMC list
  brand: string | null; // the make as this tool names it
  descriptor: string; // positions 4-8
  check: string; // position 9
  indicator: string; // positions 10-17
}

/** Upper-case, drop spaces, dashes and dots that OCR or people insert. */
export function cleanPin(s: string): string {
  return s.toUpperCase().replace(/[\s\-.]/g, '');
}

export function decodePin(raw: string, table: WmcTable): PinDecode | null {
  const pin = cleanPin(raw);
  if (!/^[A-Z0-9]{17}$/.test(pin)) return null;
  const wmc = pin.slice(0, 3);
  const hit = table.codes[wmc];
  return { pin, wmc, manufacturer: hit?.n ?? null, brand: hit?.b || null, descriptor: pin.slice(3, 8), check: pin.slice(8, 9), indicator: pin.slice(9) };
}

/** Makes this tool recognises by name on a plate, machine and engine makers. Longest names first. */
export const MACHINE_MAKES: readonly { brand: string; words: RegExp }[] = [
  { brand: 'Caterpillar', words: /\bCATERPILLAR\b|\bCAT\b/ },
  { brand: 'Komatsu', words: /\bKOMATSU\b/ },
  { brand: 'JCB', words: /\bJCB\b|BAMFORD/ },
  { brand: 'Volvo CE', words: /\bVOLVO\b/ },
  { brand: 'Hitachi', words: /\bHITACHI\b/ },
  { brand: 'Doosan / Develon', words: /\bDOOSAN\b|\bDEVELON\b/ },
  { brand: 'Hyundai', words: /\bHYUNDAI\b/ },
  { brand: 'John Deere', words: /JOHN\s*DEERE|\bDEERE\b/ },
  { brand: 'Kubota', words: /\bKUBOTA\b/ },
  { brand: 'SANY', words: /\bSANY\b/ },
  { brand: 'XCMG', words: /\bXCMG\b/ },
  { brand: 'LiuGong', words: /\bLIUGONG\b/ },
  { brand: 'SDLG (Lingong)', words: /\bSDLG\b|LINGONG/ },
  { brand: 'Shantui', words: /\bSHANTUI\b/ },
  { brand: 'Zoomlion', words: /\bZOOMLION\b/ },
  { brand: 'Lonking', words: /\bLONKING\b/ },
  { brand: 'New Holland', words: /NEW\s*HOLLAND/ },
  { brand: 'CASE / CNH', words: /\bCASE\b|\bCNH\b/ },
  { brand: 'Bobcat', words: /\bBOBCAT\b/ },
  { brand: 'Kobelco', words: /\bKOBELCO\b/ },
  { brand: 'BOMAG', words: /\bBOMAG\b/ },
  { brand: 'Dynapac', words: /\bDYNAPAC\b/ },
  { brand: 'Takeuchi', words: /\bTAKEUCHI\b/ },
  // Forklifts and farm machines (2026-12-13). Engine makers that also build
  // forklifts (Mitsubishi, Nissan) stay off this list: their name on an engine
  // plate must not be read as the machine make.
  { brand: 'Massey Ferguson', words: /MASSEY\s*FERGUSON|\bMASSEY\b/ },
  { brand: 'Ford', words: /\bFORD\b/ },
  { brand: 'Deutz-Fahr', words: /DEUTZ[\s-]*FAHR/ },
  { brand: 'SAME', words: /\bSAME\s+(DEUTZ|EXPLORER|TRACTOR)|^SAME\b/m },
  { brand: 'Mahindra', words: /\bMAHINDRA\b/ },
  { brand: 'Sonalika', words: /\bSONALIKA\b/ },
  { brand: 'CLAAS', words: /\bCLAAS\b/ },
  { brand: 'Toyota', words: /\bTOYOTA\b/ },
  { brand: 'Hyster', words: /\bHYSTER\b/ },
  { brand: 'Linde', words: /\bLINDE\b/ },
  { brand: 'TCM', words: /\bTCM\b/ },
  { brand: 'Heli', words: /\bHELI\b/ },
  { brand: 'Hangcha', words: /\bHANGCHA\b/ },
  // Makes from the owner's list of 40 (2026-12-18) not yet read from plates. Hino stays off: it is an engine maker here.
  { brand: 'XGMA', words: /\bXGMA\b/ },
  { brand: 'Sunward', words: /\bSUNWARD\b/ },
  { brand: 'LOVOL', words: /\bLOVOL\b/ },
  { brand: 'Foton', words: /\bFOTON\b/ },
  { brand: 'YTO', words: /\bYTO\b/ },
  { brand: 'Liebherr', words: /\bLIEBHERR\b/ },
  { brand: 'Terex', words: /\bTEREX\b/ },
  { brand: 'Manitou', words: /\bMANITOU\b/ },
  { brand: 'Fendt', words: /\bFENDT\b/ },
  { brand: 'Valtra', words: /\bVALTRA\b/ },
  { brand: 'Wirtgen', words: /\bWIRTGEN\b/ },
  { brand: 'Bell Equipment', words: /BELL\s+EQUIPMENT|^BELL\b/m },
];

export const ENGINE_MAKES_ON_PLATES: readonly { brand: string; words: RegExp }[] = [
  { brand: 'Perkins', words: /\bPERKINS\b/ },
  { brand: 'Cummins', words: /\bCUMMINS\b/ },
  { brand: 'Deutz', words: /\bDEUTZ\b/ },
  { brand: 'Isuzu', words: /\bISUZU\b/ },
  { brand: 'Mitsubishi', words: /\bMITSUBISHI\b/ },
  { brand: 'Yanmar', words: /\bYANMAR\b/ },
  { brand: 'Kubota', words: /\bKUBOTA\b/ },
  { brand: 'Hino', words: /\bHINO\b/ },
  { brand: 'Weichai', words: /\bWEICHAI\b/ },
  { brand: 'Yuchai', words: /\bYUCHAI\b/ },
  { brand: 'Shangchai', words: /\bSHANGCHAI\b|\bSDEC\b/ },
  { brand: 'Mercedes-Benz / MTU', words: /\bMTU\b|MERCEDES/ },
  { brand: 'John Deere', words: /POWERTECH|JOHN\s*DEERE/ },
];

export interface PlateReading {
  make: string | null; makeFrom: string;
  model: string | null;
  pin: PinDecode | null;
  serial: string | null;
  engineMake: string | null;
  engineModel: string | null;
  engineSerial: string | null;
  notes: string[];
}

/** The value after a label on the same line, e.g. "MODEL: PC200-8" or "S/N 1234". */
function after(lines: string[], label: RegExp): string | null {
  for (const l of lines) {
    const m = l.match(label);
    if (m) {
      const v = l.slice((m.index ?? 0) + m[0].length).replace(/^[\s:.#=\-]+/, '').trim();
      const tok = v.split(/\s{2,}|\s(?=[A-Z][A-Z]+\s*[:.])/)[0].trim();
      if (tok && /[A-Z0-9]/.test(tok)) return tok.replace(/[^\w\-./ ]+$/g, '').slice(0, 40).trim();
    }
  }
  return null;
}

/** Read a plate's text. `text` may be OCR output (several lines) or what someone typed. */
export function readPlate(text: string, table: WmcTable | null): PlateReading {
  const up = text.toUpperCase().replace(/[|]/g, 'I');
  const lines = up.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const notes: string[] = [];

  // PIN: a labelled value, or any 17-character token of letters and digits.
  let pin: PinDecode | null = null;
  const labelled = after(lines, /\b(PRODUCT\s+IDENTIFICATION\s+(NUMBER|NO\.?)|P\.?I\.?N\.?|VIN)\b/);
  const candidates = [labelled, ...(up.match(/\b[A-Z0-9]{17}\b/g) ?? [])].filter((x): x is string => !!x);
  for (const c of candidates) {
    if (table) { const d = decodePin(c, table); if (d && /[A-Z]/.test(d.pin) && /\d/.test(d.pin)) { pin = d; break; } }
  }
  if (pin) notes.push(pin.manufacturer ? `PIN maker code ${pin.wmc} is registered to ${pin.manufacturer}.` : `PIN maker code ${pin.wmc} is not one we can match to a maker: check the PIN.`);

  // Make: from the PIN register first, else from a make name printed on the plate.
  let make: string | null = pin?.brand ?? null;
  let makeFrom = make ? 'PIN maker code' : '';
  if (!make) {
    const hit = MACHINE_MAKES.find((m) => m.words.test(up));
    if (hit) { make = hit.brand; makeFrom = 'name on the plate'; }
  }

  const model = after(lines, /\b(MODEL|MODELL|TYPE|MACHINE\s+MODEL)\b(?!\s*(YEAR|NO))/);
  const serial = after(lines, /\b(SERIAL\s*(NUMBER|NO\.?)?|S\/N|MACHINE\s+(NO\.?|NUMBER)|FRAME\s+(NO\.?|NUMBER))\b/);
  const engineModel = after(lines, /\b(ENGINE\s+MODEL|E\/G\s+MODEL|ENG\.?\s+MODEL)\b/);
  const engineSerial = after(lines, /\b(ENGINE\s+(SERIAL\s*)?(NO\.?|NUMBER)|E\/G\s+(NO\.?|SERIAL)|ENG\.?\s+(NO\.?|S\/N)|ENGINE\s+S\/N)\b/);
  const engineMake = ENGINE_MAKES_ON_PLATES.find((m) => m.words.test(up))?.brand ?? null;

  if (!make && !pin) notes.push('No make or PIN found: type the make, or photograph the plate straight on in good light.');
  if (!model) notes.push('No model found on the plate text: type it from the plate or the cab sticker.');
  return { make, makeFrom, model, pin, serial: serial ?? (pin ? pin.indicator : null), engineMake, engineModel, engineSerial, notes };
}

/** Key for matching models across punctuation and spacing: "PC200LC-8M0" -> "PC200LC8M0". */
export function modelKey(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
