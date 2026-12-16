/**
 * Motor starter sheet (owner 2026-12-16: "this kind of drawings ... with animations"). Original drawings: star-delta
 * power circuit with the star and delta stages animated, the star-delta control ladder with its timer, and a
 * forward/reverse control ladder with interlocks and indicator lamps. Worked example from
 * lib/reference/equipmentCalcs.ts (starDelta); the motor figures are illustrative and labelled so.
 */
import type { ReactNode } from 'react';
import { starDelta } from '@/lib/reference/equipmentCalcs';
import { Sheet, Drawing, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, MUTED, L1, L2, L3 } from './SheetParts';

export const STARTER_EXAMPLE = { kW: 30, flc: 57, ratio: 7, v: 400 } as const;
const PH = [L1, L2, L3];
const ON = '#16a34a';

function Over({ d, c, w = 3 }: { d: string; c: string; w?: number }) {
  return <g fill="none" strokeLinejoin="round"><path d={d} stroke="#fff" strokeWidth={w + 6} /><path d={d} stroke={c} strokeWidth={w} /></g>;
}
/** Three-pole contactor (vertical), contacts between y and y+40. */
function Contactor({ xs, y, name, cls }: { xs: number[]; y: number; name: string; cls?: string }) {
  return (
    <g>
      <rect x={xs[0] - 16} y={y - 8} width={xs[2] - xs[0] + 32} height={56} rx={4} fill="#fff" stroke={INK} strokeDasharray="5 4" />
      {cls && <rect x={xs[0] - 16} y={y - 8} width={xs[2] - xs[0] + 32} height={56} rx={4} fill={ON} opacity={0.22} className={cls} />}
      {xs.map((x) => <g key={x}><line x1={x} y1={y} x2={x} y2={y + 12} stroke={INK} strokeWidth={2} /><line x1={x} y1={y + 12} x2={x + 10} y2={y + 30} stroke={INK} strokeWidth={2} /><line x1={x} y1={y + 30} x2={x} y2={y + 40} stroke={INK} strokeWidth={2} /></g>)}
      <line x1={xs[0] + 5} y1={y + 22} x2={xs[2] + 5} y2={y + 22} stroke={INK} strokeDasharray="3 3" />
      <Tx x={xs[0] - 22} y={y + 26} t={name} fs={13} b a="end" />
    </g>
  );
}

function Power() {
  const id = 'eq-sd';
  const a = [180, 210, 240], b = [560, 590, 620], c = [760, 790, 820];
  const bus = [40, 62, 84];
  const row1 = [360, 410, 460], row2 = [360, 410, 460]; // U1 V1 W1 / W2 U2 V2
  const r1y = 432, r2y = 476;
  const km1Down = [400, 385, 370], km2Down = [520, 510, 500], km3Tap = [482, 466, 450];
  return (
    <Drawing id={id} w={1000} h={560} anim title="Star-delta starter: power circuit"
      caption="KM1 (main) feeds U1, V1, W1 through the overload relay. At start KM3 (star) joins W2, U2 and V2 together, so each winding gets 400 / √3 = 231 V; after the timer KM3 opens and KM2 (delta) connects W2, U2 and V2 to L1, L2 and L3, giving each winding the full 400 V. KM2 and KM3 must never be closed together: they are interlocked electrically and mechanically. The green shading shows which contactor is closed (animated: star, then delta).">
      {bus.map((y, i) => <g key={y}><line x1={40} y1={y} x2={960} y2={y} stroke={PH[i]} strokeWidth={4} /><Tx x={32} y={y + 5} t={`L${i + 1}`} fs={13} b a="end" /></g>)}
      {/* MCCB */}
      <rect x={160} y={104} width={100} height={40} rx={4} fill="#fff" stroke={INK} strokeDasharray="5 4" />
      <Tx x={150} y={130} t="MCCB" fs={13} b a="end" />
      {a.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={bus[i]} r={4} fill={INK} />
          <path d={`M${x},${bus[i]} L${x},112 M${x},112 L${x + 9},132 M${x},134 L${x},146`} stroke={PH[i]} strokeWidth={3} fill="none" />
          <path d={`M${x},146 L${x},180`} stroke={PH[i]} strokeWidth={3} />
        </g>
      ))}
      {/* taps to KM2 */}
      {a.map((x, i) => <g key={`t${x}`}><circle cx={x} cy={152 + i * 8} r={4} fill={INK} /><Over d={`M${x},${152 + i * 8} L${b[i]},${152 + i * 8} L${b[i]},180`} c={PH[i]} /></g>)}
      <Contactor xs={a} y={188} name="KM1" />
      <Contactor xs={b} y={188} name="KM2 delta" cls="eqa-p2" />
      {/* overload relay */}
      <rect x={160} y={250} width={100} height={36} rx={4} fill="#fff" stroke={INK} />
      {a.map((x, i) => <g key={`o${x}`}><path d={`M${x},228 L${x},252 M${x},252 l-6,6 l12,6 l-12,6 l12,6 l-6,6 L${x},300`} stroke={PH[i]} strokeWidth={2.4} fill="none" /></g>)}
      <Tx x={150} y={274} t="OLR" fs={13} b a="end" />
      {/* KM1 to U1 V1 W1 */}
      {a.map((x, i) => <path key={`k${x}`} d={`M${x},300 L${x},${km1Down[i]} L${row1[i]},${km1Down[i]} L${row1[i]},${r1y - 8}`} stroke={PH[i]} strokeWidth={3} fill="none" />)}
      {a.map((x, i) => <path key={`k2${x}`} d={`M${x},300 L${x},${km1Down[i]} L${row1[i]},${km1Down[i]} L${row1[i]},${r1y - 8}`} stroke="#fde047" strokeWidth={1.6} fill="none" className="eqa-flow" />)}
      {/* KM2 to W2 U2 V2 from below */}
      {b.map((x, i) => <Over key={`d${x}`} d={`M${x},228 L${x},${km2Down[i]} L${row2[i]},${km2Down[i]} L${row2[i]},${r2y + 8}`} c={PH[i]} />)}
      {/* KM3 taps and star point */}
      {b.map((x, i) => <g key={`s${x}`}><circle cx={x} cy={km3Tap[i]} r={4} fill={INK} /><Over d={`M${x},${km3Tap[i]} L${c[i]},${km3Tap[i]} L${c[i]},${360}`} c={PH[i]} /></g>)}
      <Contactor xs={c} y={300} name="KM3 star" cls="eqa-p1" />
      <path d={`M${c[0]},300 L${c[0]},288 L${c[2]},288 L${c[2]},300 M${c[1]},300 L${c[1]},288`} stroke={INK} strokeWidth={3} fill="none" />
      <Tx x={790} y={280} t="star point" fs={11} c={MUTED} />
      {/* terminal board and motor */}
      <rect x={330} y={418} width={160} height={74} rx={6} fill="#f8fafc" stroke={INK} strokeWidth={1.6} />
      {['U1', 'V1', 'W1'].map((t, i) => <g key={t}><circle cx={row1[i]} cy={r1y} r={8} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={row1[i] + 14} y={r1y + 4} t={t} fs={10} b a="start" /></g>)}
      {['W2', 'U2', 'V2'].map((t, i) => <g key={t}><circle cx={row2[i]} cy={r2y} r={8} fill="#fff" stroke={INK} strokeWidth={2} /><Tx x={row2[i] + 14} y={r2y + 4} t={t} fs={10} b a="start" /></g>)}
      <rect x={60} y={420} width={250} height={90} rx={30} fill="#1e40af" stroke={INK} />
      <rect x={30} y={455} width={30} height={18} fill="#94a3b8" stroke={INK} />
      <Tx x={185} y={462} t="3~ induction motor" fs={14} b c="#fff" />
      <Tx x={185} y={482} t={`${STARTER_EXAMPLE.kW} kW, 400 V delta (example)`} fs={11} c="#dbeafe" />
      <path d="M310,465 L330,465" stroke={INK} strokeWidth={3} />
      {/* stage labels */}
      <g className="eqa-p1"><rect x={700} y={120} width={250} height={40} rx={8} fill="#dcfce7" stroke={ON} /><Tx x={825} y={145} t="STAR: KM1 + KM3 closed" fs={14} b c="#166534" /></g>
      <g className="eqa-p2"><rect x={700} y={120} width={250} height={40} rx={8} fill="#dcfce7" stroke={ON} /><Tx x={825} y={145} t="DELTA: KM1 + KM2 closed" fs={14} b c="#166534" /></g>
      <Tx x={825} y={190} t="KM2 and KM3 interlocked: never both" fs={12} b c="#b91c1c" />
    </Drawing>
  );
}

/* ── Ladder symbols, current flows top (L) to bottom (N) ─────────────────────────────────────────── */
type S = { x: number; y: number; t?: string; left?: boolean };
const lab = (x: number, y: number, t: string | undefined, left?: boolean, extra = 0) => t ? <Tx x={left ? x - 16 - extra : x + 16 + extra} y={y} t={t} fs={11} a={left ? 'end' : 'start'} /> : null;
function NO({ x, y, t, left, pb, timed }: S & { pb?: boolean; timed?: boolean }) {
  return <g stroke={INK} strokeWidth={2} fill="none">
    <line x1={x} y1={y} x2={x} y2={y + 12} /><line x1={x - 10} y1={y + 12} x2={x + 10} y2={y + 12} /><line x1={x - 10} y1={y + 24} x2={x + 10} y2={y + 24} /><line x1={x} y1={y + 24} x2={x} y2={y + 36} />
    {pb && <path d={`M${x - 22},${y + 10} L${x - 22},${y + 26} M${x - 22},${y + 18} L${x - 12},${y + 18}`} />}
    {timed && <path d={`M${x + 4},${y + 18} a6,6 0 0 1 12,0`} stroke="#7c3aed" />}
    <g stroke="none">{lab(x, y + 22, t, left, (pb && left ? 14 : 0) + (timed && !left ? 10 : 0))}</g>
  </g>;
}
function NC({ x, y, t, left, pb, timed, red }: S & { pb?: boolean; timed?: boolean; red?: boolean }) {
  return <g stroke={INK} strokeWidth={2} fill="none">
    <line x1={x} y1={y} x2={x} y2={y + 12} /><line x1={x - 10} y1={y + 12} x2={x + 10} y2={y + 12} /><line x1={x - 10} y1={y + 24} x2={x + 10} y2={y + 24} /><line x1={x} y1={y + 24} x2={x} y2={y + 36} />
    <line x1={x - 12} y1={y + 30} x2={x + 12} y2={y + 6} />
    {pb && <path d={`M${x - 24},${y + 10} L${x - 24},${y + 26} M${x - 24},${y + 18} L${x - 12},${y + 18}`} stroke={red ? '#dc2626' : INK} strokeWidth={red ? 3 : 2} />}
    {timed && <path d={`M${x + 4},${y + 18} a6,6 0 0 0 12,0`} stroke="#7c3aed" />}
    <g stroke="none">{lab(x, y + 22, t, left, (pb && left ? 14 : 0) + (timed && !left ? 10 : 0))}</g>
  </g>;
}
function Coil({ x, y, t, cls }: S & { cls?: string }) {
  return <g>
    <rect x={x - 22} y={y} width={44} height={30} fill="#fff" stroke={INK} strokeWidth={2} />
    {cls && <rect x={x - 22} y={y} width={44} height={30} fill={ON} opacity={0.5} className={cls} />}
    <Tx x={x} y={y + 20} t={t ?? ''} fs={12} b />
  </g>;
}
function Lamp({ x, y, c, t, left }: { x: number; y: number; c: string; t: string; left?: boolean }) {
  return <g><circle cx={x} cy={y + 15} r={14} fill={c} stroke={INK} strokeWidth={2} /><path d={`M${x - 10},${y + 5} L${x + 10},${y + 25} M${x + 10},${y + 5} L${x - 10},${y + 25}`} stroke={INK} strokeWidth={1.6} /><Tx x={left ? x - 20 : x + 20} y={y + 20} t={t} fs={11} b a={left ? 'end' : 'start'} /></g>;
}
const W = ({ d }: { d: string }) => <path d={d} stroke={INK} strokeWidth={2} fill="none" />;
const Dot = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={3.5} fill={INK} />;
function Breaker({ x, y, t }: S) {
  return <g><W d={`M${x},${y} L${x},${y + 10} M${x},${y + 10} L${x + 10},${y + 26} M${x},${y + 28} L${x},${y + 36}`} /><path d={`M${x - 5},${y + 6} l10,8 M${x + 5},${y + 6} l-10,8`} stroke={INK} strokeWidth={1.6} />{lab(x, y + 22, t)}</g>;
}

function Control() {
  const id = 'eq-sdc';
  const L = 40, N = 500;
  const ch = 80; // series chain column
  const ladder1: ReactNode = (
    <g>
      <W d={`M${ch},${L} L${ch},60`} />
      <Breaker x={ch} y={60} t="MCB" />
      <NC x={ch} y={100} t="OLR 95-96" />
      <NC x={ch} y={140} t="STOP" pb red />
      <W d={`M${ch},176 L${ch},190 L500,190`} />
      <Dot x={ch} y={190} />
      {/* rung 1: start + seal, KM1 and KT coils */}
      <W d="M130,190 L130,204" /><NO x={130} y={204} t="START" left pb />
      <W d="M130,190 L130,196 L190,196 L190,204" /><NO x={190} y={204} t="KM1 13-14" />
      <W d="M130,240 L130,256 L400,256 M190,240 L190,256" /><Dot x={130} y={256} /><Dot x={190} y={256} />
      <W d="M130,256 L130,420 M190,256 L190,420" />
      <Coil x={130} y={420} t="KM1" /><Coil x={190} y={420} t="KT" />
      {/* rung 2: star */}
      <W d="M280,256 L280,276" /><NC x={280} y={276} t="KT 55-56" timed /><W d="M280,312 L280,330" /><NC x={280} y={330} t="KM2 61-62" /><W d="M280,366 L280,420" />
      <Coil x={280} y={420} t="KM3" cls="eqa-p1" />
      {/* rung 3: delta */}
      <W d="M400,256 L400,276" /><NO x={400} y={276} t="KT 67-68" timed /><W d="M400,312 L400,330" /><NC x={400} y={330} t="KM3 61-62" /><W d="M400,366 L400,420" />
      <Coil x={400} y={420} t="KM2" cls="eqa-p2" />
      {/* lamps */}
      <W d="M500,190 L500,276" /><NO x={500} y={276} t="KM1" /><W d="M500,312 L500,420" /><Lamp x={500} y={420} c="#4ade80" t="RUN" left />
      <W d={`M560,${L} L560,100`} /><NO x={560} y={100} t="OLR 97-98" left /><W d="M560,136 L560,420" /><Lamp x={560} y={420} c="#fbbf24" t="TRIP" />
      <g className="eqa-blink"><circle cx={560} cy={435} r={14} fill="#f59e0b" opacity={0.35} /></g>
      {[130, 190, 280, 400].map((x) => <W key={x} d={`M${x},450 L${x},${N}`} />)}
      <W d={`M500,450 L500,${N} M560,450 L560,${N}`} />
      <Tx x={300} y={26} t="Star-delta control" fs={14} b c="#1e3a8a" />
    </g>
  );
  const cf = 650;
  const ladder2: ReactNode = (
    <g>
      <W d={`M${cf},${L} L${cf},60`} />
      <Breaker x={cf} y={60} t="MCB" />
      <NC x={cf} y={100} t="E-STOP" pb red />
      <NC x={cf} y={140} t="OLR 95-96" />
      <NC x={cf} y={180} t="STOP" pb red />
      <W d={`M${cf},216 L${cf},230 L960,230`} /><Dot x={cf} y={230} />
      {[[700, 760, 'FWD', 'KM1', 'KM2 21-22', 'KM1', 'forward'], [870, 930, 'REV', 'KM2', 'KM1 21-22', 'KM2', 'reverse']].map(([x, s, t1, t2, t3, k, d]) => (
        <g key={k as string}>
          <W d={`M${x},230 L${x},244`} /><NO x={x as number} y={244} t={t1 as string} left pb />
          <W d={`M${x},236 L${s},236 L${s},244`} /><NO x={s as number} y={244} t={t2 as string} />
          <W d={`M${x},280 L${x},294 L${s},294 L${s},280`} /><Dot x={x as number} y={294} />
          <W d={`M${x},294 L${x},310`} /><NC x={x as number} y={310} t={t3 as string} left /><W d={`M${x},346 L${x},420`} />
          <Coil x={x as number} y={420} t={k as string} />
          <Tx x={x as number} y={470} t={d as string} fs={11} c={MUTED} />
          <W d={`M${x},450 L${x},458 M${x},476 L${x},${N}`} />
        </g>
      ))}
      <Tx x={810} y={26} t="Forward / reverse control" fs={14} b c="#1e3a8a" />
    </g>
  );
  return (
    <Drawing id={id} w={1000} h={540} anim title="Control ladders: star-delta with timer, and forward/reverse with interlocks"
      caption="Left: START energises KM1 and the timer KT; KM1 13-14 holds them in. KM3 (star) runs through the timer's delayed-opening contact; when the time runs out it opens and the delayed-closing contact brings in KM2 (delta). KM2 61-62 and KM3 61-62 are the interlocks. The RUN lamp follows KM1; the TRIP lamp lights from the overload relay's 97-98 contact. Right: forward and reverse each hold in through their own 13-14 contact; the other contactor's 21-22 normally-closed contact stops both closing together. Stop first, then start the other way. The STOP and E-STOP are normally closed, so a broken wire stops the motor.">
      <line x1={40} y1={L} x2={600} y2={L} stroke="#92400e" strokeWidth={3} /><Tx x={36} y={L + 4} t="L" fs={13} b a="end" />
      <line x1={40} y1={N} x2={600} y2={N} stroke="#2563eb" strokeWidth={3} /><Tx x={36} y={N + 4} t="N" fs={13} b a="end" />
      <line x1={620} y1={L} x2={980} y2={L} stroke="#92400e" strokeWidth={3} />
      <line x1={620} y1={N} x2={980} y2={N} stroke="#2563eb" strokeWidth={3} />
      <line x1={610} y1={20} x2={610} y2={520} stroke="#e2e8f0" strokeWidth={2} />
      {ladder1}{ladder2}
      <Tx x={500} y={528} t="purple arc = timed contact · bar on the left = push button · slash = normally closed" fs={11} c={MUTED} />
    </Drawing>
  );
}

export default function MotorStarterSheet() {
  const e = STARTER_EXAMPLE;
  const r = starDelta(e.flc, e.ratio, e.v);
  return (
    <Sheet id="motor-starters" title="Motor starters: star-delta power and control, forward and reverse" sub="How the contactors, timer, overload and interlocks work together">
      <Power />
      <Control />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>V<sub>winding, star</sub> = V<sub>line</sub> / √3</Formula>
          <Formula>I<sub>start, star</sub> = I<sub>start, DOL</sub> / 3;   torque in star = 1/3 of DOL</Formula>
          <Formula>OLR setting (in the winding circuit) = FLC / √3</Formula>
        </Card>
        <Card title="Worked example (illustrative motor)" tone="green">
          <Rows head={['Given', 'Value']} rows={[['Motor', `${e.kW} kW, ${e.v} V delta`], ['Full-load current (nameplate)', `${e.flc} A`], ['Starting current direct on line', `${e.ratio} × FLC`]]} />
          <p>DOL start: {e.ratio} × {e.flc} = <strong>{f(r.dol, 0)} A</strong>. In star: {f(r.dol, 0)} / 3 = <strong>{f(r.star, 0)} A</strong>, with {f(e.v, 0)} / √3 = <strong>{f(r.windingV, 0)} V</strong> on each winding.</p>
          <p>Overload relay after KM1 carries winding current: {e.flc} / √3 = <strong>{f(r.olr, 1)} A</strong>. Use the nameplate current of your motor.</p>
        </Card>
        <Card title="When to use which starter" tone="amber">
          <Ticks items={[
            'Direct on line: small motors, or where the supply and the load accept the full starting current and torque.',
            'Star-delta: only for motors whose windings are rated for the line voltage in delta (400 V delta on a 400 V supply), with six terminals; the load must start on one third of the torque.',
            'Soft starter or VFD: where the current must be limited without the changeover jolt, or the speed must vary.',
            'Changeover too early: the current surge in delta is almost as large as a DOL start; set the timer so the motor is near full speed.',
          ]} />
        </Card>
        <Card title="Faults these drawings help find" tone="red">
          <Rows head={['Symptom', 'Look at']} rows={[
            ['Trips at changeover', 'Timer too short, KM2/KM3 interlock or wrong delta links'],
            ['Runs in star only, weak', 'Timer, KT 67-68, KM3 61-62, KM2 coil'],
            ['Drops out when START is released', 'KM1 13-14 seal contact or its wiring'],
            ['Will not reverse', 'Other contactor still in, its 21-22 open'],
            ['Overload trips on load', 'Real overload, phase loss, or OLR set wrong'],
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
