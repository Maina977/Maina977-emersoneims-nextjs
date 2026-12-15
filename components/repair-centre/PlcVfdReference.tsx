/**
 * PLC AND VFD REFERENCE for /repair-centre/industrial-electronics, added 2026-12-15 (owner: PLC & VFD repair
 * page "well detailed, with illustrations, animations, frequently asked questions, troubleshooting").
 *
 * Generic engineering only: trip names are described by what they mean, not by one maker's code numbers,
 * because each maker numbers its codes differently. No prices, no turnaround days, no authorisation claims.
 * Drawings are original SVG; their animation is CSS only and stops under prefers-reduced-motion
 * (DRAWING_CSS from components/services/DetailedServicePage).
 */
import { DRAWING_CSS } from '@/components/services/DetailedServicePage';

const h2 = 'mt-12 mb-4 text-2xl font-bold text-white md:text-3xl';
const p = 'mb-4 leading-relaxed text-slate-300';

function DrivePowerStage() {
  return (
    <svg viewBox="0 0 700 280" className="h-auto w-full" role="img" aria-labelledby="pv-ps-t pv-ps-d">
      <title id="pv-ps-t">{`Power stage of a variable speed drive`}</title>
      <desc id="pv-ps-d">
        Three-phase mains enters a diode rectifier, which charges the DC bus capacitors through a pre-charge circuit.
        Six IGBTs switch the DC bus to build a variable-frequency, variable-voltage supply for the motor. A brake
        chopper and resistor absorb energy returned by the motor when it slows a heavy load.
      </desc>
      <text x="20" y="40" fontSize="12" fill="#94a3b8">L1 L2 L3</text>
      {[0, 1, 2].map((i) => <line key={i} x1="20" y1={70 + i * 30} x2="110" y2={70 + i * 30} stroke="#22d3ee" strokeWidth="3" className="eims-flow" />)}
      <rect x="110" y="55" width="100" height="100" rx="8" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
      <text x="160" y="100" textAnchor="middle" fontSize="12" fill="#fbbf24">rectifier</text>
      <text x="160" y="118" textAnchor="middle" fontSize="10" fill="#94a3b8">(diodes)</text>
      <line x1="210" y1="70" x2="460" y2="70" stroke="#f87171" strokeWidth="3" />
      <line x1="210" y1="140" x2="460" y2="140" stroke="#60a5fa" strokeWidth="3" />
      <text x="300" y="62" fontSize="11" fill="#fca5a5">DC bus +</text>
      <text x="300" y="160" fontSize="11" fill="#93c5fd">DC bus −</text>
      <rect x="230" y="60" width="44" height="20" fill="#0f172a" stroke="#e2e8f0" />
      <text x="252" y="50" textAnchor="middle" fontSize="9" fill="#cbd5e1">pre-charge</text>
      {[0, 1].map((i) => (
        <g key={i}>
          <line x1={300 + i * 40} y1="70" x2={300 + i * 40} y2="96" stroke="#94a3b8" strokeWidth="2" />
          <line x1={288 + i * 40} y1="96" x2={312 + i * 40} y2="96" stroke="#38bdf8" strokeWidth="3" />
          <line x1={288 + i * 40} y1="104" x2={312 + i * 40} y2="104" stroke="#38bdf8" strokeWidth="3" />
          <line x1={300 + i * 40} y1="104" x2={300 + i * 40} y2="140" stroke="#94a3b8" strokeWidth="2" />
        </g>
      ))}
      <text x="320" y="125" textAnchor="middle" fontSize="10" fill="#7dd3fc">capacitors</text>
      {/* Brake chopper across the DC bus; the external resistor sits between DC+ and the chopper switch. */}
      <line x1="400" y1="70" x2="400" y2="88" stroke="#a78bfa" strokeWidth="2" />
      <rect x="384" y="88" width="32" height="36" rx="4" fill="#0f172a" stroke="#a78bfa" />
      <text x="400" y="104" textAnchor="middle" fontSize="8" fill="#c4b5fd">brake</text>
      <text x="400" y="115" textAnchor="middle" fontSize="8" fill="#c4b5fd">chopper</text>
      <line x1="400" y1="124" x2="400" y2="140" stroke="#a78bfa" strokeWidth="2" />
      <path d="M416 100 h8 l4 -6 l6 12 l6 -12 l6 12 l6 -12 l4 6 h4 V70" stroke="#a78bfa" fill="none" strokeWidth="1.5" />
      <text x="400" y="185" textAnchor="middle" fontSize="9" fill="#c4b5fd">brake chopper and</text>
      <text x="400" y="197" textAnchor="middle" fontSize="9" fill="#c4b5fd">resistor (optional)</text>
      <rect x="460" y="55" width="110" height="100" rx="8" fill="#0f172a" stroke="#22c55e" strokeWidth="2.5" />
      <text x="515" y="95" textAnchor="middle" fontSize="12" fill="#86efac">inverter</text>
      <text x="515" y="113" textAnchor="middle" fontSize="10" fill="#94a3b8">(6 IGBTs)</text>
      {[0, 1, 2].map((i) => <line key={i} x1="570" y1={70 + i * 30} x2="620" y2={70 + i * 30} stroke="#22c55e" strokeWidth="3" className="eims-flow" />)}
      <g className="eims-spin"><circle cx="655" cy="100" r="30" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" /><line x1="655" y1="74" x2="655" y2="126" stroke="#e2e8f0" strokeWidth="3" /></g>
      <text x="655" y="150" textAnchor="middle" fontSize="11" fill="#e2e8f0">motor</text>
      <path d="M470 230 h10 v-20 h10 v20 h6 v-20 h14 v20 h4 v-20 h18 v20 h4 v-20 h14 v20 h6 v-20 h10 v20 h10" stroke="#22c55e" fill="none" strokeWidth="1.5" />
      <path d="M470 220 q35 -26 70 0 t70 0" stroke="#fbbf24" fill="none" strokeWidth="2" className="eims-flow-slow" />
      <text x="540" y="262" textAnchor="middle" fontSize="10" fill="#94a3b8">PWM pulses, and the motor current they build</text>
      <text x="30" y="230" fontSize="10" fill="#94a3b8">fixed 50 Hz in → DC → any frequency out</text>
    </svg>
  );
}

function PlcScan() {
  const stages: ReadonlyArray<readonly [string, string]> = [['Read inputs', 'switches, sensors, 4-20 mA'], ['Run program', 'ladder, function blocks'], ['Write outputs', 'relays, contactors, valves'], ['Housekeeping', 'comms, diagnostics']];
  return (
    <svg viewBox="0 0 600 300" className="h-auto w-full" role="img" aria-labelledby="pv-scan-t pv-scan-d">
      <title id="pv-scan-t">{`The PLC scan cycle`}</title>
      <desc id="pv-scan-d">
        A PLC repeats the same cycle many times a second: it reads all of its inputs, runs the program on those
        values, writes the results to its outputs, then handles communication and self-diagnostics.
      </desc>
      <circle cx="300" cy="150" r="100" fill="none" stroke="#334155" strokeWidth="14" />
      <circle cx="300" cy="150" r="100" fill="none" stroke="#f59e0b" strokeWidth="4" className="eims-flow" />
      <text x="300" y="146" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#fbbf24">SCAN</text>
      <text x="300" y="164" textAnchor="middle" fontSize="10" fill="#94a3b8">repeats continuously</text>
      {stages.map(([a, b], i) => {
        const ang = (-90 + i * 90) * (Math.PI / 180);
        const x = 300 + Math.cos(ang) * 100;
        const y = 150 + Math.sin(ang) * 100;
        const tx = 300 + Math.cos(ang) * 175;
        const ty = 150 + Math.sin(ang) * 128;
        return (
          <g key={a}>
            <circle cx={x} cy={y} r="10" fill="#0f172a" stroke="#22c55e" strokeWidth="2.5" className="eims-pulse" style={{ animationDelay: `${i * 0.5}s` }} />
            <text x={tx} y={ty} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#e2e8f0">{a}</text>
            <text x={tx} y={ty + 15} textAnchor="middle" fontSize="10" fill="#94a3b8">{b}</text>
          </g>
        );
      })}
    </svg>
  );
}

function CableEffects() {
  return (
    <svg viewBox="0 0 640 220" className="h-auto w-full" role="img" aria-labelledby="pv-cab-t pv-cab-d">
      <title id="pv-cab-t">{`Motor cable effects that destroy drives and motors`}</title>
      <desc id="pv-cab-d">
        On a long motor cable the fast-switching drive output reflects at the motor terminals and the voltage peaks
        can stress the motor insulation; an output reactor or dv/dt filter limits it. Unscreened cable and poor
        earthing let high-frequency currents flow to earth, tripping earth-leakage protection and pitting motor
        bearings. Screened cable with the screen bonded at both ends gives them a short path back to the drive.
      </desc>
      <rect x="20" y="70" width="90" height="70" rx="8" fill="#0f172a" stroke="#22c55e" strokeWidth="2.5" />
      <text x="65" y="110" textAnchor="middle" fontSize="12" fill="#86efac">drive</text>
      <rect x="130" y="88" width="70" height="34" rx="6" fill="#0f172a" stroke="#a78bfa" />
      <text x="165" y="109" textAnchor="middle" fontSize="10" fill="#c4b5fd">dv/dt filter</text>
      <line x1="110" y1="105" x2="130" y2="105" stroke="#94a3b8" strokeWidth="3" />
      <line x1="200" y1="105" x2="520" y2="105" stroke="#94a3b8" strokeWidth="6" />
      <line x1="200" y1="96" x2="520" y2="96" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
      <line x1="200" y1="114" x2="520" y2="114" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
      <text x="360" y="88" textAnchor="middle" fontSize="11" fill="#cbd5e1">screened motor cable, screen bonded at both ends</text>
      <path d="M220 105 H500" stroke="#fbbf24" strokeWidth="2" className="eims-flow" />
      <g className="eims-spin"><circle cx="560" cy="105" r="36" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" /><line x1="560" y1="75" x2="560" y2="135" stroke="#e2e8f0" strokeWidth="3" /></g>
      <path d="M560 145 v30 M540 175 h40 M546 182 h28 M552 189 h16" stroke="#22c55e" strokeWidth="2" />
      <path d="M530 70 l8 -18 l6 10 l8 -20" stroke="#f87171" strokeWidth="2.5" fill="none" className="eims-pulse" />
      <text x="470" y="40" fontSize="10" fill="#fca5a5">voltage peaks at the motor end</text>
      <text x="20" y="200" fontSize="11" fill="#94a3b8">Unscreened cable and poor earthing: nuisance earth-leakage trips and bearing damage.</text>
    </svg>
  );
}

const TROUBLE: ReadonlyArray<readonly [string, string, string]> = [
  ['Overcurrent trip on start or acceleration', 'Acceleration ramp too short for the load, motor data wrong, jammed or overloaded machine, motor or cable fault to earth or between phases, failing IGBT.', 'Ramp time and current limit, motor nameplate data in the drive, machine free to turn, insulation test of motor and cable with the drive disconnected.'],
  ['Overvoltage (DC bus high) trip when stopping', 'Load driving the motor faster than the ramp allows (fans, centrifuges, lowering hoists), deceleration too short, no or failed brake resistor, high supply voltage.', 'Deceleration ramp, brake chopper and resistor, overvoltage controller setting, supply voltage.'],
  ['Undervoltage trip', 'Supply dip or a missing phase, loose supply connection, failing pre-charge circuit or DC bus capacitors, generator voltage dipping.', 'Three phases present and balanced under load, terminals tight, DC bus voltage and capacitors.'],
  ['Overtemperature trip', 'Blocked heatsink or failed fan, hot panel without ventilation, drive too small for the duty, high switching frequency.', 'Fans and heatsink, panel temperature and air flow, drive rating against the motor current, derating for heat and altitude.'],
  ['Earth fault trip', 'Motor winding or cable insulation failure, water in a terminal box, long unscreened cable with high leakage current.', 'Insulation test of motor and cable (drive disconnected), terminal boxes, cable type and screening.'],
  ['Motor overload trip', 'Motor genuinely overloaded, motor current setting wrong, worn bearings or pump, low speed running with poor cooling.', 'Measured current against nameplate, motor thermal settings, mechanical condition of the load.'],
  ['Drive dead, no display', 'Blown input fuses, failed rectifier or switch-mode supply, pre-charge failure.', 'Input fuses and supply, static diode test of the rectifier, control supply voltages (by a technician).'],
  ['PLC in STOP or fault, machine will not run', 'Program error, failed module, lost program after a flat battery, mode switch, watchdog trip.', 'PLC status lights, diagnostic buffer, module status, battery, program backup.'],
  ['PLC input or output not responding', 'Failed sensor or field wiring, blown output fuse or relay, failed I/O channel, 24 V supply fault.', 'Input and output status lights against the real device, 24 V supply, field wiring, channel test.'],
  ['Communication lost between PLC, HMI and drives', 'Cable or connector fault, wrong address or baud rate, missing termination, electrical noise from drive cables.', 'Network cable and termination, addresses and settings, cable routing away from motor cables.'],
];

const FAQ: ReadonlyArray<readonly [string, string]> = [
  ['Can a VFD that has tripped just be reset?', 'Once, after reading and writing down the fault code. If it trips again, the cause is still there: repeatedly resetting an overcurrent or earth-fault trip can destroy the power stage. Call us with the code.'],
  ['Is it worth repairing a drive, or should we replace it?', 'Larger drives are usually worth repairing; small drives often are not, once a power module has failed. We tell you which, with the repair cost, before any work is done.'],
  ['Our drive keeps failing in the same place. Why?', 'Drives rarely fail without a cause outside them: heat in the panel, a long or unscreened motor cable, a failing motor, supply problems or a missing brake resistor. We look for that cause so the repaired or new drive does not fail the same way.'],
  ['Our PLC lost its program. Can you restore it?', 'If a backup exists, yes. Without a backup the program has to be rewritten from the machine’s operation and drawings. We recommend keeping a current backup of every PLC and drive parameter set, and we provide one after our work.'],
  ['Do you work on our make?', 'We work on most makes of drives, soft starters and PLCs, including ABB, Siemens, Schneider Electric, Danfoss, Delta and Mitsubishi, and will assess any make.'],
  ['Can you fit a drive to an existing motor and pump?', 'Usually, yes. The motor’s insulation, the cable length and screening, the drive rating, and the pump or fan curve are checked first so the change saves energy without shortening the motor’s life.'],
];

export default function PlcVfdReference() {
  return (
    <section aria-labelledby="plc-vfd-ref" className="mt-12" data-plc-vfd-reference>
      <style dangerouslySetInnerHTML={{ __html: DRAWING_CSS }} />
      <h2 id="plc-vfd-ref" className={h2}>PLC and VFD engineering reference</h2>
      <p className={p}>
        A variable speed drive (VFD) controls an AC motor’s speed by changing the frequency and voltage it supplies.
        A programmable logic controller (PLC) runs the machine’s logic: it reads switches and sensors and decides
        what the motors, valves and alarms do. Most industrial machines in Kenya, from borehole pumping stations
        and cold stores to processing lines, depend on both.
      </p>

      <h3 className="mt-8 mb-3 text-xl font-bold text-white">How a drive works</h3>
      <figure className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
        <DrivePowerStage />
        <figcaption className="mt-3 text-sm text-slate-400">
          The rectifier turns the 50 Hz supply into DC; the IGBTs chop it into pulses whose average builds a new
          sine wave at the frequency the motor needs. Most drive failures start in one of these stages.
        </figcaption>
      </figure>
      <p className={`${p} mt-4`}>
        Motor speed follows frequency: a 4-pole motor turns at about 1,500 rpm at 50 Hz and about 750 rpm at 25 Hz.
        For pumps and fans the power needed falls roughly with the cube of speed, which is why a drive on a pump
        or fan that does not need full flow all the time saves so much energy.
      </p>

      <h3 className="mt-8 mb-3 text-xl font-bold text-white">How a PLC works</h3>
      <figure className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
        <PlcScan />
        <figcaption className="mt-3 text-sm text-slate-400">
          The scan cycle. When a machine misbehaves, comparing what the PLC sees on its inputs with what is really
          happening at the sensor is usually the fastest way to the fault.
        </figcaption>
      </figure>

      <h3 className="mt-8 mb-3 text-xl font-bold text-white">Cables and earthing</h3>
      <figure className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
        <CableEffects />
        <figcaption className="mt-3 text-sm text-slate-400">
          Many repeat drive and motor failures are installation faults: long or unscreened motor cables, screens not
          bonded, and no output filter where the cable run needs one.
        </figcaption>
      </figure>

      <h3 id="plc-vfd-troubleshooting" className="mt-10 mb-3 text-xl font-bold text-white">Troubleshooting drive trips and PLC faults</h3>
      <p className={p}>
        Each maker numbers its fault codes differently; the trips below are named by what they mean. Always write
        down the code and when it happened before resetting.
      </p>
      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-900 text-amber-300">
            <tr><th scope="col" className="p-3">Symptom</th><th scope="col" className="p-3">Likely causes</th><th scope="col" className="p-3">What to check</th></tr>
          </thead>
          <tbody>
            {TROUBLE.map(([s, c, k]) => (
              <tr key={s} className="border-t border-slate-800 align-top">
                <th scope="row" className="p-3 font-semibold text-white">{s}</th>
                <td className="p-3 text-slate-300">{c}</td>
                <td className="p-3 text-slate-300">{k}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 id="plc-vfd-faq" className="mt-10 mb-3 text-xl font-bold text-white">Frequently asked questions</h3>
      <div className="space-y-4">
        {FAQ.map(([q, a]) => (
          <details key={q} className="rounded-xl border border-slate-700 bg-slate-900/50 p-5" open>
            <summary className="cursor-pointer font-bold text-white">{q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}


