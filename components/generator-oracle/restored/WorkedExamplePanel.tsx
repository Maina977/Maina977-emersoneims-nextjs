'use client';

/**
 * Worked Example: Low Oil Pressure, restored 2026-11-29 (review S4).
 *
 * Built from the verified guided engine, not static text: a set that has shut down on a
 * low-oil-pressure alarm. No figures are given (the review found invented 25-40 / 40-65 PSI),
 * and there is no "attempt to start" step anywhere: the example shows the STOP, what is held
 * back and why, the checks a qualified technician makes with the set stopped once the STOP is
 * being dealt with, and where a published manual for one engine says the same thing.
 */
import OracleSafetyWithdrawnNotice from '../OracleSafetyWithdrawnNotice';
import SafeAnswerView from './SafeAnswerView';
import { useRestoredSurfaces } from './useRestoredSurfaces';
import { safeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import { guardLines } from '@/lib/generator-oracle/safety/outputGuard';
import { LOW_OIL_PRESSURE } from '@/lib/generator-oracle/diagnostics/families';
import { isUnverifiedReference, UNVERIFIED_CAUSE_LABEL } from '@/lib/generator-oracle/diagnostics/engine';
import { REFERENCE_DATASETS } from '@/lib/generator-oracle/diagnostics/oemReferences';

/** Step 1: the engine's answer for "shut down on low oil pressure". */
export const WORKED_EXAMPLE_ANSWER = () => safeAnswer({ text: ['The set shut down on a low oil pressure alarm.'], familyHint: LOW_OIL_PRESSURE.id, safetyScreen: { alarm: 'shutdown' } });

/** Step 3: the family's stopped-engine checks (never its running checks). */
export const WORKED_EXAMPLE_CHECKS = () => LOW_OIL_PRESSURE.causes.map((c) => ({ title: c.title, actions: guardLines(c.actions).kept, reference: c.reference, unverified: isUnverifiedReference(c.reference) })).filter((c) => c.actions.length);

const perkins = REFERENCE_DATASETS.find((d) => d.dataset.includes('perkins') || d.source.documentNumber === 'SEBU8325-01');
const perkinsStop = perkins?.entries.find((e) => e.id === 'p1104d-no-oil-pressure-stop');

export default function WorkedExamplePanel() {
  const restored = useRestoredSurfaces();
  if (!restored) return <OracleSafetyWithdrawnNotice surface="worked-example" />;
  const answer = WORKED_EXAMPLE_ANSWER();
  const checks = WORKED_EXAMPLE_CHECKS();
  return (
    <div data-testid="worked-example" className="space-y-4 rounded-xl border border-slate-700 bg-slate-900/60 p-4 text-sm text-slate-200">
      <h3 className="text-lg font-semibold text-white">Worked example: a shutdown on low oil pressure</h3>
      <p>The situation: the controller has stopped the set and shows a low-oil-pressure shutdown. This is what Generator Oracle does with it, step by step.</p>
      <section>
        <h4 className="font-semibold text-white">Step 1 — the STOP comes first</h4>
        <SafeAnswerView answer={answer} />
      </section>
      <section>
        <h4 className="font-semibold text-white">Step 2 — what is held back, and why</h4>
        <p>Nothing that needs the engine running is offered while the STOP applies: no restart “to see if it happens again”, no test run, no gauge reading on a running engine. A shutdown alarm is treated as real until a qualified technician has proved otherwise. No pressure figures are given: the right minimum depends on the engine model and speed and must come from its OEM manual.</p>
      </section>
      <section data-testid="worked-example-checks">
        <h4 className="font-semibold text-white">Step 3 — checks a qualified technician makes with the set stopped and isolated</h4>
        <p className="text-xs text-slate-400">Only after the STOP has been recorded and is being dealt with. Each is general practice unless a source is given; follow the OEM procedure for the engine.</p>
        <ol className="mt-1 list-decimal space-y-2 pl-5">
          {checks.map((c) => (
            <li key={c.title}><span className="font-medium text-white">{c.title}</span>{c.unverified && <span className="ml-1 text-[11px] text-amber-300">({UNVERIFIED_CAUSE_LABEL})</span>}<span className="block">{c.actions.join(' ')}</span></li>
          ))}
        </ol>
      </section>
      <section>
        <h4 className="font-semibold text-white">Step 4 — returning the set to service</h4>
        <p>Recording a clearance in Guided Diagnosis only removes the software STOP; it is not permission to restart. Return to service follows the OEM procedure for this engine and the decision of a qualified technician.</p>
      </section>
      {perkins && perkinsStop && (
        <section className="text-xs text-slate-400">
          <h4 className="font-semibold text-slate-200">What one published manual says</h4>
          <p>For the engines it covers ({perkinsStop.equipment.models.join(', ')}), the manufacturer’s operation and maintenance manual tells the operator to stop the engine if no oil pressure is shown. Other engines: use their own manual.</p>
          <p>Source: <a className="underline" href={perkins.source.url} target="_blank" rel="noopener noreferrer nofollow">{perkins.source.title}</a>, {perkins.source.publisher}, {perkins.source.documentNumber}{perkins.source.documentDate ? `, ${perkins.source.documentDate}` : ''}, {perkinsStop.page}.</p>
        </section>
      )}
    </div>
  );
}
