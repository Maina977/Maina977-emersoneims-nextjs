'use client';

/**
 * Plate reader (2026-12-12): photograph or type the machine plate, PIN, serial
 * number or engine plate. The tool names the maker (from the PIN register or the
 * name on the plate), finds the model in the makers' published refill capacities,
 * lists the service filters for that type of machine and sends a parts request
 * with the plate details to our parts desk. Reading happens in the browser: the
 * photo is not uploaded.
 */
import { useState } from 'react';
import { readPlate, type PlateReading, type WmcTable } from '@/lib/plant-oracle/machineId';
import {
  findMachine, reconcileEngine, sortedCapacities, serviceFilters, partsRequestText, FLUID_LABEL, MACHINE_TYPES, PARTS_DESK_WHATSAPP,
  type MachineSpec, type SpecTable,
} from '@/lib/plant-oracle/machineSpecs';

type Fields = { make: string; model: string; pin: string; serial: string; engineMake: string; engineModel: string; engineSerial: string; hours: string; type: string };
const EMPTY: Fields = { make: '', model: '', pin: '', serial: '', engineMake: '', engineModel: '', engineSerial: '', hours: '', type: '' };

let wmcCache: WmcTable | null = null;
let specCache: SpecTable | null = null;
async function tables(): Promise<{ wmc: WmcTable; specs: SpecTable }> {
  if (!wmcCache) wmcCache = (await import('@/lib/plant-oracle/data/wmc.json')).default as WmcTable;
  if (!specCache) specCache = (await import('@/lib/plant-oracle/data/machine-specs.json')).default as SpecTable;
  return { wmc: wmcCache, specs: specCache };
}

function fmtL(l: number): string {
  return `${Number.isInteger(l) ? l : l.toFixed(1)} L`;
}

export default function MachineIdentifier() {
  const [text, setText] = useState('');
  const [f, setF] = useState<Fields>(EMPTY);
  const [reading, setReading] = useState<PlateReading | null>(null);
  const [busy, setBusy] = useState('');
  const [specs, setSpecs] = useState<SpecTable | null>(null);
  const [need, setNeed] = useState('');

  const apply = async (t: string) => {
    const { wmc, specs: sp } = await tables();
    setSpecs(sp);
    const r = readPlate(t, wmc);
    const hit = findMachine(r.make, r.model, sp.rows).exact[0];
    if (hit) r.engineModel = reconcileEngine(r.engineModel, hit.engine);
    setReading(r);
    setF((old) => ({
      ...old,
      make: r.make ?? old.make, model: hit?.model ?? r.model ?? old.model, pin: r.pin?.pin ?? old.pin, serial: r.serial ?? old.serial,
      engineMake: r.engineMake ?? old.engineMake, engineModel: r.engineModel ?? old.engineModel, engineSerial: r.engineSerial ?? old.engineSerial,
    }));
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setBusy('Preparing the reader…');
    try {
      const { ocrImage } = await import('@/lib/qs/ocr');
      const r = await ocrImage(file, { onProgress: (p, stage) => setBusy(`Reading the plate: ${stage} ${Math.round(p * 100)} %`) });
      setText(r.text);
      await apply(r.text);
      setBusy(r.text.trim() ? '' : 'No text was found. Photograph the plate straight on, close up, without glare, or type it below.');
    } catch {
      setBusy('The photo could not be read on this phone. Type the plate details below.');
    }
  };

  const lookup = async () => { setBusy(''); await apply([text, f.model && `MODEL ${f.model}`, f.pin && `PIN ${f.pin}`].filter(Boolean).join('\n')); };

  const found = specs ? findMachine(f.make || null, f.model || null, specs.rows) : { exact: [] as MachineSpec[], similar: [] as MachineSpec[] };
  const machine = found.exact[0] ?? null;
  const type = f.type || machine?.type || '';
  const filters = type ? serviceFilters(type) : [];
  const msg = partsRequestText({ ...f, need });
  const wa = `https://wa.me/${PARTS_DESK_WHATSAPP}?text=${encodeURIComponent(msg)}`;
  const toConsole = () => {
    window.dispatchEvent(new CustomEvent('plant-oracle:machine', { detail: { make: f.make, model: f.model, serial: f.serial || f.pin, hours: f.hours, type } }));
    document.getElementById('diagnostic-console')?.scrollIntoView({ behavior: 'smooth' });
  };
  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <section aria-labelledby="plate-reader-heading" className="rounded-xl border border-amber-400/30 bg-slate-900/60 p-4 md:p-6 text-slate-100">
      <h2 id="plate-reader-heading" className="text-2xl font-bold">Plate reader: find the machine, its fluids and its service parts</h2>
      <p className="mt-2 text-sm text-slate-300">
        Photograph the machine plate, the PIN, or the engine plate, or type what it says. The tool names the maker, finds the model in the
        refill capacities the maker publishes, lists the filters a machine of that type carries, and sends the plate to our parts desk for
        the exact part numbers. The photo is read on this phone and is not uploaded.
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-sm font-semibold" htmlFor="plate-photo">1. Photo of the plate</label>
          <input id="plate-photo" type="file" accept="image/*" capture="environment" onChange={(e) => onPhoto(e.target.files?.[0])} className="block w-full text-sm" />
          {busy && <p role="status" className="text-xs text-amber-300">{busy}</p>}
          <label className="block text-sm font-semibold" htmlFor="plate-text">…or type the plate text</label>
          <textarea id="plate-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={'MODEL PC200-8M0\nSERIAL NO 123456\nENGINE MODEL SAA6D107E-1'} className="w-full rounded border border-slate-600 bg-slate-950 p-2 font-mono text-sm" />
          <button type="button" onClick={lookup} className="rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400">Read and find the machine</button>
          {reading?.notes.map((n) => <p key={n} className="text-xs text-slate-400">{n}</p>)}
          {reading?.pin && (
            <p className="text-xs text-slate-300">
              PIN {reading.pin.pin}: maker code {reading.pin.wmc}{reading.pin.manufacturer ? ` (${reading.pin.manufacturer})` : ''}, machine descriptor {reading.pin.descriptor}, check character {reading.pin.check}, machine number {reading.pin.indicator} (ISO 10261 layout).
            </p>
          )}
        </div>

        <fieldset className="grid grid-cols-2 gap-2 text-sm">
          <legend className="col-span-2 mb-1 font-semibold">2. Check the details (edit anything misread)</legend>
          {([['make', 'Make'], ['model', 'Model'], ['pin', 'PIN'], ['serial', 'Serial number'], ['engineMake', 'Engine make'], ['engineModel', 'Engine model'], ['engineSerial', 'Engine number'], ['hours', 'Hour meter']] as const).map(([k, label]) => (
            <label key={k} className="block">
              <span className="text-xs text-slate-400">{label}</span>
              <input value={f[k]} onChange={set(k)} className="w-full rounded border border-slate-600 bg-slate-950 px-2 py-1" />
            </label>
          ))}
          <label className="col-span-2 block">
            <span className="text-xs text-slate-400">Machine type</span>
            <select value={f.type || machine?.type || ''} onChange={set('type')} className="w-full rounded border border-slate-600 bg-slate-950 px-2 py-1">
              <option value="">choose…</option>
              {MACHINE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
        </fieldset>
      </div>

      {specs && (f.model || f.make) && (
        <div className="mt-6 space-y-4" aria-live="polite">
          <h3 className="text-lg font-semibold">3. The machine</h3>
          {found.exact.length > 0 ? (
            found.exact.map((m) => (
              <div key={m.url} className="rounded border border-slate-700 p-3">
                <p className="font-semibold">{m.make} {m.model}{m.engine ? `, engine ${m.engine}` : ''}</p>
                <table className="mt-2 w-full text-sm">
                  <caption className="text-left text-xs text-slate-400">Refill capacities published by the maker</caption>
                  <thead><tr className="text-left text-xs text-slate-400"><th scope="col">Fluid</th><th scope="col">As published</th><th scope="col" className="text-right">Litres</th></tr></thead>
                  <tbody>
                    {sortedCapacities(m.capacities).map((c) => (
                      <tr key={c.item} className="border-t border-slate-800"><td>{FLUID_LABEL[c.kind]}</td><td className="text-slate-400">{c.item}</td><td className="text-right font-mono">{fmtL(c.litres)}</td></tr>
                    ))}
                  </tbody>
                </table>
                {m.note && <p className="mt-2 text-xs text-amber-300">{m.note}</p>}
                <p className="mt-2 text-xs text-slate-400">
                  Source: <a href={m.url} rel="noopener nofollow" target="_blank" className="underline">the maker&apos;s product page</a>, retrieved {specs.source.retrieved}.
                  A refill amount is what goes in at a service; fill to the dipstick or sight glass, which governs. Capacities change with
                  year, market and options: the operator&apos;s manual for this serial number is final.
                </p>
              </div>
            ))
          ) : (
            <div className="rounded border border-slate-700 p-3 text-sm">
              <p>
                {f.model ? `${f.make ? `${f.make} ` : ''}${f.model} is not in the capacities we hold from the makers' published pages.` : 'Enter the model to look up its capacities.'}{' '}
                We do not estimate oil, coolant or hydraulic quantities: send the plate to our parts desk below and we reply with the
                quantities and the filter kit for this serial number.
              </p>
              {found.similar.length > 0 && (
                <p className="mt-2 text-xs text-slate-400">
                  Published models with a similar name (check the plate; these are not your machine&apos;s numbers until the model matches):{' '}
                  {found.similar.map((s) => `${s.make} ${s.model}`).join(', ')}.
                </p>
              )}
            </div>
          )}

          {filters.length > 0 && (
            <div className="rounded border border-slate-700 p-3">
              <h4 className="font-semibold">Service filters on a machine of this type</h4>
              <ul className="mt-2 space-y-1 text-sm">
                {filters.map((x) => <li key={x.name}><strong>{x.name}</strong> <span className="text-slate-400">: {x.where}. {x.when}.</span></li>)}
              </ul>
              <p className="mt-2 text-xs text-slate-400">
                Part numbers depend on the serial number, so we do not guess them. Read the number printed on the filter fitted, use the
                parts book for this serial number, or send the plate below and the parts desk replies with every number for the service kit.
              </p>
            </div>
          )}

          {(f.engineMake || machine?.engine) && (
            <p className="text-sm">
              Engine fault codes: search{' '}
              <a href="#code-search" className="underline">the code search</a> with the engine make
              {f.engineMake ? ` (${f.engineMake})` : machine?.engine ? ` (${machine.engine.split(' ')[0]})` : ''}; the code belongs to the engine, not the badge.
            </p>
          )}

          <div className="rounded border border-emerald-500/40 p-3">
            <h4 className="font-semibold">4. Request the parts</h4>
            <label className="mt-2 block text-sm">
              <span className="text-xs text-slate-400">What do you need? (empty = full service kit)</span>
              <input value={need} onChange={(e) => setNeed(e.target.value)} placeholder="e.g. 500 h service kit, boom cylinder seal kit" className="w-full rounded border border-slate-600 bg-slate-950 px-2 py-1" />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              <a href={wa} target="_blank" rel="noopener" className="rounded bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400">Send to the parts desk on WhatsApp</a>
              <button type="button" onClick={toConsole} className="rounded border border-slate-500 px-4 py-2 text-sm">Use this machine in the diagnostic console</button>
            </div>
            <pre className="mt-2 whitespace-pre-wrap text-xs text-slate-400">{msg}</pre>
          </div>
        </div>
      )}
    </section>
  );
}
