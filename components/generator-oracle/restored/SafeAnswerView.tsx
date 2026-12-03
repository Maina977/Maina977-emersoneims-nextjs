'use client';

/**
 * Renders one Generator Oracle answer, STOP FIRST (re-enable 2026-11-29; review S1, S2, S4,
 * S12, S13: safety was rendered after the description, or last). Under a STOP nothing to do
 * is rendered after it: only the "consult" line, where to record it, and the guidance label.
 */
import type { SafeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import type { GuardedModelResult } from '@/lib/generator-oracle/safety/generative';

export function SafeAnswerView({ answer, model, extra }: { answer: SafeAnswer; model?: GuardedModelResult | null; extra?: React.ReactNode }) {
  return (
    <div data-testid="oracle-answer" data-stop={answer.stopActive ? 'yes' : 'no'} className="space-y-3 text-sm">
      {answer.stops.length > 0 && (
        <div role="alert" data-testid="oracle-answer-stops" className="space-y-2">
          {answer.stops.map((s) => (
            <div key={s.message} data-testid="oracle-stop" className="rounded-lg border border-red-500 bg-red-950/60 p-3 text-red-100">
              <p className="font-semibold">{s.message}</p>
              {s.label && <p className="mt-1 text-xs text-red-200">{s.label}</p>}
              <p className="mt-1 text-[11px] text-red-300">Raised by: {s.from}</p>
            </div>
          ))}
          <p className="font-medium text-red-200" data-testid="oracle-consult">{answer.consult}</p>
          <p className="text-xs text-slate-300">{answer.next}</p>
        </div>
      )}
      {!answer.stopActive && (
        <>
          {/* Structural safety net (re-review of 1da39764): the STOP checklist comes first on every non-STOP answer. */}
          {answer.checklist && (
            <div role="note" data-testid="oracle-stop-checklist" className="rounded-lg border border-red-500/70 bg-red-950/40 p-3 text-red-100">
              <p className="font-semibold">{answer.checklist.title}</p>
              <ul className="mt-1 list-disc pl-5 text-xs">{answer.checklist.items.map((i) => <li key={i}>{i}</li>)}</ul>
              <p className="mt-1 text-xs">{answer.consult}</p>
            </div>
          )}
          {answer.explain.length > 0 && (
            <div data-testid="oracle-explain" className="space-y-1 text-amber-100">
              {answer.explain.map((e) => <p key={e}>{e}</p>)}
              <p className="text-xs text-slate-300">This reads as a general question, so nothing has been recorded as a STOP for a machine. If a set is doing this now, say so and it will be treated as a STOP.</p>
            </div>
          )}
          {answer.family && <p className="text-slate-300">Fault family: <span className="font-semibold text-white">{answer.family.title}</span></p>}
          {answer.safety.length > 0 && (
            <div data-testid="oracle-safety" className="rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-amber-100">
              <p className="font-semibold">Safety first</p>
              <ul className="mt-1 list-disc pl-5">{answer.safety.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          )}
          {answer.limits.length > 0 && (
            <ul data-testid="oracle-limits" className="space-y-1 text-slate-200">{answer.limits.map((l) => <li key={l}>{l}</li>)}</ul>
          )}
          {answer.checks.length > 0 && (
            <div data-testid="oracle-checks">
              <p className="font-semibold text-white">Checks with the set stopped and isolated</p>
              <ol className="mt-1 list-decimal space-y-2 pl-5 text-slate-200">
                {answer.checks.map((c) => (
                  <li key={c.title}>
                    <span className="font-medium text-white">{c.title}</span>
                    {c.label && <span className="ml-1 text-[11px] text-amber-300">({c.label})</span>}
                    <span className="block" data-testid="check-actions">{c.actions.join(' ')}</span>
                    <span className="block text-[11px] text-slate-400">Reference: {c.reference}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {model && (
            <div data-testid="oracle-model" className="rounded-lg border border-slate-600 bg-slate-900/60 p-3 text-slate-200">
              <p className="font-semibold text-white">AI notes (explanations only: instructions, operating advice and figures without a source are removed)</p>
              <p className="mt-1">{model.verdict}</p>
              {[...model.safetyNotes, ...model.userSafeChecks, ...model.technicianOnlyActions, ...model.nextChecks].length > 0 && (
                <ul className="mt-1 list-disc pl-5">{[...model.safetyNotes, ...model.userSafeChecks, ...model.technicianOnlyActions, ...model.nextChecks].map((s, i) => <li key={`${i}-${s}`}>{s}</li>)}</ul>
              )}
              {model.notes.map((n) => <p key={n} className="mt-1 text-xs text-amber-200">{n}</p>)}
            </div>
          )}
          <p className="text-xs text-slate-400">{answer.withheld}</p>
          {answer.notes.map((n) => <p key={n} className="text-xs text-amber-200">{n}</p>)}
          {answer.invalid.map((n) => <p key={n} className="text-xs text-red-300">{n}</p>)}
          <p className="text-xs text-slate-300">{answer.next}</p>
          <p className="font-medium text-slate-200">{answer.consult}</p>
        </>
      )}
      {extra}
      <p className="text-[11px] text-slate-500" data-testid="oracle-label">{answer.label} {answer.disclaimer}</p>
    </div>
  );
}

export default SafeAnswerView;
