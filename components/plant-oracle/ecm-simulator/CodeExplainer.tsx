/**
 * One fault-code answer (19 Dec 2026): what the code means, what it does to the whole machine, what to check,
 * how to erase it on the machine, and three drawings (the circuit with the test points, the effect on the
 * machine, the erase flow). Used by the simulator's code list, its display and its question box.
 */
import { FMI_TABLE, SPN_TABLE } from '@/lib/plant-oracle/j1939';
import { CHECKS, checkKindForFmi } from '@/lib/plant-oracle/engineSearch';
import {
  SENSORS, SYSTEM_EFFECT, DERATE_ON_MACHINE, CLEAR_RULES, drawKindFor, drawKindForText, systemForText, faultsForCode,
  type MachineType, type SystemId, type DrawKind,
} from '@/lib/plant-oracle/ecmSim';
import { CircuitDrawing, ClearFlowDrawing, MachineEffectDrawing } from './SimDrawings';

export interface MakerRow { make: string; set?: string; code?: string; text: string }

export function spnName(spn: number): string {
  return SENSORS.find((s) => s.spn === spn)?.name ?? SPN_TABLE.find((s) => s.spn === spn)?.name ?? `SPN ${spn}`;
}

function effectLine(spn: number | undefined, fmi: number | undefined, machine: MachineType): string {
  if (fmi === undefined) return DERATE_ON_MACHINE[machine];
  const severe = fmi === 0 || fmi === 1;
  const ranged = [15, 16, 17, 18].includes(fmi);
  const circuit = [2, 3, 4, 5, 6, 8].includes(fmi);
  const head = severe ? 'Most severe level: most engines protect themselves with a derate or a shutdown. ' : ranged ? 'A warning-level condition; often a derate follows if it persists. ' : circuit ? 'The ECM no longer trusts this signal and uses a default value; many engines derate. ' : '';
  return head + DERATE_ON_MACHINE[machine];
}

export function CodeExplainer({ spn, fmi, title, words, machine, makerRows = [], onLoad }: {
  spn?: number; fmi?: number; title?: string; words?: string; machine: MachineType; makerRows?: MakerRow[];
  onLoad?: (faultId: string) => void;
}) {
  const f = fmi !== undefined ? FMI_TABLE.find((x) => x.fmi === fmi) : undefined;
  const sensor = spn !== undefined ? SENSORS.find((s) => s.spn === spn) : undefined;
  const text = `${title ?? ''} ${words ?? ''} ${makerRows.map((r) => r.text).join(' ')}`;
  const system: SystemId = sensor?.system ?? systemForText(spn !== undefined ? `${spnName(spn)} ${text}` : text);
  const kind: DrawKind = spn !== undefined && fmi !== undefined ? (sensor ? drawKindFor(spn, fmi) : drawKindForText(`${spnName(spn)} ${f?.meaning ?? ''} ${text}`)) : drawKindForText(text);
  const checks = fmi !== undefined ? CHECKS[checkKindForFmi(fmi)] : null;
  const sims = spn !== undefined && fmi !== undefined ? faultsForCode(spn, fmi) : [];
  const head = title ?? (spn !== undefined && fmi !== undefined ? `SPN ${spn} FMI ${fmi}: ${spnName(spn)}` : 'Fault code');
  return (
    <article className="rounded-lg border border-amber-400/30 bg-slate-900/60 p-4 space-y-3" data-code-answer>
      <h4 className="text-lg font-bold text-amber-200">{head}</h4>
      {f && <p className="text-sm text-slate-200"><strong>FMI {f.fmi}:</strong> {f.meaning}. {f.plain}</p>}
      {makerRows.length > 0 && (
        <div className="text-sm">
          <p className="font-semibold text-slate-200">How the makers we hold list it</p>
          <ul className="list-disc ml-5 text-slate-300">{makerRows.slice(0, 6).map((r, i) => <li key={i}><strong>{r.make}</strong>{r.set ? ` (${r.set})` : ''}{r.code ? ` ${r.code}` : ''}: {r.text}</li>)}</ul>
        </div>
      )}
      <div className="text-sm">
        <p className="font-semibold text-slate-200">What it means for the whole machine</p>
        <p className="text-slate-300">{SYSTEM_EFFECT[system].meaning} {SYSTEM_EFFECT[system].risk}</p>
      </div>
      {checks && (
        <div className="text-sm">
          <p className="font-semibold text-slate-200">Find the cause: {checks.title}</p>
          <ol className="list-decimal ml-5 text-slate-300 space-y-1">{checks.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          {kind === 'ntc' && <p className="text-slate-300 mt-1"><strong>On a 2-wire temperature sensor</strong> there is no separate supply pin: the ECM feeds 5 V through a resistor (pull-up) onto the signal wire. With the sensor unplugged and the key on, the harness signal pin reads about 5 V; with it plugged in, the voltage falls as the engine warms. Unplugged and key off, the sensor&apos;s own resistance falls as it gets hotter: compare it with the manual&apos;s table.</p>}
        </div>
      )}
      <div className="text-sm">
        <p className="font-semibold text-slate-200">How to erase it on the machine</p>
        <ol className="list-decimal ml-5 text-slate-300 space-y-1">{CLEAR_RULES.slice(0, 4).map((s, i) => <li key={i}>{s}</li>)}</ol>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <CircuitDrawing kind={kind} />
        <MachineEffectDrawing system={system} machine={machine} effect={effectLine(spn, fmi, machine)} />
        <div className="lg:col-span-2 mx-auto w-full max-w-3xl"><ClearFlowDrawing /></div>
      </div>
      {sims.length > 0 && onLoad && (
        <div className="flex flex-wrap gap-2">
          {sims.map((s) => <button key={s.id} type="button" onClick={() => onLoad(s.id)} className="rounded bg-amber-500 px-3 py-1 text-sm font-semibold text-slate-900 hover:bg-amber-400">Practise it in the simulator: {s.title}</button>)}
        </div>
      )}
    </article>
  );
}
