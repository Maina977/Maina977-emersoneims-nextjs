/**
 * Illustrations for the ATS / changeover and distribution-board references (2026-12-09). Server components: inline SVG
 * in the server HTML with a <title> and a written caption. Schematic, not to scale.
 * Colours in this file: blue = mains (utility) supply, amber = generator supply, violet = load side,
 * green = protective earth, grey = control / signal wiring, red = danger / forbidden path.
 */
import type { ReactNode } from 'react';
import { Fig, B, L, T, Legend, AC, DC, BYP, PE, TXT, SUB, BOX, EDGE, WARN } from './Figures';

/* ---------------------------------------------------------------- ATS / changeover ---------------------------------------------------------------- */

/* 1. Four kinds of changeover. */
export function ChangeoverTypes() {
  const id = 'fig-changeover-types';
  const Panel = ({ x, title, sub, children }: { x: number; title: string; sub: string; children: ReactNode }) => (
    <g>
      <rect x={x} y={30} width={210} height={300} rx={10} fill={BOX} stroke={EDGE} strokeWidth={1.4} />
      <T x={x + 105} y={56} t={title} c={TXT} fs={14} a="middle" b />
      <T x={x + 105} y={74} t={sub} fs={11} a="middle" />
      {children}
    </g>
  );
  return (
    <Fig id={id} w={900} h={350} title="Four ways to change over between mains and generator"
      caption="Manual changeover switch: a rotary (cam) or lever switch with positions 1 – 0 – 2; a person moves it after starting the generator. Automatic transfer switch (ATS) with contactors: two contactors, mechanically and electrically interlocked, driven by an AMF (auto mains failure) controller that also starts and stops the generator. Motorised breaker ATS: two moulded-case or air circuit breakers with motor operators and a mechanical interlock, used at higher currents and where the switch must also give overcurrent protection. Static transfer switch: thyristors switch between two already-live, synchronised sources within a fraction of a cycle; used in data centres between two UPS or utility feeds, not usually between mains and a generator that is not yet running.">
      <Panel x={10} title="Manual switch" sub="1 – 0 – 2 rotary / lever">
        <circle cx={115} cy={180} r={52} fill="none" stroke={EDGE} strokeWidth={2} />
        <T x={70} y={140} t="1" c={AC} fs={16} b /><T x={110} y={122} t="0" c={TXT} fs={16} b /><T x={152} y={140} t="2" c={DC} fs={16} b />
        <line x1={115} y1={180} x2={150} y2={146} stroke={TXT} strokeWidth={6} strokeLinecap="round" />
        <T x={115} y={262} t="1 = mains, 2 = generator" fs={11} a="middle" />
        <T x={115} y={280} t="0 = both off; never both on" fs={11} a="middle" />
        <T x={115} y={310} t="A person operates it" fs={11} a="middle" />
      </Panel>
      <Panel x={235} title="Contactor ATS" sub="with AMF controller">
        <B x={252} y={100} w={80} h={60} t="K1" s="mains" c={AC} />
        <B x={348} y={100} w={80} h={60} t="K2" s="gen" c={DC} />
        <line x1={332} y1={124} x2={348} y2={124} stroke={WARN} strokeWidth={3} />
        <T x={340} y={93} t="mechanical + electrical interlock" fs={10} a="middle" c={WARN} />
        <B x={270} y={210} w={140} h={46} t="AMF controller" s="senses, starts, transfers" fs={12} />
        <L id={id} p={[[340, 210], [340, 160]]} k="sg" dash="4 3" />
        <T x={340} y={290} t="Common up to a few hundred amps" fs={11} a="middle" />
        <T x={340} y={310} t="Fully automatic" fs={11} a="middle" />
      </Panel>
      <Panel x={460} title="Motorised breakers" sub="MCCB / ACB with motor operators">
        <B x={477} y={100} w={80} h={70} t="QF1" s="breaker" c={AC} />
        <B x={573} y={100} w={80} h={70} t="QF2" s="breaker" c={DC} />
        <rect x={557} y={128} width={16} height={14} fill={WARN} />
        <T x={565} y={192} t="interlocked; motor charges and closes" fs={10} a="middle" c={WARN} />
        <T x={565} y={240} t="Switches and protects" fs={11} a="middle" />
        <T x={565} y={260} t="(overcurrent releases)" fs={11} a="middle" />
        <T x={565} y={300} t="Used at high currents" fs={11} a="middle" />
      </Panel>
      <Panel x={685} title="Static transfer switch" sub="thyristors, two live sources">
        <path d="M720 140 l20 -20 v40 z M760 120 v40" fill="none" stroke={AC} strokeWidth={2.4} />
        <path d="M820 140 l20 -20 v40 z M860 120 v40" fill="none" stroke={DC} strokeWidth={2.4} />
        <T x={740} y={185} t="source A" fs={11} a="middle" /><T x={840} y={185} t="source B" fs={11} a="middle" />
        <T x={790} y={240} t="Transfer within a fraction" fs={11} a="middle" />
        <T x={790} y={258} t="of a cycle; both sources" fs={11} a="middle" />
        <T x={790} y={276} t="must already be live" fs={11} a="middle" />
        <T x={790} y={310} t="Data centres, dual UPS" fs={11} a="middle" />
      </Panel>
    </Fig>
  );
}

/* 2. Single-line diagram: mains, generator, ATS, distribution board. */
export function AtsSingleLine() {
  const id = 'fig-ats-sld';
  return (
    <Fig id={id} w={900} h={470} title="Single-line diagram of a standby generator with an ATS"
      caption="The utility supply passes through the meter and the main switch to the mains side of the ATS. The generator feeds the generator side through its own output breaker. The ATS output feeds the distribution board, which splits the supply into protected final circuits. The AMF controller watches the mains voltage and frequency (sensing wires shown dashed); on failure it starts the generator and, once the generator is stable, commands the transfer. Loads that must not run on the generator (for example large heaters on a small set) are fed from a separate non-essential board on the mains side of the ATS.">
      <Legend x={20} y={20} items={[['ac', 'mains'], ['dc', 'generator'], ['byp', 'load side'], ['sg', 'control']]} />
      <B x={20} y={60} w={140} h={54} t="Utility supply" s="service cable" c={AC} />
      <B x={200} y={60} w={110} h={54} t="Meter" c={AC} />
      <B x={350} y={60} w={130} h={54} t="Main switch" s="isolator / breaker" c={AC} />
      <L id={id} p={[[160, 87], [200, 87]]} /><L id={id} p={[[310, 87], [350, 87]]} />
      <L id={id} p={[[480, 87], [560, 87], [560, 170]]} />
      <B x={350} y={150} w={150} h={50} t="Non-essential DB" s="mains only" c={AC} fs={12} />
      <L id={id} p={[[520, 87], [520, 120], [425, 120], [425, 150]]} />

      <B x={20} y={300} w={140} h={60} t="Generator" s="alternator + engine" c={DC} />
      <B x={200} y={303} w={150} h={54} t="Generator breaker" s="output protection" c={DC} fs={12} />
      <L id={id} p={[[160, 330], [200, 330]]} k="dc" />
      <L id={id} p={[[350, 330], [560, 330], [560, 290]]} k="dc" />

      <rect x={510} y={170} width={100} height={120} rx={8} fill={BOX} stroke={TXT} strokeWidth={2} />
      <T x={560} y={222} t="ATS" c={TXT} fs={16} a="middle" b />
      <T x={560} y={242} t="mains | gen" fs={11} a="middle" />
      <L id={id} p={[[610, 230], [680, 230]]} k="byp" />
      <B x={680} y={196} w={180} h={68} t="Essential DB" s="lighting, sockets, pumps…" c={BYP} />
      <L id={id} p={[[770, 264], [770, 320]]} k="byp" />
      <T x={770} y={340} t="final circuits (MCB / RCD)" fs={11} a="middle" />

      <B x={200} y={400} w={190} h={50} t="AMF controller" s="e.g. on the generator panel" fs={12} />
      <L id={id} p={[[295, 400], [295, 380], [90, 380], [90, 360]]} k="sg" dash="5 4" />
      <T x={100} y={396} t="start / stop" fs={11} />
      <L id={id} p={[[390, 425], [640, 425], [640, 290]]} k="sg" dash="5 4" />
      <T x={650} y={410} t="transfer command" fs={11} />
      <L id={id} p={[[390, 438], [880, 438], [880, 140], [560, 140], [560, 160]]} k="sg" dash="2 4" end={false} />
      <T x={700} y={132} t="mains sensing (V, Hz)" fs={11} />
    </Fig>
  );
}

/* 3. Contactor interlock control circuit. */
export function ContactorInterlock() {
  const id = 'fig-ats-interlock';
  const Coil = ({ x, t, c }: { x: number; t: string; c: string }) => (
    <g><circle cx={x} cy={300} r={22} fill={BOX} stroke={c} strokeWidth={2.4} /><T x={x} y={305} t={t} c={TXT} fs={13} a="middle" b /></g>
  );
  const NC = ({ x, y, t }: { x: number; y: number; t: string }) => (
    <g>
      <line x1={x} y1={y} x2={x} y2={y + 18} stroke={SUB} strokeWidth={2} />
      <line x1={x - 12} y1={y + 18} x2={x + 12} y2={y + 34} stroke={SUB} strokeWidth={2} />
      <line x1={x + 12} y1={y + 34} x2={x + 12} y2={y + 26} stroke={SUB} strokeWidth={2} />
      <line x1={x} y1={y + 34} x2={x} y2={y + 52} stroke={SUB} strokeWidth={2} />
      <T x={x + 18} y={y + 30} t={t} fs={11} />
    </g>
  );
  return (
    <Fig id={id} w={900} h={400} title="How the two contactors are stopped from closing together"
      caption="Electrical interlock: the coil of the mains contactor K1 is fed through a normally-closed auxiliary contact of the generator contactor K2, and K2's coil through a normally-closed auxiliary of K1, so neither coil can be energised while the other contactor is closed. Mechanical interlock: a bar or lever between the two contactors physically blocks one from closing while the other is in. Both are used together, because a welded main contact or a stuck auxiliary would defeat the electrical interlock alone. Closing both would connect the generator to the utility network: this can destroy the generator on reconnection and puts line workers at risk from back-feed.">
      <line x1={60} y1={60} x2={840} y2={60} stroke={SUB} strokeWidth={2} />
      <T x={60} y={48} t="control supply (from the controller)" fs={12} />
      <line x1={60} y1={360} x2={840} y2={360} stroke={SUB} strokeWidth={2} />
      <T x={60} y={384} t="return" fs={12} />
      {[[250, 'K1', AC, 'K2 NC aux', 'mains OK + command'], [650, 'K2', DC, 'K1 NC aux', 'generator OK + command']].map(([x, k, c, nc, cmd]) => (
        <g key={k as string}>
          <line x1={x as number} y1={60} x2={x as number} y2={110} stroke={SUB} strokeWidth={2} />
          <rect x={(x as number) - 40} y={110} width={80} height={36} rx={6} fill={BOX} stroke={EDGE} />
          <T x={x as number} y={133} t="relay" fs={11} a="middle" />
          <T x={(x as number) + 50} y={133} t={cmd as string} fs={11} />
          <line x1={x as number} y1={146} x2={x as number} y2={180} stroke={SUB} strokeWidth={2} />
          <NC x={x as number} y={180} t={nc as string} />
          <line x1={x as number} y1={232} x2={x as number} y2={278} stroke={SUB} strokeWidth={2} />
          <Coil x={x as number} t={k as string} c={c as string} />
          <line x1={x as number} y1={322} x2={x as number} y2={360} stroke={SUB} strokeWidth={2} />
        </g>
      ))}
      <path d="M272 300 C 400 250, 500 250, 628 300" fill="none" stroke={WARN} strokeWidth={2.4} strokeDasharray="7 5" />
      <T x={450} y={248} t="mechanical interlock" c={WARN} fs={12} a="middle" b />
    </Fig>
  );
}

/* 4. Automatic transfer sequence. */
export function TransferSequence() {
  const id = 'fig-ats-sequence';
  const steps: [string, string][] = [
    ['Mains fails', 'V or Hz out of limits'], ['Fail delay', 'ignores short dips'], ['Start', 'crank, engine runs'], ['Warm-up', 'V and Hz settle'],
    ['Transfer', 'K1 opens, K2 closes'], ['On generator', 'load supplied'], ['Mains returns', 'return delay runs'], ['Re-transfer', 'K2 opens, K1 closes'], ['Cool-down', 'engine off-load, then stops'],
  ];
  return (
    <Fig id={id} w={900} h={300} title="What an AMF controller does when the mains fails and returns"
      caption="Each delay is a setting in the controller, and the right value depends on the site: the fail delay stops the generator starting on a brief dip, the warm-up lets voltage and frequency stabilise before load is applied, the return delay proves the mains is stable before the load is moved back, and the cool-down runs the engine off-load before it stops, so turbocharged engines are not shut down hot. Settings and their factory defaults are listed in the controller manufacturer's manual for the model fitted.">
      {steps.map(([t, s], i) => {
        const col = i < 5 ? i : i - 5, x = 10 + col * 178, y = i < 5 ? 40 : 170;
        return (
          <g key={t}>
            <rect x={x} y={y} width={156} height={74} rx={8} fill={BOX} stroke={i === 4 || i === 7 ? TXT : i < 6 && i > 0 ? DC : AC} strokeWidth={1.8} />
            <T x={x + 78} y={y + 22} t={`${i + 1}`} c={SUB} fs={11} a="middle" />
            <T x={x + 78} y={y + 42} t={t} c={TXT} fs={13} a="middle" b />
            <T x={x + 78} y={y + 62} t={s} fs={11} a="middle" />
            {i !== 4 && i < 8 && <L id={id} p={[[x + 156, y + 37], [x + 176, y + 37]]} k="sg" />}
          </g>
        );
      })}
      <L id={id} p={[[798, 114], [798, 142], [88, 142], [88, 168]]} k="sg" />
      <T x={450} y={280} t="Read left to right, then the second row; steps 2 – 6 are the generator side, 7 – 9 the return to mains." fs={12} a="middle" />
    </Fig>
  );
}

/* 5. Open, delayed and closed transition. */
export function TransitionModes() {
  const id = 'fig-ats-transition';
  const Row = ({ y, title, gap, overlap }: { y: number; title: string; gap: number; overlap?: boolean }) => (
    <g>
      <T x={20} y={y + 4} t={title} c={TXT} fs={13} b />
      <T x={20} y={y + 30} t="source 1" fs={11} c={AC} /><T x={20} y={y + 58} t="source 2" fs={11} c={DC} />
      <polyline points={`120,${y + 26} 420,${y + 26} 420,${y + 40}`} fill="none" stroke={AC} strokeWidth={3} />
      <polyline points={`${overlap ? 380 : 420 + gap},${y + 68} ${overlap ? 380 : 420 + gap},${y + 54} 860,${y + 54}`} fill="none" stroke={DC} strokeWidth={3} />
      {!overlap && gap > 0 && <T x={420 + gap / 2} y={y + 82} t="gap with load off" fs={11} a="middle" />}
      {overlap && <T x={400} y={y + 82} t="brief overlap (sources synchronised)" fs={11} a="middle" />}
    </g>
  );
  return (
    <Fig id={id} w={900} h={340} title="Open, delayed and closed transition"
      caption="Open transition (break-before-make) is the normal ATS: the load is off for the time it takes to open one side and close the other. Delayed (centre-off) transition holds the load off for an adjustable time so motors run down and their residual voltage decays before the new source is applied, avoiding an out-of-phase reconnection that can trip breakers or damage couplings. Closed transition (make-before-break) parallels the two sources for a short time so the load sees no break; it needs a synchronising check and, where the utility is one of the sources, the supply authority's agreement for parallel connection.">
      <Row y={30} title="Open transition" gap={30} />
      <Row y={130} title="Delayed (centre-off)" gap={150} />
      <Row y={230} title="Closed transition" gap={0} overlap />
      <T x={860} y={320} t="time →" fs={12} a="end" />
    </Fig>
  );
}

/* 6. Three-pole versus four-pole (neutral switching). */
export function NeutralSwitching() {
  const id = 'fig-ats-neutral';
  const Poles = ({ x, n, title, note }: { x: number; n: 3 | 4; title: string; note: string }) => (
    <g>
      <T x={x + 200} y={30} t={title} c={TXT} fs={14} a="middle" b />
      {['L1', 'L2', 'L3', 'N'].map((p, i) => {
        const y = 60 + i * 44, switched = i < 3 || n === 4;
        return (
          <g key={p}>
            <T x={x} y={y + 5} t={p} c={p === 'N' ? SUB : AC} fs={12} b />
            <line x1={x + 26} y1={y} x2={x + 150} y2={y} stroke={p === 'N' ? SUB : AC} strokeWidth={2.4} />
            {switched
              ? <><line x1={x + 150} y1={y} x2={x + 190} y2={y - 14} stroke={TXT} strokeWidth={2.4} /><circle cx={x + 196} cy={y} r={3} fill={TXT} /></>
              : <line x1={x + 150} y1={y} x2={x + 196} y2={y} stroke={SUB} strokeWidth={2.4} />}
            <line x1={x + 196} y1={y} x2={x + 380} y2={y} stroke={p === 'N' ? SUB : BYP} strokeWidth={2.4} />
          </g>
        );
      })}
      <T x={x + 200} y={250} t={note} fs={11} a="middle" />
    </g>
  );
  return (
    <Fig id={id} w={900} h={280} title="Three-pole or four-pole ATS: switching the neutral"
      caption="With a three-pole ATS the neutral is never switched, so the load neutral stays permanently joined to both the mains and generator neutrals. That is correct when the generator neutral is not separately earthed. Where the generator neutral is bonded to earth at the generator (a separately derived source), a four-pole ATS is used so the neutral moves with the phases; otherwise neutral current divides between two earthed paths, and residual-current and earth-fault protection can trip without a fault or fail to see a real one. Which applies is set by the earthing arrangement of the installation, decided by the designer under IEC 60364 and the supply authority's rules.">
      <Poles x={20} n={3} title="3-pole: neutral solid" note="Neutral not switched: one common neutral" />
      <Poles x={470} n={4} title="4-pole: neutral switched" note="Neutral switched with the phases" />
    </Fig>
  );
}

/* 7. Installations: house, commercial building, multi-source site. */
export function AtsInstallations() {
  const id = 'fig-ats-installs';
  return (
    <Fig id={id} w={900} h={420} title="Where the changeover goes in a house, a commercial building and a large site"
      caption="House: the changeover sits beside the main consumer unit, between the meter's main switch and the board; often only essential circuits are moved to the generator. Commercial building: the ATS is in the main LV switchroom between the main incomer and the essential-services busbar, with non-essential loads left on a separate mains-only section. Large site: two generators synchronised onto a common bus with their own controllers, and a main ATS or breaker pair between the utility and the generator bus; see the generator synchronisation service for paralleling.">
      <g>
        <path d="M40 200 L150 120 L260 200 Z" fill={BOX} stroke={EDGE} strokeWidth={1.6} />
        <rect x={60} y={200} width={180} height={170} fill={BOX} stroke={EDGE} strokeWidth={1.6} />
        <rect x={80} y={230} width={36} height={50} rx={3} fill="none" stroke={AC} strokeWidth={2} /><T x={98} y={296} t="meter" fs={10} a="middle" />
        <rect x={130} y={230} width={36} height={50} rx={3} fill="none" stroke={TXT} strokeWidth={2} /><T x={148} y={296} t="ATS" fs={10} a="middle" />
        <rect x={180} y={230} width={46} height={66} rx={3} fill="none" stroke={BYP} strokeWidth={2} /><T x={203} y={312} t="board" fs={10} a="middle" />
        <L id={id} p={[[116, 255], [130, 255]]} /><L id={id} p={[[166, 255], [180, 255]]} k="byp" />
        <rect x={0} y={320} width={50} height={40} rx={4} fill={BOX} stroke={DC} strokeWidth={2} /><T x={25} y={345} t="gen" fs={10} a="middle" />
        <L id={id} p={[[50, 340], [148, 340], [148, 280]]} k="dc" />
        <T x={150} y={400} t="House" c={TXT} fs={14} a="middle" b />
      </g>
      <g>
        <rect x={320} y={70} width={250} height={300} fill={BOX} stroke={EDGE} strokeWidth={1.6} />
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={320} y1={120 + i * 50} x2={570} y2={120 + i * 50} stroke={EDGE} strokeWidth={0.8} />)}
        <rect x={340} y={290} width={210} height={66} rx={4} fill="#111827" stroke={TXT} strokeWidth={1.4} />
        <T x={445} y={310} t="LV switchroom (ground floor)" fs={11} a="middle" />
        <T x={360} y={336} t="incomer" fs={10} c={AC} /><T x={425} y={336} t="ATS" fs={10} c={TXT} /><T x={470} y={336} t="essential bus" fs={10} c={BYP} />
        <rect x={590} y={300} width={60} height={56} rx={4} fill={BOX} stroke={DC} strokeWidth={2} /><T x={620} y={333} t="gen" fs={11} a="middle" />
        <L id={id} p={[[590, 328], [552, 328]]} k="dc" />
        <L id={id} p={[[500, 290], [500, 90]]} k="byp" /><T x={506} y={110} t="riser" fs={10} />
        <T x={445} y={400} t="Commercial building" c={TXT} fs={14} a="middle" b />
      </g>
      <g>
        <B x={680} y={80} w={90} h={44} t="Gen 1" c={DC} fs={12} /><B x={790} y={80} w={90} h={44} t="Gen 2" c={DC} fs={12} />
        <L id={id} p={[[725, 124], [725, 170]]} k="dc" /><L id={id} p={[[835, 124], [835, 170]]} k="dc" />
        <line x1={690} y1={175} x2={870} y2={175} stroke={DC} strokeWidth={5} /><T x={780} y={196} t="generator bus (synchronised)" fs={10} a="middle" />
        <B x={730} y={220} w={100} h={50} t="ATS / breaker pair" fs={11} />
        <L id={id} p={[[780, 178], [780, 220]]} k="dc" />
        <B x={680} y={300} w={80} h={44} t="Utility" c={AC} fs={12} />
        <L id={id} p={[[720, 300], [720, 245], [730, 245]]} />
        <B x={790} y={300} w={90} h={44} t="Main LV board" c={BYP} fs={11} />
        <L id={id} p={[[805, 270], [835, 300]]} k="byp" />
        <T x={780} y={400} t="Large site" c={TXT} fs={14} a="middle" b />
      </g>
    </Fig>
  );
}

/* 8. Inside an ATS panel. */
export function AtsPanelLayout() {
  const id = 'fig-ats-panel';
  return (
    <Fig id={id} w={900} h={440} title="Inside a contactor ATS panel"
      caption="A typical wall-mounted contactor ATS: incoming terminals for mains and generator at the bottom (cable glands in the gland plate), the two interlocked power contactors, the outgoing load terminals, control fuses, the auxiliary relays and timers or the transfer controller, and the earth bar bonded to the enclosure. The door carries the indicator lamps or display and the mode selector (auto / manual / off). Keep power cables and the low-voltage control cables on separate routes inside the panel, and label every wire to the drawing.">
      <rect x={250} y={20} width={400} height={400} rx={8} fill={BOX} stroke={TXT} strokeWidth={2} />
      <rect x={270} y={40} width={360} height={60} rx={4} fill="none" stroke={SUB} strokeDasharray="4 3" />
      <T x={450} y={66} t="controller / relays / timers" c={TXT} fs={12} a="middle" b />
      <T x={450} y={86} t="control fuses, selector wiring" fs={11} a="middle" />
      <B x={290} y={130} w={140} h={120} t="K1" s="mains contactor" c={AC} />
      <B x={470} y={130} w={140} h={120} t="K2" s="gen contactor" c={DC} />
      <rect x={430} y={180} width={40} height={16} fill={WARN} /><T x={450} y={268} t="interlock" fs={10} a="middle" c={WARN} />
      <rect x={290} y={280} width={320} height={30} rx={4} fill="none" stroke={BYP} strokeWidth={2} /><T x={450} y={300} t="load (outgoing) terminals" fs={11} a="middle" />
      <rect x={290} y={330} width={140} height={30} rx={4} fill="none" stroke={AC} strokeWidth={2} /><T x={360} y={350} t="mains in" fs={11} a="middle" />
      <rect x={470} y={330} width={140} height={30} rx={4} fill="none" stroke={DC} strokeWidth={2} /><T x={540} y={350} t="gen in" fs={11} a="middle" />
      <rect x={290} y={372} width={320} height={14} rx={3} fill="none" stroke={PE} strokeWidth={2} /><T x={450} y={383} t="earth bar" fs={10} a="middle" c={PE} />
      <line x1={250} y1={405} x2={650} y2={405} stroke={EDGE} strokeWidth={3} /><T x={660} y={409} t="gland plate (cable entry)" fs={11} />
      <rect x={30} y={60} width={170} height={300} rx={8} fill={BOX} stroke={EDGE} strokeWidth={1.6} />
      <T x={115} y={86} t="Door" c={TXT} fs={13} a="middle" b />
      {[['Mains available', AC], ['Generator available', DC], ['On mains', AC], ['On generator', DC]].map(([t, c], i) => (
        <g key={t}><circle cx={56} cy={120 + i * 36} r={9} fill={c} /><T x={74} y={124 + i * 36} t={t} fs={11} /></g>
      ))}
      <circle cx={115} cy={300} r={22} fill="none" stroke={TXT} strokeWidth={2} /><line x1={115} y1={300} x2={130} y2={284} stroke={TXT} strokeWidth={4} />
      <T x={115} y={340} t="AUTO / MAN / OFF" fs={10} a="middle" />
    </Fig>
  );
}

/* ATS ratings by generator size (no prices). Values passed in from the page so they are computed, not typed. */
export function AtsSizes({ rows }: { rows: { kva: number; amps: number; frame: number }[] }) {
  const id = 'fig-ats-sizes';
  const max = Math.max(...rows.map((r) => r.frame));
  return (
    <Fig id={id} w={900} h={70 + rows.length * 44} title="ATS current rating for common generator sizes (three-phase, 400 V)"
      caption={<>Full-load current I = S ÷ (√3 × 400 V), then the next rating up in a typical maker&apos;s range. The ATS must also be rated for the utilisation category of the load (AC-33 where motors are switched, under IEC 60947-6-1) and for the prospective short-circuit current at its terminals, so the final choice comes from the maker&apos;s data, not from current alone.</>}>
      <T x={20} y={30} t="kVA" c={TXT} fs={12} b /><T x={110} y={30} t="full-load A" c={TXT} fs={12} b /><T x={240} y={30} t="ATS rating" c={TXT} fs={12} b />
      {rows.map((r, i) => {
        const y = 50 + i * 44;
        return (
          <g key={r.kva}>
            <T x={20} y={y + 22} t={`${r.kva}`} c={TXT} fs={14} b />
            <T x={110} y={y + 22} t={r.amps.toFixed(1)} fs={13} />
            <rect x={240} y={y + 6} width={(560 * r.frame) / max} height={24} rx={4} fill={BYP} opacity={0.35} />
            <rect x={240} y={y + 6} width={(560 * r.amps) / max} height={24} rx={4} fill={DC} opacity={0.75} />
            <T x={248 + (560 * r.frame) / max} y={y + 24} t={`${r.frame} A`} c={TXT} fs={12} b />
          </g>
        );
      })}
    </Fig>
  );
}

/* ---------------------------------------------------------------- Distribution boards ---------------------------------------------------------------- */

/* 9. Inside a distribution board. */
export function DbAnatomy() {
  const id = 'fig-db-anatomy';
  return (
    <Fig id={id} w={900} h={420} title="Inside a distribution board"
      caption="The incoming supply lands on the main switch (or main breaker), then passes through the residual-current device (RCD) to the busbar that feeds a row of miniature circuit breakers (MCBs), one per final circuit. Each circuit's neutral returns to the neutral bar on the same side of the RCD that protects it, and every circuit protective conductor goes to the earth bar, which is connected to the main earthing terminal. Some boards use RCBOs (a combined MCB and RCD per circuit) instead of a shared RCD, so one fault trips only its own circuit.">
      <rect x={120} y={30} width={660} height={360} rx={10} fill={BOX} stroke={TXT} strokeWidth={2} />
      <B x={150} y={70} w={100} h={110} t="Main switch" s="isolator" c={AC} fs={12} />
      <B x={270} y={70} w={100} h={110} t="RCD" s="30 mA" c={WARN} fs={12} />
      <L id={id} p={[[250, 125], [270, 125]]} />
      <line x1={380} y1={86} x2={750} y2={86} stroke={AC} strokeWidth={6} /><T x={565} y={74} t="busbar (comb)" fs={11} a="middle" />
      <L id={id} p={[[370, 100], [384, 90]]} end={false} />
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={i}>
          <rect x={390 + i * 45} y={96} width={36} height={84} rx={4} fill="#111827" stroke={EDGE} />
          <rect x={401 + i * 45} y={122} width={14} height={22} rx={2} fill={TXT} />
          <T x={408 + i * 45} y={172} t={['B6', 'B10', 'B16', 'B20', 'B32', 'C20', 'C32', 'spare'][i]} fs={9} a="middle" />
        </g>
      ))}
      <T x={565} y={204} t="MCBs: one per final circuit (type letter + rated current)" fs={11} a="middle" />
      <rect x={150} y={240} width={300} height={22} rx={4} fill="none" stroke={SUB} strokeWidth={2} /><T x={300} y={256} t="neutral bar" fs={11} a="middle" />
      <rect x={480} y={240} width={270} height={22} rx={4} fill="none" stroke={PE} strokeWidth={2} /><T x={615} y={256} t="earth bar" fs={11} a="middle" c={PE} />
      <L id={id} p={[[615, 262], [615, 300]]} k="pe" /><T x={625} y={292} t="to main earthing terminal" fs={11} c={PE} />
      <L id={id} p={[[20, 125], [150, 125]]} /><T x={20} y={114} t="incoming supply" fs={11} />
      <T x={150} y={330} t="Circuit chart on the door: circuit number, what it feeds, cable size, MCB rating, RCD." fs={11} />
      <T x={150} y={350} t="Unused ways closed with blanks; no exposed live parts with the cover on." fs={11} />
    </Fig>
  );
}

/* 10. Single-phase board versus three-phase TPN board. */
export function DbSingleVsThree() {
  const id = 'fig-db-phases';
  return (
    <Fig id={id} w={900} h={330} title="Single-phase board and three-phase (TPN) board"
      caption="A single-phase board has one phase and neutral and supplies 230 V circuits. A three-phase-and-neutral (TPN) board brings in L1, L2 and L3: three-phase loads (motors, large air-conditioning units, pumps) take a triple-pole breaker, and single-phase circuits are spread across the three phases so the phase currents stay as even as practical. Unbalanced phases push current into the neutral and make one phase run hotter than the others.">
      <T x={20} y={30} t="Single-phase (L + N)" c={TXT} fs={14} b />
      <B x={20} y={50} w={100} h={50} t="L + N in" c={AC} />
      <L id={id} p={[[120, 75], [180, 75]]} />
      <line x1={180} y1={75} x2={400} y2={75} stroke={AC} strokeWidth={5} />
      {[0, 1, 2, 3].map((i) => <g key={i}><L id={id} p={[[210 + i * 55, 75], [210 + i * 55, 130]]} k="byp" /><T x={210 + i * 55} y={148} t="230 V" fs={10} a="middle" /></g>)}

      <T x={470} y={30} t="Three-phase TPN (L1 L2 L3 + N)" c={TXT} fs={14} b />
      {['L1', 'L2', 'L3'].map((p, i) => (
        <g key={p}>
          <line x1={540} y1={60 + i * 22} x2={880} y2={60 + i * 22} stroke={AC} strokeWidth={4} opacity={1 - i * 0.2} />
          <T x={470} y={64 + i * 22} t={p} c={AC} fs={12} b />
        </g>
      ))}
      <B x={560} y={150} w={110} h={54} t="TP breaker" s="3-phase motor" c={BYP} fs={12} />
      {[0, 1, 2].map((i) => <L key={i} id={id} p={[[580 + i * 30, 60 + i * 22], [580 + i * 30, 150]]} k="byp" />)}
      {[0, 1, 2].map((i) => <g key={i}><L id={id} p={[[720 + i * 55, 60 + i * 22], [720 + i * 55, 160]]} k="byp" /><T x={720 + i * 55} y={178} t={`L${i + 1}: 230 V`} fs={10} a="middle" /></g>)}
      <T x={470} y={240} t="Spread single-phase circuits across L1, L2, L3; line-to-line voltage is 400 V." fs={11} />
      <T x={20} y={240} t="One phase: all circuits share it." fs={11} />
      <T x={20} y={300} t="Kenya's public supply is 50 Hz; check the declared voltage on the supply authority's documents for the site." fs={11} />
    </Fig>
  );
}

/* 11. Earthing systems TN-S, TN-C-S, TT. */
export function EarthingSystems() {
  const id = 'fig-earthing';
  const Sys = ({ x, name, pen, localRod, note }: { x: number; name: string; pen: boolean; localRod: boolean; note: string }) => (
    <g>
      <T x={x + 140} y={28} t={name} c={TXT} fs={15} a="middle" b />
      <B x={x} y={50} w={80} h={50} t="Supply" s="transformer" fs={11} c={AC} />
      <line x1={x + 40} y1={100} x2={x + 40} y2={130} stroke={PE} strokeWidth={2} /><path d={`M${x + 26} 130 h28 M${x + 31} 136 h18 M${x + 36} 142 h8`} stroke={PE} strokeWidth={2} />
      <line x1={x + 80} y1={62} x2={x + 270} y2={62} stroke={AC} strokeWidth={2.4} /><T x={x + 260} y={56} t="L" fs={10} />
      {pen
        ? <><line x1={x + 80} y1={84} x2={x + 170} y2={84} stroke={WARN} strokeWidth={2.4} /><T x={x + 120} y={78} t="PEN" fs={10} c={WARN} />
            <line x1={x + 170} y1={84} x2={x + 270} y2={84} stroke={SUB} strokeWidth={2.4} /><line x1={x + 170} y1={84} x2={x + 170} y2={106} stroke={PE} strokeWidth={2.4} />
            <line x1={x + 170} y1={106} x2={x + 270} y2={106} stroke={PE} strokeWidth={2.4} /></>
        : <line x1={x + 80} y1={84} x2={x + 270} y2={84} stroke={SUB} strokeWidth={2.4} />}
      {!pen && <T x={x + 260} y={78} t="N" fs={10} />}
      {!pen && !localRod && <line x1={x + 60} y1={106} x2={x + 270} y2={106} stroke={PE} strokeWidth={2.4} />}
      {!pen && !localRod && <line x1={x + 60} y1={100} x2={x + 60} y2={106} stroke={PE} strokeWidth={2.4} />}
      <rect x={x + 200} y={150} width={80} height={60} rx={6} fill={BOX} stroke={BYP} strokeWidth={1.8} /><T x={x + 240} y={185} t="installation" fs={10} a="middle" />
      <line x1={x + 240} y1={localRod ? 84 : 106} x2={x + 240} y2={150} stroke={localRod ? SUB : PE} strokeWidth={2} />
      {localRod && <><line x1={x + 240} y1={210} x2={x + 240} y2={240} stroke={PE} strokeWidth={2} /><path d={`M${x + 226} 240 h28 M${x + 231} 246 h18 M${x + 236} 252 h8`} stroke={PE} strokeWidth={2} /><T x={x + 222} y={250} t="local rod" fs={10} c={PE} a="end" /></>}
      <T x={x + 140} y={290} t={note} fs={11} a="middle" />
    </g>
  );
  return (
    <Fig id={id} w={900} h={310} title="Earthing systems: TN-S, TN-C-S and TT (IEC 60364)"
      caption="TN-S: a separate protective earth conductor runs from the supply transformer to the installation. TN-C-S: neutral and protective earth share one PEN conductor in the supply network and are separated at the service position. TT: the installation has its own earth electrode, independent of the supply earth; the earth-fault loop impedance is high, so RCDs are relied on for fault protection. The earthing system determines which protective devices are acceptable and whether a generator changeover needs neutral switching. Confirm the system at each site; do not assume it.">
      <Sys x={10} name="TN-S" pen={false} localRod={false} note="separate N and PE throughout" />
      <Sys x={310} name="TN-C-S" pen localRod={false} note="combined PEN, split at the service" />
      <Sys x={610} name="TT" pen={false} localRod note="own earth rod; RCD protection" />
    </Fig>
  );
}

/* 12. MCB trip curves B, C, D (IEC 60898-1 instantaneous bands). */
export function McbCurves() {
  const id = 'fig-mcb-curves';
  const xs = (m: number) => 120 + (Math.log10(m) / Math.log10(30)) * 720;
  const bands: [string, number, number, string][] = [['B', 3, 5, AC], ['C', 5, 10, DC], ['D', 10, 20, BYP]];
  return (
    <Fig id={id} w={900} h={300} title="MCB types B, C and D: where the instant (magnetic) trip happens"
      caption="IEC 60898-1 sets the instantaneous-trip band as a multiple of the rated current In: type B between 3 and 5 × In, type C between 5 and 10 × In, type D between 10 and 20 × In. Type B suits resistive loads and long circuits where the fault current is low; type C suits general and lightly inductive loads; type D suits large inrush, such as transformers, welding sets and some motors. A higher type needs a lower earth-fault loop impedance to trip within the required disconnection time, so the type and the circuit length must be checked together. The time-delayed thermal (overload) part of the curve is not drawn.">
      <line x1={120} y1={230} x2={850} y2={230} stroke={SUB} strokeWidth={1.6} />
      {[1, 2, 3, 5, 10, 20, 30].map((m) => <g key={m}><line x1={xs(m)} y1={226} x2={xs(m)} y2={234} stroke={SUB} /><T x={xs(m)} y={252} t={`${m}×`} fs={11} a="middle" /></g>)}
      <T x={485} y={282} t="fault current as a multiple of the MCB rating (In), log scale" fs={12} a="middle" />
      {bands.map(([t, lo, hi, c], i) => (
        <g key={t}>
          <rect x={xs(lo)} y={50 + i * 55} width={xs(hi) - xs(lo)} height={36} rx={5} fill={c} opacity={0.35} stroke={c} strokeWidth={1.6} />
          <T x={xs(lo) - 12} y={74 + i * 55} t={`Type ${t}`} c={TXT} fs={13} a="end" b />
          <T x={xs(hi) + 10} y={74 + i * 55} t={`${lo} – ${hi} × In`} fs={12} />
        </g>
      ))}
    </Fig>
  );
}

