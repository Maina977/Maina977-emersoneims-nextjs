'use client';

/**
 * Interactive Troubleshoot, restored 2026-11-29 (review S5; also Wiring > Diagnostics, S7).
 *
 * One question at a time, from the verified guided engine: the cross-family safety screen
 * FIRST, then the family's own observations that are made with the set stopped (questions
 * that need the engine running, and measured values, stay in Guided Diagnosis). Any STOP ends
 * the walk at once: the STOP is shown first, latched for every screen and the job card, and
 * nothing to do follows it. There is no "Fixed" shortcut to a start or load test.
 */
import { useMemo, useState } from 'react';
import OracleSafetyWithdrawnNotice from '../OracleSafetyWithdrawnNotice';
import SafeAnswerView from './SafeAnswerView';
import { latchAnswer, latchedForRequest } from './oracleRequest';
import { useRestoredSurfaces } from './useRestoredSurfaces';
import { FAMILIES } from '@/lib/generator-oracle/diagnostics/families';
import { SCREEN_QUESTIONS, SCREEN_PREFIX, isScreenKey } from '@/lib/generator-oracle/diagnostics/safetyScreen';
import { safeAnswer, type SafeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import type { ChoiceQuestion, FaultFamily } from '@/lib/generator-oracle/diagnostics/types';

/** The family's own observations that can be answered with the set stopped. */
export function stoppedQuestions(f: FaultFamily): ChoiceQuestion[] {
  return f.questions.filter((q): q is ChoiceQuestion => q.kind === 'choice' && !q.needsRunning && !isScreenKey(q.id));
}

export function evaluateWalk(family: FaultFamily, screen: Record<string, string>, own: Record<string, string>, latched = latchedForRequest()): SafeAnswer {
  const sc: Record<string, string> = {};
  for (const [k, v] of Object.entries(screen)) sc[k.replace(SCREEN_PREFIX, '')] = v;
  return safeAnswer({ familyHint: family.id, safetyScreen: sc, familyAnswers: { [family.id]: own }, extraStops: latched });
}

export default function InteractiveTroubleshootPanel({ surface = 'interactive-troubleshoot', screenName = 'Interactive Troubleshoot' }: { surface?: string; screenName?: string }) {
  const restored = useRestoredSurfaces();
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [screen, setScreen] = useState<Record<string, string>>({});
  const [own, setOwn] = useState<Record<string, string>>({});
  const [skipped, setSkipped] = useState<string[]>([]);
  const family = FAMILIES.find((f) => f.id === familyId) ?? null;

  const state = useMemo(() => {
    if (!family) return null;
    const answer = evaluateWalk(family, screen, own);
    const nextScreen = SCREEN_QUESTIONS.find((q) => !screen[q.id]);
    const nextOwn = stoppedQuestions(family).find((q) => !own[q.id] && !skipped.includes(q.id));
    return { answer, next: answer.stopActive ? null : nextScreen ?? nextOwn ?? null };
  }, [family, screen, own, skipped]);

  if (!restored) return <OracleSafetyWithdrawnNotice surface={surface} />;

  const answerQ = (id: string, v: string) => {
    const s2 = isScreenKey(id) ? { ...screen, [id]: v } : screen;
    const o2 = isScreenKey(id) ? own : { ...own, [id]: v };
    if (isScreenKey(id)) setScreen(s2); else setOwn(o2);
    if (family) latchAnswer(evaluateWalk(family, s2, o2), screenName);
  };
  const reset = () => { setFamilyId(null); setScreen({}); setOwn({}); setSkipped([]); };

  return (
    <div data-testid={surface} className="space-y-4 rounded-xl border border-slate-700 bg-slate-900/60 p-4">
      {!family && (
        <div>
          <p className="text-sm text-slate-200">What is the set doing?</p>
          <p className="text-xs text-slate-400">The safety screen comes first. Any STOP ends the walk; nothing after a STOP asks you to start, run, crank or load the set.</p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {FAMILIES.map((f) => (
              <button key={f.id} type="button" onClick={() => setFamilyId(f.id)} className="rounded-lg border border-slate-600 px-3 py-2 text-left text-sm text-white hover:border-amber-500">{f.title}</button>
            ))}
          </div>
        </div>
      )}
      {family && state && (
        <div className="space-y-3">
          <p className="text-sm text-slate-300">Symptom: <span className="font-semibold text-white">{family.title}</span></p>
          {state.next && (
            <div data-testid="walk-question" className="rounded-lg border border-slate-600 p-3">
              <p className="text-sm text-white">{state.next.text}</p>
              {state.next.help && <p className="text-xs text-slate-400">{state.next.help}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {state.next.options.map((o) => (
                  <button key={o.value} type="button" onClick={() => answerQ(state.next!.id, o.value)} className="rounded border border-slate-500 px-3 py-1 text-xs text-white hover:border-amber-400">{o.label}</button>
                ))}
                {!isScreenKey(state.next.id) && (
                  <button type="button" onClick={() => setSkipped([...skipped, state.next!.id])} className="rounded border border-slate-700 px-3 py-1 text-xs text-slate-400">Not checked — next</button>
                )}
              </div>
            </div>
          )}
          {(state.answer.stopActive || !state.next) && <SafeAnswerView answer={state.answer} />}
          <button type="button" onClick={reset} className="text-xs text-slate-400 underline">Choose another symptom (a latched STOP stays until a clearance is recorded in Guided Diagnosis)</button>
        </div>
      )}
    </div>
  );
}
