/**
 * Reading, clearing and fixing plant fault codes, for /faults/plant/<brand> (2026-12-16, thin-page upgrade).
 *
 * Owner, 16 Dec: the fault-code pages must help a reader read and erase codes, know what they mean and how to go
 * about them, with drawings. Server component: every word and drawing is in the server HTML.
 *
 * The code-layout part comes from lib/plant-oracle/codeFormats.ts, derived from the page's own code list. The
 * procedure and circuit checks are general practice that holds on every make: no make-specific button sequence is
 * given, because those differ by model and monitor version and are in the operator's manual.
 */
import type { BrandGroup } from '@/lib/plant-oracle/brandGroups';
import { codeFormatFor } from '@/lib/plant-oracle/codeFormats';
import { Fig, B, L, T, AC, DC, PE, TXT, SUB, WARN } from '@/components/repair-centre/reference/Figures';

/** Read-and-clear procedure as a drawing. Same steps as the numbered list beside it. */
export function ReadClearFlow() {
  const id = 'fig-plant-read-clear';
  const steps: [string, string][] = [
    ['1 Record', 'code, description, hour meter, what the machine was doing'],
    ['2 Active?', 'is it showing now, or only in the log?'],
    ['3 Fix', 'find the cause with the checks below'],
    ['4 Clear', 'monitor menu or diagnostic tool'],
    ['5 Prove', 'run the machine through the same work'],
  ];
  return (
    <Fig id={id} w={900} h={250} title="Reading and clearing a fault code: the safe order"
      caption="Record the code before anything else: clearing it first throws away the evidence. An active code is present now and will come straight back if cleared; a logged (stored) code happened earlier and may already be gone. Clear only after the cause is fixed, then run the machine through the same work. If the code returns, the fault is still there: go back to step 3, not to the clear button.">
      {steps.map(([t, s], i) => {
        const x = 12 + i * 178;
        const words = s.split(' ');
        const lines: string[] = [];
        let cur = '';
        for (const w of words) {
          if ((cur + ' ' + w).trim().length > 20) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w;
        }
        if (cur.trim()) lines.push(cur.trim());
        return (
          <g key={t}>
            <rect x={x} y={30} width={150} height={110} rx={9} fill="#0f172a" stroke={i === 3 ? DC : AC} strokeWidth={1.8} />
            <T x={x + 12} y={56} t={t} c={TXT} fs={14} b />
            {lines.map((ln, k) => <T key={k} x={x + 12} y={80 + k * 15} t={ln} fs={11.5} />)}
            {i < steps.length - 1 && <L id={id} p={[[x + 150, 85], [x + 176, 85]]} k="sg" />}
          </g>
        );
      })}
      <L id={id} p={[[800, 140], [800, 200], [400, 200], [400, 146]]} k="sg" dash="5 4" />
      <T x={600} y={222} t="Code comes back: the cause is still there, return to step 3" c={WARN} fs={12} a="middle" />
    </Fig>
  );
}

/** A three-wire sensor and where each circuit fault shows up. */
export function SensorCircuitFaults() {
  const id = 'fig-plant-sensor-circuit';
  return (
    <Fig id={id} w={900} h={380} title="Where a sensor-circuit code comes from"
      caption="Most engine and hydraulic sensors have three wires from the controller: a regulated supply (usually 5 V), a signal, and a return (sensor ground). The controller expects the signal inside a window, typically about 0.5 V to 4.5 V on a 5 V sensor. On most controllers a broken signal or return wire, or a signal shorted to the supply, pushes the reading above the window (voltage high, FMI 3). A signal shorted to ground or a lost supply pulls it below (voltage low, FMI 4). Neither means the pressure or temperature is wrong: the controller cannot see it. That is why voltage-high and voltage-low codes are chased with a multimeter at the connector, not by replacing the part the sensor measures.">
      <B x={30} y={60} w={200} h={220} t="Controller (ECU)" s="checks the signal window" />
      <B x={660} y={110} w={200} h={120} t="Sensor" s="pressure, temperature, position" />
      <L id={id} p={[[230, 110], [660, 140]]} k="dc" end={false} />
      <L id={id} p={[[230, 170], [660, 170]]} k="sg" end={false} w={2.6} />
      <L id={id} p={[[230, 230], [660, 200]]} k="pe" end={false} />
      <T x={250} y={102} t="Supply, 5 V" c={DC} fs={12} b />
      <T x={250} y={190} t="Signal, about 0.5 to 4.5 V" c={TXT} fs={12} b />
      <T x={250} y={250} t="Return (sensor ground)" c={PE} fs={12} b />
      {/* fault points */}
      <g>
        <circle cx={470} cy={170} r={9} fill="none" stroke={WARN} strokeWidth={2.4} />
        <T x={470} y={174} t="1" c={WARN} fs={11} a="middle" b />
        <circle cx={540} cy={133} r={9} fill="none" stroke={WARN} strokeWidth={2.4} />
        <T x={540} y={137} t="2" c={WARN} fs={11} a="middle" b />
        <circle cx={400} cy={170} r={9} fill="none" stroke={WARN} strokeWidth={2.4} />
        <T x={400} y={174} t="3" c={WARN} fs={11} a="middle" b />
        <circle cx={540} cy={208} r={9} fill="none" stroke={WARN} strokeWidth={2.4} />
        <T x={540} y={212} t="4" c={WARN} fs={11} a="middle" b />
      </g>
      <T x={30} y={305} t="1  Signal wire broken or pin pushed out: reads high (FMI 3, open circuit)" c={TXT} fs={12} />
      <T x={30} y={323} t="2  Supply lost: signal falls to zero, reads low (FMI 4); several sensors on the same supply fail together" c={TXT} fs={12} />
      <T x={30} y={341} t="3  Signal chafed against the frame: reads low (FMI 4)" c={TXT} fs={12} />
      <T x={30} y={359} t="4  Return broken: reads high (FMI 3)" c={TXT} fs={12} />
      <T x={470} y={40} t="A fault in any wire looks like a sensor fault to the controller" c={SUB} fs={12} a="middle" />
    </Fig>
  );
}

const READ_STEPS: [string, string][] = [
  ['Record before you clear', 'Write down or photograph every code, its description, the occurrence count if shown, the hour meter, and what the machine was doing (cold start, full load, travelling, idling). Clearing first destroys the one record of the fault.'],
  ['Active or logged', 'The monitor or diagnostic tool separates codes present now (active) from codes stored earlier (logged, history). An active code needs a fix before clearing. A logged code with a high count is an intermittent fault: look for loose connectors and chafed looms.'],
  ['Read with the right tool', 'Machines with a monitor show codes in its fault or service menu. Machines without one show a lamp flash code or need a diagnostic tool on the diagnostic connector, usually near the operator seat or the engine ECU. The operator’s manual gives the menu path for your model.'],
  ['Fix, then clear', 'Clear from the same menu or tool after the repair. Some codes clear themselves once the fault has been absent for a set number of key cycles; others, especially shutdown and emission-control codes, stay until cleared with a tool.'],
  ['Prove the repair', 'Start and run the machine through the work it was doing when the code appeared. A code that returns means the cause is still there.'],
];

const BY_FAILURE: [string, string, string][] = [
  ['Voltage high / low, open, short (FMI 3, 4, 5, 6; Bobcat -11 to -17, 05, 06, 07)', 'The circuit, not the system it measures', 'Connector pins, corrosion and water, chafed loom near hot or moving parts, sensor supply at the plug, then the sensor.'],
  ['Above or below normal (FMI 0, 1, 15 to 18)', 'A real condition: the reading is believed', 'Check the real thing with a gauge: oil level and pressure, coolant level, filter restriction, fuel supply. Do not clear and keep working.'],
  ['Erratic, intermittent, bad frequency (FMI 2, 8)', 'Signal noise or a loose part', 'Loose sensor, speed-sensor air gap, damaged tone wheel, a loom routed beside a high-current cable.'],
  ['Not responding / not reachable (FMI 7; Bobcat -77)', 'Command sent, nothing happened', 'Actuator or valve stuck, hydraulic supply to it, mechanical binding, then the drive circuit.'],
  ['Communication / no data (FMI 9, 19; CAN, network)', 'A controller stopped talking', 'Supply and ground to that controller, CAN connectors and terminating resistors, then the controller.'],
  ['Unit faulty, calibration, other (FMI 11, 12, 13; Bobcat -54, -96)', 'The device or its setup', 'Supply voltage during cranking first (a weak battery causes false controller faults), then calibration or software with a diagnostic tool.'],
];

const MULTIMETER: [string, string, string][] = [
  ['Supply pin to battery negative, key on, sensor unplugged', 'about 5 V (or the controller supply stated in the manual)', 'Low or 0 V: supply wire, fuse, or the controller’s sensor supply; check the other sensors on it'],
  ['Return pin to battery negative, key off', 'close to 0 Ω', 'High resistance: broken return wire or a bad ground point'],
  ['Each wire end to end, both plugs off', 'close to 0 Ω', 'Open circuit: broken wire or a pushed-out pin'],
  ['Each wire to the frame, both plugs off', 'no continuity (open)', 'Continuity: the wire is chafed and touching the frame'],
];

export default function PlantCodeGuide({ g }: { g: BrandGroup }) {
  const f = codeFormatFor(g);
  return (
    <div className="mt-12 space-y-12">
      <section id="read-code" className="eims-card p-7">
        <h2 className="text-xl font-semibold text-white">How to read a {g.brand} fault code</h2>
        <p className="mt-3 text-sm text-white/60">Worked example from the list on this page:</p>
        <div className="mt-4 flex flex-wrap items-baseline gap-4">
          <span className="font-mono text-3xl font-semibold text-amber-300">{f.example.code}</span>
          <span className="text-white/70">{f.example.description}</span>
        </div>
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          {f.parts.map((p, i) => (
            <div key={i} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
              <dt className="font-mono text-lg font-semibold text-amber-300">{p.part}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-white/70">{p.meaning}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 max-w-3xl space-y-3 text-sm leading-relaxed text-white/70">
          {f.notes.map((n, i) => <p key={i}>{n}</p>)}
        </div>
        {f.endings && f.endings.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <caption className="mb-2 text-left text-sm font-semibold text-white">{f.endingsTitle}</caption>
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/50">
                  <th scope="col" className="px-4 py-2 font-medium">Part</th>
                  <th scope="col" className="px-4 py-2 font-medium">Meaning</th>
                  <th scope="col" className="px-4 py-2 font-medium">Codes</th>
                  <th scope="col" className="px-4 py-2 font-medium">Example</th>
                </tr>
              </thead>
              <tbody className="[&>tr]:border-b [&>tr]:border-white/5 [&>tr>td]:px-4 [&>tr>td]:py-2 [&>tr>td]:text-white/70">
                {f.endings.map((r) => (
                  <tr key={r.ending}>
                    <td className="whitespace-nowrap font-mono text-amber-300">{r.ending}</td>
                    <td>{r.meaning}</td>
                    <td>{r.count}</td>
                    <td className="font-mono">{r.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="read-clear">
        <h2 className="text-xl font-semibold text-white">Reading and clearing {g.brand} codes</h2>
        <ol className="mt-5 max-w-3xl space-y-4 text-sm leading-relaxed text-white/70">
          {READ_STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-black">{i + 1}</span>
              <span><strong className="text-white">{t}.</strong> {d}</span>
            </li>
          ))}
        </ol>
        <ReadClearFlow />
        <p className="max-w-3xl rounded-lg border border-red-400/30 bg-red-500/5 p-4 text-sm leading-relaxed text-white/70">
          <strong className="text-red-300">Safety.</strong> Lower attachments to the ground, engage the safety lock and stop the engine before
          unplugging connectors or tracing a loom. Engine-protection codes (oil pressure, coolant temperature, overspeed) are a reason
          to stop the machine, not to clear the code and carry on. Do not pierce wire insulation to take readings; probe from the back
          of the connector or use a breakout lead.
        </p>
      </section>

      <section id="troubleshoot">
        <h2 className="text-xl font-semibold text-white">Troubleshooting by failure type</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/70">
          The failure type tells you where to look before the component does. The same split works on every make on this page.
        </p>
        <div className="eims-card mt-5 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Where to look for each type of fault code</caption>
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/50">
                <th scope="col" className="px-4 py-3 font-medium">Failure type</th>
                <th scope="col" className="px-4 py-3 font-medium">What it usually means</th>
                <th scope="col" className="px-4 py-3 font-medium">Check, in this order</th>
              </tr>
            </thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-white/5 [&>tr>td]:px-4 [&>tr>td]:py-3 [&>tr>td]:align-top [&>tr>td]:text-white/70">
              {BY_FAILURE.map(([a, b, c]) => (
                <tr key={a}><td className="font-medium !text-white">{a}</td><td>{b}</td><td>{c}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <SensorCircuitFaults />
        <h3 className="mt-2 text-base font-semibold text-amber-300">Multimeter checks at the sensor connector</h3>
        <div className="eims-card mt-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Multimeter checks for a three-wire sensor circuit</caption>
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-white/50">
                <th scope="col" className="px-4 py-3 font-medium">Measure</th>
                <th scope="col" className="px-4 py-3 font-medium">Healthy</th>
                <th scope="col" className="px-4 py-3 font-medium">If not</th>
              </tr>
            </thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-white/5 [&>tr>td]:px-4 [&>tr>td]:py-3 [&>tr>td]:align-top [&>tr>td]:text-white/70">
              {MULTIMETER.map(([a, b, c]) => (
                <tr key={a}><td>{a}</td><td className="whitespace-nowrap">{b}</td><td>{c}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-3xl text-sm text-white/50">
          Measure resistance only with the circuit dead and both ends unplugged. Pin numbers and the exact supply voltage for each sensor
          are in the machine’s wiring diagram.
        </p>
      </section>

      <section id="questions">
        <h2 className="text-xl font-semibold text-white">Questions about {g.brand} fault codes</h2>
        <div className="mt-5 max-w-3xl space-y-3">
          {[
            ['Why does the code come back after I clear it?', 'Because the cause is still there. An active code is re-detected within seconds or at the next key-on. Clearing only resets the record; it repairs nothing.'],
            ['Can I clear codes by disconnecting the battery?', 'Do not rely on it. Most controllers keep logged codes in memory that survives power loss, and disconnecting can reset clocks, learned values and settings. Clear from the monitor menu or with a diagnostic tool after the repair.'],
            ['Is a logged code with no active fault worth chasing?', 'Yes, if its count keeps rising. A logged sensor-circuit code that keeps adding occurrences is a connector or loom fault that will one day stop the machine. A single old occurrence after a jump start or battery change is usually not.'],
            ['Several codes appeared at once. Which first?', 'Supply voltage and communication codes first, then sensor-supply codes, then the rest. Low voltage during cranking, a lost CAN link or a shorted 5 V supply makes many healthy circuits report faults together.'],
            [`My ${g.brand} code is not in the list.`, 'Check that you copied every character, including letters, dots, hyphens and @. Codes also change between machine generations and software versions. Send it to us with the model and serial number and we will tell you what it means on that machine.'],
          ].map(([q, a]) => (
            <details key={q} className="eims-card group p-5">
              <summary className="cursor-pointer text-sm font-semibold text-white">{q}</summary>
              <p className="mt-3 text-sm leading-relaxed text-white/70">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
