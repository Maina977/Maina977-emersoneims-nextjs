/**
 * Battery connection types sheet (owner 2026-12-16: "this kind of drawings ... with animations"). Original drawing of
 * four 12 V 100 Ah blocks in series, parallel, 2S2P and 2P2S, with the current shown flowing in the output leads.
 * Numbers from lib/reference/equipmentCalcs.ts (bankOf).
 */
import type { ReactNode } from 'react';
import { bankOf } from '@/lib/reference/equipmentCalcs';
import { Sheet, Drawing, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, MUTED } from './SheetParts';

export const CONN_EXAMPLE = { v: 12, ah: 100, n: 4, loadW: 1500 } as const;
const POS = '#dc2626', NEGC = '#111827', LINK = '#64748b';

/** One block; returns its + and - terminal points. */
function Block({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <rect x={x} y={y} width={84} height={62} rx={6} fill="#f1f5f9" stroke={INK} strokeWidth={1.6} />
      <rect x={x + 10} y={y - 8} width={14} height={8} fill={POS} stroke={INK} />
      <rect x={x + 60} y={y - 8} width={14} height={8} fill={NEGC} stroke={INK} />
      <Tx x={x + 17} y={y + 16} t="+" fs={14} b c={POS} />
      <Tx x={x + 67} y={y + 16} t="−" fs={14} b />
      <Tx x={x + 42} y={y + 34} t={`B${n}`} fs={13} b />
      <Tx x={x + 42} y={y + 51} t="12 V 100 Ah" fs={10} c={MUTED} />
    </g>
  );
}
const P = (x: number, y: number) => [x + 17, y - 8] as const; // + terminal top
const N = (x: number, y: number) => [x + 67, y - 8] as const; // - terminal top

function Wire({ d, c, w = 3.5, flow, over }: { d: string; c: string; w?: number; flow?: boolean; over?: boolean }) {
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      {over && <path d={d} stroke="#fff" strokeWidth={w + 5} />}
      <path d={d} stroke={c} strokeWidth={w} />
      {flow && <path d={d} stroke="#fde047" strokeWidth={w - 1.5} className="eqa-flow" />}
    </g>
  );
}

function PanelBox({ x, y, n, t, sub, children }: { x: number; y: number; n: number; t: string; sub: string; children: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={474} height={300} rx={12} fill="#fff" stroke="#93c5fd" strokeWidth={2} />
      <circle cx={x + 24} cy={y + 26} r={14} fill="#1d4ed8" />
      <Tx x={x + 24} y={y + 31} t={String(n)} fs={14} b c="#fff" />
      <Tx x={x + 48} y={y + 31} t={t} fs={16} b c="#1e3a8a" a="start" />
      <rect x={x + 300} y={y + 12} width={160} height={28} rx={14} fill="#eff6ff" stroke="#93c5fd" />
      <Tx x={x + 380} y={y + 31} t={sub} fs={14} b c="#1d4ed8" />
      {children}
    </g>
  );
}

function Connections() {
  const id = 'eq-bconn';
  const xs = (px: number) => [0, 1, 2, 3].map((i) => px + 28 + i * 108);
  const panels = [
    { px: 14, py: 14 }, { px: 512, py: 14 }, { px: 14, py: 330 }, { px: 512, py: 330 },
  ];
  const by = (py: number) => py + 170;
  const series = () => {
    const { px, py } = panels[0]; const X = xs(px), Y = by(py);
    return (
      <PanelBox x={px} y={py} n={1} t="Series" sub="48 V · 100 Ah">
        {X.map((x, i) => <Block key={i} x={x} y={Y} n={i + 1} />)}
        {[0, 1, 2].map((i) => { const [a, b] = N(X[i], Y), [c, d] = P(X[i + 1], Y); return <Wire key={i} d={`M${a},${b} C${a},${b - 30} ${c},${d - 30} ${c},${d}`} c={LINK} w={4} />; })}
        <Wire d={`M${P(X[0], Y)[0]},${P(X[0], Y)[1]} L${P(X[0], Y)[0]},${py + 70} L${px + 20},${py + 70}`} c={POS} flow />
        <Wire d={`M${N(X[3], Y)[0]},${N(X[3], Y)[1]} L${N(X[3], Y)[0]},${py + 70} L${px + 454},${py + 70}`} c={NEGC} flow />
        <Tx x={px + 24} y={py + 62} t="OUT +" fs={12} b c={POS} a="start" />
        <Tx x={px + 450} y={py + 62} t="OUT −" fs={12} b a="end" />
        <Tx x={px + 237} y={py + 270} t="− of one to + of the next: volts add" fs={13} b c="#1e3a8a" />
      </PanelBox>
    );
  };
  const parallel = () => {
    const { px, py } = panels[1]; const X = xs(px), Y = by(py);
    const pb = py + 78, nb = py + 104;
    return (
      <PanelBox x={px} y={py} n={2} t="Parallel" sub="12 V · 400 Ah">
        {X.map((x, i) => <Block key={i} x={x} y={Y} n={i + 1} />)}
        <Wire d={`M${N(X[0], Y)[0]},${nb} L${px + 454},${nb}`} c={NEGC} flow />
        {X.map((x) => <Wire key={`n${x}`} d={`M${N(x, Y)[0]},${N(x, Y)[1]} L${N(x, Y)[0]},${nb}`} c={NEGC} />)}
        <Wire d={`M${px + 20},${pb} L${P(X[3], Y)[0]},${pb}`} c={POS} flow />
        {X.map((x) => <Wire key={`p${x}`} d={`M${P(x, Y)[0]},${P(x, Y)[1]} L${P(x, Y)[0]},${pb}`} c={POS} over />)}
        <Tx x={px + 24} y={pb - 8} t="OUT + (from B1)" fs={12} b c={POS} a="start" />
        <Tx x={px + 458} y={nb - 6} t="OUT −" fs={12} b a="end" />
        <Tx x={px + 237} y={py + 270} t="all + together, all − together: amp-hours add" fs={13} b c="#1e3a8a" />
      </PanelBox>
    );
  };
  const twoS2P = () => {
    const { px, py } = panels[2]; const X = xs(px), Y = by(py);
    const pb = py + 78, nb = py + 104;
    return (
      <PanelBox x={px} y={py} n={3} t="Series-parallel (2S2P)" sub="24 V · 200 Ah">
        {X.map((x, i) => <Block key={i} x={x} y={Y} n={i + 1} />)}
        {[0, 2].map((i) => { const [a, b] = N(X[i], Y), [c, d] = P(X[i + 1], Y); return <Wire key={i} d={`M${a},${b} C${a},${b - 26} ${c},${d - 26} ${c},${d}`} c={LINK} w={4} />; })}
        <Wire d={`M${N(X[1], Y)[0]},${nb} L${px + 454},${nb}`} c={NEGC} flow />
        {[1, 3].map((i) => <Wire key={`n${i}`} d={`M${N(X[i], Y)[0]},${N(X[i], Y)[1]} L${N(X[i], Y)[0]},${nb}`} c={NEGC} />)}
        <Wire d={`M${px + 20},${pb} L${P(X[2], Y)[0]},${pb}`} c={POS} flow />
        {[0, 2].map((i) => <Wire key={`p${i}`} d={`M${P(X[i], Y)[0]},${P(X[i], Y)[1]} L${P(X[i], Y)[0]},${pb}`} c={POS} over />)}
        <Tx x={px + 24} y={pb - 8} t="OUT +" fs={12} b c={POS} a="start" />
        <Tx x={px + 458} y={nb - 6} t="OUT −" fs={12} b a="end" />
        <Tx x={px + 237} y={py + 270} t="two 24 V strings (B1-B2, B3-B4) joined in parallel" fs={13} b c="#1e3a8a" />
      </PanelBox>
    );
  };
  const twoP2S = () => {
    const { px, py } = panels[3]; const X = xs(px), Y = by(py);
    const pa = py + 92, na = py + 118;
    return (
      <PanelBox x={px} y={py} n={4} t="Parallel-series (2P2S)" sub="24 V · 200 Ah">
        {X.map((x, i) => <Block key={i} x={x} y={Y} n={i + 1} />)}
        {/* pair A: B1 || B2, pair B: B3 || B4 */}
        <Wire d={`M${P(X[0], Y)[0]},${P(X[0], Y)[1]} L${P(X[0], Y)[0]},${pa} L${P(X[1], Y)[0]},${pa} L${P(X[1], Y)[0]},${P(X[1], Y)[1]}`} c={POS} />
        <Wire d={`M${P(X[2], Y)[0]},${P(X[2], Y)[1]} L${P(X[2], Y)[0]},${pa} L${P(X[3], Y)[0]},${pa} L${P(X[3], Y)[0]},${P(X[3], Y)[1]}`} c={POS} />
        <Wire d={`M${N(X[0], Y)[0]},${N(X[0], Y)[1]} L${N(X[0], Y)[0]},${na} L${N(X[1], Y)[0]},${na} L${N(X[1], Y)[0]},${N(X[1], Y)[1]}`} c={NEGC} over />
        <Wire d={`M${N(X[2], Y)[0]},${N(X[2], Y)[1]} L${N(X[2], Y)[0]},${na} L${N(X[3], Y)[0]},${na} L${N(X[3], Y)[0]},${N(X[3], Y)[1]}`} c={NEGC} over />
        {/* series link: pair A - to pair B + */}
        <Wire d={`M${N(X[1], Y)[0]},${na} L${N(X[1], Y)[0] + 18},${na} L${N(X[1], Y)[0] + 18},${pa} L${P(X[2], Y)[0]},${pa}`} c={LINK} w={4} over />
        <Wire d={`M${P(X[0], Y)[0]},${pa} L${P(X[0], Y)[0]},${py + 66} L${px + 20},${py + 66}`} c={POS} flow />
        <Wire d={`M${N(X[3], Y)[0]},${na} L${N(X[3], Y)[0]},${py + 66} L${px + 454},${py + 66}`} c={NEGC} flow over />
        <Tx x={px + 24} y={py + 58} t="OUT +" fs={12} b c={POS} a="start" />
        <Tx x={px + 450} y={py + 58} t="OUT −" fs={12} b a="end" />
        <Tx x={px + 237} y={py + 270} t="two 12 V pairs (B1|B2, B3|B4) joined in series" fs={13} b c="#1e3a8a" />
      </PanelBox>
    );
  };
  return (
    <Drawing id={id} w={1000} h={680} anim title="Battery connection types: four 12 V 100 Ah blocks, four ways"
      caption="Series adds voltage, parallel adds amp-hours; the two mixed forms give 24 V 200 Ah. The stored energy is the same in all four: 4 × 12 V × 100 Ah = 4,800 Wh. In the parallel bank the positive lead is taken from B1 and the negative from B4 (diagonally), so every block sees the same length of conductor and shares the load. Moving yellow dashes show current in the output leads; grey links are the series connections; where a wire passes over another it is drawn with a gap.">
      {series()}{parallel()}{twoS2P()}{twoP2S()}
      <g transform="translate(14,650)">
        <line x1={0} y1={0} x2={34} y2={0} stroke={POS} strokeWidth={3.5} /><Tx x={42} y={5} t="positive" fs={12} a="start" />
        <line x1={130} y1={0} x2={164} y2={0} stroke={NEGC} strokeWidth={3.5} /><Tx x={172} y={5} t="negative" fs={12} a="start" />
        <line x1={260} y1={0} x2={294} y2={0} stroke={LINK} strokeWidth={4} /><Tx x={302} y={5} t="series link (− to +)" fs={12} a="start" />
        <Tx x={972} y={5} t="Same energy in all four: 4,800 Wh" fs={13} b c="#1e3a8a" a="end" />
      </g>
    </Drawing>
  );
}

export default function BatteryConnectionsSheet() {
  const e = CONN_EXAMPLE;
  const s = bankOf(e.v, e.ah, 4, 1), p = bankOf(e.v, e.ah, 1, 4), m = bankOf(e.v, e.ah, 2, 2);
  return (
    <Sheet id="battery-connections" title="Battery connections: series, parallel and both" sub="Volts add in series, amp-hours add in parallel, energy stays the same">
      <Connections />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>V<sub>bank</sub> = V<sub>block</sub> × blocks in series</Formula>
          <Formula>Ah<sub>bank</sub> = Ah<sub>block</sub> × strings in parallel</Formula>
          <Formula>Wh = V<sub>bank</sub> × Ah<sub>bank</sub>;   I = P / V<sub>bank</sub></Formula>
        </Card>
        <Card title="Worked example" tone="green">
          <Rows head={['Connection', 'Bank', 'Energy', `Current for ${f(e.loadW, 0)} W`]} rows={[
            ['4 in series', `${s.v} V ${s.ah} Ah`, `${f(s.wh, 0)} Wh`, `${f(e.loadW / s.v, 1)} A`],
            ['4 in parallel', `${p.v} V ${p.ah} Ah`, `${f(p.wh, 0)} Wh`, `${f(e.loadW / p.v, 1)} A`],
            ['2S2P or 2P2S', `${m.v} V ${m.ah} Ah`, `${f(m.wh, 0)} Wh`, `${f(e.loadW / m.v, 1)} A`],
          ]} />
          <p>The same {f(s.wh, 0)} Wh feeds the same load, but at 12 V the current is four times that at 48 V, so the cables, fuses and losses are far larger. This is why bigger systems use 48 V.</p>
        </Card>
        <Card title="Rules" tone="amber">
          <Ticks items={[
            'Use identical blocks: same make, type, capacity and age.',
            'Fuse or breaker on the positive output, sized for the cable and the inverter.',
            'Never bridge a block\u2019s own + and −, or the bank output + and −: that is a dead short with no protection.',
            'Parallel banks: take + and − from opposite ends, with equal cable lengths to each string.',
            'Check each block voltage after connecting; a low block drags the string down.',
          ]} />
        </Card>
        <Card title="A common mistake corrected" tone="red">
          <p>Ten 12 V blocks in series make <strong>120 V</strong>, not 110 V: volts add exactly. A 110 V nominal bank is built from 2 V cells instead: 55 lead-acid cells × 2 V = 110 V.</p>
        </Card>
      </Grid>
    </Sheet>
  );
}
