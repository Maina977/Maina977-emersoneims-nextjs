/**
 * Basic insulation level (BIL) and lightning impulse coordination sheet (owner 2026-12-16). Original drawings:
 * the 1.2/50 µs impulse computed from its double-exponential (front and tail times checked in the test),
 * coordination bars and a pole-mounted transformer with arresters. Levels from IEC 60071-1; margin per IEEE C62.22.
 */
import { impulse, IEC60071_LEVELS, protectiveRatio } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Panel, PeWire, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, COPPER, SPDRED, MUTED,
  Flow,
} from './SheetParts';

export const BIL_EXAMPLE = { system: 33, bil: 170, upl: 108 } as const;

function pts(t0: number, t1: number, n: number, x0: number, sx: number, y0: number, sy: number): string {
  const out: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    out.push(`${(x0 + (t - t0) * sx).toFixed(1)},${(y0 - impulse(t) * sy).toFixed(1)}`);
  }
  return out.join(' ');
}

function Drawing1() {
  const id = 'eq-bil';
  const e = BIL_EXAMPLE;
  const kv = (v: number) => 400 - v * 1.4;
  return (
    <Drawing id={id} w={1000} h={470} anim title="The standard lightning impulse and how an arrester protects transformer insulation"
      caption="Left: the standard 1.2/50 µs lightning impulse: it rises to its crest in about 1.2 µs (front time, measured from 30 % and 90 % points) and falls to half its crest at 50 µs. The inset enlarges the first 5 µs. Middle: the arrester limits the surge to its protection level; the insulation's BIL must sit above that by a safety margin. Right: arresters on a pole-mounted transformer, connected with short leads straight to the HV terminals and to the tank earth. The moving marks show a surge arriving on the line and the arrester sending it through the tank earth to ground, instead of through the winding insulation.">
      <Panel x={20} y={24} w={420} h={430} t="Standard impulse 1.2/50 µs" />
      <line x1={60} y1={400} x2={425} y2={400} stroke={INK} markerEnd={`url(#${id}-ar)`} />
      <line x1={60} y1={400} x2={60} y2={110} stroke={INK} markerEnd={`url(#${id}-ar)`} />
      {[0.5, 1].map((v) => <g key={v}><line x1={60} y1={400 - v * 260} x2={420} y2={400 - v * 260} stroke={STEEL2} strokeDasharray="4 4" /><Tx x={54} y={404 - v * 260} t={v.toFixed(1)} fs={11} a="end" /></g>)}
      {[0, 25, 50, 75, 100].map((t) => <Tx key={t} x={60 + t * 3.5} y={418} t={`${t}`} fs={11} />)}
      <Tx x={410} y={438} t="t (µs)" fs={11} c={MUTED} />
      <Tx x={70} y={118} t="V / crest" fs={11} c={MUTED} a="start" />
      <polyline points={pts(0, 100, 400, 60, 3.5, 400, 260)} fill="none" stroke={SPDRED} strokeWidth={2.6} />
      <line x1={60 + 50 * 3.5} y1={270} x2={60 + 50 * 3.5} y2={400} stroke={MUTED} strokeDasharray="4 3" />
      <Tx x={60 + 50 * 3.5 + 6} y={372} t="half value at 50 µs" fs={11} a="start" c={MUTED} />
      {/* inset */}
      <rect x={240} y={128} width={190} height={110} fill="#fff" stroke={STEEL3} />
      <polyline points={pts(0, 5, 100, 250, 34, 225, 84)} fill="none" stroke={SPDRED} strokeWidth={2} />
      <line x1={250} y1={225} x2={424} y2={225} stroke={INK} />
      {[0.3, 0.9].map((v) => <g key={v}><line x1={250} y1={225 - v * 84} x2={424} y2={225 - v * 84} stroke={STEEL2} strokeDasharray="3 3" /><Tx x={422} y={221 - v * 84} t={`${v * 100} %`} fs={9} a="end" c={MUTED} /></g>)}
      <Tx x={334} y={140} t="first 5 µs: front ≈ 1.2 µs" fs={10} b />
      {[0, 1, 2, 3, 4, 5].map((t) => <Tx key={t} x={250 + t * 34} y={236} t={`${t}`} fs={9} c={MUTED} />)}

      <Panel x={460} y={24} w={250} h={430} t="Coordination" />
      <line x1={490} y1={400} x2={690} y2={400} stroke={INK} />
      <rect x={510} y={kv(e.upl)} width={60} height={e.upl * 1.4} fill="#fca5a5" stroke={INK} />
      <rect x={610} y={kv(e.bil)} width={60} height={e.bil * 1.4} fill="#86efac" stroke={INK} />
      <Tx x={540} y={kv(e.upl) - 8} t={`${e.upl} kV`} fs={13} b />
      <Tx x={640} y={kv(e.bil) - 8} t={`${e.bil} kV`} fs={13} b />
      <Tx x={540} y={418} t="Arrester" fs={12} b />
      <Tx x={540} y={433} t="protection level" fs={10} c={MUTED} />
      <Tx x={640} y={418} t="Transformer" fs={12} b />
      <Tx x={640} y={433} t="BIL (LIWL)" fs={10} c={MUTED} />
      <line x1={575} y1={kv(e.upl)} x2={604} y2={kv(e.upl)} stroke={MUTED} strokeDasharray="3 3" />
      <line x1={590} y1={kv(e.upl)} x2={590} y2={kv(e.bil)} stroke={INK} markerStart={`url(#${id}-ar)`} markerEnd={`url(#${id}-ar)`} />
      <Tx x={586} y={kv(e.bil) + 44} t="margin" fs={11} a="end" b />

      {/* pole-mounted transformer */}
      <Panel x={730} y={24} w={255} h={430} t="On the pole" />
      <rect x={846} y={50} width={14} height={400} fill="#a16207" />
      <rect x={760} y={80} width={190} height={10} fill={STEEL3} stroke={INK} />
      {[780, 853, 926].map((x) => <g key={x}><rect x={x - 6} y={64} width={12} height={16} fill="#78350f" /><line x1={x} y1={64} x2={x} y2={50} stroke={INK} strokeWidth={2} /></g>)}
      <rect x={780} y={250} width={146} height={120} rx={6} fill={STEEL} stroke={INK} strokeWidth={1.5} />
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={784 + k * 24} y={262} width={14} height={96} fill={STEEL2} stroke={STEEL3} />)}
      {[800, 853, 906].map((x, i) => (
        <g key={x}>
          <rect x={x - 5} y={210} width={10} height={40} fill="#7c2d12" />
          {[0, 1, 2].map((k) => <ellipse key={k} cx={x} cy={216 + k * 12} rx={10} ry={4} fill="#b45309" />)}
          <path d={`M${[780, 853, 926][i]},80 C${[780, 853, 926][i]},140 ${x},160 ${x},210`} stroke={INK} strokeWidth={2} fill="none" />
          <rect x={x + 14} y={170} width={10} height={44} fill="#4b5563" />
          {[0, 1, 2, 3].map((k) => <ellipse key={k} cx={x + 19} cy={176 + k * 10} rx={9} ry={3} fill="#9ca3af" />)}
          <line x1={x + 19} y1={170} x2={x + 2} y2={206} stroke={INK} strokeWidth={1.5} />
          <line x1={x + 19} y1={214} x2={x + 19} y2={250} stroke={COPPER} strokeWidth={2} />
        </g>
      ))}
      <PeWire d="M926,320 C960,330 960,420 960,450" w={4} />
      {[800, 853, 906].map((x, i) => <Flow key={`f${x}`} c={SPDRED} w={2} d={`M${[780, 853, 926][i]},64 L${[780, 853, 926][i]},80 C${[780, 853, 926][i]},140 ${x},160 ${x},206 M${x + 2},206 L${x + 19},170 L${x + 19},250`} />)}
      <Flow c={SPDRED} w={2} d="M926,320 C960,330 960,420 960,450" />
      <Callout id={id} x={812} y={190} tx={760} ty={150} t={'Arrester'} a="end" />
      <Callout id={id} x={800} y={222} tx={760} ty={210} t={'HV bushing'} a="end" />
      <Callout id={id} x={780} y={320} tx={760} ty={300} t={'Tank'} a="end" />
      <Callout id={id} x={960} y={420} tx={950} ty={448} t={'Earth'} a="end" />
    </Drawing>
  );
}

export default function BilSheet() {
  const e = BIL_EXAMPLE;
  const pr = protectiveRatio(e.bil, e.upl);
  return (
    <Sheet id="bil-coordination" title="Basic insulation level (BIL) and lightning impulse coordination" sub="Why the arrester must clamp well below the insulation's withstand">
      <Drawing1 />
      <Grid>
        <Card title="Concept" tone="blue">
          <p><strong>BIL</strong> (IEC: rated lightning impulse withstand voltage, LIWL) is the crest value of a standard 1.2/50 µs impulse the insulation must survive without breakdown. Every item on a network (transformer, switchgear, cable terminations, instrument transformers) has one, chosen from the standard list for its highest voltage U<sub>m</sub>.</p>
          <p>A surge arrester limits incoming surges to its <strong>lightning impulse protection level</strong>; coordination means keeping that level well below the lowest BIL it protects.</p>
        </Card>
        <Card title="Standard levels (IEC 60071-1)" tone="amber">
          <Rows head={['System (kV)', 'Um (kV rms)', 'Power-frequency withstand (kV rms)', 'Lightning impulse withstand, list 1 / list 2 (kV peak)']} rows={IEC60071_LEVELS.map((l) => [l.system, l.um, l.pfw, l.liwl.join(' / ')])} />
          <p className="text-sm text-slate-600">Kenya&apos;s distribution runs at 11 kV and 33 kV. The value for a given transformer is on its rating plate (for example LI 75 kV at 11 kV, LI 170 kV at 33 kV).</p>
        </Card>
        <Card title="Worked example" tone="green">
          <p>{e.system} kV transformer, U<sub>m</sub> 36 kV, BIL {e.bil} kV. Arrester datasheet protection level at 10 kA: {e.upl} kV (example value).</p>
          <Formula>Protective ratio = BIL / U<sub>pl</sub> = {e.bil} / {e.upl} = {f(pr, 2)}</Formula>
          <p>Margin {f((pr - 1) * 100, 0)} %, above the 20 % minimum of IEEE C62.22 (ratio ≥ 1.20). The margin covers the extra voltage on the arrester leads and the distance to the terminals.</p>
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'Mount arresters as close to the protected terminals as possible, with short straight leads: distance adds voltage at the transformer.',
            'Bond the arrester earth to the transformer tank and a low-resistance earth electrode.',
            'Choose the arrester\'s continuous operating voltage for the system and its earthing (an arrester rated too low fails at the first earth fault).',
            'After a lightning season, check arresters for cracked housings and disconnector operation; a failed arrester protects nothing.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
