/**
 * Generator acoustic canopy sheet (owner 2026-12-16). Original drawings: cutaway canopy with airflow, elevations and
 * a noise-versus-distance chart against the Kenya noise limits (L.N. 61 of 2009, First Schedule); worked examples
 * from lib/reference/equipmentCalcs.ts.
 */
import { KENYA_NOISE_LIMITS_DBA, splAtDistance, distanceForLimit, coolingAirM3s } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Dim, Panel, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL2, STEEL3, MUTED,
  Flow,
} from './SheetParts';

export const CANOPY_EXAMPLE = { L7: 75, r1: 7, heatKW: 60, dT: 10 } as const;
const CAN = '#d1d5db', AIR = '#0284c7';

function Cutaway() {
  const id = 'eq-canopy';
  return (
    <Drawing id={id} w={1000} h={520} anim title="Generator acoustic canopy, cut away"
      caption="Cooling air enters through acoustic louvres at the alternator end, passes over the alternator and engine and leaves through the radiator and a discharge attenuator at the other end. Panels are lined with acoustic foam; the exhaust silencer sits on the roof with a rain cap. The base frame is usually the fuel tank, with its fill point and level gauge outside. Lifting eyes, lockable doors, a control-panel window and an outside emergency stop complete the canopy. The moving marks show the cooling air coming in, crossing the set and leaving hot.">
      <defs>
        <pattern id={`${id}-foam`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#fde68a" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#d97706" strokeWidth="2" />
        </pattern>
      </defs>
      {/* base tank */}
      <rect x={140} y={400} width={620} height={52} fill="#374151" stroke={INK} strokeWidth={1.8} />
      <polygon points="760,400 800,370 800,422 760,452" fill="#1f2937" stroke={INK} />
      <rect x={190} y={410} width={22} height={14} fill="#facc15" stroke={INK} />
      <rect x={250} y={412} width={60} height={10} fill="#fff" stroke={INK} />
      {/* canopy body */}
      <polygon points="150,140 190,110 790,110 750,140" fill="#e5e7eb" stroke={INK} strokeWidth={1.5} />
      <polygon points="750,140 790,110 790,370 750,400" fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={150} y={140} width={600} height={260} fill={CAN} stroke={INK} strokeWidth={2} />
      {/* louvres on right face (intake) */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <line key={k} x1={756} y1={170 + k * 22} x2={784} y2={150 + k * 22} stroke={INK} strokeWidth={2} />)}
      {/* cutaway opening with foam lining */}
      <rect x={200} y={165} width={480} height={215} fill={`url(#${id}-foam)`} stroke={INK} />
      <rect x={212} y={177} width={456} height={191} fill="#f8fafc" stroke={STEEL3} />
      {/* radiator and discharge attenuator at left */}
      <rect x={222} y={190} width={34} height={168} fill="#9ca3af" stroke={INK} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <line key={k} x1={222} y1={196 + k * 16} x2={256} y2={196 + k * 16} stroke="#4b5563" />)}
      <circle cx={276} cy={274} r={40} fill="none" stroke={STEEL3} strokeWidth={3} strokeDasharray="10 6" />
      {[0, 1, 2].map((k) => <rect key={k} x={156 + k * 14} y={180} width={8} height={200} fill={`url(#${id}-foam)`} stroke={INK} />)}
      {/* engine */}
      <rect x={320} y={220} width={200} height={130} rx={8} fill="#6b7280" stroke={INK} strokeWidth={1.5} />
      <rect x={336} y={196} width={168} height={30} rx={4} fill="#4b5563" stroke={INK} />
      {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={346 + k * 26} y={202} width={18} height={18} rx={2} fill="#9ca3af" />)}
      <Tx x={420} y={292} t="Engine" fs={14} b c="#fff" />
      {/* alternator */}
      <rect x={520} y={238} width={120} height={104} rx={14} fill="#0f766e" stroke={INK} strokeWidth={1.5} />
      <Tx x={580} y={295} t="Alternator" fs={13} b c="#fff" />
      {/* exhaust silencer on roof */}
      <rect x={400} y={78} width={170} height={30} rx={15} fill="#4b5563" stroke={INK} />
      <line x1={570} y1={93} x2={600} y2={93} stroke={INK} strokeWidth={6} />
      <line x1={600} y1={96} x2={600} y2={40} stroke={INK} strokeWidth={6} />
      <polygon points="588,40 612,40 606,30 594,30" fill="#9ca3af" stroke={INK} />
      <line x1={440} y1={108} x2={440} y2={196} stroke={INK} strokeWidth={5} />
      {/* lifting eyes */}
      {[260, 690].map((x) => <circle key={x} cx={x} cy={114} r={8} fill="none" stroke={INK} strokeWidth={4} />)}
      {/* door, control window, e-stop */}
      <rect x={690} y={170} width={50} height={200} fill="none" stroke={INK} strokeDasharray="4 3" />
      <rect x={698} y={190} width={34} height={26} fill="#1f2937" stroke={INK} />
      <rect x={702} y={194} width={26} height={12} fill="#4ade80" />
      <circle cx={715} cy={240} r={9} fill="#dc2626" stroke={INK} />
      <rect x={730} y={280} width={6} height={20} fill={INK} />
      {/* airflow */}
      {[200, 260, 320].map((y) => <line key={y} x1={880} y1={y} x2={800} y2={y} stroke={AIR} strokeWidth={3} markerEnd={`url(#${id}-ar)`} />)}
      <path d="M660,300 C560,370 400,370 300,300" stroke={AIR} strokeWidth={3} fill="none" strokeDasharray="8 6" markerEnd={`url(#${id}-ar)`} />
      {[200, 260, 320].map((y) => <line key={y} x1={148} y1={y} x2={60} y2={y} stroke="#dc2626" strokeWidth={3} markerEnd={`url(#${id}-ar)`} />)}
      <Flow c="#fff" w={1.4} d="M880,200 L806,200 M880,260 L806,260 M880,320 L806,320 M660,300 C560,370 400,370 306,304 M148,200 L66,200 M148,260 L66,260 M148,320 L66,320" />
      <Tx x={840} y={186} t="cool air in" fs={12} c={AIR} b />
      <Tx x={96} y={186} t="warm air out" fs={12} c="#dc2626" b />
      <Callout id={id} x={485} y={80} tx={330} ty={40} t="Exhaust silencer" a="end" />
      <Callout id={id} x={600} y={34} tx={680} ty={30} t="Rain cap" />
      <Callout id={id} x={260} y={108} tx={180} ty={80} t="Lifting eye" a="end" />
      <Callout id={id} x={239} y={330} tx={110} ty={470} t={'Radiator and\ndischarge attenuator'} a="middle" />
      <Callout id={id} x={206} y={372} tx={370} ty={490} t="Acoustic foam lining" a="middle" />
      <Callout id={id} x={784} y={180} tx={850} ty={120} t={'Intake louvres'} />
      <Callout id={id} x={715} y={202} tx={850} ty={240} t={'Control panel\nwindow'} />
      <Callout id={id} x={724} y={240} tx={850} ty={300} t={'Emergency stop'} />
      <Callout id={id} x={740} y={360} tx={850} ty={350} t={'Lockable door'} />
      <Callout id={id} x={500} y={440} tx={600} ty={490} t={'Base frame fuel tank'} />
      <Callout id={id} x={201} y={418} tx={225} ty={510} t={'Fuel fill'} a="middle" />
    </Drawing>
  );
}

function NoiseChart() {
  const id = 'eq-noise';
  const e = CANOPY_EXAMPLE;
  const x = (r: number) => 90 + (Math.log10(r) - Math.log10(5)) * 290; // 5 m .. ~1000 m
  const y = (db: number) => 40 + (80 - db) * 5.5; // 80 dB top, 30 dB bottom
  const curve = [5, 7, 10, 20, 50, 100, 200, 500, 1000].map((r) => `${x(r).toFixed(1)},${y(splAtDistance(e.L7, e.r1, r)).toFixed(1)}`).join(' ');
  const limits = [{ db: 60, t: 'Commercial, day 60', c: '#16a34a' }, { db: 50, t: 'Residential outdoor, day 50', c: '#d97706' }, { db: 35, t: 'Any zone, night 35', c: '#dc2626' }];
  return (
    <Drawing id={id} w={1000} h={360} title={`A ${e.L7} dB(A) at ${e.r1} m canopy: level against distance and the Kenya limits`}
      caption="Free-field rule for a small source: the level falls about 6 dB each time the distance doubles (20 log10 of the distance ratio). Walls, buildings and barriers change it, and the limits apply to the measured level at the receiver over the day or night period, including other noise. Use this to see whether a canopy is quiet enough before the site measurement.">
      <line x1={90} y1={y(30)} x2={970} y2={y(30)} stroke={INK} />
      <line x1={90} y1={y(30)} x2={90} y2={y(80)} stroke={INK} />
      {[30, 40, 50, 60, 70, 80].map((db) => <g key={db}><line x1={86} y1={y(db)} x2={90} y2={y(db)} stroke={INK} /><Tx x={82} y={y(db) + 4} t={`${db}`} fs={11} a="end" c={MUTED} /></g>)}
      {[5, 10, 20, 50, 100, 200, 500, 1000].map((r) => <g key={r}><line x1={x(r)} y1={y(30)} x2={x(r)} y2={y(30) + 4} stroke={INK} /><Tx x={x(r)} y={y(30) + 18} t={`${r}`} fs={11} c={MUTED} /></g>)}
      <Tx x={940} y={y(30) + 34} t="distance (m), log scale" fs={11} c={MUTED} a="end" />
      <Tx x={30} y={y(80) - 10} t="dB(A)" fs={11} c={MUTED} a="start" />
      {limits.map((l) => (
        <g key={l.db}>
          <line x1={90} y1={y(l.db)} x2={970} y2={y(l.db)} stroke={l.c} strokeDasharray="6 4" />
          <Tx x={966} y={y(l.db) - 5} t={l.t} fs={11} c={l.c} a="end" b />
          <circle cx={x(distanceForLimit(e.L7, e.r1, l.db))} cy={y(l.db)} r={5} fill={l.c} />
          <Tx x={x(distanceForLimit(e.L7, e.r1, l.db))} y={y(l.db) + 18} t={`${f(distanceForLimit(e.L7, e.r1, l.db), 0)} m`} fs={11} b c={l.c} />
        </g>
      ))}
      <polyline points={curve} fill="none" stroke="#1d4ed8" strokeWidth={3} />
      <circle cx={x(7)} cy={y(75)} r={5} fill="#1d4ed8" />
      <Tx x={x(7) + 8} y={y(75) - 8} t={`${e.L7} dB(A) at ${e.r1} m (canopy rating)`} fs={12} b c="#1d4ed8" a="start" />
    </Drawing>
  );
}

function Elevations() {
  const id = 'eq-canopy-el';
  return (
    <Drawing id={id} w={1000} h={250} title="Canopy elevations"
      caption="Side and end views with the clearances the site needs: room to open the doors fully on both sides, free air at the intake and discharge ends (no wall closer than the maker states), and space above the exhaust. L x W x H come from the maker's drawing.">
      <Panel x={20} y={24} w={520} h={210} t="Side elevation" />
      <rect x={60} y={70} width={420} height={110} fill={CAN} stroke={INK} strokeWidth={1.5} />
      <rect x={60} y={180} width={420} height={22} fill="#374151" />
      {[0, 1, 2].map((k) => <rect key={k} x={130 + k * 110} y={82} width={90} height={88} fill="none" stroke={INK} strokeDasharray="4 3" />)}
      <rect x={250} y={56} width={90} height={14} rx={7} fill="#4b5563" />
      <Dim id={id} x1={60} y1={220} x2={480} y2={220} t="L" />
      <Dim id={id} x1={44} y1={70} x2={44} y2={202} t="H" />
      <Panel x={560} y={24} w={200} h={210} t="End elevation" />
      <rect x={600} y={70} width={120} height={110} fill={CAN} stroke={INK} strokeWidth={1.5} />
      <rect x={600} y={180} width={120} height={22} fill="#374151" />
      {[0, 1, 2, 3, 4, 5].map((k) => <line key={k} x1={612} y1={86 + k * 15} x2={708} y2={86 + k * 15} stroke={INK} strokeWidth={2} />)}
      <Dim id={id} x1={600} y1={220} x2={720} y2={220} t="W" />
      <Panel x={780} y={24} w={200} h={210} t="Clearances" />
      <rect x={830} y={100} width={100} height={60} fill={CAN} stroke={INK} />
      <rect x={800} y={70} width={160} height={120} fill="none" stroke={MUTED} strokeDasharray="5 4" />
      <Tx x={880} y={86} t="door swing" fs={10} c={MUTED} />
      <Tx x={880} y={182} t="door swing" fs={10} c={MUTED} />
      <Tx x={880} y={134} t="set" fs={11} b />
      <Tx x={814} y={134} t="out" fs={10} c="#dc2626" b />
      <Tx x={946} y={134} t="in" fs={10} c={AIR} b />
    </Drawing>
  );
}

export default function CanopySheet() {
  const e = CANOPY_EXAMPLE;
  const q = coolingAirM3s(e.heatKW, e.dT);
  return (
    <Sheet id="generator-canopy" title="Generator acoustic canopy: parts, airflow, noise and cooling" sub="How a canopy keeps the set quiet, cool and within the noise limits">
      <Cutaway />
      <Elevations />
      <NoiseChart />
      <Grid>
        <Card title="Kenya noise limits, dB(A)" tone="amber">
          <Rows head={['Zone', 'Day', 'Night']} rows={KENYA_NOISE_LIMITS_DBA.map((l) => [l.zone, l.day, l.night])} />
          <p className="text-sm text-slate-600">First Schedule, Environmental Management and Co-ordination (Noise and Excessive Vibration Pollution) (Control) Regulations, 2009. Day 6.01 a.m. to 8.00 p.m., night 8.01 p.m. to 6.00 a.m.</p>
        </Card>
        <Card title="Worked example: noise" tone="green">
          <Formula>L<sub>2</sub> = L<sub>1</sub> − 20 log<sub>10</sub>(r<sub>2</sub> / r<sub>1</sub>)  ·  r = r<sub>1</sub> × 10<sup>(L1 − limit)/20</sup></Formula>
          <p>Canopy rated {e.L7} dB(A) at {e.r1} m. Distance to fall to:</p>
          <Rows head={['Limit', 'Distance']} rows={[
            ['60 dB(A), commercial by day', `${e.r1} × 10^(15/20) = ${f(distanceForLimit(e.L7, e.r1, 60))} m`],
            ['50 dB(A), residential by day', `${e.r1} × 10^(25/20) = ${f(distanceForLimit(e.L7, e.r1, 50))} m`],
            ['35 dB(A), any zone at night', `${e.r1} × 10^(40/20) = ${f(distanceForLimit(e.L7, e.r1, 35), 0)} m`],
          ]} />
          <p>At 28 m (four times 7 m) the level is {f(splAtDistance(e.L7, e.r1, 28))} dB(A). A set that runs at night near homes needs a much quieter canopy, a barrier or a different position.</p>
        </Card>
        <Card title="Worked example: cooling air" tone="blue">
          <Formula>Q = P<sub>heat</sub> / (ρ × c<sub>p</sub> × ΔT)</Formula>
          <p>Heat rejected to the canopy air {e.heatKW} kW (from the set&apos;s datasheet), air temperature rise {e.dT} K, ρ = 1.2 kg/m³, c<sub>p</sub> = 1.005 kJ/kg·K:</p>
          <p>Q = {e.heatKW} / (1.2 × 1.005 × {e.dT}) = <strong>{f(q, 2)} m³/s</strong>. The louvres and attenuators must pass this within the radiator fan&apos;s allowed restriction.</p>
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'Never block the intake or discharge: hot air recirculating into the intake overheats the set.',
            'Keep the exhaust silencer and its joints tight; leaks are loud and dangerous.',
            'The base tank needs its vent, fill cap and level gauge outside the canopy, and a bund or double skin where required.',
            'Check door seals and foam yearly: torn foam and open doors cost several dB.',
            'Measure at the boundary at the time the set really runs; night limits are the hard ones.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
