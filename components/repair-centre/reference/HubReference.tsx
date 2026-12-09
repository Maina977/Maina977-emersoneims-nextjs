/**
 * Engineering reference for twelve repair-centre hubs (2026-12-09, batch 2; owner: every page modern, with
 * illustrations, drawings and more guidance). Server component.
 *
 * Accuracy rules: numbers in worked examples come from lib/repair-centre/powerCalcs.ts and are hand-checked in
 * tests/regression/hub-reference-2026-12-09.test.tsx. Standards are cited only for what they contain. Where a value
 * depends on the product (torque, clearances, timer settings, cause lists) the page names where to find it.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import SystemComponentDiagram from '@/components/repair-centre/SystemComponentDiagram';
import * as F from './HubFigures';
import { syncSpeed, hydraulicPowerW, affinity, vocAtTemp, round } from '@/lib/repair-centre/powerCalcs';

export const HUB_REFERENCE_SLUGS = ['generators', 'motors', 'pumps', 'solar', 'industrial-electronics', 'pcb-motherboards', 'controllers', 'fuel-systems', 'engine-systems', 'safety', 'testing-tools', 'fault-codes'] as const;
export type HubRefSlug = (typeof HUB_REFERENCE_SLUGS)[number];
export const hasHubReference = (s: string): s is HubRefSlug => (HUB_REFERENCE_SLUGS as readonly string[]).includes(s);

const H2 = ({ id, children }: { id: string; children: ReactNode }) => <h2 id={id} className="mt-14 text-2xl font-bold text-white scroll-mt-24">{children}</h2>;
const P = ({ children }: { children: ReactNode }) => <p className="mt-3 text-slate-300 leading-relaxed">{children}</p>;
const UL = ({ items }: { items: ReactNode[] }) => <ul className="mt-3 list-disc pl-6 space-y-1 text-slate-300">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
function Table({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption: string }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-slate-700">
      <table className="w-full text-sm text-left text-slate-300">
        <caption className="caption-bottom p-2 text-xs text-slate-500 text-left">{caption}</caption>
        <thead className="bg-slate-800/80 text-slate-200"><tr>{head.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-slate-800">{r.map((c, j) => <td key={j} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
const Example = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-slate-200 text-sm leading-relaxed"><p className="font-bold text-amber-200">{title}</p>{children}</div>
);
const Safety = ({ children }: { children: ReactNode }) => <p className="mt-4 rounded-xl border border-red-500/50 bg-red-950/30 p-4 text-sm text-red-100 leading-relaxed">{children}</p>;
const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="text-cyan-400 hover:text-cyan-300 underline">{children}</Link>;
const f = (x: number, d = 2) => round(x, d).toLocaleString('en-KE');

/* Worked examples (inputs stated on the page). */
export const EX = {
  n4: syncSpeed(50, 4), n2: syncSpeed(50, 2),
  slip: ((syncSpeed(50, 4) - 1460) / syncSpeed(50, 4)) * 100,
  ph: hydraulicPowerW(10, 50), shaft: hydraulicPowerW(10, 50) / 0.6,
  aff: affinity(10, 50, hydraulicPowerW(10, 50) / 0.6, 2900, 2400),
  voc: vocAtTemp(49.5, -0.27, 10),
};

type Section = { id: string; title: string; body: ReactNode };
function Ref({ hub, sections }: { hub: string; sections: Section[] }) {
  const all: Section[] = [{ id: `${hub}-system`, title: 'How the system fits together', body: <SystemComponentDiagram hub={hub} /> }, ...sections];
  return (
    <>
      <nav aria-label="Reference contents" className="mt-10 rounded-xl border border-slate-700 bg-slate-900/50 p-5">
        <p className="font-bold text-white">Engineering reference on this page</p>
        <ol className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 list-decimal pl-5 text-sm">
          {all.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-cyan-400 hover:text-cyan-300">{s.title}</a></li>)}
        </ol>
      </nav>
      {all.map((s) => <section key={s.id}><H2 id={s.id}>{s.title}</H2>{s.body}</section>)}
    </>
  );
}

const ISOLATE = <Safety>Isolate every source, lock it off and prove dead at the point of work before touching conductors; see the <A href="/repair-centre/safety">safety hub</A> for the full sequence.</Safety>;

const CONTENT: Record<HubRefSlug, Section[]> = {
  generators: [
    { id: 'gen-parts', title: 'Parts of a generating set', body: <><F.GensetAnatomy />
      <Example title="Worked example: speed and frequency"><p className="mt-2">n = 120 × f ÷ p. At 50 Hz a 4-pole alternator runs at 120 × 50 ÷ 4 = {f(EX.n4, 0)} rpm; a 2-pole at {f(EX.n2, 0)} rpm. A set that reads 48 Hz on load is running slow: look at the governor and fuel supply before the alternator.</p></Example></> },
    { id: 'gen-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-gen-flow" title="Generator fault-finding order" caption="Start with what the controller already knows (its alarm log and the engine ECU's codes), then the simple supplies (battery, fuel, fluid levels), then the system that the symptom points to. Most call-outs are batteries, fuel and charging faults."
      steps={[['Read alarms', 'Controller event log and ECU fault codes before resetting anything'], ['Battery', 'Voltage at rest and during cranking; terminals clean and tight'], ['Fuel', 'Level, filters, water in separator, air in lines'], ['Fluids', 'Oil level, coolant level, belt tension, radiator airflow'], ['Start system', 'Crank speed, starter relay, fuel solenoid energised'], ['Output', 'Voltage and frequency at no load and on load; AVR sensing'], ['Load test', 'Run on load or a load bank; log temperatures and pressures'], ['Record', 'Readings, parts and settings into the service record']]} /></> },
    { id: 'gen-checks', title: 'Routine checks and what they show', body: <Table head={['Check', 'Method', 'What it tells you']} caption="Routine generator checks; limits come from the engine and alternator makers' manuals."
      rows={[['Oil pressure', 'Gauge or ECU value at idle and rated speed', 'Wear, wrong oil, sender fault'], ['Coolant temperature', 'Gauge or ECU on load; radiator temperature drop', 'Blocked core, failed fan, thermostat, low coolant'], ['Battery and charging', 'Rest voltage, cranking voltage, charge alternator output', 'Weak battery, failed charger or alternator'], ['Output voltage and frequency', 'Meter at the breaker, no load and on load', 'AVR, governor or excitation faults'], ['Insulation resistance', 'Insulation tester on the alternator windings, AVR disconnected', 'Damp or damaged windings before they fail'], ['Load acceptance', 'Apply load in steps; watch voltage and frequency dip and recovery', 'Whether the set can pick up the site load']]} /> },
  ],
  motors: [
    { id: 'mot-connect', title: 'Star and delta connection', body: <><F.StarDelta />
      <Example title="Worked example: slip"><p className="mt-2">A 4-pole motor on 50 Hz has a synchronous speed of {f(EX.n4, 0)} rpm. Its nameplate says 1460 rpm at full load, so slip = (1500 − 1460) ÷ 1500 = {f(EX.slip, 2)} %. A motor running well below its nameplate speed at its rated load is overloaded or under-voltage.</p></Example></> },
    { id: 'mot-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-mot-flow" title="Motor fault-finding order" caption="Separate the motor from its supply and its load: a motor that trips may have nothing wrong with it. Test the supply and starter, then the windings, then the mechanics."
      steps={[['Supply', 'All three phases present and balanced at the motor terminals'], ['Starter', 'Contactor, overload setting against nameplate current'], ['Windings', 'Resistance of the three windings: they should match'], ['Insulation', 'Insulation tester winding-to-earth and phase-to-phase'], ['Current', 'Clamp each phase on load; compare with nameplate'], ['Mechanical', 'Bearings, alignment, coupling, load free to turn'], ['Vibration and heat', 'Feel, thermal camera, vibration readings'], ['Record', 'Readings before and after repair']]} /></> },
    { id: 'mot-tests', title: 'Winding tests', body: <><Table head={['Test', 'Good result', 'Fault it finds']} caption="Winding tests on an isolated, disconnected three-phase motor."
      rows={[['Winding resistance (low-ohm meter)', 'Three windings equal within a few percent', 'Shorted turns, open winding, loose connection'], ['Insulation resistance', 'High and stable; compare with previous readings and the IEEE 43 / maker guidance', 'Damp or damaged insulation'], ['Polarisation index (10 min ÷ 1 min)', 'Rising reading over the test', 'Contaminated or wet windings'], ['Surge comparison', 'Matching waveforms between phases', 'Turn-to-turn faults a resistance test misses']]} />{ISOLATE}</> },
  ],
  pumps: [
    { id: 'pump-curve', title: 'Pump and system curves', body: <><F.PumpCurve />
      <Example title="Worked example: power for a borehole pump"><p className="mt-2">Hydraulic power P = ρ g Q H. For 10 m³/h against 50 m total head: 1000 × 9.81 × (10 ÷ 3600) × 50 = {f(EX.ph, 1)} W. With a pump efficiency of 60 % the shaft power is {f(EX.ph, 1)} ÷ 0.6 = {f(EX.shaft, 1)} W, before motor losses.</p>
      <p className="mt-2">Affinity laws for a speed change from 2900 to 2400 rpm (ratio 0.8276): flow becomes {f(EX.aff.q, 2)} m³/h, head {f(EX.aff.h, 2)} m and power {f(EX.aff.p, 1)} W. This is why a drive that slows a pump saves so much energy, and why a slowed pump may no longer reach the tank.</p></Example></> },
    { id: 'pump-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-pump-flow" title="Pump fault-finding order" caption="Measure before dismantling: suction and discharge pressure, flow and motor current place the fault on the pump, the pipework or the motor."
      steps={[['Symptom', 'No flow, low flow, low pressure, noise or trips'], ['Supply and motor', 'Voltage, current against nameplate, rotation direction'], ['Suction side', 'Water level, strainer, foot valve, air leaks, NPSH'], ['Pressures', 'Gauge suction and discharge; compare with the pump curve'], ['Flow', 'Meter or timed volume'], ['Pipework', 'Valves, non-return valve, blockage, pressure vessel charge'], ['Pump internals', 'Impeller wear, sand damage, seals and bearings'], ['Record', 'Duty point achieved after repair']]} /></> },
    { id: 'pump-cav', title: 'Cavitation and NPSH', body: <P>A pump cavitates when the pressure at its inlet falls low enough for the water to boil, giving a gravel-like noise, vibration and pitted impellers. It is avoided when the net positive suction head available from the installation (NPSHa) exceeds the NPSH the pump requires (NPSHr, from the maker&apos;s curve) with a margin. High suction lift, long or narrow suction pipes, blocked strainers and warm water all reduce NPSHa.</P> },
  ],
  solar: [
    { id: 'pv-string', title: 'Strings, isolation and the inverter', body: <><F.SolarString />
      <Example title="Worked example: string voltage on a cold morning"><p className="mt-2">Module Voc 49.5 V at 25 °C, temperature coefficient −0.27 %/°C, coldest cell temperature 10 °C: Voc = 49.5 × [1 + (−0.0027)(10 − 25)] = {f(EX.voc, 2)} V. Twelve in series give {f(EX.voc * 12, 1)} V, which must stay below the inverter&apos;s maximum DC input voltage. Use the module datasheet and the coldest temperature for the site.</p></Example></> },
    { id: 'pv-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-pv-flow" title="Solar fault-finding order" caption="Compare what the system produces with what the sun allows, then narrow down from the inverter's own record to the string and the module."
      steps={[['Inverter log', 'Errors, insulation faults, grid trips'], ['Expected yield', 'Compare output with irradiance and system size'], ['String Voc', 'Each string open-circuit voltage; they should match'], ['String current', 'DC clamp on each string in sunshine'], ['Insulation', 'PV array insulation test with the inverter isolated'], ['Modules', 'Visual, thermal camera hot spots, connectors'], ['Batteries', 'Voltage, state of charge, BMS alarms'], ['Record', 'Readings and the irradiance at the time']]} /></> },
  ],
  'industrial-electronics': [
    { id: 'ie-vfd', title: 'Inside a variable-speed drive', body: <><F.VfdBlock /><Safety>The DC bus of a drive stays charged after isolation. Wait the discharge time printed on the drive, then measure the bus with a meter rated for it before touching any terminal.</Safety></> },
    { id: 'ie-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-ie-flow" title="Drive and power-electronics fault-finding order" caption="The drive's fault history usually names the stage that failed. Static checks with the unit isolated find shorted power devices before power is applied again."
      steps={[['Fault history', 'Read and record the trip codes before reset'], ['Supply', 'Three phases, balance, no missing phase'], ['Static test', 'Diode test across rectifier and IGBT stages, isolated'], ['DC bus', 'Capacitors: bulging, leakage, capacity'], ['Cooling', 'Fans, heatsink dust, cabinet temperature'], ['Motor and cable', 'Insulation test with the drive disconnected'], ['Parameters', 'Motor data, ramps, current limits match the motor'], ['Record', 'Codes, readings and parameter backup']]} /></> },
  ],
  'pcb-motherboards': [
    { id: 'pcb-zones', title: 'Where to look on a board', body: <F.PcbZones /> },
    { id: 'pcb-flow', title: 'Board-level fault-finding order', body: <F.FaultFlow id="fig-pcb-flow" title="Board-level fault-finding order" caption="Power first, then signals. Measuring the rails under power is only done once the high-energy stage has been checked dead for shorts."
      steps={[['Visual', 'Burns, bulging capacitors, cracked joints, corrosion'], ['Discharge', 'Bulk capacitors discharged and measured'], ['Short check', 'Diode/resistance test of fuse, bridge, switching devices'], ['Rails', 'Power up current-limited; measure each regulator output'], ['Clock and reset', 'Controller oscillator running, reset released'], ['I/O', 'Relays, opto-isolators, communication drivers'], ['Repair', 'Replace like-for-like; rework with correct temperature'], ['Soak test', 'Run on a test rig before returning to service']]} /> },
  ],
  controllers: [
    { id: 'ctl-io', title: 'Controller inputs and outputs', body: <F.ControllerIO /> },
    { id: 'ctl-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-ctl-flow" title="Controller fault-finding order" caption="A controller is usually reporting a fault elsewhere. Check what it sees against what is really there before replacing it."
      steps={[['Event log', 'Alarms, times, the reading at the moment of trip'], ['Supply', 'DC supply to the controller under cranking'], ['Inputs', 'Compare each sender value with a calibrated gauge'], ['Outputs', 'Relay outputs switch; loads (solenoid, relay) draw current'], ['Sensing', 'Mains and generator voltage and frequency agree with a meter'], ['Comms', 'CAN termination, wiring, ECU address; Modbus settings'], ['Settings', 'Compare configuration with the commissioning record'], ['Record', 'Back up the configuration after any change']]} /> },
  ],
  'fuel-systems': [
    { id: 'fuel-path', title: 'The fuel path', body: <F.FuelPath /> },
    { id: 'fuel-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-fuel-flow" title="Fuel fault-finding order" caption="Work along the fuel path from the tank: most faults are on the low-pressure side and are found without opening the injection system."
      steps={[['Level and quality', 'Fuel level, water and sediment at the drain'], ['Separator', 'Drain water; check bowl and element'], ['Filters', 'Change on schedule or on restriction'], ['Air', 'Bleed; look for suction-side leaks and loose clamps'], ['Lift pump', 'Delivery and pressure to the HP pump'], ['HP system', 'Rail pressure (ECU value) or pump timing per maker'], ['Injectors', 'Leak-off and balance tests per maker'], ['Record', 'Parts, fuel sample, readings']]} /> },
    { id: 'fuel-store', title: 'Fuel storage', body: <UL items={['Keep tanks full when idle to reduce condensation, and drain the water from the low point regularly.', 'Fit a bund or double-skinned tank that holds a spill; keep it free of rainwater.', 'Filter fuel on delivery where the source is uncertain; record deliveries.', 'Use diesel within the time the supplier states; stored diesel degrades and grows microbial contamination at the water layer.']} /> },
  ],
  'engine-systems': [
    { id: 'eng-cycle', title: 'The four-stroke diesel cycle', body: <F.FourStroke /> },
    { id: 'eng-flow', title: 'Fault-finding order', body: <F.FaultFlow id="fig-eng-flow" title="Engine fault-finding order" caption="Use smoke colour, sound and the ECU's data to choose the system, then test it directly before replacing parts."
      steps={[['Symptoms', 'Smoke colour, noise, power loss, consumption'], ['Codes and data', 'ECU faults, boost, rail pressure, temperatures'], ['Air', 'Air filter restriction, turbo, intercooler, leaks'], ['Fuel', 'See the fuel systems hub'], ['Compression', 'Compression or cylinder leak-down test'], ['Cooling', 'Coolant, thermostat, pump, radiator, fan'], ['Lubrication', 'Oil pressure, level, analysis'], ['Record', 'Readings and the cause found']]} /> },
    { id: 'eng-smoke', title: 'Reading exhaust smoke', body: <Table head={['Smoke', 'Common causes']} caption="Typical meaning of diesel exhaust smoke; confirm with tests."
      rows={[['Black', 'Too much fuel for the air: blocked air filter, turbo fault, over-fuelling, overload'], ['White (on start or cold)', 'Unburnt fuel from low compression or cold running; steady white with a sweet smell can be coolant entering a cylinder'], ['Blue', 'Oil burning: worn rings or valve guides, turbo seals, overfilled sump']]} /> },
  ],
  safety: [
    { id: 'saf-loto', title: 'Safe isolation', body: <F.Loto /> },
    { id: 'saf-sources', title: 'Every source counts', body: <><UL items={['Mains supply, and any second supply such as a generator through an ATS.', 'Solar PV strings: they are live whenever light falls on them, even with the inverter off.', 'UPS and inverter batteries, and the DC bus of drives and inverters.', 'Capacitor banks and power-factor correction.', 'Mechanical energy: springs, raised loads, pressurised water or hydraulics.']} />
      <P>The electrical hazards of a given job (shock and arc flash) and the protective equipment they need are set by a risk assessment for that equipment, for example under NFPA 70E or IEEE 1584 arc-flash studies; a general page cannot give the right PPE for a particular board.</P></> },
  ],
  'testing-tools': [
    { id: 'tt-meter', title: 'Using a meter safely', body: <><F.MeterUse /><P>The instruments themselves are explained one by one in the <A href="/repair-centre/measurements">measurements and instruments guide</A>.</P></> },
    { id: 'tt-kit', title: 'A working test kit', body: <Table head={['Instrument', 'Used for']} caption="Core instruments for electrical and power-equipment repair."
      rows={[['Two-pole voltage tester and proving unit', 'Proving dead'], ['Digital multimeter (CAT III or IV)', 'Voltage, resistance, continuity, diode test'], ['Clamp meter (AC/DC)', 'Load and battery current without breaking the circuit'], ['Insulation resistance tester', 'Cables, motors, alternators, PV arrays'], ['Earth-fault loop and RCD tester', 'Protection checks on installations'], ['Thermal camera', 'Hot joints, overloaded parts, PV hot spots'], ['Power quality analyser', 'Harmonics, unbalance, dips and swells']]} /> },
  ],
  'fault-codes': [
    { id: 'fc-j1939', title: 'Reading J1939 engine codes', body: <><F.J1939Dtc />
      <Table head={['FMI', 'Meaning (SAE J1939-73)']} caption="The first failure mode identifiers; the full list runs to 31."
        rows={[['0', 'Data valid but above normal operating range, most severe level'], ['1', 'Data valid but below normal operating range, most severe level'], ['2', 'Data erratic, intermittent or incorrect'], ['3', 'Voltage above normal, or shorted to high source'], ['4', 'Voltage below normal, or shorted to low source'], ['5', 'Current below normal or open circuit'], ['6', 'Current above normal or grounded circuit'], ['7', 'Mechanical system not responding or out of adjustment'], ['8', 'Abnormal frequency, pulse width or period'], ['9', 'Abnormal update rate'], ['10', 'Abnormal rate of change'], ['11', 'Root cause not known'], ['12', 'Bad intelligent device or component']]} /></> },
    { id: 'fc-flow', title: 'Using a code', body: <F.FaultFlow id="fig-fc-flow" title="From fault code to repair" caption="A code points to a circuit or a reading, not always to a failed part. FMI 3 to 6 usually mean wiring or a sensor; FMI 0 and 1 usually mean the engine really is outside its range."
      steps={[['Record', 'SPN, FMI, occurrence count, active or stored'], ['Look up', 'The engine maker\'s cause list for that SPN-FMI'], ['Check reading', 'Compare the ECU value with a calibrated gauge'], ['Wiring', 'Connector, pins, harness to the sensor'], ['Sensor', 'Resistance or output against the maker\'s table'], ['Repair', 'Fix the cause, not only the part'], ['Clear and test', 'Clear, run, confirm the code does not return'], ['Record', 'Code, cause, repair']]} /> },
  ],
};

export default function HubReference({ hub }: { hub: HubRefSlug }) {
  return <Ref hub={hub} sections={CONTENT[hub]} />;
}
