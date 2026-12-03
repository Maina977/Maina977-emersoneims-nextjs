'use client';

/**
 * Repair Manuals > Repair Procedures, restored 2026-11-29 (review S8: safety precautions were
 * rendered last, after test steps; procedures carried test-run steps and figures without a source).
 *
 * Safety precautions come FIRST. No step-by-step repair procedure is given from uncited data:
 * the screen says plainly that the OEM procedure applies and a qualified technician does the work,
 * and shows only the facts published in an OEM document held in the reference data for this exact
 * controller series, with the document and page. Fault finding goes through the guided engine.
 */
import { STOP_CHECKLIST, STOP_CHECKLIST_TITLE } from '@/lib/generator-oracle/safety/stopTriggers';
import { REFERENCE_DATASETS, type ReferenceEntry, type ReferenceSource } from '@/lib/generator-oracle/diagnostics/oemReferences';

export const REPAIR_SAFETY_FIRST = [
  'Stop the set and select OFF/STOP. Isolate and lock off the battery supply, the mains supply to the battery charger and any other supply to the controller, and prove the terminals dead with an approved voltage tester before touching wiring or connectors.',
  'On an automatic-start set the engine can start without warning: make sure it cannot be started remotely (controller in OFF/STOP, start inhibit, lock-off tag) for the whole job.',
  'Use anti-static precautions when handling a controller or its circuit boards.',
  'Generator and mains terminals are lethal while live. Only a qualified electrician works on them, with rated instruments.',
];
export const REPAIR_OEM_PROCEDURE = 'Repairs, replacements and configuration changes follow the controller manufacturer’s procedure for this exact model and firmware, carried out by a qualified technician. Generator Oracle does not hold a verified step-by-step procedure for this controller, so it gives none. Returning the set to service after a repair is the qualified technician’s decision, following the OEM procedure.';

const norm = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, '');
/** A reference entry applies when one of the manual's models falls inside a model series the entry names. */
export function entryApplies(e: ReferenceEntry, models: string[]): boolean {
  if (e.equipment.kind !== 'controller') return false;
  return e.equipment.models.some((em) => {
    const base = norm(em.replace(/\bseries\b/i, ''));
    const series = /series/i.test(em) ? base.replace(/0+$/, '') : base;
    // A later hardware generation (MKII) is a different product: never matched by series prefix.
    return models.some((m) => { const mm = norm(m); return series.length >= 4 && !/mkii|mk2/.test(mm) && (mm === base || mm.startsWith(series)); });
  });
}

export function referenceFactsFor(models: string[]): Array<{ e: ReferenceEntry; s: ReferenceSource }> {
  return REFERENCE_DATASETS.flatMap((d) => d.entries.filter((e) => e.kind !== 'alarm-meaning' && entryApplies(e, models)).map((e) => ({ e, s: d.source })));
}

export default function RepairProceduresRestored({ brand, models }: { brand: string; models: string[] }) {
  const facts = referenceFactsFor(models);
  return (
    <div data-testid="repair-procedures-restored" className="space-y-4 text-sm text-slate-200">
      <div role="note" data-testid="oracle-stop-checklist" className="rounded-lg border border-red-500/70 bg-red-950/40 p-3 text-red-100">
        <p className="font-semibold">{STOP_CHECKLIST_TITLE}</p>
        <ul className="mt-1 list-disc pl-5 text-xs">{STOP_CHECKLIST.map((i) => <li key={i}>{i}</li>)}</ul>
      </div>
      <div data-testid="repair-safety-first" className="rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-amber-100">
        <p className="font-semibold">Safety first</p>
        <ul className="mt-1 list-disc pl-5">{REPAIR_SAFETY_FIRST.map((s) => <li key={s}>{s}</li>)}</ul>
      </div>
      <p data-testid="repair-oem-procedure">{REPAIR_OEM_PROCEDURE}</p>
      {facts.length > 0 ? (
        <div>
          <p className="font-semibold text-white">Published facts for {brand} {models.join(', ')} (from the manufacturer’s document, in our words)</p>
          <ul className="mt-1 space-y-2">
            {facts.map(({ e, s }) => (
              <li key={e.id} className="rounded border border-slate-700 p-2">
                <span className="font-medium text-white">{e.parameter}</span>: {e.meaning}
                <span className="block text-[11px] text-slate-400">Applies to: {e.applicability} Source: <a className="underline" href={s.url} target="_blank" rel="noopener noreferrer nofollow">{s.title}</a>, {s.publisher}, {s.documentNumber} {s.revision}, {e.page}.</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-slate-400">No published facts for this controller are held in our reference data.</p>
      )}
      <p className="text-xs text-slate-400">To find a fault first, use Fault Center → Guided Diagnosis or Interactive Troubleshoot; to read an alarm, use the Common Faults tab.</p>
    </div>
  );
}
