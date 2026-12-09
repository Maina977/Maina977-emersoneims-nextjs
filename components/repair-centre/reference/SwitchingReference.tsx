/**
 * Engineering reference for ATS / changeover (repair-centre hub, service page, pricing page) and distribution boards
 * (service page). 2026-12-09, owner request: every page modern, with illustrations, drawings and more guidance.
 * Server components: all text and figures are in the server HTML.
 *
 * Accuracy rules applied (same as PowerReference):
 *  - Numbers are computed by lib/repair-centre/powerCalcs.ts and hand-checked in
 *    tests/regression/switching-reference-2026-12-09.test.ts.
 *  - Standards are cited only for what they contain: IEC 60947-6-1 (transfer switching equipment, classes PC/CB,
 *    utilisation categories AC-31 to AC-36), IEC 60898-1 (MCB instantaneous bands B/C/D), IEC 60364 (earthing systems,
 *    30 mA additional protection, 500 V / 1 MΩ insulation test for circuits up to 500 V), NFPA 110 (monthly transfer
 *    switch operation for emergency systems, cited as a US practice). Timer values and clearances depend on the product:
 *    the page says where to get them instead of inventing a figure.
 *  - No prices on these sections.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import * as S from './SwitchingFigures';
import { atsRow, round } from '@/lib/repair-centre/powerCalcs';

const H2 = ({ id, children }: { id: string; children: ReactNode }) => <h2 id={id} className="mt-14 text-2xl font-bold text-white scroll-mt-24">{children}</h2>;
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mt-6 text-lg font-bold text-white">{children}</h3>;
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
const Safety = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 rounded-xl border border-red-500/50 bg-red-950/30 p-4 text-sm text-red-100 leading-relaxed">{children}</p>
);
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
const Wrap = ({ children }: { children: ReactNode }) => <section className="max-w-5xl mx-auto px-4 pb-10">{children}</section>;
const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="text-cyan-400 hover:text-cyan-300 underline">{children}</Link>;

export const ATS_SIZE_ROWS = [20, 30, 60, 100, 150, 250, 350, 500, 750, 1000].map((k) => atsRow(k));
const ex = atsRow(100);

/* ------------------------------------------------------------------ ATS: full reference (repair-centre hub) ------------------------------------------------------------------ */
export function AtsReference() {
  return (
    <>
      <Contents items={[
        ['ats-types', 'Kinds of changeover'], ['ats-sld', 'Single-line diagram'], ['ats-interlock', 'Interlocking and back-feed'],
        ['ats-sequence', 'The automatic sequence'], ['ats-transition', 'Open, delayed and closed transition'], ['ats-neutral', '3-pole or 4-pole'],
        ['ats-sizing', 'Sizing an ATS'], ['ats-installs', 'Installations'], ['ats-panel', 'Inside the panel'], ['ats-materials', 'Materials list'],
        ['ats-testing', 'Testing and fault-finding'], ['ats-standards', 'Standards'],
      ]} />

      <H2 id="ats-types">Kinds of changeover</H2>
      <P>A changeover moves a set of loads between two sources, here the utility supply and a standby generator, so that the two are never connected together. The choice between a manual switch and an automatic one depends on whether someone is on site when the power fails and how long the load can be off.</P>
      <S.ChangeoverTypes />
      <Table head={['Type', 'How it switches', 'Typical use', 'Watch for']} caption="Kinds of changeover equipment."
        rows={[
          ['Manual switch (1-0-2)', 'A person turns a rotary or lever switch after starting the generator', 'Homes, small shops, sites where a short outage is acceptable', 'Rating must cover the full load current; the off position must be used between sources'],
          ['Contactor ATS', 'Two interlocked contactors driven by an AMF controller or a transfer controller', 'Offices, clinics, schools, boreholes, most standby generators', 'Utilisation category for motor loads; coil supply; interlock condition'],
          ['Motorised breaker ATS', 'Two circuit breakers with motor operators and a mechanical interlock', 'Large buildings and industry, high currents', 'Breaker settings and discrimination; motor operator charging'],
          ['Static transfer switch', 'Thyristors switch between two live, synchronised sources', 'Data centres, dual UPS feeds', 'Both sources must be live and in phase; not a generator start device'],
        ]} />

      <H2 id="ats-sld">Single-line diagram</H2>
      <P>The single-line diagram shows each power path as one line, whatever the number of conductors. Draw it before buying anything: it fixes the ATS position, the cable runs and which loads go on the generator.</P>
      <S.AtsSingleLine />

      <H2 id="ats-interlock">Interlocking and back-feed</H2>
      <S.ContactorInterlock />
      <Safety>Back-feed kills. If the generator is connected to the utility side, the generator energises the supply network through the transformer, and line workers who isolated the line can be electrocuted. The changeover must make it impossible for both sources to be connected together, by mechanical and electrical interlocking, and the installation must be done by an EPRA-licensed electrical contractor.</Safety>

      <H2 id="ats-sequence">The automatic sequence</H2>
      <P>An AMF (auto mains failure) controller senses the mains and runs the whole cycle below. The sequence is the same on most makes; the names of the settings differ, so use the manual for the controller fitted.</P>
      <S.TransferSequence />

      <H2 id="ats-transition">Open, delayed and closed transition</H2>
      <S.TransitionModes />

      <H2 id="ats-neutral">Three-pole or four-pole</H2>
      <S.NeutralSwitching />

      <H2 id="ats-sizing">Sizing an ATS</H2>
      <P>Start from the largest current the ATS will carry in either position, normally the full-load current of the generator, because the ATS output is limited by the generator when on standby, and by the main switch when on mains. For three-phase: I = S ÷ (√3 × U).</P>
      <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-slate-200 text-sm leading-relaxed">
        <p className="font-bold text-amber-200">Worked example: 100 kVA generator, 400 V three-phase</p>
        <p className="mt-2">I = 100,000 ÷ (1.732 × 400) = {round(ex.amps, 2)} A. The next rating up in a typical range is {ex.frame} A. Then check: utilisation category AC-33 if motors are switched; the rated short-time withstand or conditional short-circuit current against the prospective fault current at the panel; and that the upstream breaker or fuse protects the ATS as the maker requires.</p>
      </div>
      <S.AtsSizes rows={ATS_SIZE_ROWS} />
      <P>Size the cables from the same current: see the <A href="/repair-centre/cable-sizing">cable sizing guide</A> for current-carrying capacity and voltage drop.</P>

      <H2 id="ats-installs">Installations</H2>
      <S.AtsInstallations />
      <H3>Positioning</H3>
      <UL items={[
        'Indoors or in a weatherproof enclosure rated for the location (IP rating to suit dust and rain), away from fuel and exhaust.',
        'Close to the main board, so the mains cable from the main switch is short and the essential loads can be separated cleanly.',
        'At a height that lets the selector and indicators be read and operated, with clear working space in front for maintenance.',
        'With a warning notice at the main switch and at the ATS that the installation has a second source of supply (the generator).',
      ]} />

      <H2 id="ats-panel">Inside the panel</H2>
      <S.AtsPanelLayout />

      <H2 id="ats-materials">Materials list for an ATS installation</H2>
      <Table head={['Item', 'Notes']} caption="Bill of materials for a typical contactor ATS installation; quantities come from the site survey."
        rows={[
          ['ATS panel', 'Rated as in the sizing section; 3- or 4-pole by earthing arrangement'],
          ['Power cables', 'Mains-in, generator-in and load-out, sized for current and voltage drop; armoured where buried or exposed'],
          ['Control cable', 'Multicore for generator start/stop and sensing; separate route from power cables'],
          ['Cable glands and crimp lugs', 'Matched to cable type and size; crimped with the correct die'],
          ['Cable tray, trunking or conduit', 'Supports for the full route; fire-stopping where cables pass through walls'],
          ['Earth conductors', 'Panel and gland earthing to the main earthing terminal'],
          ['Labels and notices', 'Circuit labels, "two sources of supply" warning, single-line diagram in the panel door'],
          ['Test records', 'Insulation resistance, continuity, polarity, interlock and transfer test results'],
        ]} />

      <H2 id="ats-testing">Testing and fault-finding</H2>
      <Safety>An ATS has two sources. Isolating the mains does not make the panel dead: the generator side can start automatically. Put the controller in OFF, isolate and lock off both sources, and prove dead on both incoming sides and the load side before touching anything.</Safety>
      <Table head={['Test', 'How', 'What it shows']} caption="Routine and fault-finding tests on a contactor ATS."
        rows={[
          ['Visual and thermal', 'Look for discoloured terminals and burnt insulation; with load on, scan terminals with a thermal camera', 'Loose or corroded terminations heat up before they fail'],
          ['Insulation resistance', '500 V DC between conductors and to earth for 230/400 V circuits, with electronics disconnected', 'IEC 60364-6 minimum for these circuits is 1 MΩ; much lower readings point to damp or damaged insulation'],
          ['Contactor coil', 'Measure coil resistance and supply voltage at the coil when commanded', 'Open coil, wrong control voltage or a failed relay output'],
          ['Contact condition', 'Inspect main contacts; measure voltage drop across closed contacts under load or use a low-resistance ohmmeter', 'Pitted or welded contacts; a welded contact defeats the electrical interlock'],
          ['Interlock', 'With power off, try to close both contactors by hand; electrically, command both', 'Neither the mechanical nor the electrical interlock may allow both closed'],
          ['Transfer test', 'Simulate mains failure (controller test function or by opening the mains switch) and time each step', 'Confirms sensing, start, transfer, return and cool-down settings'],
        ]} />
      <P>Run a transfer test on load at regular intervals. For emergency power in hospitals and similar sites, NFPA 110 (a US standard often used as a reference) requires the transfer switch to be operated monthly. Specific faults are covered in the guides below.</P>
      <UL items={[
        <A key="a" href="/repair-centre/ats-changeover/ats-not-changing-over">ATS not changing over</A>,
        <A key="b" href="/repair-centre/ats-changeover/ats-will-not-return-to-mains">ATS will not return to mains</A>,
        <A key="c" href="/repair-centre/ats-changeover/ats-contactor-interlock-faults">Contactor and interlock faults</A>,
        <A key="d" href="/repair-centre/ats-changeover/ats-position-indication-auxiliary-contacts">Position indication and auxiliary contacts</A>,
      ]} />

      <H2 id="ats-standards">Standards</H2>
      <Table head={['Standard', 'What it covers']} caption="Standards referred to on this page."
        rows={[
          ['IEC 60947-6-1', 'Transfer switching equipment (TSE): class PC (makes and withstands short-circuit current but does not break it) and class CB (with overcurrent releases); utilisation categories AC-31 (non-inductive), AC-32 (mixed resistive and inductive), AC-33 (motor loads or mixed loads including motors), AC-35 (discharge lamps), AC-36 (incandescent lamps), each with A (frequent) or B (infrequent) operation'],
          ['IEC 60947-4-1', 'Contactors and motor starters, for contactor-type changeovers'],
          ['IEC 60364', 'Low-voltage installations: earthing systems, protection, inspection and testing'],
          ['NFPA 110', 'Emergency and standby power systems (US); cited for its testing practice'],
        ]} />
    </>
  );
}

/* ------------------------------------------------------------------ ATS: service page visuals (subset, links to the full reference) ------------------------------------------------------------------ */
export function AtsServiceVisuals() {
  return (
    <Wrap>
      <h2 className="mt-10 text-2xl font-bold text-white">How a changeover is built and installed</h2>
      <P>The drawings below show the options we install and where the switch goes. The full engineering reference, including interlocking, transfer sequence, neutral switching, testing and standards, is in the <A href="/repair-centre/ats-changeover">ATS and changeover repair centre</A>.</P>
      <S.ChangeoverTypes />
      <S.AtsSingleLine />
      <S.AtsInstallations />
      <S.AtsPanelLayout />
      <S.AtsSizes rows={ATS_SIZE_ROWS} />
    </Wrap>
  );
}

/* ------------------------------------------------------------------ ATS: pricing page (sizes only, no prices in the figure) ------------------------------------------------------------------ */
export function AtsPricingVisuals() {
  return (
    <Wrap>
      <h2 className="mt-10 text-2xl font-bold text-white">What size of ATS your generator needs</h2>
      <P>The price of an ATS depends mostly on its current rating and type. The chart gives the rating for common generator sizes; the <A href="/repair-centre/ats-changeover">engineering reference</A> explains the other checks.</P>
      <S.AtsSizes rows={ATS_SIZE_ROWS} />
      <S.ChangeoverTypes />
    </Wrap>
  );
}

/* ------------------------------------------------------------------ Distribution boards: service page reference ------------------------------------------------------------------ */
export function DbReference() {
  return (
    <Wrap>
      <Contents items={[['db-anatomy', 'Inside a distribution board'], ['db-phases', 'Single-phase and three-phase boards'], ['db-earthing', 'Earthing systems'], ['db-mcb', 'Choosing MCB types'], ['db-rcd', 'RCD types'], ['db-install', 'Installing a board'], ['db-testing', 'Testing']]} />
      <H2 id="db-anatomy">Inside a distribution board</H2>
      <S.DbAnatomy />
      <H2 id="db-phases">Single-phase and three-phase boards</H2>
      <S.DbSingleVsThree />
      <H2 id="db-earthing">Earthing systems</H2>
      <S.EarthingSystems />
      <H2 id="db-mcb">Choosing MCB types</H2>
      <S.McbCurves />
      <P>The MCB rating protects the cable, so it must not exceed the cable&apos;s current-carrying capacity for the way it is installed; see the <A href="/repair-centre/cable-sizing">cable sizing guide</A>.</P>
      <H2 id="db-rcd">RCD types</H2>
      <Table head={['Type', 'Detects', 'Typical use']} caption="RCD types by the residual current waveform they respond to (IEC 60755, IEC 61008 / 61009; types F and B in IEC 62423)."
        rows={[
          ['AC', 'Sinusoidal AC residual current only', 'Simple resistive loads; many installers now fit type A as standard'],
          ['A', 'AC and pulsating DC residual current', 'General circuits with electronic equipment, washing machines, induction hobs'],
          ['F', 'As type A, plus composite residual currents from single-phase variable-speed drives', 'Single-phase inverter air-conditioners, pumps with drives'],
          ['B', 'As type F, plus smooth DC residual current', 'Three-phase variable-speed drives, some EV chargers and PV inverters, as the equipment maker requires'],
        ]} />
      <P>IEC 60364-4-41 requires additional protection by an RCD with a rated residual operating current not exceeding 30 mA for socket outlets for general use and for mobile equipment used outdoors, with limited exceptions.</P>
      <H2 id="db-install">Installing a board</H2>
      <UL items={[
        'Mount at a height that allows safe operation and clear working space in front; keep it away from water, heat and fuel stores.',
        'Bring cables in through glands or grommets that keep the IP rating; no cable strain on terminals.',
        'Torque terminals to the maker\'s value; loose terminals are the commonest cause of board fires.',
        'Balance single-phase circuits across the three phases on a TPN board.',
        'Fill the circuit chart on the door and close unused ways with blanking plates.',
      ]} />
      <H2 id="db-testing">Testing</H2>
      <Safety>Isolate and lock off the supply, and prove dead with an approved tester proved before and after use, before removing the board cover. If a generator or solar inverter is connected, isolate it as well.</Safety>
      <Table head={['Test', 'Purpose']} caption="Initial verification and periodic tests under IEC 60364-6, in the usual order."
        rows={[
          ['Continuity of protective conductors', 'Every exposed metal part is connected to earth'],
          ['Insulation resistance', '500 V DC for 230/400 V circuits; minimum 1 MΩ under IEC 60364-6'],
          ['Polarity', 'Switches and MCBs break the line conductor, not the neutral'],
          ['Earth-fault loop impedance', 'Fault current is high enough for the MCB to trip within the disconnection time'],
          ['RCD operation', 'Trips within the required time at its rated residual current'],
          ['Functional check', 'Every circuit and switch works as labelled'],
        ]} />
      <P>All of these are explained with the instruments in our <A href="/repair-centre/measurements">measurements and instruments guide</A>.</P>
    </Wrap>
  );
}
