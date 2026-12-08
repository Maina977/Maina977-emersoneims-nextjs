/**
 * Engineering reference for the UPS and inverter hubs (2026-12-08, owner request: "the pages must be the centre of
 * reference for engineers, professors"). Server component: all text and figures are in the server HTML.
 *
 * Accuracy rules applied:
 *  - Every number in a worked example is computed by lib/repair-centre/powerCalcs.ts and hand-checked in
 *    tests/regression/power-reference-2026-12-08.test.ts.
 *  - Standards are cited only for what they contain (IEC 62040-3 classes, EIA-310 rack unit, IEC 60228 sizes,
 *    IEC 60028 resistivity, IEC 60364 wiring). Where a value depends on the product (clearances, breaker sizes,
 *    battery gas emission, cable current ratings by installation method) the page says where to get it instead of
 *    inventing a figure.
 *  - Assumptions in examples (efficiency, depth of discharge, headroom) are stated beside the example.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import * as F from './Figures';
import { dcCurrent, voltageDrop2Wire, minAreaForDrop, nextCableSize, batteryAh, upsCheck, lineCurrent, bank, round } from '@/lib/repair-centre/powerCalcs';

export type ReferenceHub = 'ups' | 'inverters';
export const hasPowerReference = (slug: string): slug is ReferenceHub => slug === 'ups' || slug === 'inverters';

const H2 = ({ id, children }: { id: string; children: ReactNode }) => <h2 id={id} className="mt-14 text-2xl font-bold text-white scroll-mt-24">{children}</h2>;
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mt-6 text-lg font-bold text-white">{children}</h3>;
const P = ({ children }: { children: ReactNode }) => <p className="mt-3 text-slate-300 leading-relaxed">{children}</p>;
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
  <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-slate-200 text-sm leading-relaxed">
    <p className="font-bold text-amber-200">{title}</p>{children}
  </div>
);
const Safety = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 rounded-xl border border-red-500/50 bg-red-950/30 p-4 text-sm text-red-100 leading-relaxed">{children}</p>
);
const f = (x: number, d = 1) => round(x, d).toLocaleString('en-KE');

/* Worked examples (inputs stated on the page). */
const EFF = 0.9;
const dcTable = [1000, 3000, 5000, 10000].map((w) => [w, ...[12, 24, 48].map((v) => dcCurrent(w, v, EFF))] as const);
const ex48 = { w: 5000, v: 48, oneWay: 2, maxPct: 1 };
const i48 = dcCurrent(ex48.w, ex48.v, EFF);
const a48 = minAreaForDrop(ex48.oneWay, i48, ex48.v, ex48.maxPct);
const s48 = nextCableSize(a48)!;
const d48 = voltageDrop2Wire(ex48.oneWay, i48, s48);
const ex12 = { w: 3000, v: 12, oneWay: 1, maxPct: 1 };
const i12 = dcCurrent(ex12.w, ex12.v, EFF);
const a12 = minAreaForDrop(ex12.oneWay, i12, ex12.v, ex12.maxPct);
const s12 = nextCableSize(a12)!;
const fuse48 = i48 * 1.25;
const FUSE_RATINGS = [63, 80, 100, 125, 160, 200, 250, 315, 400];
const fuse48Std = FUSE_RATINGS.find((x) => x >= fuse48)!;
const bankEx = bank(12, 200, 4, 1);
const ahLead = batteryAh(1000, 5, 48, EFF, 0.5);
const ahLi = batteryAh(1000, 5, 48, EFF, 0.8);
const ups3 = upsCheck({ loadW: 2400, loadPf: 0.9, upsVa: 3000, upsPf: 0.9, maxLoadingPct: 80 });
const ups6 = upsCheck({ loadW: 2400, loadPf: 0.9, upsVa: 6000, upsPf: 0.9, maxLoadingPct: 80 });
const i6k1 = lineCurrent(6000, 230, 1);
const i20k3 = lineCurrent(20000, 400, 3);
const i60k3 = lineCurrent(60000, 400, 3);

function Contents({ items }: { items: [string, string][] }) {
  return (
    <nav aria-label="Reference contents" className="mt-10 rounded-xl border border-slate-700 bg-slate-900/50 p-5">
      <p className="font-bold text-white">Engineering reference on this page</p>
      <ol className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 list-decimal pl-5 text-sm">
        {items.map(([id, t]) => <li key={id}><a href={`#${id}`} className="text-cyan-400 hover:text-cyan-300">{t}</a></li>)}
      </ol>
    </nav>
  );
}

function CableSection({ hub }: { hub: ReferenceHub }) {
  return (
    <>
      <H2 id="cables">Cables: sizing the DC and AC runs</H2>
      <P>Cable size is set by three checks, and the largest answer wins: the cable must carry the current continuously for the way it is installed (current-carrying capacity, IEC 60364-5-52 or the national wiring rules, which depend on the installation method, grouping and ambient temperature); it must keep the voltage drop small; and it must be protected by its fuse or breaker. On the battery side the currents are high and the voltage low, so voltage drop usually decides.</P>
      <H3>Battery current for a given inverter power</H3>
      <P>DC current = AC power ÷ (battery voltage × inverter efficiency). The table assumes {EFF * 100}% efficiency at full load; use the maker&apos;s figure when you have it.</P>
      <Table head={['Inverter output', 'At 12 V', 'At 24 V', 'At 48 V']} caption={`DC current in amperes, I = P / (V × ${EFF}). Values rounded to 0.1 A.`}
        rows={dcTable.map(([w, a, b, c]) => [`${f(w / 1000, 0)} kW`, `${f(a)} A`, `${f(b)} A`, `${f(c)} A`])} />
      <H3>Voltage drop on a DC run</H3>
      <P>ΔV = 2 × L × I × ρ ÷ A, where L is the one-way length in metres, I the current in amperes, A the cross-section in mm² and ρ the resistivity of copper, 0.01724 Ω·mm²/m at 20 °C (IEC 60028). The factor 2 counts the positive and the negative conductor. Warm cables have higher resistance, so leave margin.</P>
      <Example title={`Worked example 1: ${f(ex48.w / 1000, 0)} kW inverter at ${ex48.v} V, batteries ${ex48.oneWay} m away, drop limited to ${ex48.maxPct}%`}>
        <p>Current: {f(ex48.w, 0)} ÷ ({ex48.v} × {EFF}) = <strong>{f(i48)} A</strong>.</p>
        <p>Minimum area for {ex48.maxPct}% ({f(ex48.v * ex48.maxPct / 100, 2)} V): 2 × {ex48.oneWay} × {f(i48)} × 0.01724 ÷ {f(ex48.v * ex48.maxPct / 100, 2)} = <strong>{f(a48, 2)} mm²</strong>, so the next standard size (IEC 60228) is <strong>{s48} mm²</strong>, giving a drop of {f(d48, 3)} V ({f((d48 / ex48.v) * 100, 2)}%).</p>
        <p>Then confirm that {s48} mm² carries {f(i48)} A for your installation method in the current-rating tables, and go up a size if it does not.</p>
        <p>Protection: {f(i48)} A × 1.25 (continuous-load factor, as used in NEC 215.2 and 690.8) = {f(fuse48)} A, so the next standard fuse rating is <strong>{fuse48Std} A</strong>; the cable&apos;s current rating must be at least {fuse48Std} A, otherwise the fuse cannot protect it. The fuse must also be able to break the battery&apos;s short-circuit current (from the battery datasheet).</p>
      </Example>
      <Example title={`Worked example 2: why large inverters do not run on 12 V (${f(ex12.w / 1000, 0)} kW at ${ex12.v} V, ${ex12.oneWay} m away)`}>
        <p>Current: {f(ex12.w, 0)} ÷ ({ex12.v} × {EFF}) = <strong>{f(i12)} A</strong>. For a {ex12.maxPct}% drop ({f(ex12.v * ex12.maxPct / 100, 2)} V) even at one metre: 2 × {ex12.oneWay} × {f(i12)} × 0.01724 ÷ {f(ex12.v * ex12.maxPct / 100, 2)} = <strong>{f(a12, 1)} mm²</strong>, so <strong>{s12} mm²</strong>. The same power at 48 V needs a quarter of the current. That is why mid-size and large systems use 48 V or higher.</p>
      </Example>
      <H3>AC side</H3>
      <P>Line current is S ÷ U for single phase and S ÷ (√3 × U) for three phase, with U the line-to-line voltage. At the IEC 60038 nominal 230/400 V: {hub === 'ups' ? 'a 6 kVA single-phase UPS' : 'a 6 kVA single-phase inverter'} draws {f(i6k1)} A at full output, a 20 kVA three-phase unit {f(i20k3)} A per phase and a 60 kVA unit {f(i60k3)} A per phase. Kenyan supplies are often quoted as 240/415 V; use the voltage you measure. Input breakers must also cover battery recharging current, so take the input current and the recommended breaker from the maker&apos;s installation manual.</P>
    </>
  );
}

function MaterialsSection({ hub }: { hub: ReferenceHub }) {
  return (
    <>
      <H2 id="materials">Materials list for an installation</H2>
      <Table head={['Item', 'What it is for', 'How to choose it']} caption="Ratings come from the calculations above and the equipment maker's installation manual."
        rows={[
          ['Battery cables (flexible, fine-strand copper)', 'Battery to fuse, isolator and inverter/UPS', 'Size by current rating and voltage drop; red/black or marked; as short as possible'],
          ['Crimped lugs, heat-shrink, correct crimp tool', 'Battery and terminal connections', 'Lug barrel matched to the cable size and stud; a poorly crimped lug overheats'],
          ['DC fuse (NH, class T or ANL type) or DC breaker', 'Protects the battery cable from short circuit', 'Rated for DC, for the battery short-circuit current, and ≤ the cable rating'],
          ['DC isolator', 'Safe isolation for maintenance', 'DC-rated, at least the fuse rating, lockable'],
          [hub === 'inverters' ? 'PV DC isolator and DC SPD' : 'Battery cabinet / rack', hub === 'inverters' ? 'Solar input isolation and surge protection' : 'Holds the battery string with its breaker', hub === 'inverters' ? 'Rated for the array open-circuit voltage at the coldest temperature' : 'From the UPS maker, or rated for the battery weight'],
          ['AC breakers (MCBs / MCCB)', 'Input and output protection', 'From the maker’s input current and the cable rating'],
          ['RCD (residual current device)', 'Earth-fault protection on outgoing circuits', 'On the output (essential or UPS) board; test it in battery mode'],
          ['Changeover / maintenance bypass switch', 'Feeds the loads from the mains while the unit is serviced', 'Make the sequence fool-proof: interlocked or labelled'],
          ['Surge protective device (SPD)', 'Protects against lightning and switching surges', 'At the incoming board; type and voltage rating per IEC 61643'],
          ['Earth conductor and electrode', 'Protective earth and N–E bond', 'Per the wiring rules; one earthing system for the installation'],
          ['Battery stand or rack, cable tray, glands', 'Support and protection of cables and batteries', 'Non-combustible; acid-resistant for vented lead-acid'],
          ['Labels and a single-line diagram at the board', 'Safe operation and future fault-finding', '“Dual supply”, “UPS sockets”, bypass sequence'],
        ]} />
    </>
  );
}

function BatteriesSection() {
  return (
    <>
      <H2 id="batteries">Battery banks: arranging and sizing</H2>
      <F.BatteryArrangements />
      <P>Capacity needed (Ah) = load power × hours ÷ (battery voltage × inverter efficiency × usable depth of discharge). Depth of discharge is a choice that trades battery life against size: lead-acid lasts far longer if it is not discharged deeply; lithium iron phosphate (LiFePO₄) tolerates deeper cycling. Take the cycle-life figure for each depth from the battery datasheet.</P>
      <Example title="Worked example 3: 1 kW of essential load for 5 hours on a 48 V bank">
        <p>Lead-acid at 50% depth of discharge: 1,000 × 5 ÷ (48 × {EFF} × 0.5) = <strong>{f(ahLead)} Ah</strong> at 48 V.</p>
        <p>Lithium at 80% depth of discharge: 1,000 × 5 ÷ (48 × {EFF} × 0.8) = <strong>{f(ahLi)} Ah</strong> at 48 V.</p>
        <p>A bank of four 12 V 200 Ah batteries in series gives {bankEx.volts} V {bankEx.ah} Ah = {bankEx.kwh} kWh. Real runtime is lower at high discharge rates and low temperatures; check the battery&apos;s discharge table.</p>
      </Example>
    </>
  );
}

const STANDARDS: [string, string][] = [
  ['IEC 62040-3', 'UPS performance and test methods; the VFD / VI / VFI classes'],
  ['IEC 62040-1', 'UPS safety requirements'],
  ['IEC 62109-1 / -2', 'Safety of power converters and inverters for PV systems'],
  ['IEC 60364 (parts 4-41, 5-52, 7-712)', 'Low-voltage installations: protection against electric shock, cable current ratings, solar PV installations'],
  ['IEC 62485-2', 'Safety of stationary batteries, including ventilation of battery rooms'],
  ['IEC 60228 / IEC 60028', 'Conductor sizes / resistance of copper'],
  ['EIA-310 / IEC 60297', '19-inch rack dimensions'],
];

function StandardsSection() {
  return (
    <>
      <H2 id="standards">Standards and regulation</H2>
      <Table head={['Standard', 'What it covers']} rows={STANDARDS.map(([a, b]) => [a, b])} caption="Read the current edition of each standard; national wiring rules apply on top of the IEC series." />
      <P>In Kenya, electrical installation work is done by electrical contractors and workers licensed by the Energy and Petroleum Regulatory Authority (EPRA), and solar PV systems by EPRA-licensed solar PV technicians and contractors. Check a contractor&apos;s licence on the EPRA register before work starts.</P>
    </>
  );
}

function UpsReference() {
  return (
    <section aria-label="UPS engineering reference">
      <Contents items={[['how', 'How a UPS works: the three types'], ['forms', 'Tower and rack-mount'], ['sizes', 'Sizes and how to size a UPS'], ['installs', 'Installation layouts'], ['sld', 'Single-line diagram and protection'], ['cables', 'Cables'], ['materials', 'Materials list'], ['batteries', 'Battery banks'], ['position', 'Positioning and ventilation'], ['inside', 'Inside a UPS: repair test points'], ['standards', 'Standards and regulation']]} />
      <H2 id="how">How a UPS works: the three types</H2>
      <P>Every UPS stores energy in a battery and delivers it through an inverter when the mains fails. The types differ in how much of the time the load depends on the mains. IEC 62040-3 classifies this as the output&apos;s dependency on the input: VFD (voltage and frequency dependent), VI (voltage independent) and VFI (voltage and frequency independent).</P>
      <F.UpsTopologies />
      <Table head={['Type', 'IEC 62040-3 class', 'Transfer on mains failure', 'Typical use']} caption="Transfer time and efficiency figures are model-specific: read them from the datasheet."
        rows={[
          ['Standby (offline)', 'VFD', 'Yes, a short break while the relay changes over', 'Single PCs, routers, small point-of-sale'],
          ['Line-interactive', 'VI', 'Yes, short; voltage is also corrected while on mains', 'Small servers, network cabinets, offices with unstable voltage'],
          ['Online double-conversion', 'VFI', 'None: the inverter always carries the load', 'Server rooms, medical and laboratory equipment, sites on generators'],
        ]} />
      <P>An online UPS is the right choice on generator-backed sites: its output frequency does not follow the generator&apos;s, so the load is not disturbed when the generator starts and loads up. Many online UPS also offer an eco or high-efficiency mode, in which they behave as VFD until a disturbance; for sensitive loads, leave it off. See the guides on <Link href="/repair-centre/ups/ups-on-battery-with-mains-present" className="text-cyan-400 underline">a UPS that stays on battery with mains present</Link> and on <Link href="/repair-centre/ups/ups-bypass-fault" className="text-cyan-400 underline">bypass faults</Link>.</P>

      <H2 id="forms">Tower and rack-mount</H2>
      <F.TowerAndRack />

      <H2 id="sizes">Sizes and how to size a UPS</H2>
      <F.UpsSizes />
      <P>A UPS has two ratings: apparent power in VA (or kVA) and real power in W (or kW); their ratio is the UPS output power factor. The load must fit within both. Add up the real power of the loads from their rating plates or, better, measure it; computer power supplies with power-factor correction run at a power factor close to 1, older equipment lower.</P>
      <Example title="Worked example 4: a 2,400 W IT load (power factor 0.9), designed to run at no more than 80% of the UPS rating">
        <p>Load apparent power: 2,400 ÷ 0.9 = {f(ups3.loadVa, 0)} VA.</p>
        <p>3 kVA UPS with output power factor 0.9 = {f(ups3.upsW, 0)} W: loaded to {ups3.wPct}% of its watts and {ups3.vaPct}% of its VA, <strong>{ups3.ok ? 'within' : 'above'} the 80% design limit</strong>.</p>
        <p>6 kVA UPS (power factor 0.9) = {f(ups6.upsW, 0)} W: loaded to {ups6.wPct}% and {ups6.vaPct}%, <strong>{ups6.ok ? 'within' : 'above'} the limit</strong>, with room for growth.</p>
        <p>The 80% figure is a design choice (headroom for growth and for inrush), not a rule in a standard. Runtime then depends on the battery (next section and the maker&apos;s runtime tables).</p>
      </Example>
      <Table head={['Size', 'Phase', 'Connection', 'Battery', 'Bypass']} caption="Typical arrangements by size; follow the maker's installation manual for the actual unit."
        rows={[
          ['Up to about 3 kVA', 'Single', 'Plug-in; output sockets on the unit', 'Internal; external packs on some models', 'Internal only'],
          ['About 5 to 20 kVA', 'Single or three', 'Hard-wired from its own breaker', 'External cabinet or rack packs', 'Internal static bypass + external maintenance bypass'],
          ['20 kVA and above', 'Three', 'Hard-wired; often a separate bypass feed', 'Battery cabinets or battery room', 'Static bypass + bypass panel; parallel units for redundancy (N+1)'],
        ]} />

      <H2 id="installs">Installation layouts</H2>
      <F.OfficeInstallation />
      <F.ServerRoomInstallation />
      <P>For a home, a UPS is used for the computer, router and alarm; a whole-home backup is normally an inverter on an essential-loads board, shown on the <Link href="/repair-centre/inverters#installs" className="text-cyan-400 underline">inverter page</Link>.</P>

      <H2 id="sld">Single-line diagram and protection</H2>
      <F.UpsSingleLine />
      <P>Maintenance bypass sequence (typical; follow the UPS manual): put the UPS into static bypass, close the maintenance bypass, open the UPS output, then shut the UPS down and open its input and battery breakers. Return in the reverse order. Closing the maintenance bypass while the UPS is on inverter, out of sequence, connects two sources together.</P>
      <Safety>A UPS has more than one source: mains, bypass and battery. Opening the input breaker does not make it dead. Isolate every source, wait for the DC bus capacitors to discharge as the manual states, and prove dead before work.</Safety>

      <CableSection hub="ups" />
      <MaterialsSection hub="ups" />
      <BatteriesSection />

      <H2 id="position">Positioning and ventilation</H2>
      <F.Positioning />
      <P>UPS heat output is roughly its losses: the load power × (1 − efficiency) ÷ efficiency. A 90% efficient UPS carrying 9 kW gives off about 1 kW of heat, which the room cooling must remove. Batteries age faster in heat, so the battery cabinet should sit in the coolest part of the room.</P>

      <H2 id="inside">Inside a UPS: repair test points</H2>
      <F.UpsRepairBlocks />
      <P>Each block has a guide: <Link href="/repair-centre/ups/ups-will-not-power-on" className="text-cyan-400 underline">will not power on</Link>, <Link href="/repair-centre/ups/ups-not-charging-batteries" className="text-cyan-400 underline">not charging</Link>, <Link href="/repair-centre/ups/ups-inverter-fault-diagnosis" className="text-cyan-400 underline">inverter faults</Link>, <Link href="/repair-centre/ups/ups-bypass-fault" className="text-cyan-400 underline">bypass faults</Link> and <Link href="/repair-centre/ups/ups-battery-replacement" className="text-cyan-400 underline">battery replacement</Link>.</P>

      <StandardsSection />
    </section>
  );
}

function InverterReference() {
  return (
    <section aria-label="Inverter engineering reference">
      <Contents items={[['how', 'Inverter systems: the three types'], ['sizes', 'Sizes and battery voltage'], ['installs', 'Installation in a house or premises'], ['sld', 'Single-line diagram and protection'], ['cables', 'Cables'], ['materials', 'Materials list'], ['batteries', 'Battery banks'], ['position', 'Positioning and ventilation'], ['inside', 'Inside an inverter: repair test points'], ['standards', 'Standards and regulation']]} />
      <H2 id="how">Inverter systems: the three types</H2>
      <P>An inverter turns DC (from a battery or solar panels) into AC for ordinary appliances. What matters for design is where the energy comes from and what happens when the mains fails.</P>
      <F.InverterTypes />
      <Table head={['Feature', 'Pure sine wave', 'Modified (quasi) sine wave']} caption="Check the output waveform on the datasheet before connecting motors or sensitive electronics."
        rows={[
          ['Output', 'Smooth sine like the mains', 'Stepped approximation'],
          ['Motors, pumps, fridges, compressors', 'Run normally', 'Run hotter and noisier; some will not start'],
          ['Electronics and chargers', 'Normal', 'Some power supplies, clocks and dimmers misbehave'],
        ]} />
      <Table head={['Design', 'How it works', 'Strengths', 'Weaknesses']} caption="Both are sold in all sizes; the datasheet's surge rating and duration are what matter."
        rows={[
          ['Low-frequency (transformer)', 'Bridge switches the battery voltage into a large mains-frequency transformer', 'High surge capacity for motor starting; robust', 'Heavy; higher idle consumption'],
          ['High-frequency (transformerless or small transformer)', 'DC is boosted to a high voltage first, then inverted', 'Light, compact, efficient', 'Lower surge capacity; more components in the power path'],
        ]} />

      <H2 id="sizes">Sizes and battery voltage</H2>
      <F.InverterSizes />
      <P>Size the inverter for two figures: the continuous load (all the essential loads that can run together) and the starting surge of the largest motor (fridge, freezer, pump, air conditioner), which can be several times its running current for a fraction of a second; take it from the motor&apos;s data or measure it with a clamp meter that captures inrush. Compare both with the inverter&apos;s continuous and surge ratings, and the surge duration.</P>

      <H2 id="installs">Installation in a house or premises</H2>
      <F.HouseInstallation />
      <Table head={['Premises', 'Typical arrangement', 'Points to watch']} caption="Arrangements depend on the loads and the supply; a site survey decides."
        rows={[
          ['Flat or small house', 'Single-phase inverter (about 1 to 3 kW) feeding an essential-loads board for lights, sockets, fridge, TV, router', 'Keep water heaters, cookers and irons off the inverter'],
          ['Large house', '48 V hybrid inverter (about 5 kW) with lithium battery and solar; changeover for maintenance', 'Pump and borehole starting surge; battery ventilation and location'],
          ['Shop, clinic or office', 'Hybrid inverter on an essential board; UPS for IT on its own sockets', 'Fridges for medicines on the essential board; labelling'],
          ['Three-phase premises', 'Three single-phase units (one per phase) or a three-phase inverter; or backup on one phase only', 'Three-phase motors need a three-phase inverter; balance single-phase loads'],
        ]} />
      <F.OfficeInstallation />

      <H2 id="sld">Single-line diagram and protection</H2>
      <F.InverterSingleLine />
      <Safety>A battery bank can deliver thousands of amperes into a short circuit. Fit the fuse first, keep tools insulated, connect the last link with the fuse or isolator open, and never place metal on top of batteries. Inverter capacitors hold charge after switch-off.</Safety>

      <CableSection hub="inverters" />
      <MaterialsSection hub="inverters" />
      <BatteriesSection />

      <H2 id="position">Positioning and ventilation</H2>
      <F.Positioning />

      <H2 id="inside">Inside an inverter: repair test points</H2>
      <F.InverterRepairBlocks />
      <P>Guides for each block: <Link href="/repair-centre/inverters/inverter-will-not-switch-on" className="text-cyan-400 underline">will not switch on</Link>, <Link href="/repair-centre/inverters/inverter-switches-off-under-load" className="text-cyan-400 underline">switches off under load</Link>, <Link href="/repair-centre/inverters/inverter-not-charging-batteries" className="text-cyan-400 underline">not charging</Link>, <Link href="/repair-centre/inverters/inverter-overheating-diagnosis" className="text-cyan-400 underline">overheating</Link>, <Link href="/repair-centre/inverters/inverter-mosfet-failure-diagnosis" className="text-cyan-400 underline">MOSFET failure</Link> and <Link href="/repair-centre/inverters/inverter-igbt-testing-and-failure" className="text-cyan-400 underline">IGBT testing</Link>.</P>

      <StandardsSection />
    </section>
  );
}

export default function PowerReference({ hub }: { hub: ReferenceHub }) {
  return hub === 'ups' ? <UpsReference /> : <InverterReference />;
}
