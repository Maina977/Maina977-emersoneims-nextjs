/**
 * Distribution transformer sheet (owner 2026-12-16: drawings like the pole-transformer example, with animation where
 * possible). Original drawings: front and side elevations of an oil-filled pole-mounted unit, a core-and-coil
 * cut-away with the flux animated, a bushing section, Dyn11 connections with the phasor diagram, and the off-circuit
 * tap table. Numbers from lib/reference/equipmentCalcs.ts. The 100 kVA 11 kV / 433 V unit is a worked example.
 */
import { lineCurrentA, dynTurnsRatio, tapLvV, lvFaultCurrentA } from '@/lib/reference/equipmentCalcs';
import { Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, MUTED, L1, L2, L3, STEEL, STEEL2, STEEL3, COPPER } from './SheetParts';

export const TX_EXAMPLE = { kVA: 100, hv: 11000, lv: 433, z: 4, supply: 11500, taps: [5, 2.5, 0, -2.5, -5] } as const;
const PORC = '#7c2d12', OIL = '#fef3c7', SILICA = '#fb923c';

/** A porcelain bushing standing on the cover: stem, sheds, cap. */
function Bushing({ x, top, base, sheds = 5, horn = false }: { x: number; top: number; base: number; sheds?: number; horn?: boolean }) {
  const gap = (base - top - 14) / sheds;
  return (
    <g>
      <rect x={x - 7} y={top} width={14} height={base - top} fill={PORC} />
      {Array.from({ length: sheds }, (_, k) => <rect key={k} x={x - 17} y={top + 10 + k * gap} width={34} height={6} rx={3} fill={PORC} />)}
      <rect x={x - 4} y={top - 10} width={8} height={10} fill={STEEL3} stroke={INK} />
      {horn && <path d={`M${x + 4},${top - 4} L${x + 22},${top + 8} M${x + 8},${base - 2} L${x + 22},${base - 14} L${x + 22},${top + 30}`} fill="none" stroke={INK} strokeWidth={2} />}
    </g>
  );
}

function Elevations() {
  const id = 'eq-txe';
  const fins = Array.from({ length: 21 }, (_, k) => 140 + k * 9);
  const sideFins = Array.from({ length: 16 }, (_, k) => 265 + k * 10);
  return (
    <Drawing id={id} w={1000} h={510} title="Pole-mounted distribution transformer: front and side elevations"
      caption="An oil-filled distribution transformer as hung on a pole. The HV bushings on the cover take the 11 kV line through drop-out fuses; arcing horns give a lightning surge a gap to flash across instead of over the porcelain. The LV bushings (n, a, b, c) feed the low-voltage cables. The corrugated tank wall is the cooling surface. The conservator keeps the tank full as the oil expands and contracts; air drawn in passes through the silica-gel breather, which dries it, and the gel changes colour as it takes up water. The off-circuit tap switch changes the HV turns and may only be moved with the transformer switched off.">
      {/* front elevation */}
      <rect x={150} y={120} width={160} height={30} rx={15} fill={STEEL2} stroke={INK} />
      <rect x={226} y={150} width={8} height={40} fill={STEEL3} />
      {[170, 230, 290].map((x) => <Bushing key={x} x={x} top={95} base={190} horn />)}
      <rect x={120} y={190} width={220} height={10} fill={STEEL3} stroke={INK} />
      <path d="M122,190 L126,176 L134,176 L138,190 M322,190 L326,176 L334,176 L338,190" fill={STEEL2} stroke={INK} />
      <rect x={318} y={170} width={14} height={20} rx={3} fill={STEEL3} stroke={INK} /><line x1={325} y1={170} x2={333} y2={162} stroke={INK} strokeWidth={3} />
      <rect x={130} y={200} width={200} height={230} fill={STEEL} stroke={INK} strokeWidth={2} />
      {fins.map((x) => <line key={x} x1={x} y1={265} x2={x} y2={415} stroke={STEEL3} strokeWidth={3} />)}
      {[[170, 'n'], [210, 'a'], [250, 'b'], [290, 'c']].map(([x, t]) => (
        <g key={t as string}><circle cx={x as number} cy={230} r={12} fill={PORC} /><circle cx={x as number} cy={230} r={6} fill="#a16207" /><circle cx={x as number} cy={230} r={3} fill={STEEL3} />
          <Tx x={x as number} y={256} t={t as string} fs={12} b /></g>
      ))}
      <rect x={195} y={300} width={70} height={42} rx={3} fill="#fff" stroke={INK} />
      {[0, 1, 2, 3].map((k) => <line key={k} x1={203} y1={311 + k * 8} x2={257} y2={311 + k * 8} stroke={STEEL3} strokeWidth={2} />)}
      <rect x={118} y={414} width={12} height={10} fill={STEEL3} stroke={INK} />
      <circle cx={322} cy={420} r={5} fill={COPPER} />
      <path d="M322,425 L322,442 M312,442 L332,442 M316,447 L328,447 M320,452 L324,452" stroke={INK} strokeWidth={2} />
      <rect x={125} y={430} width={210} height={10} fill={STEEL3} stroke={INK} />
      <Tx x={230} y={490} t="Front elevation" fs={14} b />
      <Callout id={id} x={162} y={140} tx={150} ty={70} t="HV bushing (11 kV)" a="end" />
      <Callout id={id} x={129} y={182} tx={110} ty={175} t="Lifting lug" a="end" />
      <Callout id={id} x={160} y={232} tx={110} ty={230} t={'LV bushings\n(n a b c)'} a="end" />
      <Callout id={id} x={200} y={320} tx={110} ty={320} t="Rating plate" a="end" />
      <Callout id={id} x={120} y={419} tx={100} ty={400} t="Drain valve" a="end" />
      <Callout id={id} x={312} y={110} tx={360} ty={82} t="Arcing horn gap" />
      <Callout id={id} x={308} y={135} tx={360} ty={128} t="Conservator" />
      <Callout id={id} x={330} y={175} tx={360} ty={172} t="Off-circuit tap switch" />
      <Callout id={id} x={322} y={330} tx={360} ty={330} t={'Corrugated tank\nwall (cooling)'} />
      <Callout id={id} x={326} y={420} tx={360} ty={440} t="Earth terminal" />
      {/* side elevation */}
      <rect x={668} y={151} width={6} height={39} fill={STEEL3} />
      <circle cx={670} cy={135} r={17} fill={STEEL2} stroke={INK} />
      <circle cx={670} cy={135} r={8} fill="#fff" stroke={INK} /><line x1={662} y1={137} x2={678} y2={137} stroke="#ca8a04" strokeWidth={3} />
      <path d="M687,135 L735,135 L735,150" fill="none" stroke={STEEL3} strokeWidth={4} />
      <rect x={727} y={150} width={16} height={40} rx={3} fill={SILICA} stroke={INK} />
      <rect x={729} y={170} width={12} height={18} fill="#16a34a" opacity={0.6} />
      <Bushing x={615} top={95} base={190} horn />
      <rect x={572} y={190} width={136} height={10} fill={STEEL3} stroke={INK} />
      <rect x={580} y={200} width={120} height={230} fill={STEEL} stroke={INK} strokeWidth={2} />
      {sideFins.map((y) => <g key={y}><rect x={562} y={y} width={18} height={5} fill={STEEL3} /><rect x={700} y={y} width={18} height={5} fill={STEEL3} /></g>)}
      <rect x={556} y={225} width={24} height={10} fill={PORC} /><rect x={550} y={222} width={6} height={16} fill={STEEL3} stroke={INK} />
      <rect x={575} y={430} width={130} height={10} fill={STEEL3} stroke={INK} />
      <rect x={800} y={40} width={30} height={460} fill="#a8a29e" stroke={INK} />
      <rect x={718} y={205} width={82} height={8} fill={STEEL3} stroke={INK} /><rect x={718} y={400} width={82} height={8} fill={STEEL3} stroke={INK} />
      <Tx x={650} y={490} t="Side elevation" fs={14} b />
      <Callout id={id} x={680} y={128} tx={845} ty={95} t={'Conservator end\nwith oil gauge'} />
      <Callout id={id} x={743} y={178} tx={845} ty={160} t={'Silica-gel\nbreather'} />
      <Callout id={id} x={760} y={209} tx={845} ty={225} t="Pole brackets" />
      <Callout id={id} x={716} y={330} tx={845} ty={330} t="Cooling fins" />
      <Callout id={id} x={815} y={460} tx={845} ty={455} t="Pole" />
    </Drawing>
  );
}

function CoreCoil() {
  const id = 'eq-txc';
  const limbs = [60, 290, 520];
  const core = 'M40,60 L600,60 L600,400 L40,400 Z M120,110 L290,110 L290,350 L120,350 Z M350,110 L520,110 L520,350 L350,350 Z';
  return (
    <Drawing id={id} w={1000} h={470} anim title="Core and windings, and a section through an HV bushing"
      caption="Left: three limbs of laminated silicon steel carry the flux; each limb carries one phase, with the low-voltage winding next to the core and the high-voltage winding outside it, separated by insulating cylinders and oil ducts that let the oil carry heat away. The middle limb is cut away to show the layers. The moving purple line is the alternating flux, which links both windings on a limb; that shared flux is what transfers the power. Right: an HV bushing in section. The conductor passes through the porcelain; the sheds lengthen the path a leakage current would have to creep along, and the gasket under the clamping flange keeps the oil in and the water out.">
      <path d={core} fill={STEEL3} fillRule="evenodd" stroke={INK} strokeWidth={2} />
      {[72, 84, 96].map((y) => <line key={y} x1={40} y1={y} x2={600} y2={y} stroke={STEEL} strokeWidth={1} />)}
      {[364, 376, 388].map((y) => <line key={y} x1={40} y1={y} x2={600} y2={y} stroke={STEEL} strokeWidth={1} />)}
      {limbs.filter((x) => x !== 290).map((x) => (
        <g key={x}>
          <rect x={x - 46} y={118} width={152} height={224} rx={8} fill="#93c5fd" stroke={INK} />
          {Array.from({ length: 13 }, (_, k) => <line key={k} x1={x - 46} y1={130 + k * 16} x2={x + 106} y2={130 + k * 16} stroke="#3b82f6" strokeWidth={1} />)}
        </g>
      ))}
      {/* cut-away middle limb: HV strip, duct, LV strip, core */}
      {[[244, 22, '#93c5fd'], [374, 22, '#93c5fd'], [266, 6, OIL], [368, 6, OIL], [272, 14, COPPER], [354, 14, COPPER]].map(([x, w, c]) => (
        <rect key={x as number} x={x as number} y={118} width={w as number} height={224} fill={c as string} stroke={INK} strokeWidth={1} />
      ))}
      <path d="M90,85 L320,85 L320,375 L90,375 Z" fill="none" stroke="#7c3aed" strokeWidth={3} className="eqa-flow" />
      <path d="M320,85 L550,85 L550,375 L320,375" fill="none" stroke="#7c3aed" strokeWidth={3} className="eqa-flow-r" />
      <Tx x={320} y={40} t="Three-limb core, one phase per limb" fs={13} b />
      <Callout id={id} x={200} y={78} tx={200} ty={22} t="Yoke (laminated)" a="middle" />
      <Callout id={id} x={30} y={230} tx={20} ty={440} t="HV winding (outer)" a="start" />
      <Callout id={id} x={279} y={300} tx={170} ty={440} t="LV winding (inner)" a="start" />
      <Callout id={id} x={269} y={250} tx={330} ty={440} t="Oil duct" a="start" />
      <Callout id={id} x={320} y={200} tx={440} ty={440} t="Core limb" a="start" />
      <Callout id={id} x={470} y={85} tx={560} ty={22} t="Flux (animated)" a="middle" />
      {/* bushing section */}
      <rect x={660} y={300} width={320} height={130} fill={OIL} />
      <rect x={660} y={292} width={320} height={10} fill={STEEL3} stroke={INK} />
      <path d={`M808,292 ${Array.from({ length: 5 }, (_, k) => `L808,${270 - k * 34} L782,${262 - k * 34} L782,${254 - k * 34} L808,${250 - k * 34}`).join(' ')} L808,106 L822,106 L822,292 Z`} fill={PORC} stroke={INK} />
      <path d={`M852,292 ${Array.from({ length: 5 }, (_, k) => `L852,${270 - k * 34} L878,${262 - k * 34} L878,${254 - k * 34} L852,${250 - k * 34}`).join(' ')} L852,106 L838,106 L838,292 Z`} fill={PORC} stroke={INK} />
      <rect x={824} y={70} width={12} height={330} fill={COPPER} stroke={INK} />
      <rect x={816} y={78} width={28} height={10} fill={STEEL3} stroke={INK} />
      <rect x={790} y={280} width={80} height={12} fill={STEEL3} stroke={INK} />
      <rect x={796} y={292} width={68} height={4} fill="#111827" />
      <path d="M812,302 L812,350 L848,350 L848,302" fill="#fde68a" stroke={INK} />
      <path d="M830,400 L830,425 L700,425" fill="none" stroke={COPPER} strokeWidth={4} />
      <Callout id={id} x={836} y={83} tx={900} ty={70} t={'Terminal\nstud'} />
      <Callout id={id} x={878} y={190} tx={900} ty={150} t={'Porcelain\nsheds'} />
      <Callout id={id} x={836} y={230} tx={900} ty={230} t="Conductor" />
      <Callout id={id} x={868} y={285} tx={900} ty={262} t={'Clamping\nflange'} />
      <Callout id={id} x={860} y={294} tx={900} ty={312} t="Gasket" />
      <Callout id={id} x={700} y={297} tx={672} ty={270} t="Tank cover" />
      <Callout id={id} x={760} y={380} tx={900} ty={370} t="Oil" />
      <Callout id={id} x={720} y={425} tx={672} ty={455} t="Lead to HV winding" />
    </Drawing>
  );
}

function coil(x1: number, y1: number, x2: number, y2: number, n = 4) {
  const dx = (x2 - x1) / n, dy = (y2 - y1) / n, r = Math.hypot(dx, dy) / 2;
  return `M${x1},${y1} ` + Array.from({ length: n }, () => `a${r},${r} 0 0 1 ${dx},${dy}`).join(' ');
}

function VectorGroup() {
  const id = 'eq-txv';
  const e = TX_EXAMPLE;
  const P = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
  const [Ax, Ay] = P(200, 210, 110, 90), [Bx, By] = P(200, 210, 110, -30), [Cx, Cy] = P(200, 210, 110, 210);
  const hvPh: [number, number, string][] = [[Ax, Ay, 'A (1U)'], [Bx, By, 'B (1V)'], [Cx, Cy, 'C (1W)']];
  const lv: [number, string, string][] = [[120, 'a', L1], [0, 'b', L2], [240, 'c', L3]];
  const pc = [720, 210];
  return (
    <Drawing id={id} w={1000} h={400} title="Dyn11: delta HV, star LV with neutral, LV leading HV by 30°"
      caption={`Dyn11 is the usual vector group for distribution transformers. HV delta (D): each HV winding sits across two 11 kV lines, so it sees the full ${f(e.hv, 0)} V. LV star (y) with the neutral brought out (n): each LV winding sees ${f(e.lv, 0)} / √3 = ${f(e.lv / Math.sqrt(3), 0)} V, phase to neutral. The 11 is the clock position of the LV phasor a when the HV phasor A points to 12: the LV voltages lead the HV by 30°. Two transformers may run in parallel only if their vector groups, ratios and taps match and their impedances are close.`}>
      <Tx x={200} y={30} t="HV delta (D), 11 kV" fs={14} b />
      <path d={coil(Ax, Ay, Bx, By, 5)} fill="none" stroke="#2563eb" strokeWidth={3} />
      <path d={coil(Bx, By, Cx, Cy, 5)} fill="none" stroke="#2563eb" strokeWidth={3} />
      <path d={coil(Cx, Cy, Ax, Ay, 5)} fill="none" stroke="#2563eb" strokeWidth={3} />
      {hvPh.map(([x, y, t]) => <g key={t}><circle cx={x} cy={y} r={6} fill={INK} /><Tx x={y < 150 ? x : x < 200 ? x - 12 : x + 12} y={y < 150 ? y - 14 : y + 24} t={t} fs={12} b a={y < 150 ? 'middle' : x < 200 ? 'end' : 'start'} /></g>)}
      <Tx x={430} y={30} t="LV star (yn), 433 V" fs={14} b />
      {lv.map(([deg, t, c]) => {
        const [x, y] = P(430, 210, 100, deg);
        return <g key={t}><path d={coil(430, 210, x, y, 4)} fill="none" stroke={c} strokeWidth={3} /><circle cx={x} cy={y} r={6} fill={c} /><Tx x={x} y={y + (deg === 120 ? -12 : 24)} t={`${t} (2${t === 'a' ? 'U' : t === 'b' ? 'V' : 'W'})`} fs={12} b /></g>;
      })}
      <circle cx={430} cy={210} r={6} fill="#2563eb" /><Tx x={400} y={236} t="n" fs={13} b c="#2563eb" />
      {/* phasor diagram */}
      <Tx x={pc[0]} y={30} t="Phasors (clock)" fs={14} b />
      <circle cx={pc[0]} cy={pc[1]} r={140} fill="none" stroke={STEEL2} strokeDasharray="3 5" />
      {Array.from({ length: 12 }, (_, k) => { const [x, y] = P(pc[0], pc[1], 150, 90 - k * 30); return <Tx key={k} x={x} y={y + 4} t={`${k === 0 ? 12 : k}`} fs={11} c={MUTED} />; })}
      <path d={`M${P(pc[0], pc[1], 120, 90).join(',')} L${P(pc[0], pc[1], 120, -30).join(',')} L${P(pc[0], pc[1], 120, 210).join(',')} Z`} fill="none" stroke="#2563eb" strokeWidth={2.5} />
      {lv.map(([deg, t, c]) => { const [x, y] = P(pc[0], pc[1], 80, deg); return <g key={t}><line x1={pc[0]} y1={pc[1]} x2={x} y2={y} stroke={c} strokeWidth={3} /><Tx x={x + (deg === 0 ? 12 : deg === 240 ? -14 : -8)} y={y + (deg === 240 ? 14 : -6)} t={t} fs={13} b c={c} /></g>; })}
      <Tx x={pc[0]} y={pc[1] - 128} t="A" fs={13} b c="#2563eb" />
      <path d={`M${pc[0]},${pc[1] - 50} A50,50 0 0 0 ${P(pc[0], pc[1], 50, 120).join(',')}`} fill="none" stroke="#dc2626" strokeWidth={2} />
      <line x1={pc[0]} y1={pc[1]} x2={pc[0]} y2={pc[1] - 120} stroke="#2563eb" strokeWidth={1.5} strokeDasharray="4 4" />
      <Tx x={pc[0] - 20} y={pc[1] - 58} t="30°" fs={12} b c="#dc2626" />
      <Tx x={pc[0]} y={385} t="HV triangle A at 12 o'clock; LV a at 11 o'clock" fs={12} c={MUTED} />
    </Drawing>
  );
}

export default function TransformerSheet() {
  const e = TX_EXAMPLE;
  const iHv = lineCurrentA(e.kVA, e.hv), iLv = lineCurrentA(e.kVA, e.lv);
  const ratio = dynTurnsRatio(e.hv, e.lv);
  const isc = lvFaultCurrentA(e.kVA, e.lv, e.z);
  const atPrincipal = tapLvV(e.lv, e.supply, e.hv, 0), atPlus5 = tapLvV(e.lv, e.supply, e.hv, 5);
  return (
    <Sheet id="distribution-transformer" title="Distribution transformer: construction, connections and taps" sub="Pole-mounted 11 kV / 433 V oil-filled unit, from the outside in">
      <Elevations />
      <CoreCoil />
      <VectorGroup />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>I = S / (√3 × V<sub>line</sub>)</Formula>
          <Formula>Dyn turns ratio = V<sub>HV</sub> / (V<sub>LV</sub> / √3)</Formula>
          <Formula>V<sub>LV</sub> = V<sub>LV rated</sub> × V<sub>supply</sub> / (V<sub>HV rated</sub> × (1 + tap))</Formula>
          <Formula>I<sub>sc</sub> ≈ I<sub>LV</sub> / z   (transformer impedance only)</Formula>
        </Card>
        <Card title={`Worked example: ${e.kVA} kVA, 11 kV / 433 V, Dyn11, z = ${e.z} %`} tone="green">
          <p>HV line current: 100,000 / (√3 × 11,000) = <strong>{f(iHv, 2)} A</strong>.</p>
          <p>LV line current: 100,000 / (√3 × 433) = <strong>{f(iLv, 1)} A</strong>.</p>
          <p>Turns ratio: 11,000 / ({f(e.lv, 0)} / √3 = {f(e.lv / Math.sqrt(3), 0)} V) = <strong>{f(ratio, 1)}</strong>.</p>
          <p>Fault current at the LV terminals: {f(iLv, 1)} / {f(e.z / 100, 2)} = <strong>{f(isc / 1000, 2)} kA</strong>, the most the transformer alone can pass; the LV breaker must be able to break it.</p>
          <p>The 11 kV line is running at {f(e.supply / 1000, 1)} kV: on the principal tap the LV reads 433 × 11.5 / 11 = <strong>{f(atPrincipal, 1)} V</strong>. Switched off and moved to the +5 % tap: 433 × 11.5 / 11.55 = <strong>{f(atPlus5, 1)} V</strong>.</p>
        </Card>
        <Card title="Off-circuit taps (no-load LV voltage)" tone="slate">
          <Rows head={['Tap', 'HV rating', 'LV at 11.0 kV', 'LV at 11.5 kV']} rows={e.taps.map((t) => [
            `${t > 0 ? '+' : ''}${t} %`, `${f(e.hv * (1 + t / 100) / 1000, 3)} kV`, `${f(tapLvV(e.lv, e.hv, e.hv, t), 1)} V`, `${f(tapLvV(e.lv, e.supply, e.hv, t), 1)} V`,
          ])} />
          <p className="mt-2 text-sm text-slate-600">A higher tap adds HV turns and lowers the LV voltage. Tap numbering differs between makers: read the rating plate. Switch off and isolate before moving the tap switch.</p>
        </Card>
        <Card title="Routine checks" tone="red">
          <Ticks items={[
            'Oil level in the conservator gauge, and no leaks at gaskets, valves and fins.',
            'Breather gel colour: replace when most of it has changed colour.',
            'Bushings clean, not cracked or tracked; arcing-horn gaps set and not bridged.',
            'Earth connections tight and tested; LV neutral earthed as designed.',
            'Phase voltages and currents on load against the rating plate; unequal phase loading shows in the neutral current.',
            'Insulation resistance and an oil breakdown-voltage test at the intervals the utility or maker sets.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
