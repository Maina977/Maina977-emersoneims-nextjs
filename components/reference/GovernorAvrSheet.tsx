/**
 * Speed and voltage control sheet (owner 2026-12-16: fault pages must teach the system behind the code). Original
 * drawing of the speed loop (magnetic pickup, governor, actuator) and the voltage loop (AVR, exciter, rotating
 * diodes, main rotor, PMG), with frequency, pickup and droop worked examples from lib/reference/equipmentCalcs.ts.
 */
import { syncFrequencyHz, pickupHz, droopPct } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL2, STEEL3, MUTED, COPPER,
  Flow,
} from './SheetParts';

export const GOV_EXAMPLE = { poles: 4, rpm: 1500, teeth: 120, noLoadRpm: 1560 } as const;
const SIG = '#7c3aed', DC = '#dc2626', AC = '#2563eb';

function Loops() {
  const id = 'eq-gov';
  return (
    <Drawing id={id} w={1000} h={500} anim title="Speed and voltage control of a generating set"
      caption="Speed loop (top, purple): the magnetic pickup counts the flywheel ring-gear teeth; the governor compares that speed with the set speed and drives the actuator on the fuel system. Frequency follows speed, so speed faults show as frequency faults. Voltage loop (bottom): the AVR senses the output voltage and feeds DC to the exciter field; the exciter armature's AC is rectified by the rotating diodes and fed to the main rotor, whose field makes the output voltage. On a PMG machine a permanent-magnet generator on the shaft powers the AVR, so excitation holds up when the output is loaded or shorted. The moving marks follow the signals round both loops.">
      {/* engine */}
      <rect x={40} y={60} width={250} height={150} rx={10} fill={STEEL2} stroke={INK} strokeWidth={1.8} />
      <Tx x={200} y={150} t="Diesel engine" fs={15} b />
      <rect x={70} y={70} width={70} height={30} rx={4} fill={STEEL} stroke={INK} />
      <Tx x={105} y={90} t="fuel pump" fs={11} />
      {/* flywheel with ring gear */}
      <circle cx={340} cy={135} r={62} fill={STEEL} stroke={INK} strokeWidth={2} />
      {Array.from({ length: 36 }, (_, k) => {
        const a = (k / 36) * Math.PI * 2;
        return <line key={k} x1={340 + 62 * Math.cos(a)} y1={135 + 62 * Math.sin(a)} x2={340 + 70 * Math.cos(a)} y2={135 + 70 * Math.sin(a)} stroke={INK} strokeWidth={3} />;
      })}
      <rect x={326} y={42} width={28} height={22} fill="#a78bfa" stroke={INK} />
      {/* shaft to alternator */}
      <rect x={402} y={128} width={60} height={14} fill={STEEL3} stroke={INK} />
      {/* alternator body */}
      <rect x={462} y={70} width={420} height={130} rx={10} fill="#f1f5f9" stroke={INK} strokeWidth={1.8} />
      <rect x={480} y={86} width={70} height={98} rx={6} fill="#ddd6fe" stroke={INK} />
      <Tx x={515} y={140} t="PMG" fs={13} b />
      <rect x={566} y={86} width={80} height={98} rx={6} fill="#fde68a" stroke={INK} />
      <Tx x={606} y={132} t="Exciter" fs={12} b />
      <Tx x={606} y={148} t="(field + armature)" fs={10} />
      <rect x={660} y={110} width={50} height={50} rx={6} fill="#fecaca" stroke={INK} />
      {[0, 1, 2].map((k) => <path key={k} d={`M${670 + k * 14},${142} l6,-12 l6,12 z`} fill={DC} />)}
      <rect x={724} y={86} width={146} height={98} rx={6} fill="#fed7aa" stroke={INK} />
      <rect x={744} y={108} width={106} height={54} rx={27} fill={COPPER} stroke={INK} opacity={0.8} />
      <Tx x={797} y={140} t="Main rotor" fs={12} b c="#fff" />
      <Tx x={797} y={100} t="Main stator" fs={11} b />
      {/* output */}
      <path d="M870,135 L940,135" stroke={AC} strokeWidth={5} />
      <Tx x={950} y={130} t="Output" fs={12} b a="start" />
      <Tx x={950} y={146} t="(load)" fs={11} c={MUTED} a="start" />
      {/* governor and its loop */}
      <rect x={300} y={240} width={150} height={56} rx={8} fill="#ede9fe" stroke={INK} strokeWidth={1.6} />
      <Tx x={375} y={266} t="Governor" fs={14} b />
      <Tx x={375} y={284} t="(in the controller or separate)" fs={10} c={MUTED} />
      <path d="M340,42 L340,26 L470,26 L470,268 L450,268" stroke={SIG} strokeWidth={2.4} fill="none" strokeDasharray="6 4" />
      <path d="M300,268 L105,268 L105,100" stroke={SIG} strokeWidth={3} fill="none" markerEnd={`url(#${id}-ar)`} />
      <rect x={88} y={226} width={34} height={22} fill="#a78bfa" stroke={INK} />
      {/* AVR and its loop */}
      <rect x={560} y={330} width={160} height={60} rx={8} fill="#dbeafe" stroke={INK} strokeWidth={1.6} />
      <Tx x={640} y={358} t="AVR" fs={15} b />
      <Tx x={640} y={377} t="automatic voltage regulator" fs={10} c={MUTED} />
      <path d="M910,135 L910,360 L720,360" stroke={AC} strokeWidth={2.4} fill="none" strokeDasharray="6 4" markerEnd={`url(#${id}-ar)`} />
      <path d="M600,330 L600,184" stroke={DC} strokeWidth={3} fill="none" markerEnd={`url(#${id}-ar)`} />
      <path d="M515,184 L515,380 L560,380" stroke="#7c3aed" strokeWidth={2.4} fill="none" markerEnd={`url(#${id}-ar)`} />
      <path d="M710,135 L744,135" stroke={DC} strokeWidth={3} />
      {/* moving signals round both loops */}
      <Flow c="#fff" w={1.4} d="M340,42 L340,26 L470,26 L470,268 L450,268 M300,268 L105,268 L105,104 M910,135 L910,360 L724,360 M515,184 L515,380 L556,380" />
      <Flow c="#fde047" w={1.4} d="M600,330 L600,188 M710,135 L744,135" />
      {/* legend */}
      <g transform="translate(40,430)">
        <line x1={0} y1={0} x2={34} y2={0} stroke={SIG} strokeWidth={2.4} strokeDasharray="6 4" /><Tx x={42} y={5} t="speed signal" fs={12} a="start" />
        <line x1={170} y1={0} x2={204} y2={0} stroke={AC} strokeWidth={2.4} strokeDasharray="6 4" /><Tx x={212} y={5} t="voltage sensing" fs={12} a="start" />
        <line x1={350} y1={0} x2={384} y2={0} stroke={DC} strokeWidth={3} /><Tx x={392} y={5} t="DC excitation" fs={12} a="start" />
        <line x1={520} y1={0} x2={554} y2={0} stroke="#7c3aed" strokeWidth={2.4} /><Tx x={562} y={5} t="AVR power from the PMG" fs={12} a="start" />
      </g>
      <Callout id={id} x={340} y={52} tx={200} ty={30} t="Magnetic pickup" a="end" />
      <Callout id={id} x={292} y={176} tx={290} ty={226} t={'Flywheel\nring gear'} a="end" />
      <Callout id={id} x={105} y={238} tx={40} ty={318} t={'Actuator on\nthe fuel system'} a="start" />
      <Callout id={id} x={685} y={150} tx={690} ty={226} t={'Rotating diodes\n(rectifier)'} a="start" />
      <Callout id={id} x={910} y={250} tx={924} ty={286} t={'Sensing\n(output\nvoltage)'} />
    </Drawing>
  );
}

function Droop() {
  const id = 'eq-droop';
  const e = GOV_EXAMPLE;
  const x0 = 120, y0 = 230, sx = 6, sy = 1.2; // load %, rpm above 1450
  const y = (rpm: number) => y0 - (rpm - 1450) * sy;
  const fz = (rpm: number) => syncFrequencyHz(e.poles, rpm);
  return (
    <Drawing id={id} w={1000} h={290} title="Speed against load: isochronous and droop governing"
      caption={`An isochronous governor holds ${e.rpm} rpm (${f(fz(e.rpm), 1)} Hz) at every load. A droop governor lets the speed fall as load rises; with ${e.noLoadRpm} rpm at no load and ${e.rpm} rpm at full load the droop is ${f(droopPct(e.noLoadRpm, e.rpm), 1)} %. Droop lets sets in parallel share load; a single set usually runs isochronous. A speed that hunts up and down around the line points to the governor gain, the actuator linkage or the fuel supply.`}>
      <line x1={x0} y1={y0} x2={x0 + 100 * sx} y2={y0} stroke={INK} />
      <line x1={x0} y1={y0} x2={x0} y2={30} stroke={INK} />
      {[0, 25, 50, 75, 100].map((l) => <g key={l}><line x1={x0 + l * sx} y1={y0} x2={x0 + l * sx} y2={y0 + 6} stroke={INK} /><Tx x={x0 + l * sx} y={y0 + 22} t={`${l} %`} fs={11} c={MUTED} /></g>)}
      {[1450, 1500, 1550, 1600].map((r) => <g key={r}><line x1={x0 - 6} y1={y(r)} x2={x0} y2={y(r)} stroke={INK} /><Tx x={x0 - 10} y={y(r) + 4} t={`${r}`} fs={11} c={MUTED} a="end" /></g>)}
      <Tx x={x0 + 300} y={y0 + 44} t="Load" fs={12} b />
      <Tx x={40} y={24} t="rpm" fs={12} b a="start" />
      <line x1={x0} y1={y(e.rpm)} x2={x0 + 100 * sx} y2={y(e.rpm)} stroke="#2563eb" strokeWidth={4} />
      <line x1={x0} y1={y(e.noLoadRpm)} x2={x0 + 100 * sx} y2={y(e.rpm)} stroke="#ea580c" strokeWidth={4} />
      <Tx x={x0 + 100 * sx + 10} y={y(e.rpm) + 18} t={`Isochronous: ${e.rpm} rpm`} fs={12} b c="#2563eb" a="start" />
      <Tx x={x0 + 10} y={y(e.noLoadRpm) - 10} t={`Droop: ${e.noLoadRpm} rpm at no load`} fs={12} b c="#ea580c" a="start" />
      <Tx x={x0 + 100 * sx + 10} y={y(e.rpm) - 6} t={`${f(droopPct(e.noLoadRpm, e.rpm), 1)} % droop`} fs={12} b c="#ea580c" a="start" />
    </Drawing>
  );
}

export default function GovernorAvrSheet() {
  const e = GOV_EXAMPLE;
  const hz = syncFrequencyHz(e.poles, e.rpm);
  return (
    <Sheet id="governor-avr" title="Speed and voltage control: governor, pickup and AVR" sub="Why speed faults show as frequency faults, and where voltage comes from">
      <Loops />
      <Droop />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>f = poles × rpm / 120</Formula>
          <Formula>pickup frequency = ring-gear teeth × rpm / 60</Formula>
          <Formula>droop % = (rpm<sub>no load</sub> − rpm<sub>full load</sub>) / rpm<sub>full load</sub> × 100</Formula>
        </Card>
        <Card title="Worked example" tone="green">
          <Rows head={['Given', 'Value']} rows={[['Alternator', `${e.poles} poles`], ['Speed', `${e.rpm} rpm`], ['Ring gear (example)', `${e.teeth} teeth`], ['No-load speed with droop', `${e.noLoadRpm} rpm`]]} />
          <p>Frequency: {e.poles} × {e.rpm} / 120 = <strong>{f(hz, 1)} Hz</strong>. A 2-pole machine needs {f(120 * 50 / 2, 0)} rpm for the same 50 Hz.</p>
          <p>Pickup: {e.teeth} × {e.rpm} / 60 = <strong>{f(pickupHz(e.teeth, e.rpm), 0)} Hz</strong>. Count your own ring gear and enter it in the controller: a wrong tooth count gives a wrong speed and false over- or underspeed trips.</p>
          <p>Droop: ({e.noLoadRpm} − {e.rpm}) / {e.rpm} = <strong>{f(droopPct(e.noLoadRpm, e.rpm), 1)} %</strong>.</p>
        </Card>
        <Card title="Speed and frequency faults" tone="amber">
          <Ticks items={[
            'Speed signal lost: pickup gap, a damaged pickup tip, or broken or unscreened wiring; check the AC voltage from the pickup while cranking.',
            'Overspeed: actuator or linkage sticking, wrong tooth count, or load thrown off suddenly; find the cause before resetting.',
            'Underspeed or frequency low on load: the engine cannot carry the load (fuel, air, overload) or the governor is set wrong.',
            'Hunting: governor gain too high, worn linkage, air in the fuel.',
          ]} />
        </Card>
        <Card title="Voltage faults" tone="red">
          <Rows head={['Symptom', 'Look at']} rows={[
            ['No voltage at all', 'AVR fuse or supply, exciter field wiring, residual magnetism lost (self-excited sets)'],
            ['Voltage low on load, recovers off load', 'Rotating diodes, AVR, engine speed falling'],
            ['Voltage high or unstable', 'Sensing wiring, AVR setting or stability trim, speed hunting'],
            ['Over-voltage trip', 'Lost sensing lead, failed AVR (full excitation)'],
          ]} />
          <p>Test the rotating diodes and the windings with the set stopped and isolated.</p>
        </Card>
      </Grid>
    </Sheet>
  );
}
