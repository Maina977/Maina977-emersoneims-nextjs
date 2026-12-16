/**
 * Cable sizing sheet for /repair-centre/cable-sizing (owner 2026-12-16: pages must teach with labelled drawings).
 * Original drawings of the IEC 60364-5-52 installation methods, an armoured cable section, the Ib <= In <= Iz chain
 * and the voltage drop against its limits. Every number comes from lib/engineering/cableExamples.ts (the worked
 * examples already on the page), hand-checked in tests/engineering/cables.test.ts.
 */
import { CABLE_WORKED } from '@/lib/engineering/cableExamples';
import { VOLTAGE_DROP_LIMITS } from '@/lib/engineering/cables';
import {
  Sheet, Drawing, Callout, Tx, Card, Formula, Ticks, Grid, f,
  INK, STEEL2, STEEL3, MUTED, COPPER, L1, L2, L3, NEU,
} from './SheetParts';

const WALL = '#d6d3d1', INSUL = '#fde68a';

function Cores({ cx, cy, r, n = 3 }: { cx: number; cy: number; r: number; n?: number }) {
  return <>{Array.from({ length: n }, (_, i) => <circle key={i} cx={cx + (i - (n - 1) / 2) * r * 2.1} cy={cy} r={r} fill={[L1, L2, L3][i % 3]} stroke={INK} />)}</>;
}

function Methods() {
  const id = 'eq-cab';
  const w = CABLE_WORKED.gen;
  const sx = 1.35, x0 = 646;
  const ladder: [string, number, string][] = [
    ['Ib design current', w.ib, '#64748b'],
    ['In breaker', w.inA, '#2563eb'],
    ['Iz cable at 40 °C', w.pick.iz, '#16a34a'],
    ['Table rating at 30 °C', w.pick.izTab, '#86efac'],
  ];
  return (
    <Drawing id={id} w={1000} h={520} title="Cable installation methods, an armoured cable in section, and the current chain"
      caption={`Top: the IEC 60364-5-52 reference methods. The same cable carries less current where it cannot shed heat: inside thermal insulation (A1, A2) least, clipped to a wall (C) or on a perforated tray in free air (E) most. Bottom left: a four-core steel-wire-armoured cable; the armour gives mechanical protection and, when the glands bond it, an earth path. Bottom right: the chain every circuit must satisfy, drawn for the 100 kVA generator example on this page: design current ${f(w.ib, 1)} A ≤ breaker ${w.inA} A ≤ cable rating ${f(w.pick.iz, 1)} A (${w.pick.mm2} mm², ${w.pick.izTab} A in the table × ${f(CABLE_WORKED.CA40, 2)} for 40 °C).`}>
      {['A1', 'A2', 'B1', 'B2', 'C', 'E'].map((m, i) => {
        const x = 20 + i * 162;
        return (
          <g key={m}>
            <rect x={x} y={30} width={150} height={190} rx={8} fill="#f8fafc" stroke={STEEL3} />
            <Tx x={x + 75} y={205} t={`Method ${m}`} fs={14} b />
            {/* wall */}
            {m !== 'E' && <rect x={x + 12} y={46} width={34} height={140} fill={WALL} stroke={INK} />}
            {m !== 'E' && [0, 1, 2, 3, 4, 5, 6].map((k) => <line key={k} x1={x + 12} y1={60 + k * 20} x2={x + 46} y2={46 + k * 20} stroke="#a8a29e" />)}
            {(m === 'A1' || m === 'A2') && (
              <g>
                <rect x={x + 46} y={46} width={60} height={140} fill={INSUL} stroke={INK} />
                {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M${x + 50},${56 + k * 22} q14,10 26,0 q14,-10 26,0`} stroke="#d97706" fill="none" />)}
                <rect x={x + 106} y={46} width={10} height={140} fill={STEEL2} stroke={INK} />
                <circle cx={x + 76} cy={116} r={20} fill="#fff" stroke={INK} strokeWidth={2} />
                {m === 'A1' ? <Cores cx={x + 76} cy={116} r={5} /> : <g><circle cx={x + 76} cy={116} r={14} fill="#334155" /><Cores cx={x + 76} cy={116} r={3.5} /></g>}
              </g>
            )}
            {(m === 'B1' || m === 'B2') && (
              <g>
                {m === 'B1' ? <circle cx={x + 68} cy={116} r={20} fill="#fff" stroke={INK} strokeWidth={2} /> : <rect x={x + 46} y={90} width={56} height={52} fill="#fff" stroke={INK} strokeWidth={2} />}
                {m === 'B1' ? <Cores cx={x + 68} cy={116} r={5} /> : <g><circle cx={x + 74} cy={116} r={14} fill="#334155" /><Cores cx={x + 74} cy={116} r={3.5} /></g>}
              </g>
            )}
            {m === 'C' && (
              <g>
                <circle cx={x + 62} cy={116} r={16} fill="#334155" stroke={INK} />
                <Cores cx={x + 62} cy={116} r={4} />
                <path d={`M${x + 46},96 L${x + 62},96 A20,20 0 0 1 ${x + 62},136 L${x + 46},136`} fill="none" stroke={STEEL3} strokeWidth={4} />
              </g>
            )}
            {m === 'E' && (
              <g>
                <line x1={x + 20} y1={140} x2={x + 130} y2={140} stroke={INK} strokeWidth={5} />
                {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={x + 28 + k * 17} y={138} width={8} height={4} fill="#fff" />)}
                <line x1={x + 20} y1={140} x2={x + 20} y2={120} stroke={INK} strokeWidth={4} />
                <line x1={x + 130} y1={140} x2={x + 130} y2={120} stroke={INK} strokeWidth={4} />
                <circle cx={x + 75} cy={122} r={16} fill="#334155" stroke={INK} />
                <Cores cx={x + 75} cy={122} r={4} />
                {[x + 50, x + 100].map((ax) => <line key={ax} x1={ax} y1={110} x2={ax} y2={70} stroke="#94a3b8" strokeWidth={2} markerEnd={`url(#${id}-ar)`} />)}
                <Tx x={x + 75} y={62} t="free air" fs={11} c={MUTED} />
              </g>
            )}
          </g>
        );
      })}
      <Tx x={20} y={20} t="Least cooling" fs={12} c="#b91c1c" a="start" b />
      <Tx x={980} y={20} t="Most cooling" fs={12} c="#15803d" a="end" b />
      {/* SWA cable section */}
      {[[150, 380, 96, '#111827'], [150, 380, 84, '#9ca3af'], [150, 380, 74, '#e5e7eb'], [150, 380, 68, '#cbd5e1']].map(([cx, cy, r, c]) => (
        <circle key={`${r}`} cx={cx as number} cy={cy as number} r={r as number} fill={c as string} stroke={INK} />
      ))}
      {Array.from({ length: 28 }, (_, k) => {
        const a = (k / 28) * Math.PI * 2;
        return <circle key={k} cx={150 + 79 * Math.cos(a)} cy={380 + 79 * Math.sin(a)} r={4} fill="#6b7280" stroke={INK} strokeWidth={0.6} />;
      })}
      {[[-26, -26, L1], [26, -26, L2], [26, 26, L3], [-26, 26, NEU]].map(([dx, dy, c]) => (
        <g key={`${dx}${dy}`}>
          <circle cx={150 + (dx as number)} cy={380 + (dy as number)} r={28} fill={c as string} stroke={INK} />
          <circle cx={150 + (dx as number)} cy={380 + (dy as number)} r={17} fill={COPPER} stroke={INK} />
        </g>
      ))}
      <Callout id={id} x={168} y={398} tx={290} ty={300} t="Copper conductor" />
      <Callout id={id} x={202} y={354} tx={290} ty={330} t="XLPE or PVC insulation" />
      <Callout id={id} x={214} y={380} tx={290} ty={372} t="Bedding" />
      <Callout id={id} x={229} y={380} tx={290} ty={402} t={'Steel wire armour\n(earth path when bonded)'} />
      <Callout id={id} x={220} y={445} tx={290} ty={460} t="Outer sheath" />
      <Tx x={150} y={500} t="4-core armoured cable (section)" fs={12} b />
      {/* current chain */}
      <Tx x={x0} y={262} t={`Current chain, 100 kVA generator (${w.pick.mm2} mm², method B1)`} fs={13} b />
      {ladder.map(([t, v, c], i) => (
        <g key={t}>
          <Tx x={x0 - 140} y={300 + i * 44} t={t} fs={12} a="start" />
          <rect x={x0 + 10} y={284 + i * 44} width={v * sx} height={24} rx={4} fill={c} />
          <Tx x={x0 + 10 + v * sx + 6} y={301 + i * 44} t={`${f(v, 1)} A`} fs={12} b a="start" />
        </g>
      ))}
      <line x1={x0 + 10} y1={466} x2={x0 + 10 + 240 * sx} y2={466} stroke={INK} />
      {[0, 60, 120, 180, 240].map((a) => <g key={a}><line x1={x0 + 10 + a * sx} y1={466} x2={x0 + 10 + a * sx} y2={472} stroke={INK} /><Tx x={x0 + 10 + a * sx} y={488} t={`${a} A`} fs={11} c={MUTED} /></g>)}
      <Tx x={x0 + 130} y={510} t="Ib ≤ In ≤ Iz, and the breaker trips (1.45 In) before the cable overheats (1.45 Iz)" fs={11} c={MUTED} />
    </Drawing>
  );
}

function Drop() {
  const id = 'eq-vd';
  const { inv, gen } = CABLE_WORKED;
  const pub = VOLTAGE_DROP_LIMITS[0].otherPct, priv = VOLTAGE_DROP_LIMITS[1].otherPct;
  const rows: [string, number, number, string][] = [
    [`5 kW inverter, ${inv.pick.mm2} mm², 20 m`, inv.vd.pct, pub, `${pub} % limit (public supply)`],
    [`100 kVA generator, ${gen.pick.mm2} mm², 50 m`, gen.vd.pct, priv, `${priv} % limit (private supply)`],
  ];
  const sx = 70, x0 = 330;
  return (
    <Drawing id={id} w={1000} h={260} title="Voltage drop of the two worked examples against the limits"
      caption={`The voltage drop limits for circuits other than lighting: ${pub} % where the installation is fed from the public low-voltage network, ${priv} % where it is fed from its own transformer or generator. Both examples are well inside; on long runs it is the voltage drop, not the current rating, that sets the cable size.`}>
      {rows.map(([t, v, lim, lt], i) => (
        <g key={t}>
          <Tx x={x0 - 12} y={74 + i * 80} t={t} fs={13} b a="end" />
          <rect x={x0} y={56 + i * 80} width={v * sx} height={28} rx={4} fill="#2563eb" />
          <Tx x={x0 + v * sx + 8} y={75 + i * 80} t={`${f(v, 2)} %`} fs={13} b a="start" />
          <line x1={x0 + lim * sx} y1={46 + i * 80} x2={x0 + lim * sx} y2={94 + i * 80} stroke="#dc2626" strokeWidth={3} strokeDasharray="6 4" />
          <Tx x={x0 + lim * sx - 6} y={46 + i * 80 + 8} t={lt} fs={11} c="#dc2626" a="end" />
        </g>
      ))}
      <line x1={x0} y1={210} x2={x0 + 9 * sx} y2={210} stroke={INK} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => <g key={p}><line x1={x0 + p * sx} y1={210} x2={x0 + p * sx} y2={216} stroke={INK} /><Tx x={x0 + p * sx} y={232} t={`${p} %`} fs={11} c={MUTED} /></g>)}
    </Drawing>
  );
}

export default function CableSheet() {
  const { gen } = CABLE_WORKED;
  return (
    <Sheet id="cable-sizing-sheet" title="Cable sizing drawn: methods, cable section, current chain and voltage drop" sub="The four checks every cable must pass">
      <Methods />
      <Drop />
      <Grid>
        <Card title="The four checks" tone="blue">
          <Formula>Ib ≤ In ≤ Iz = I<sub>table</sub> × Ca × Cg</Formula>
          <Formula>ΔU = b × (ρ × L / S × cos φ + λ × L × sin φ) × Ib</Formula>
          <Formula>S ≥ √(I² × t) / k</Formula>
          <p>Current rating with corrections, voltage drop, fault withstand, and the breaker that protects the cable. The worked examples above show each step.</p>
        </Card>
        <Card title="Key points" tone="green">
          <Ticks items={[
            'Pick the installation method first: the same cable is rated very differently in insulation and on a tray.',
            `Correct for heat and grouping: at 40 °C a PVC cable keeps ${f(CABLE_WORKED.CA40 * 100, 0)} % of its 30 °C table rating.`,
            `The generator cable is ${gen.pick.mm2} mm² because of the breaker, not the load: ${gen.inA} A must not exceed Iz.`,
            'Check voltage drop on every long run, and fault withstand where the fault current is high.',
            'Bond the armour at the glands if it is used as the protective conductor, and check its area is enough.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
