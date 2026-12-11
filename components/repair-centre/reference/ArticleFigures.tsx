/**
 * Illustrations for blog and guide pages (2026-12-11, page-depth batch 4). Server components, inline SVG with a
 * <title> and caption, same drawing kit as the UPS/inverter reference. Schematic, not to scale; no figures on the
 * axes are data.
 */
import { Fig, B, L, T, AC, DC, PE, TXT, SUB, EDGE, WARN } from './Figures';
import { FaultFlow } from './HubFigures';

/* High-voltage supply chain, generation to the low-voltage board (Kenya voltage levels). */
export function HvSupplyChain() {
  const id = 'fig-hv-supply-chain';
  return (
    <Fig id={id} w={900} h={420} title="From the power station to your low-voltage board"
      caption="Power stations step their output up for transmission (in Kenya 400 kV, 220 kV and 132 kV). Grid substations step it down to the distribution voltages, 66 kV in some areas and then 33 kV or 11 kV. A large facility takes its supply at 33 kV or 11 kV through the utility's metering and its own medium-voltage switchgear (a ring main unit or breaker panel with protection relays), then a transformer, commonly a delta–star (Dyn) unit with its star point earthed, steps it down to 415/240 V for the main low-voltage board. Standby generators usually back up the essential low-voltage board through a transfer switch; a few large sites generate at medium voltage instead.">
      <B x={10} y={40} w={140} h={60} t="Power station" s="generator voltage" />
      <B x={190} y={40} w={150} h={60} t="Step-up substation" s="to 132–400 kV" c={WARN} />
      <B x={380} y={40} w={150} h={60} t="Transmission" s="400 / 220 / 132 kV" c={WARN} />
      <B x={570} y={40} w={150} h={60} t="Grid substation" s="to 66 / 33 / 11 kV" c={WARN} />
      <L id={id} p={[[150, 70], [190, 70]]} />
      <L id={id} p={[[340, 70], [380, 70]]} />
      <L id={id} p={[[530, 70], [570, 70]]} />
      <L id={id} p={[[645, 100], [645, 150], [110, 150], [110, 190]]} />
      <T x={380} y={142} t="33 kV or 11 kV distribution line" a="middle" />
      <rect x={20} y={175} width={860} height={225} rx={10} fill="none" stroke={EDGE} strokeDasharray="6 4" />
      <T x={30} y={196} t="Customer's site" c={TXT} fs={13} b />
      <B x={40} y={210} w={150} h={60} t="Utility metering" s="MV metering unit" />
      <B x={230} y={210} w={170} h={60} t="MV switchgear" s="RMU / breaker + relays" c={WARN} />
      <B x={440} y={210} w={160} h={60} t="Transformer" s="11 or 33 kV / 415 V" c={DC} />
      <B x={640} y={210} w={220} h={60} t="Main LV board" s="415 / 240 V, 50 Hz" />
      <L id={id} p={[[110, 190], [110, 210]]} />
      <L id={id} p={[[190, 240], [230, 240]]} />
      <L id={id} p={[[400, 240], [440, 240]]} />
      <L id={id} p={[[600, 240], [640, 240]]} />
      <B x={440} y={310} w={160} h={60} t="Standby generator" s="415 V" c={DC} />
      <B x={640} y={310} w={220} h={60} t="ATS → essential board" s="critical loads" />
      <L id={id} p={[[750, 270], [750, 310]]} />
      <L id={id} p={[[600, 340], [640, 340]]} />
      <line x1={520} y1={270} x2={520} y2={292} stroke={PE} strokeWidth={2.4} />
      <line x1={508} y1={292} x2={532} y2={292} stroke={PE} strokeWidth={2.4} /><line x1={512} y1={297} x2={528} y2={297} stroke={PE} strokeWidth={2.4} />
      <T x={540} y={292} t="star point earthed" c={PE} fs={11} />
    </Fig>
  );
}

/* Load management: the same equipment started together and staggered. Schematic heights only. */
export function LoadStagger() {
  const id = 'fig-load-stagger';
  const panel = (x0: number, label: string, blocks: { x: number; w: number; y: number; h: number; c: string; t: string }[], peak: number) => (
    <g>
      <T x={x0} y={30} t={label} c={TXT} fs={14} b />
      <line x1={x0} y1={320} x2={x0 + 400} y2={320} stroke={EDGE} strokeWidth={1.5} />
      <line x1={x0} y1={60} x2={x0} y2={320} stroke={EDGE} strokeWidth={1.5} />
      <T x={x0 + 200} y={345} t="time of day →" a="middle" />
      <T x={x0 + 6} y={74} t="demand (kVA)" />
      {blocks.map((b, i) => (
        <g key={i}>
          <rect x={x0 + b.x} y={b.y} width={b.w} height={b.h} fill={b.c} opacity={0.75} />
          {b.t && <text x={x0 + b.x + b.w / 2} y={b.y + b.h / 2 + 4} fill="#0b1220" fontSize={11} fontWeight={700} textAnchor="middle">{b.t}</text>}
        </g>
      ))}
      <line x1={x0} y1={peak} x2={x0 + 400} y2={peak} stroke={WARN} strokeWidth={2} strokeDasharray="6 4" />
      <T x={x0 + 398} y={peak - 6} t="maximum demand" c={WARN} a="end" />
    </g>
  );
  const base = { c: SUB, t: 'base load' };
  return (
    <Fig id={id} w={900} h={360} title="Staggering large loads lowers the maximum demand"
      caption="Left: a compressor, air conditioning and a pump start at the same time on top of the base load, so the meter records one tall peak. Right: the same machines run for the same time, one after another, so the energy (kWh) is the same but the highest kVA the meter records is lower. On a Kenya Power commercial or industrial tariff with a demand charge, the monthly bill falls with that recorded peak. The heights are schematic; the real saving is worked out from your own logged load and the demand rate on your bill.">
      {panel(30, 'Started together', [
        { x: 10, w: 380, y: 260, h: 60, ...base },
        { x: 150, w: 90, y: 210, h: 50, c: AC, t: 'compressor' },
        { x: 150, w: 90, y: 160, h: 50, c: DC, t: 'air con' },
        { x: 150, w: 90, y: 110, h: 50, c: PE, t: 'pump' },
      ], 110)}
      {panel(470, 'Staggered', [
        { x: 10, w: 380, y: 260, h: 60, ...base },
        { x: 60, w: 90, y: 210, h: 50, c: AC, t: 'compressor' },
        { x: 160, w: 90, y: 210, h: 50, c: DC, t: 'air con' },
        { x: 260, w: 90, y: 210, h: 50, c: PE, t: 'pump' },
      ], 210)}
    </Fig>
  );
}

/* Outage response sequence for an emergency power plan. */
export function OutageResponseFlow() {
  return (
    <FaultFlow id="fig-outage-response" title="What should happen, in order, when the mains fails"
      caption="The first four steps are automatic on a correctly set up site: the UPS carries the critical loads with no break, the generator controller starts the engine and the transfer switch changes over once voltage and frequency are stable. People then confirm it worked, shed load if the set is too small, watch fuel and log the event. When the mains returns, the transfer switch waits for its retransfer timer before changing back, and the engine runs a cool-down before it stops. Timer settings are made on the controller and transfer switch, and the drill at the end proves them."
      steps={[
        ['Mains fails', 'Critical loads stay on the UPS battery with no break'],
        ['Generator starts', 'Controller sees the failure, cranks and waits for stable voltage and frequency'],
        ['Transfer', 'The ATS moves the load to the generator; the UPS recharges from it'],
        ['Confirm', 'Check the set has no alarms and the ATS shows the generator side closed'],
        ['Shed load', 'If the set is undersized, switch off non-essential loads in the planned order'],
        ['Watch fuel', 'Runtime = usable fuel ÷ consumption at this load (data sheet)'],
        ['Mains returns', 'ATS retransfer timer runs; then load goes back and the engine cools down'],
        ['Review', 'Log times, alarms and fuel used; fix what failed; drill the plan yearly'],
      ]} />
  );
}

/* Systematic generator fault finding, as the troubleshooting wizard follows it. */
export function GeneratorDiagnosisFlow() {
  return (
    <FaultFlow id="fig-generator-diagnosis" title="A safe order for finding a generator fault"
      caption="Start with what the controller already knows: the alarm or shutdown message and the event log narrow the fault to one system. Then check the simple causes before anything is dismantled: the controller mode, the starting battery, fuel and coolant. Electrical checks inside the panel or alternator are done only with the set locked off and proved dead, because a standby set can start automatically. Record each reading, so the next person can see what was found and what changed."
      steps={[
        ['Read the alarm', 'Shutdown or warning text and the event log on the controller'],
        ['Mode and E-stop', 'Is it in Auto or Manual? Any emergency stop pressed?'],
        ['Battery', 'Rest voltage, voltage while cranking, terminals and charger output'],
        ['Fuel and air', 'Level, water in the separator, filters, air in the lines'],
        ['Coolant and oil', 'Levels and leaks; a low-level switch can stop the set'],
        ['Isolate', 'Lock off, tag and prove dead before panel or alternator work'],
        ['Measure', 'Voltage, frequency and current on load against the nameplate'],
        ['Record', 'Write down readings, the cause found and the parts changed'],
      ]} />
  );
}
