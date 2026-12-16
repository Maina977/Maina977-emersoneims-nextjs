/**
 * Variable-frequency drive sheet (owner 2026-12-16: "this kind of drawings ... with animations"). Original drawing of
 * a drive's power and control wiring (supply, isolator, drive terminals, speed potentiometer, run/reverse inputs,
 * shielded motor cable) with current flow animated, and charts of V/f, speed and fan/pump power against frequency.
 * Numbers from lib/reference/equipmentCalcs.ts. Brand-neutral terminal names; check your drive's manual.
 */
import { syncRpm, vfVolts, aiToHz, affinityPower } from '@/lib/reference/equipmentCalcs';
import { Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, MUTED, L1, L2, L3, PEG, PEY } from './SheetParts';

export const VFD_EXAMPLE = { kW: 7.5, poles: 4, fSet: 30, ai: 6, pumpRatio: 0.8 } as const;
const PH = [L1, L2, L3];

function Flow({ d, c, w = 3.5 }: { d: string; c: string; w?: number }) {
  return <g fill="none" strokeLinejoin="round"><path d={d} stroke={c} strokeWidth={w} /><path d={d} stroke="#fde047" strokeWidth={1.6} className="eqa-flow" /></g>;
}

function Wiring() {
  const id = 'eq-vfd';
  const sx = [80, 104, 128];
  const inT = [300, 340, 380], outT = [440, 480, 520];
  const ctl: [string, number][] = [['+24V', 300], ['DI1', 340], ['DI2', 380], ['COM', 420], ['AI1', 460], ['+10V', 500], ['0V', 540]];
  const cx = Object.fromEntries(ctl) as Record<string, number>;
  return (
    <Drawing id={id} w={1000} h={600} anim title="Variable-frequency drive: power and control wiring"
      caption="Power: the supply passes the isolator or MCCB (and a line contactor if used for isolation, not for starting) to the drive's input terminals L1, L2, L3; the drive's output U, V, W feeds the motor through a shielded cable earthed at both ends. Never switch the motor cable while the drive is running. Control: RUN and REVERSE are contacts from +24 V to the digital inputs; the speed potentiometer sits across +10 V and 0 V and its wiper feeds the analogue input, so 0 to 10 V sets 0 to 50 Hz. Moving dashes show the current flowing.">
      {/* supply */}
      {sx.map((x, i) => <g key={x}><Tx x={x} y={22} t={`L${i + 1}`} fs={12} b /><Flow d={`M${x},30 L${x},96`} c={PH[i]} /></g>)}
      <rect x={64} y={96} width={82} height={44} rx={4} fill="#fff" stroke={INK} strokeDasharray="5 4" />
      {sx.map((x) => <path key={`b${x}`} d={`M${x},100 L${x},110 M${x},110 L${x + 9},128 M${x},130 L${x},140`} stroke={INK} strokeWidth={2.4} fill="none" />)}
      <Tx x={56} y={124} t="MCCB" fs={12} b a="end" />
      {sx.map((x, i) => <Flow key={`s${x}`} d={`M${x},140 L${x},${500 + i * 14} L${inT[i]},${500 + i * 14} L${inT[i]},470`} c={PH[i]} />)}
      {/* drive */}
      <rect x={270} y={200} width={300} height={270} rx={10} fill="#e2e8f0" stroke={INK} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5].map((k) => <line key={k} x1={284} y1={230 + k * 12} x2={300} y2={230 + k * 12} stroke="#94a3b8" strokeWidth={3} />)}
      <rect x={340} y={240} width={160} height={58} rx={6} fill="#0f172a" stroke={INK} />
      <Tx x={420} y={280} t={`${f(VFD_EXAMPLE.fSet, 2)} Hz`} fs={26} b c="#f87171" />
      {[['RUN', '#16a34a', 360], ['STOP', '#dc2626', 420], ['▲', '#334155', 470]].map(([t, c, x]) => <g key={t as string}><rect x={(x as number) - 22} y={312} width={44} height={24} rx={5} fill={c as string} /><Tx x={x as number} y={329} t={t as string} fs={12} b c="#fff" /></g>)}
      <Tx x={420} y={362} t="Variable-frequency drive" fs={14} b />
      {/* power terminals */}
      {['L1', 'L2', 'L3'].map((t, i) => <g key={t}><rect x={inT[i] - 15} y={440} width={30} height={30} fill="#fff" stroke={INK} /><Tx x={inT[i]} y={460} t={t} fs={11} b /></g>)}
      {['U', 'V', 'W'].map((t, i) => <g key={t}><rect x={outT[i] - 15} y={440} width={30} height={30} fill="#fff" stroke={INK} /><Tx x={outT[i]} y={460} t={t} fs={11} b /></g>)}
      <Tx x={340} y={432} t="input" fs={10} c={MUTED} /><Tx x={480} y={432} t="output" fs={10} c={MUTED} />
      {/* motor cable (shielded) */}
      <rect x={600} y={530} width={110} height={40} rx={20} fill="none" stroke={MUTED} strokeWidth={2} strokeDasharray="4 3" />
      {outT.map((x, i) => <Flow key={`o${x}`} d={`M${x},470 L${x},${560 - i * 10} L${770 - i * 10},${560 - i * 10} L${770 - i * 10},${500 - i * 12} L800,${500 - i * 12}`} c={PH[i]} />)}
      <Tx x={655} y={526} t="shielded motor cable" fs={11} c={MUTED} />
      {/* motor */}
      <rect x={800} y={440} width={160} height={90} rx={28} fill="#1e40af" stroke={INK} />
      <rect x={960} y={476} width={30} height={18} fill="#94a3b8" stroke={INK} />
      <Tx x={880} y={482} t="3~ motor" fs={14} b c="#fff" />
      <Tx x={880} y={502} t={`${VFD_EXAMPLE.kW} kW, ${VFD_EXAMPLE.poles}-pole`} fs={11} c="#dbeafe" />
      {/* earth */}
      <path d="M570,420 L600,420 L600,446" fill="none" stroke={PEG} strokeWidth={4} /><path d="M570,420 L600,420 L600,446" fill="none" stroke={PEY} strokeWidth={4} strokeDasharray="6 6" />
      {[0, 1, 2].map((k) => <line key={k} x1={588 + k * 4} y1={450 + k * 6} x2={612 - k * 4} y2={450 + k * 6} stroke={INK} strokeWidth={2} />)}
      <Tx x={620} y={424} t="PE" fs={11} b a="start" />
      {/* control terminals */}
      {ctl.map(([t, x]) => <g key={t}><rect x={x - 17} y={200} width={34} height={22} fill="#fff" stroke={INK} /><Tx x={x} y={215} t={t} fs={10} b /></g>)}
      {/* +24V bus to run / reverse */}
      <path d={`M${cx['+24V']},200 L${cx['+24V']},70 L${cx.DI2 + 30},70`} fill="none" stroke="#dc2626" strokeWidth={2.4} />
      {[['DI1', 'RUN'], ['DI2', 'REV']].map(([k, t]) => (
        <g key={k}>
          <path d={`M${cx[k]},70 L${cx[k]},92 M${cx[k] - 9},92 L${cx[k] + 9},92 M${cx[k] - 9},104 L${cx[k] + 9},104 M${cx[k]},104 L${cx[k]},200`} fill="none" stroke={INK} strokeWidth={2} />
          <path d={`M${cx[k] - 20},90 L${cx[k] - 20},106 M${cx[k] - 20},98 L${cx[k] - 10},98`} stroke={INK} strokeWidth={2} />
          <Tx x={cx[k]} y={60} t={t} fs={11} b />
        </g>
      ))}
      <path d={`M${cx.COM},200 L${cx.COM},150`} stroke={MUTED} strokeWidth={2} />
      <Tx x={cx.COM} y={144} t="0 V ref" fs={10} c={MUTED} />
      {/* speed potentiometer */}
      <path d={`M${cx['+10V']},200 L${cx['+10V']},150 L630,150`} fill="none" stroke="#dc2626" strokeWidth={2.4} />
      <path d={`M${cx['0V']},200 L${cx['0V']},176 L790,176 L790,150 L760,150`} fill="none" stroke={INK} strokeWidth={2.4} />
      <rect x={630} y={140} width={130} height={20} rx={3} fill="#fff" stroke={INK} strokeWidth={2} />
      <path d={`M${cx.AI1},200 L${cx.AI1},110 L${AI_WIPER},110 L${AI_WIPER},136`} fill="none" stroke="#7c3aed" strokeWidth={2.4} markerEnd={`url(#${id}-ar)`} />
      <Tx x={695} y={98} t="wiper at 6 V → 30 Hz" fs={11} b c="#7c3aed" />
      <Callout id={id} x={700} y={160} tx={830} ty={230} t={'Speed potentiometer\n10 kΩ, +10 V to 0 V'} a="middle" />
      <Callout id={id} x={130} y={300} tx={160} ty={250} t={'Supply cables'} />
      <Callout id={id} x={420} y={240} tx={640} ty={300} t={'Display shows\noutput frequency'} />
      <Callout id={id} x={300} y={222} tx={215} ty={150} t={'Control\nterminals'} a="middle" />
    </Drawing>
  );
}
// Track runs from the +10 V end at x 630 to the 0 V end at x 760; 6 V sits 60 % of the way up from the 0 V end.
const AI_WIPER = 760 - (VFD_EXAMPLE.ai / 10) * 130;

function Charts() {
  const id = 'eq-vfc';
  const e = VFD_EXAMPLE;
  const x0 = 70, w = 380, y0 = 250, h = 190;
  const X = (hz: number, ox = x0) => ox + (hz / 50) * w;
  const pts = (fn: (hz: number) => number, ox: number) => Array.from({ length: 51 }, (_, i) => `${X(i, ox)},${y0 - fn(i) * h}`).join(' ');
  const axis = (ox: number, yl: string) => (
    <g>
      <line x1={ox} y1={y0} x2={ox + w} y2={y0} stroke={INK} /><line x1={ox} y1={y0} x2={ox} y2={y0 - h - 10} stroke={INK} />
      {[0, 10, 20, 30, 40, 50].map((hz) => <g key={hz}><line x1={X(hz, ox)} y1={y0} x2={X(hz, ox)} y2={y0 + 5} stroke={INK} /><Tx x={X(hz, ox)} y={y0 + 20} t={`${hz}`} fs={11} c={MUTED} /></g>)}
      <Tx x={ox + w / 2} y={y0 + 38} t="output frequency, Hz" fs={12} />
      <Tx x={ox - 8} y={y0 - h - 16} t={yl} fs={12} b a="start" />
      {[0, 25, 50, 75, 100].map((p) => <g key={p}><line x1={ox - 5} y1={y0 - (p / 100) * h} x2={ox} y2={y0 - (p / 100) * h} stroke={INK} /><Tx x={ox - 8} y={y0 - (p / 100) * h + 4} t={`${p}`} fs={10} c={MUTED} a="end" /></g>)}
    </g>
  );
  const ox2 = 560;
  return (
    <Drawing id={id} w={1000} h={310} title="Drive output: voltage, speed and fan or pump power against frequency"
      caption={`Left: below 50 Hz the drive keeps volts per hertz constant (400 V / 50 Hz = 8 V/Hz), so the motor's flux and torque capability stay the same while speed follows frequency. Right: a fan, or a pump with no static head, needs power in proportion to speed cubed, so at 80 % speed it needs about ${f(affinityPower(100, e.pumpRatio), 0)} % of full power. With static head (lifting water to a tank) the saving is smaller.`}>
      {axis(x0, '% of rated')}
      <polyline points={pts((hz) => vfVolts(hz) / 400, x0)} fill="none" stroke="#2563eb" strokeWidth={3.5} />
      <polyline points={pts((hz) => syncRpm(hz, e.poles) / 1500, x0)} fill="none" stroke="#16a34a" strokeWidth={2} strokeDasharray="7 5" />
      <circle cx={X(e.fSet)} cy={y0 - 0.6 * h} r={6} fill="#dc2626" />
      <Tx x={X(e.fSet) + 10} y={y0 - 0.6 * h + 22} t={`${e.fSet} Hz: ${f(vfVolts(e.fSet), 0)} V, ${f(syncRpm(e.fSet, e.poles), 0)} rpm`} fs={12} b c="#dc2626" a="start" />
      <Tx x={x0 + w - 4} y={y0 - h - 4} t="voltage and speed rise together" fs={11} c={MUTED} a="end" />
      {axis(ox2, '% of rated power')}
      <polyline points={pts((hz) => (hz / 50) ** 3, ox2)} fill="none" stroke="#ea580c" strokeWidth={3.5} />
      <line x1={X(40, ox2)} y1={y0} x2={X(40, ox2)} y2={y0 - 0.512 * h} stroke="#ea580c" strokeDasharray="4 4" />
      <line x1={ox2} y1={y0 - 0.512 * h} x2={X(40, ox2)} y2={y0 - 0.512 * h} stroke="#ea580c" strokeDasharray="4 4" />
      <Tx x={X(40, ox2) - 10} y={y0 - 0.512 * h - 10} t="40 Hz (80 %): 51 % power" fs={12} b c="#ea580c" a="end" />
    </Drawing>
  );
}

export default function VfdSheet() {
  const e = VFD_EXAMPLE;
  const hz = aiToHz(e.ai);
  return (
    <Sheet id="vfd-wiring" title="Variable-frequency drive: wiring, terminals and speed control" sub="Power in, power out, and the control terminals that set speed and direction">
      <Wiring />
      <Charts />
      <Grid>
        <Card title="Formulas" tone="blue">
          <Formula>n<sub>sync</sub> = 120 × f / poles</Formula>
          <Formula>V = 400 × f / 50   (constant V/f below 50 Hz)</Formula>
          <Formula>f<sub>set</sub> = 50 × V<sub>AI</sub> / 10   (0-10 V input)</Formula>
          <Formula>P ∝ n³   (fan, or pump with no static head)</Formula>
        </Card>
        <Card title="Worked example" tone="green">
          <p>Wiper at {e.ai} V: 50 × {e.ai} / 10 = <strong>{f(hz, 0)} Hz</strong>.</p>
          <p>{e.poles}-pole motor at {f(hz, 0)} Hz: 120 × {f(hz, 0)} / {e.poles} = <strong>{f(syncRpm(hz, e.poles), 0)} rpm</strong> synchronous (the shaft runs a little slower by the slip).</p>
          <p>Voltage at {f(hz, 0)} Hz: 400 × {f(hz, 0)} / 50 = <strong>{f(vfVolts(hz), 0)} V</strong>.</p>
          <p>A {e.kW} kW pump with no static head at 80 % speed: {e.kW} × 0.8³ = <strong>{f(affinityPower(e.kW, e.pumpRatio), 2)} kW</strong>.</p>
        </Card>
        <Card title="Terminals (names vary by make)" tone="slate">
          <Rows head={['Terminal', 'Use']} rows={[
            ['L1 L2 L3 (R S T)', 'Supply in'], ['U V W', 'To the motor only'], ['PE', 'Earth: drive, cable screen, motor'],
            ['+24V, DI1, DI2', 'Run and reverse contacts'], ['COM', 'Common (0 V) for the digital inputs'],
            ['+10V, AI1, 0V', 'Speed potentiometer: ends to +10 V and 0 V, wiper to AI1'], ['Relay output', 'Fault or run signal to a lamp or controller'],
          ]} />
        </Card>
        <Card title="Rules that prevent most drive faults" tone="red">
          <Ticks items={[
            'Set the motor nameplate data (voltage, current, frequency, speed) in the drive before running.',
            'Start and stop with the run input, not by switching the supply contactor.',
            'Use shielded motor cable, screen earthed at both ends; keep control wiring apart from motor cables.',
            'Keep the drive cool and clean: dust on the heat sink and a blocked fan are common causes of overtemperature trips.',
            'Wait for the DC bus to discharge (the time is on the drive label) before touching the terminals.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
