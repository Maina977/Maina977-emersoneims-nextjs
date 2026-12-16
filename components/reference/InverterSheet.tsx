/**
 * Hybrid inverter anatomy sheet for the solar fault-codes page (owner 2026-12-16: "the kind of illustrations that we
 * want" on the current page). Original drawings: wall-mounted hybrid inverter with display, LEDs, DC switch and
 * terminal row; bottom view of the terminals; which code family starts at each terminal; heat-loss worked example.
 */
import { Sheet, Drawing, Callout, Tx, Dim, Panel, Card, Formula, Rows, Ticks, Grid, f, INK, STEEL, STEEL2, STEEL3, MUTED } from './SheetParts';

export const INVERTER_EXAMPLE = { P: 5000, eta: 0.96 } as const;
/** Heat dissipated inside an inverter delivering P at efficiency eta: P x (1/eta - 1). */
export function inverterLossW(P: number, eta: number): number {
  return P * (1 / eta - 1);
}

const TERMS: { x: number; t: string; c: string }[] = [
  { x: 330, t: 'PV1', c: '#d97706' }, { x: 380, t: 'PV2', c: '#d97706' }, { x: 440, t: 'BAT', c: '#dc2626' },
  { x: 500, t: 'GRID', c: '#2563eb' }, { x: 560, t: 'LOAD', c: '#2563eb' }, { x: 620, t: 'GEN', c: '#2563eb' }, { x: 676, t: 'COM', c: '#64748b' },
];

function Pictorial() {
  const id = 'eq-inv';
  return (
    <Drawing id={id} w={1000} h={560} anim title="Hybrid inverter: display, controls and terminals"
      caption="The front shows the code (on the display), the state (LEDs: green normal, red fault or warning) and the buttons to page through the menu and the fault history. The DC switch on the side isolates the PV input. Every cable enters underneath: PV strings, battery, grid, backed-up loads, generator, and the communication ports for the battery management system (BMS), the CT or meter and Wi-Fi. A code tells you which of these to look at first. Here the display shows F24 and the FAULT light flashes.">
      {/* wall */}
      <rect x={250} y={20} width={500} height={420} fill="#f1f5f9" />
      {/* body */}
      <polygon points="290,60 310,46 710,46 690,60" fill="#f8fafc" stroke={INK} strokeWidth={1.5} />
      <polygon points="690,60 710,46 710,386 690,400" fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={290} y={60} width={400} height={340} rx={14} fill="#fff" stroke={INK} strokeWidth={2} />
      {/* heat sink fins on side */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <line key={k} x1={694} y1={90 + k * 28} x2={706} y2={82 + k * 28} stroke={STEEL3} strokeWidth={3} />)}
      {/* display */}
      <rect x={380} y={100} width={220} height={110} rx={8} fill="#1f2937" stroke={INK} />
      <rect x={392} y={112} width={196} height={86} rx={4} fill="#a7f3d0" />
      <Tx x={490} y={150} t="F24" fs={30} b c="#064e3b" />
      <Tx x={490} y={180} t="insulation fault" fs={12} c="#065f46" />
      {/* LEDs */}
      {[['#22c55e', 'RUN'], ['#f59e0b', 'COM'], ['#dc2626', 'FAULT']].map(([c, t], k) => (
        <g key={t}><circle cx={415 + k * 75} cy={236} r={8} fill={c} stroke={INK} /><Tx x={415 + k * 75} y={258} t={t} fs={10} c={MUTED} /></g>
      ))}
      <circle cx={565} cy={236} r={13} fill="none" stroke="#dc2626" strokeWidth={3} className="eqa-blink" />
      {/* buttons */}
      {['ESC', '▲', '▼', 'ENTER'].map((t, k) => <g key={t}><rect x={390 + k * 52} y={276} width={44} height={24} rx={5} fill={STEEL} stroke={INK} /><Tx x={412 + k * 52} y={292} t={t} fs={10} b /></g>)}
      {/* DC switch */}
      <circle cx={318} cy={330} r={18} fill="#fde047" stroke={INK} />
      <rect x={312} y={316} width={12} height={28} rx={3} fill="#dc2626" stroke={INK} />
      <Tx x={318} y={366} t="DC" fs={10} b />
      {/* terminals under */}
      {TERMS.map((s) => (
        <g key={s.t}>
          <rect x={s.x - 18} y={400} width={36} height={14} fill="#374151" />
          <path d={`M${s.x},414 C${s.x},450 ${s.x - 10},470 ${s.x - 20},500`} stroke={s.c} strokeWidth={6} fill="none" />
          <Tx x={s.x} y={394} t={s.t} fs={10} b c={INK} />
        </g>
      ))}
      <Callout id={id} x={392} y={150} tx={230} ty={110} t={'Display: code\nand fault history'} a="end" />
      <Callout id={id} x={565} y={236} tx={780} ty={220} t={'Status LEDs'} />
      <Callout id={id} x={520} y={288} tx={780} ty={290} t={'Menu buttons'} />
      <Callout id={id} x={304} y={330} tx={230} ty={330} t={'DC isolator\n(PV input)'} a="end" />
      <Callout id={id} x={706} y={160} tx={780} ty={140} t={'Heat sink:\nkeep clear'} />
      <Callout id={id} x={340} y={480} tx={230} ty={470} t={'PV strings in'} a="end" />
      <Callout id={id} x={436} y={470} tx={330} ty={540} t={'Battery'} a="middle" />
      <Callout id={id} x={560} y={480} tx={560} ty={540} t={'Grid · loads · generator'} a="middle" />
      <Callout id={id} x={668} y={486} tx={780} ty={470} t={'BMS · CT · Wi-Fi\nports'} />
    </Drawing>
  );
}

function CodeMap() {
  const id = 'eq-inv-map';
  const rows: [string, string, string][] = [
    ['PV1 / PV2', '#d97706', 'PV over-voltage, insulation (ISO) fault, string reverse, low PV'],
    ['BAT', '#dc2626', 'Battery over / under voltage, BMS alarm, over-current, battery reversed'],
    ['GRID', '#2563eb', 'Grid over / under voltage or frequency, no grid, islanding'],
    ['LOAD', '#2563eb', 'Overload, output short circuit'],
    ['GEN', '#2563eb', 'Generator voltage or frequency out of range'],
    ['COM', '#64748b', 'BMS communication lost, meter / CT error'],
    ['Inside', '#111827', 'Over-temperature, fan fault, DC bus, relay or hardware fault'],
  ];
  return (
    <Drawing id={id} w={1000} h={330} title="Which terminal each code family points to"
      caption="Most codes describe the supply on one terminal, not a broken inverter. Read the code, find its family, and check that terminal's supply and wiring first. Only the last row starts inside the inverter itself.">
      <rect x={30} y={30} width={180} height={270} rx={12} fill="#fff" stroke={INK} strokeWidth={2} />
      <rect x={60} y={50} width={120} height={50} rx={6} fill="#a7f3d0" stroke={INK} />
      <Tx x={120} y={82} t="F24" fs={20} b c="#064e3b" />
      <Tx x={120} y={140} t="Inverter" fs={14} b />
      {rows.map(([t, c, d], i) => (
        <g key={t}>
          <line x1={210} y1={60 + i * 37} x2={300} y2={60 + i * 37} stroke={c} strokeWidth={4} />
          <rect x={300} y={44 + i * 37} width={90} height={30} rx={5} fill="#fff" stroke={c} strokeWidth={2} />
          <Tx x={345} y={64 + i * 37} t={t} fs={12} b />
          <Tx x={404} y={64 + i * 37} t={d} fs={13} a="start" />
        </g>
      ))}
    </Drawing>
  );
}

function Elevations() {
  const id = 'eq-inv-el';
  return (
    <Drawing id={id} w={1000} h={230} title="Inverter elevations and the space it needs"
      caption="Front and side views with the free space the maker requires above, below and at the sides for cooling air and cable bending (the distances are in the installation manual). A cramped or sunny position is a common cause of over-temperature and derating codes.">
      <Panel x={20} y={24} w={300} h={190} t="Front" />
      <rect x={120} y={60} width={100} height={120} rx={8} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <rect x={140} y={76} width={60} height={30} fill="#a7f3d0" stroke={INK} />
      <rect x={80} y={44} width={180} height={156} fill="none" stroke={MUTED} strokeDasharray="5 4" />
      <Tx x={170} y={56} t="clearance" fs={10} c={MUTED} />
      <Dim id={id} x1={120} y1={196} x2={220} y2={196} t="W" />
      <Panel x={340} y={24} w={200} h={190} t="Side" />
      <rect x={410} y={60} width={40} height={120} rx={6} fill={STEEL2} stroke={INK} strokeWidth={1.5} />
      <rect x={400} y={50} width={6} height={140} fill={STEEL3} />
      <Tx x={386} y={120} t="wall" fs={10} c={MUTED} a="end" />
      <Dim id={id} x1={410} y1={196} x2={450} y2={196} t="D" />
      <Panel x={560} y={24} w={420} h={190} t="Underside (terminals)" />
      <rect x={590} y={90} width={360} height={60} rx={6} fill="#fff" stroke={INK} strokeWidth={1.5} />
      {TERMS.map((s, k) => <g key={s.t}><circle cx={620 + k * 50} cy={120} r={13} fill="#374151" /><Tx x={620 + k * 50} y={172} t={s.t} fs={10} b c={s.c} /></g>)}
    </Drawing>
  );
}

export default function InverterSheet() {
  const e = INVERTER_EXAMPLE;
  const loss = inverterLossW(e.P, e.eta);
  return (
    <Sheet id="inverter-anatomy" title="Hybrid inverter: where the code is read and where it comes from" sub="Display, terminals and the fault family behind each">
      <Pictorial />
      <CodeMap />
      <Elevations />
      <Grid>
        <Card title="Reading a code: steps" tone="blue">
          <Ticks items={[
            'Write down the code exactly as shown, with the time; photograph the screen.',
            'Open the fault history (menu buttons or the app) and note how often it has happened and when.',
            'Find the family in the table on this page, then the terminal it points to.',
            'Check that terminal\'s supply and wiring before resetting anything.',
          ]} />
        </Card>
        <Card title="Worked example: why heat matters" tone="green">
          <Formula>P<sub>loss</sub> = P<sub>out</sub> × (1 / η − 1)</Formula>
          <p>A {f(e.P / 1000, 0)} kW inverter at {e.eta * 100} % efficiency turns {f(e.P / 1000, 0)} 000 × (1 / {e.eta} − 1) = <strong>{f(loss)} W</strong> into heat inside the case, about as much as two old filament bulbs, all day. Without the clearance and shade the maker asks for, the case heats up, output is reduced (derating) and an over-temperature code follows.</p>
        </Card>
        <Card title="Codes and their first check" tone="amber">
          <Rows head={['Code family', 'First check']} rows={[
            ['PV / insulation', 'Combiner box, connectors, string insulation (drawings above)'],
            ['Battery / BMS', 'Battery voltage, BMS cable and protocol setting, battery breaker'],
            ['Grid', 'Measure the grid voltage and frequency at the terminals'],
            ['Overload', 'Add up the running loads; look for motor starts'],
            ['Over-temperature', 'Clearance, sun, dust on the heat sink, fan'],
          ]} />
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'A code is information, not a fault in the inverter, until the terminal it points to checks out.',
            'Isolate PV, battery and AC before opening the terminal cover, and wait the time on the label.',
            'Never clear the fault history: it is the record of what happened.',
            'If the same code returns after a correct reset, stop resetting and find the cause.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
