'use client';

/**
 * Diagnostic Assistant, restored 2026-11-29 (review S1, S6, S10-S13): Describe Symptoms,
 * Visual Checklist (photo + description), Readings Analysis and Tech Input.
 *
 * Every answer comes from the server routes, which run the guided engine's STOP pre-check
 * first and the output guard after any AI model (lib/generator-oracle/safety). This panel
 * sends the STOPs latched in this browser with each request and latches every STOP it gets,
 * so a STOP raised here holds Guided Diagnosis and the job card, and a later milder question
 * never replaces it. When the kill switch is off the routes answer 503 and this panel shows
 * the withdrawal notice.
 */
import { useState } from 'react';
import OracleSafetyWithdrawnNotice from '../OracleSafetyWithdrawnNotice';
import SafeAnswerView from './SafeAnswerView';
import { latchAnswer, postOracle } from './oracleRequest';
import { useRestoredSurfaces } from './useRestoredSurfaces';
import type { SafeAnswer } from '@/lib/generator-oracle/safety/safeAnswer';
import type { GuardedModelResult } from '@/lib/generator-oracle/safety/generative';
import { SCREEN_QUESTIONS, SCREEN_PREFIX } from '@/lib/generator-oracle/diagnostics/safetyScreen';
import { LIMIT_CLASS_OPTIONS } from '@/lib/generator-oracle/diagnostics/types';
import { UNIT_OPTIONS } from '@/lib/generator-oracle/diagnostics/units';

export type AssistantMode = 'symptoms' | 'visual' | 'readings' | 'techinput';

type Reply = { answer: SafeAnswer; model?: GuardedModelResult | null; source?: string; fallbackReason?: string | null; photoNote?: string };

const SCREEN_NAME: Record<AssistantMode, string> = { symptoms: 'Describe Symptoms', visual: 'Visual Checklist', readings: 'Readings Analysis', techinput: 'Tech Input' };
const MAX_PHOTO = 7 * 1024 * 1024;

/** Readings offered on the form: key, label, unit kind ('pressure' | 'temperature' | fixed unit text), and its OEM limit key. */
const READINGS: Array<{ key: string; label: string; unit: 'pressure' | 'temperature' | string; limit?: { key: string; label: string } }> = [
  { key: 'oilPressure', label: 'Oil pressure', unit: 'pressure', limit: { key: 'oilPressureMin', label: 'OEM minimum oil pressure at this speed' } },
  { key: 'oilTemp', label: 'Oil temperature', unit: 'temperature', limit: { key: 'oilTempMax', label: 'OEM maximum oil temperature' } },
  { key: 'coolantTemp', label: 'Coolant temperature', unit: 'temperature', limit: { key: 'coolantTempMax', label: 'OEM high coolant temperature limit' } },
  { key: 'engineSpeed', label: 'Highest engine speed seen or logged', unit: 'rpm', limit: { key: 'overspeedTrip', label: 'Overspeed trip setting (settings sheet)' } },
  { key: 'chargingVoltage', label: 'Battery voltage with the engine running', unit: 'V', limit: { key: 'chargingVoltageMax', label: 'Highest regulated charging voltage (alternator manual)' } },
  { key: 'batteryRestVoltage', label: 'Battery voltage at rest (engine off)', unit: 'V' },
  { key: 'loadPercent', label: 'Load', unit: '% of rating' },
];

type Field = { value: string; unit: string };
type LimitField = Field & { classification: string; source: string };

function AssetCardFields({ card, setCard }: { card: Record<string, string>; setCard: (c: Record<string, string>) => void }) {
  return (
    <details className="rounded-lg border border-slate-700 p-3 text-xs text-slate-300">
      <summary className="cursor-pointer">Asset card (optional — needed only for the AI notes; make, model, controller, serial, firmware)</summary>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-5">
        {['make', 'model', 'controller', 'serial', 'firmware'].map((k) => (
          <input key={k} aria-label={`Asset ${k}`} placeholder={k} value={card[k] ?? ''} onChange={(e) => setCard({ ...card, [k]: e.target.value })} className="rounded bg-slate-800 px-2 py-1 text-white" />
        ))}
      </div>
    </details>
  );
}

export default function DiagnosticAssistantPanel({ mode }: { mode: AssistantMode }) {
  const restored = useRestoredSurfaces();
  const [text, setText] = useState('');
  const [card, setCard] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [readings, setReadings] = useState<Record<string, Field>>({});
  const [limits, setLimits] = useState<Record<string, LimitField>>({});
  const [screen, setScreen] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [withdrawn, setWithdrawn] = useState(false);

  if (!restored || withdrawn) return <OracleSafetyWithdrawnNotice surface={`diagnostic-assistant-${mode}`} />;

  const fullCard = ['make', 'model', 'controller', 'serial', 'firmware'].every((k) => (card[k] ?? '').trim()) ? card : undefined;

  async function submit() {
    setBusy(true); setError(null);
    try {
      let r;
      if (mode === 'symptoms') r = await postOracle<Reply>('/api/generator-oracle/expert-chat', { messages: [{ role: 'user', content: text }], ...(fullCard ? { assetCard: fullCard } : {}) });
      else if (mode === 'visual') r = await postOracle<Reply>('/api/generator-oracle/ai-visual-diagnose', { symptom: text, ...(photo ? { image: photo } : {}), ...(fullCard ? { assetCard: fullCard } : {}) });
      else {
        const rd: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(readings)) if (v.value.trim()) rd[k] = { value: v.value, unit: v.unit };
        const lm: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(limits)) if (v.value.trim()) lm[k] = { value: v.value, unit: v.unit, classification: v.classification, source: v.source };
        const sc: Record<string, string> = {};
        for (const [k, v] of Object.entries(screen)) if (v) sc[k.replace(SCREEN_PREFIX, '')] = v;
        if (!Object.keys(rd).length) { setError('Enter at least one reading.'); return; }
        r = await postOracle<Reply>('/api/generator-oracle/ai-diagnose', { readings: rd, limits: lm, safetyScreen: sc, notes: text });
      }
      if (r.withdrawn) { setWithdrawn(true); return; }
      if (!r.ok || !(r.data as Reply).answer) { setError((r.data as { message?: string }).message ?? 'The answer could not be produced. Try again, or use Fault Center → Guided Diagnosis.'); return; }
      latchAnswer(r.data.answer, SCREEN_NAME[mode]);
      setReply(r.data);
    } catch {
      setError('No connection to the server. Nothing was checked: if the set shows any alarm, treat it as a STOP and consult a qualified technician.');
    } finally { setBusy(false); }
  }

  function onPhoto(f: File | undefined) {
    setPhotoError(null); setPhoto(null);
    if (!f) return;
    if (f.size > MAX_PHOTO) { setPhotoError('The photo is larger than 7 MB; choose a smaller one.'); return; }
    const fr = new FileReader();
    fr.onload = () => setPhoto(String(fr.result));
    fr.readAsDataURL(f);
  }

  const unitChoices = (u: string) => (u === 'pressure' ? UNIT_OPTIONS.pressure : u === 'temperature' ? UNIT_OPTIONS.temperature : null);
  const canSend = !busy && (mode === 'readings' || mode === 'techinput' ? true : mode === 'visual' ? !!(text.trim() || photo) : !!text.trim());

  return (
    <div data-testid={`assistant-${mode}`} className="space-y-4 rounded-xl border border-slate-700 bg-slate-900/60 p-4">
      <p className="text-xs text-slate-400">
        Every answer is checked by the guided engine first: a STOP condition is shown first and nothing to do is given after it. Checks that need the engine running are only offered in Fault Center → Guided Diagnosis, after its safety screen.
      </p>
      {(mode === 'symptoms' || mode === 'visual') && (
        <label className="block text-sm text-slate-200">
          {mode === 'symptoms' ? 'What is the set doing? (symptoms, alarm text, what you see, hear or smell)' : 'Describe what the photo shows (what you see, hear or smell, and any alarm text)'}
          <textarea aria-label="Description" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={4000} className="mt-1 w-full rounded-lg bg-slate-800 p-2 text-white" />
        </label>
      )}
      {mode === 'visual' && (
        <div className="text-sm text-slate-200">
          <label className="block">Photo (optional; analysed only when an AI vision model is configured)
            <input aria-label="Photo" type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} className="mt-1 block text-xs" />
          </label>
          {photoError && <p className="text-xs text-red-300">{photoError}</p>}
        </div>
      )}
      {(mode === 'readings' || mode === 'techinput') && (
        <div className="space-y-3 text-sm text-slate-200">
          <fieldset className="rounded-lg border border-slate-700 p-3">
            <legend className="px-1 text-xs text-slate-400">Safety screen (answer with the set stopped; any “Yes” is a STOP)</legend>
            {SCREEN_QUESTIONS.map((q) => (
              <label key={q.id} className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs">{q.text.replace(/^Safety screen: /, '')}</span>
                <select aria-label={q.text} value={screen[q.id] ?? ''} onChange={(e) => setScreen({ ...screen, [q.id]: e.target.value })} className="rounded bg-slate-800 px-2 py-1 text-xs text-white">
                  <option value="">—</option>
                  {q.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
            ))}
          </fieldset>
          {READINGS.map((r) => {
            const units = unitChoices(r.unit);
            const v = readings[r.key] ?? { value: '', unit: '' };
            const L = r.limit ? limits[r.limit.key] ?? { value: '', unit: '', classification: '', source: '' } : null;
            return (
              <div key={r.key} className="rounded-lg border border-slate-800 p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs">{r.label}
                    <input aria-label={r.label} inputMode="decimal" value={v.value} onChange={(e) => setReadings({ ...readings, [r.key]: { ...v, value: e.target.value } })} className="ml-2 w-24 rounded bg-slate-800 px-2 py-1 text-white" />
                  </label>
                  {units ? (
                    <select aria-label={`${r.label} unit`} value={v.unit} onChange={(e) => setReadings({ ...readings, [r.key]: { ...v, unit: e.target.value } })} className="rounded bg-slate-800 px-2 py-1 text-xs text-white">
                      <option value="">unit…</option>{units.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  ) : <span className="text-xs text-slate-400">{r.unit}</span>}
                </div>
                {r.limit && L && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <label>{r.limit.label} (from the manual for this machine)
                      <input aria-label={r.limit.label} inputMode="decimal" value={L.value} onChange={(e) => setLimits({ ...limits, [r.limit!.key]: { ...L, value: e.target.value } })} className="ml-2 w-24 rounded bg-slate-800 px-2 py-1 text-white" />
                    </label>
                    {units && (
                      <select aria-label={`${r.limit.label} unit`} value={L.unit} onChange={(e) => setLimits({ ...limits, [r.limit!.key]: { ...L, unit: e.target.value } })} className="rounded bg-slate-800 px-2 py-1 text-white">
                        <option value="">unit…</option>{units.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    )}
                    <select aria-label={`${r.limit.label} classification`} value={L.classification} onChange={(e) => setLimits({ ...limits, [r.limit!.key]: { ...L, classification: e.target.value } })} className="rounded bg-slate-800 px-2 py-1 text-white">
                      <option value="">classification…</option>{LIMIT_CLASS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <input aria-label={`${r.limit.label} source`} placeholder="source (manual, revision, page)" value={L.source} onChange={(e) => setLimits({ ...limits, [r.limit!.key]: { ...L, source: e.target.value } })} className="w-56 rounded bg-slate-800 px-2 py-1 text-white" />
                  </div>
                )}
              </div>
            );
          })}
          <p className="text-xs text-slate-400">Readings are compared only with the limits you enter from the manual, with their classification and source. Without a limit nothing is judged (per OEM manual — NOT VERIFIED). A pressure or temperature without its unit is refused and treated as reaching its limit.</p>
        </div>
      )}
      {(mode === 'symptoms' || mode === 'visual') && <AssetCardFields card={card} setCard={setCard} />}
      <button type="button" onClick={submit} disabled={!canSend} className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Checking…' : 'Check'}</button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {reply && (
        <SafeAnswerView
          answer={reply.answer}
          model={reply.model ?? null}
          extra={<>
            {reply.photoNote && <p className="text-xs text-amber-200">{reply.photoNote}</p>}
            {reply.fallbackReason && <p className="text-[11px] text-slate-500">Answered by the rule-based guided engine. {reply.fallbackReason}</p>}
          </>}
        />
      )}
    </div>
  );
}
