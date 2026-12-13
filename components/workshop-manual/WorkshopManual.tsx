'use client';

/**
 * Workshop Manual (2026-12-13, owner directive: "these tools are supposed to help the technician
 * to repair the machines"). One component shared by the Generator, Plant & Equipment and Marine
 * Oracles: diagnose, strip down, inspect and measure, repair, assemble, test and commission, with
 * measurement calculators, workshop drawings, a 3D strip-down sequence link, reference tables
 * (terminal numbers, wire colour codes, CAN, FMI) and a printable rebuild planner.
 *
 * Every procedure is server-rendered inside <details> so the whole text is in the page HTML.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { proceduresFor, AREA_LABEL, AREA_ORDER, type Area, type Family, type Procedure } from '@/lib/workshop-manual';
import { TERMINALS, COLOUR_LETTERS, CAN, FMI_ELECTRICAL, MARINE_DC_COLOURS, MARINE_ENGINE_COLOURS } from '@/lib/workshop-manual/standards';
import Calculators from './Calculators';
import RebuildPlanner from './RebuildPlanner';
import MeasureSheet from './MeasureSheet';
import JobRecords from './JobRecords';
import DrawingsGallery from './DrawingsGallery';
import MachineDrawings from './MachineDrawings';
import ServiceSchedule from './ServiceSchedule';
import PartsRegister from './PartsRegister';
import { printPart } from './printPart';

const TITLE: Record<Family, string> = {
  generator: 'generator sets',
  plant: 'plant, tractors, combines and forklifts',
  marine: 'boats, marine engines and drives',
};

const PRINT_CSS = `@media print{body.wm-printing *{visibility:hidden!important}body.wm-printing .wm-print-target,body.wm-printing .wm-print-target *{visibility:visible!important;color:#000!important;background:#fff!important}body.wm-printing .wm-print-target{position:absolute;left:0;top:0;width:100%;padding:12px}body.wm-printing .wm-print-target img{max-width:100%;filter:none}}`;

function ProcedureView({ p, models }: { p: Procedure; models: readonly string[] }) {
  const has3d = p.model3d && models.includes(p.model3d);
  // The interactive measurement sheet and calculators mount when the procedure is opened (2026-12-14:
  // they made up two thirds of each procedure's HTML and took the plant page past 1 MB). The measurement
  // list stays in the page HTML as text.
  const [opened, setOpened] = useState(false);
  // A procedure opened before the page finished loading fires its toggle event before React listens: catch it on mount.
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (ref.current?.open) setOpened(true); }, []);
  return (
    <details ref={ref} id={`wm-${p.id}`} className="group rounded-lg border border-white/10 bg-slate-900/60 open:border-amber-400/40" data-procedure={p.id}
      onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) setOpened(true); }}>
      <summary className="cursor-pointer list-none p-4">
        <span className="text-xs uppercase tracking-wider text-amber-300">{AREA_LABEL[p.area]}</span>
        <span className="block font-semibold text-white">{p.title}</span>
        <span className="block text-sm text-gray-400">{p.when.slice(0, 3).join(' · ')}</span>
      </summary>
      <div className="space-y-4 px-4 pb-4 text-sm text-gray-200">
        <div className="grid gap-3 md:grid-cols-3">
          <div><p className="font-semibold text-white">When to use it</p><ul className="mt-1 list-disc pl-5 space-y-0.5">{p.when.map((w) => <li key={w}>{w}</li>)}</ul></div>
          <div><p className="font-semibold text-white">Tools</p><ul className="mt-1 list-disc pl-5 space-y-0.5">{p.tools.map((w) => <li key={w}>{w}</li>)}</ul></div>
          <div><p className="font-semibold text-red-300">Safety</p><ul className="mt-1 list-disc pl-5 space-y-0.5">{p.safety.map((w) => <li key={w}>{w}</li>)}</ul></div>
        </div>
        {p.stages.map((s) => (
          <div key={s.name}>
            <p className="font-semibold text-amber-200">{s.name}</p>
            <ol className="mt-1 list-decimal pl-6 space-y-1">{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>
          </div>
        ))}
        {p.measures && p.measures.length > 0 && (opened
          ? <MeasureSheet procedureId={p.id} procedureTitle={p.title} measures={p.measures} />
          : (
            <div data-measure-sheet={p.id}>
              <p className="font-semibold text-white">Measurement sheet</p>
              <ul className="mt-1 list-disc pl-5 space-y-0.5">{p.measures.map((m) => <li key={m.what}>{m.what}: {m.how}. Limit: {m.limit}.</li>)}</ul>
            </div>
          ))}
        {p.drawings && p.drawings.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {p.drawings.map((d) => (
              <figure key={d.src} className="rounded border border-white/10 bg-white p-2">
                <a href={d.src} target="_blank" rel="noopener" title="Open full size"><img src={d.src} alt={d.alt} loading="lazy" className="w-full h-auto" /></a>
                <figcaption className="mt-1 text-xs text-slate-700">{d.alt}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {p.calcs && p.calcs.length > 0 && opened && <div className="print:hidden"><p className="mb-2 font-semibold text-white">Calculators</p><Calculators ids={p.calcs} /></div>}
        <div>
          <p className="font-semibold text-white">Mistakes that cause repeat failures</p>
          <ul className="mt-1 list-disc pl-5 space-y-0.5">{p.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
        <div className="flex flex-wrap gap-3 print:hidden">
          {has3d && <a href={`#view-${p.model3d}`} className="rounded border border-amber-400/50 px-3 py-1.5 text-amber-200 hover:bg-amber-400/10">Open the 3D strip-down</a>}
          <button type="button" className="rounded border border-white/15 px-3 py-1.5 text-gray-200 hover:border-amber-400" onClick={(e) => printPart((e.currentTarget.closest('details') as HTMLElement) ?? null)}>Print this procedure</button>
        </div>
        <p className="text-xs text-gray-500">Limits marked &quot;maker&apos;s&quot; come from the machine&apos;s own workshop manual for that model and serial number; enter them once in the measurement sheet (remembered for that make and model) and in the calculators. Published standard values are given where a standard sets them.</p>
      </div>
    </details>
  );
}

function RefTable({ title, head, rows }: { title: string; head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded border border-white/10 bg-slate-900/60 p-3">
      <p className="font-semibold text-white">{title}</p>
      <table className="mt-2 w-full text-left text-sm text-gray-200">
        <thead><tr className="text-xs text-gray-400">{head.map((h) => <th key={h} className="p-1">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.join('|')} className="border-t border-white/10 align-top">{r.map((c, i) => <td key={i} className={`p-1 ${i === 0 ? 'font-mono text-amber-200' : ''}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export interface WorkshopManualProps {
  family: Family;
  /** 3D model ids available in this page's viewer (links go to #view-<id>). */
  models?: readonly string[];
}

export default function WorkshopManual({ family, models = [] }: WorkshopManualProps) {
  const all = useMemo(() => proceduresFor(family), [family]);
  const areas = useMemo(() => AREA_ORDER.filter((a) => all.some((p) => p.area === a)), [all]);
  const [area, setArea] = useState<Area | 'all'>('all');
  const [q, setQ] = useState('');
  const [planner, setPlanner] = useState(false);
  const plannerRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (plannerRef.current?.open) setPlanner(true); }, []);
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((p) => (area === 'all' || p.area === area) && (!words.length || words.every((w) => JSON.stringify(p).toLowerCase().includes(w))));
  }, [all, area, q]);

  // A link to #wm-<id> (from the Ask the Oracle box or a shared URL) clears the filters,
  // opens that procedure and scrolls to it.
  useEffect(() => {
    const open = () => {
      const h = decodeURIComponent(window.location.hash.slice(1));
      if (!h.startsWith('wm-') || !all.some((p) => `wm-${p.id}` === h)) return;
      setArea('all'); setQ('');
      requestAnimationFrame(() => {
        const el = document.getElementById(h);
        if (el instanceof HTMLDetailsElement) { el.open = true; el.scrollIntoView({ block: 'start' }); }
      });
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [all]);

  return (
    <div className="space-y-6">
      <style>{PRINT_CSS}</style>
      <p className="max-w-4xl text-gray-300">
        Step-by-step workshop procedures for {TITLE[family]}: what to test before you strip anything, the strip-down order, what to measure and how to judge it,
        the repair, the assembly order and torque practice, and the test and commissioning checks. Each has a measurement sheet, calculators that do the
        arithmetic, workshop drawings and, where there is one, a 3D model that comes apart step by step. {all.length} procedures.
      </p>
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filter procedures">
        <button type="button" onClick={() => setArea('all')} className={`rounded-full px-3 py-1 text-sm ${area === 'all' ? 'bg-amber-400 text-slate-950' : 'border border-white/15 text-gray-200'}`}>All</button>
        {areas.map((a) => (
          <button key={a} type="button" onClick={() => setArea(a)} className={`rounded-full px-3 py-1 text-sm ${area === a ? 'bg-amber-400 text-slate-950' : 'border border-white/15 text-gray-200'}`}>{AREA_LABEL[a]}</button>
        ))}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: clutch, bearing, sensor, CAN…" aria-label="Search the workshop manual"
          className="ml-auto w-64 rounded border border-white/15 bg-slate-900 px-3 py-1.5 text-sm text-white" />
      </div>
      <div className="space-y-3">
        {shown.map((p) => <ProcedureView key={p.id} p={p} models={models} />)}
        {shown.length === 0 && <p className="text-gray-400">No procedure matches. Try another word.</p>}
      </div>

      <div id="workshop-drawings">
        <h3 className="text-xl font-bold text-white mb-1">Labelled workshop drawings</h3>
        <p className="mb-3 max-w-4xl text-sm text-gray-400">Sections, exploded views with numbered parts lists, and general arrangements with every part named. Tap a drawing to open it full size, zoom in or print it. The same drawings appear inside the procedures they belong to.</p>
        <DrawingsGallery family={family} />
      </div>

      <div id="machine-electrical-drawings">
        <h3 className="text-xl font-bold text-white mb-1">Electrical schematics, harness routes and sensor locations, by machine</h3>
        <p className="mb-3 max-w-4xl text-sm text-gray-400">For each machine type: the electrical schematic with numbered current paths and a component list, and a drawing of where every harness runs and where each sensor, switch, solenoid and control unit sits, with how to check it. These are typical for the machine type. Fuse ratings, wire colours, connector pins and exact positions differ by make and model, so confirm them on the machine&apos;s own diagram before cutting or joining a wire. Open the PNG to view, or the vector SVG to zoom and print.</p>
        <MachineDrawings family={family} />
      </div>

      <div>
        <h3 className="text-xl font-bold text-white mb-3">Wiring reference: terminal numbers, colour codes, CAN and fault modes</h3>
        <div className="grid gap-4 lg:grid-cols-2">
          <RefTable title="Terminal numbers on schematics, relays, starters and alternators" head={['Terminal', 'Meaning']} rows={TERMINALS.value.map((t) => [t.t, t.meaning])} />
          <RefTable title="Wire colour letters on machine wiring diagrams (always read the diagram's own key)" head={['Code', 'Colour']} rows={[...COLOUR_LETTERS.value.map((c) => [c.code, c.colour]), ['W/R', 'Two letters: base colour, then stripe (white with red stripe)'], ['0.85, 1.25…', 'Number after the colour: cross-section in mm²']]} />
          <RefTable title="CAN (J1939) network values" head={['Check', 'Value']} rows={[
            ['Terminators', `${CAN.value.terminatorOhm} Ω at each end of the backbone`],
            ['CAN_H to CAN_L, power off', `about ${CAN.value.busOhm} Ω`],
            ['Each line at rest, key on', `about ${CAN.value.recessiveV} V`],
            ['Dominant (scope)', `CAN_H about ${CAN.value.dominantHighV} V, CAN_L about ${CAN.value.dominantLowV} V`],
            ['Wire colours', CAN.value.colours],
          ]} />
          <RefTable title="Fault mode (FMI) numbers that point to wiring" head={['FMI', 'Meaning']} rows={Object.entries(FMI_ELECTRICAL.value).map(([k, m]) => [k, m])} />
          {family === 'marine' && (
            <>
              <RefTable title="Boat DC wiring colours" head={['Colour', 'Use']} rows={MARINE_DC_COLOURS.value.map((c) => [c.colour, c.use])} />
              <RefTable title="Marine engine and accessory wiring colours" head={['Colour', 'Circuit: use']} rows={MARINE_ENGINE_COLOURS.value.map((c) => [c.colour, `${c.item}: ${c.use}`])} />
            </>
          )}
        </div>
      </div>

      <div id="service-schedules">
        <h3 className="text-xl font-bold text-white mb-1">Planned maintenance schedules by machine type</h3>
        <p className="mb-3 max-w-4xl text-sm text-gray-400">What to do at every shift, every week and at each service level, for each machine type. Enter the hour meter and the maker&apos;s interval for each level from the operator&apos;s manual and the sheet shows when each level is next due. Print it for the machine file.</p>
        <ServiceSchedule family={family} />
      </div>

      <div>
        <h3 className="text-xl font-bold text-white mb-1">Rebuild planner: job card, strip-down sheet and torque log</h3>
        <p className="mb-3 max-w-4xl text-sm text-gray-400">For a whole-machine rebuild: every major assembly in strip-down order with a tag number, what to record, its condition and your measurements. Assembly is the reverse order. Saved in this browser; print it for the job file.</p>
        <details ref={plannerRef} className="rounded-lg border border-white/10 bg-black/20 p-3" onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) setPlanner(true); }}>
          <summary className="cursor-pointer font-semibold text-amber-200">Open the rebuild planner</summary>
          {planner && <div className="mt-3"><RebuildPlanner family={family} /></div>}
        </details>
      </div>

      <div id="parts-register">
        <h3 className="text-xl font-bold text-white mb-1">Parts register: request the parts you need</h3>
        <p className="mb-3 max-w-4xl text-sm text-gray-400">The parts we supply and fit, by system, and what to send so the right part is found the first time. Part numbers change with the serial number and engine build, so we confirm them from the maker&apos;s parts list for your machine rather than list them here.</p>
        <PartsRegister family={family} />
      </div>

      <div id="job-records">
        <h3 className="text-xl font-bold text-white mb-1">Job records and spec book</h3>
        <p className="mb-3 max-w-4xl text-sm text-gray-400">Every measurement sheet you save, with its PASS and FAIL results, and the maker&apos;s figures you have entered for each make and model. Download them for the job file, or back them up and move them to another phone or the workshop computer.</p>
        <JobRecords />
      </div>
    </div>
  );
}
