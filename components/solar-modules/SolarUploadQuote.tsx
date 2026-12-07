'use client';

/**
 * SolarGenius Pro: upload a file, get a design and quotation (owner request 2026-12-07).
 *
 * Any file type is accepted. What is read, all in the browser (nothing is uploaded to a server):
 *  - PDF: the text layer (pdfjs-dist), e.g. a Kenya Power bill or statement.
 *  - Excel / CSV: the column headed kWh / units / consumption, averaged per month (xlsx).
 *  - Plain text.
 *  - Images (bill photos, house or roof photos) and other files: shown or named only. No OCR library is
 *    installed, so the user types the figures from the photo.
 * Figures found are candidates with the text they came from; the user confirms them, then the sizing
 * runs on the site's solar engine (POST /api/solar/calculate, lib/solar/sizing.ts) with the sourced
 * market reference prices. A design change or full quotation goes to an engineer by WhatsApp or email.
 */
import { useState } from 'react';
import { extractBillFigures, monthlyKwhFromTable, effectiveTariff, type BillFigures } from '@/lib/solar/billExtract';
import { importWithRetry } from '@/lib/loading/resilientImport';
import { KENYA_TOWNS } from '@/lib/solar/sizing';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';

type MarketLine = { item: string; lowKes: number | null; typicalKes: number | null; highKes: number | null; note: string };
type Result = {
  error?: string;
  location: string;
  pvKwp: number; panels: number; panelWatt: number; inverterKw: number; batteryKwh: number;
  annualEnergyKwh: number; monthlySavingKes: number | null; paybackYears: number | null;
  assumptions: string[];
  pricing: { message: string; marketReference?: { label: string; basis: string; lines: MarketLine[]; notPriced: string[]; vat: string } };
  warning?: string;
};

const townName = (key: string) => KENYA_TOWNS.find((t) => t.key === key)?.name ?? key;
const kes = (n: number | null) => (n == null ? '—' : `KES ${n.toLocaleString('en-KE')}`);

async function readFile(f: File): Promise<{ kind: string; text?: string; table?: unknown[][]; imageUrl?: string }> {
  const name = f.name.toLowerCase();
  // Browsers display these; HEIC/TIFF photos are accepted but named only (not previewed).
  if (/^image\/(png|jpeg|gif|webp|bmp|avif)$/.test(f.type)) return { kind: 'image', imageUrl: URL.createObjectURL(f) };
  if (f.type.startsWith('image/') || /\.(heic|heif|tif|tiff)$/.test(name)) return { kind: 'photo' };
  if (f.type === 'application/pdf' || name.endsWith('.pdf')) {
    const pdfjs = await importWithRetry(() => import('pdfjs-dist'));
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
    const parts: string[] = [];
    for (let p = 1; p <= Math.min(doc.numPages, 20); p++) {
      const c = await (await doc.getPage(p)).getTextContent();
      parts.push(c.items.map((i) => ('str' in i ? i.str : '')).join(' '));
    }
    return { kind: 'pdf', text: parts.join('\n') };
  }
  if (/\.(xlsx|xls|ods|csv)$/.test(name)) {
    const XLSX = await importWithRetry(() => import('xlsx'));
    const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const table = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true });
    return { kind: 'sheet', table, text: table.map((r) => r.join(' ')).join('\n') };
  }
  if (f.type.startsWith('text/') || /\.(txt|json|md)$/.test(name)) return { kind: 'text', text: await f.text() };
  return { kind: 'other' };
}

export default function SolarUploadQuote() {
  const [fileName, setFileName] = useState('');
  const [kind, setKind] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [figs, setFigs] = useState<BillFigures | null>(null);
  const [tableNote, setTableNote] = useState('');
  const [kwh, setKwh] = useState('');
  const [billKes, setBillKes] = useState('');
  const [town, setTown] = useState('nairobi');
  const [systemType, setSystemType] = useState<'hybrid' | 'grid-tied' | 'off-grid'>('hybrid');
  const [roofType, setRoofType] = useState<'pitched' | 'flat' | 'ground'>('pitched');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [res, setRes] = useState<Result | null>(null);

  const onFile = async (f: File) => {
    setError(''); setRes(null); setFigs(null); setTableNote(''); setFileName(f.name);
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setBusy('Reading the file…');
    try {
      const r = await readFile(f);
      setKind(r.kind);
      if (r.imageUrl) setImageUrl(r.imageUrl);
      if (r.table) {
        const t = monthlyKwhFromTable(r.table);
        if (t) { setKwh(String(t.averageKwh)); setTableNote(`Average of ${t.months} reading${t.months === 1 ? '' : 's'} in the column "${t.header}".`); }
      }
      if (r.text) {
        const fx = extractBillFigures(r.text);
        setFigs(fx);
        if (!r.table && fx.kwh.length === 1) setKwh(String(fx.kwh[0].value));
      }
    } catch {
      setError('This file could not be read in the browser. Type the figures below, or send the file to an engineer.');
    } finally { setBusy(''); }
  };

  const tariff = effectiveTariff(Number(billKes), Number(kwh));

  const calculate = async () => {
    setError(''); setRes(null);
    const k = Number(kwh);
    if (!(k >= 10 && k <= 150000)) { setError('Enter the monthly consumption in kWh (10 to 150,000).'); return; }
    setBusy('Sizing the system…');
    try {
      const body: Record<string, unknown> = { consumption: k, location: town, systemType, roofType };
      if (tariff) body.tariff = tariff;
      const r = await fetch('/api/solar/calculate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.error) { setError(j?.error || `The calculator did not answer (HTTP ${r.status}).`); return; }
      setRes(j as Result);
    } catch {
      setError('The calculator could not be reached. Check the connection and try again.');
    } finally { setBusy(''); }
  };

  const summary = res
    ? `Hello EmersonEIMS, I used SolarGenius Pro with my file "${fileName || 'none'}": ${kwh} kWh/month, ${townName(town)}, ${systemType}. Suggested ${res.pvKwp} kWp (${res.panels} x ${res.panelWatt} W), inverter ${res.inverterKw} kW${res.batteryKwh ? `, battery ${res.batteryKwh} kWh` : ''}. Please send a quotation; I will attach the file.`
    : `Hello EmersonEIMS, I am sending a file (bill, drawing or photo of the house/roof) for a solar quotation or design review.`;
  const wa = getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, summary);
  const mail = `mailto:${CONTACT.PRIMARY_EMAIL}?subject=${encodeURIComponent('Solar quotation request (file attached)')}&body=${encodeURIComponent(summary)}`;

  return (
    <section id="upload-quote" aria-labelledby="upload-quote-title" className="max-w-5xl mx-auto px-4 py-10" data-testid="solar-upload">
      <h2 id="upload-quote-title" className="text-2xl font-bold text-white mb-2">Upload a Bill, Drawing or Photo: Get a Solar Design and Quotation</h2>
      <p className="text-slate-300 mb-4">
        Any file type is accepted. Electricity bills and statements (PDF, Excel, CSV) are read here, in your browser,
        for the kWh and amounts on them; you confirm the figures before anything is calculated. Photos of a bill,
        the house or the roof are shown for reference: type the figures from them. Nothing is uploaded to our servers.
      </p>
      <label className="block rounded-xl border-2 border-dashed border-amber-500/60 bg-slate-900/60 p-6 text-center cursor-pointer hover:bg-slate-800/60">
        <span className="text-amber-200 font-semibold">Choose a file</span>
        <span className="block text-xs text-slate-400 mt-1">PDF, Excel, CSV, text, JPG, PNG, HEIC, DWG or any other file</span>
        <input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
      </label>
      {busy && <p className="mt-3 text-sm text-sky-200" role="status">{busy}</p>}
      {error && <p role="alert" className="mt-3 rounded-lg border border-red-500/60 bg-red-950/40 p-3 text-sm text-red-100">{error}</p>}

      {fileName && (
        <div className="mt-4 space-y-3 text-sm text-slate-200">
          <p>File: <strong>{fileName}</strong>{kind === 'other' && ' (this type cannot be read in the browser; type the figures, or send it to an engineer below)'}{kind === 'photo' && ' (this photo format cannot be shown in the browser; type the figures from it, or send it to an engineer below)'}</p>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt={`Uploaded: ${fileName}`} className="max-h-80 rounded-lg border border-slate-700" />
          )}
          {tableNote && <p className="text-emerald-200">{tableNote}</p>}
          {figs && (figs.kwh.length > 0 || figs.kes.length > 0) && (
            <div className="rounded-lg bg-slate-900/60 p-3">
              <p className="font-semibold mb-1">Figures found in the file (tap one to use it, then check it):</p>
              {figs.kwh.map((c) => (
                <button key={`k${c.value}`} type="button" onClick={() => setKwh(String(c.value))} className="block text-left w-full hover:bg-slate-800 rounded px-2 py-1">
                  <strong>{c.value.toLocaleString('en-KE')} kWh</strong> <span className="text-slate-400">… {c.context} …</span>
                </button>
              ))}
              {figs.kes.map((c) => (
                <button key={`s${c.value}`} type="button" onClick={() => setBillKes(String(c.value))} className="block text-left w-full hover:bg-slate-800 rounded px-2 py-1">
                  <strong>{kes(c.value)}</strong> <span className="text-slate-400">… {c.context} …</span>
                </button>
              ))}
            </div>
          )}
          {figs && figs.kwh.length === 0 && figs.kes.length === 0 && !tableNote && kind !== 'image' && (
            <p className="text-amber-200">No kWh or KES figures were found in the text of this file. Type them below.</p>
          )}
        </div>
      )}

      <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
        <label className="text-slate-300">Monthly consumption (kWh)
          <input inputMode="decimal" value={kwh} onChange={(e) => setKwh(e.target.value)} placeholder="e.g. 350" className="block mt-1 w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white" />
        </label>
        <label className="text-slate-300">Bill total for that month (KES, optional)
          <input inputMode="decimal" value={billKes} onChange={(e) => setBillKes(e.target.value)} placeholder="e.g. 9,500" className="block mt-1 w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white" />
          {tariff && <span className="block text-xs text-slate-400 mt-1">Your effective tariff: KES {tariff} per kWh (bill total ÷ kWh)</span>}
        </label>
        <label className="text-slate-300">Location
          <select value={town} onChange={(e) => setTown(e.target.value)} className="block mt-1 w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white">
            {KENYA_TOWNS.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
          </select>
        </label>
        <label className="text-slate-300">System type
          <select value={systemType} onChange={(e) => setSystemType(e.target.value as typeof systemType)} className="block mt-1 w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white">
            <option value="hybrid">Hybrid (grid + battery)</option><option value="grid-tied">Grid-tied (no battery)</option><option value="off-grid">Off-grid</option>
          </select>
        </label>
        <label className="text-slate-300">Mounting
          <select value={roofType} onChange={(e) => setRoofType(e.target.value as typeof roofType)} className="block mt-1 w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white">
            <option value="pitched">Pitched roof</option><option value="flat">Flat roof</option><option value="ground">Ground mount</option>
          </select>
        </label>
        <div className="flex items-end">
          <button type="button" onClick={calculate} disabled={!!busy} className="w-full rounded-lg bg-amber-500 px-5 py-2 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60">Design my system</button>
        </div>
      </div>

      {res && (
        <div className="mt-6 space-y-4" data-testid="solar-upload-result">
          <dl className="grid sm:grid-cols-3 gap-3 text-sm text-slate-200">
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Solar array</dt><dd className="text-lg font-bold">{res.pvKwp} kWp</dd><dd>{res.panels} × {res.panelWatt} W panels</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Inverter</dt><dd className="text-lg font-bold">{res.inverterKw} kW</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Battery</dt><dd className="text-lg font-bold">{res.batteryKwh ? `${res.batteryKwh} kWh` : 'None'}</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Yearly solar energy</dt><dd>{res.annualEnergyKwh.toLocaleString('en-KE')} kWh ({res.location})</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Monthly saving</dt><dd>{res.monthlySavingKes == null ? 'Enter the bill total to see it' : kes(res.monthlySavingKes)}</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Payback</dt><dd>{res.paybackYears == null ? 'Needs a price (see below)' : `${res.paybackYears} years`}</dd></div>
          </dl>
          {res.warning && <p className="text-amber-200 text-sm">{res.warning}</p>}
          {res.pricing.marketReference && res.pricing.marketReference.lines.length > 0 && (
            <div className="rounded-xl border border-slate-700 p-4">
              <p className="font-semibold text-white">{res.pricing.marketReference.label}</p>
              <p className="text-xs text-slate-400 mb-2">{res.pricing.marketReference.basis} {res.pricing.marketReference.vat}</p>
              <table className="w-full text-sm text-slate-200">
                <thead><tr className="text-left text-slate-400"><th className="py-1">Item</th><th>Low</th><th>Typical</th><th>High</th></tr></thead>
                <tbody>{res.pricing.marketReference.lines.map((l) => (
                  <tr key={l.item} className="border-t border-slate-800"><td className="py-1 pr-2">{l.item}</td><td>{kes(l.lowKes)}</td><td>{kes(l.typicalKes)}</td><td>{kes(l.highKes)}</td></tr>
                ))}</tbody>
              </table>
              {res.pricing.marketReference.notPriced.length > 0 && <p className="text-xs text-slate-400 mt-2">Not priced here (request a quotation): {res.pricing.marketReference.notPriced.join(', ')}.</p>}
            </div>
          )}
          <p className="text-sm text-slate-300">{res.pricing.message}</p>
          <details className="text-sm text-slate-400"><summary className="cursor-pointer">Assumptions</summary><ul className="list-disc pl-6 mt-1 space-y-1">{res.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></details>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-emerald-500/50 bg-emerald-950/20 p-4">
        <p className="font-semibold text-emerald-100 mb-1">Full quotation or design change</p>
        <p className="text-sm text-slate-300 mb-3">Send the file (bill, house plan, roof photo or drawing) to an engineer. They confirm the roof, the loads and the site, then send a quotation. Cost and timing are confirmed with you before any work starts.</p>
        <div className="flex flex-wrap gap-2">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400">Send on WhatsApp</a>
          <a href={mail} className="rounded-lg border border-slate-500 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">Send by email</a>
        </div>
      </div>
    </section>
  );
}
