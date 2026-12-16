/**
 * Generator fuel day (buffer) tank sheet (owner 2026-12-16). Original drawing of a bulk tank, transfer pump and an
 * elevated day tank in its bund feeding a generating set; sizing worked example from the fuel curve the fuel-cost
 * articles use (lib/blog/workedExamples.ts) and the bund rule in lib/reference/equipmentCalcs.ts.
 */
import { fuelLph } from '@/lib/blog/workedExamples';
import { bundLitres, nextRating, DAY_TANK_SIZES_L } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL3, MUTED,
  Flow,
} from './SheetParts';

export const DAY_TANK_EXAMPLE = { kVA: 500, pf: 0.8, load: 0.75, hours: 8 } as const;
const FUEL = '#b45309';

function Valve({ x, y, c = INK }: { x: number; y: number; c?: string }) {
  return <polygon points={`${x - 9},${y - 7} ${x + 9},${y + 7} ${x + 9},${y - 7} ${x - 9},${y + 7}`} fill={c} stroke={INK} />;
}

function Drawing1() {
  const id = 'eq-fuel';
  return (
    <Drawing id={id} w={1000} h={540} anim title="Generator fuel day tank: bulk tank, transfer pump, day tank and set"
      caption="A transfer pump lifts fuel from the bulk tank to the elevated day tank under float-switch control; the day tank feeds the engine by gravity through a fire valve, so the set keeps running if the pump or its supply fails. The vent lets air in and out as the level changes; the overflow returns any excess to the bulk tank; the drain at the lowest point removes water and sludge. Both tanks stand in bunds that hold a spill. The moving marks show the fuel filling the day tank, feeding the engine and returning from it.">
      <line x1={10} y1={470} x2={990} y2={470} stroke={INK} strokeWidth={2} />
      {/* bulk tank in bund */}
      <polyline points="30,360 30,470 310,470 310,360" fill="none" stroke={STEEL3} strokeWidth={6} />
      <rect x={50} y={376} width={240} height={84} rx={40} fill={STEEL} stroke={INK} strokeWidth={1.8} />
      <rect x={60} y={420} width={220} height={36} rx={18} fill={FUEL} opacity={0.35} />
      <Tx x={170} y={412} t="Bulk tank" fs={14} b />
      {/* transfer pump */}
      <path d="M260,400 L340,400 L340,430" stroke={FUEL} strokeWidth={4} fill="none" />
      <rect x={326} y={430} width={50} height={30} rx={4} fill="#2563eb" stroke={INK} />
      <circle cx={392} cy={445} r={14} fill="#1e3a8a" stroke={INK} />
      <path d="M392,431 L392,120 L400,120" stroke={FUEL} strokeWidth={4} fill="none" />
      {/* day tank stand and bund tray */}
      {[412, 600].map((x) => <rect key={x} x={x} y={240} width={10} height={230} fill={STEEL3} stroke={INK} />)}
      <line x1={422} y1={260} x2={600} y2={460} stroke={STEEL3} strokeWidth={4} />
      <line x1={600} y1={260} x2={422} y2={460} stroke={STEEL3} strokeWidth={4} />
      <polyline points="396,178 396,240 626,240 626,178" fill="#e5e7eb" stroke={INK} strokeWidth={2} />
      <rect x={410} y={100} width={202} height={130} rx={4} fill={STEEL} stroke={INK} strokeWidth={2} />
      <rect x={412} y={150} width={198} height={78} fill={FUEL} opacity={0.35} />
      <Tx x={520} y={124} t="Day tank" fs={14} b />
      {/* level gauge */}
      <rect x={426} y={110} width={10} height={112} fill="#fff" stroke={INK} />
      <rect x={426} y={150} width={10} height={72} fill={FUEL} />
      {/* float switch */}
      <line x1={560} y1={100} x2={560} y2={226} stroke={INK} strokeWidth={2} />
      {[['HH', 116], ['H', 136], ['L', 196], ['LL', 214]].map(([t, y]) => <g key={t as string}><rect x={554} y={(y as number) - 4} width={12} height={8} fill="#facc15" stroke={INK} /><Tx x={574} y={(y as number) + 4} t={t as string} fs={10} b a="start" /></g>)}
      {/* vent */}
      <path d="M592,100 L592,48 C592,36 612,36 612,48 L612,56" stroke={INK} strokeWidth={4} fill="none" />
      <rect x={606} y={56} width={12} height={10} fill="#9ca3af" stroke={INK} />
      {/* overflow back to bulk */}
      <path d="M410,112 L360,112 L360,350 L250,350 L250,376" stroke={FUEL} strokeWidth={3} fill="none" strokeDasharray="8 5" />
      {/* drain */}
      <path d="M470,230 L470,262" stroke={FUEL} strokeWidth={3} fill="none" />
      <Valve x={470} y={270} />
      {/* supply to engine */}
      <path d="M612,214 L700,214" stroke={FUEL} strokeWidth={4} fill="none" />
      <Valve x={660} y={214} c="#dc2626" />
      <path d="M700,214 L800,214 L800,330" stroke={FUEL} strokeWidth={4} fill="none" />
      <path d="M860,330 L860,180 L612,180" stroke={FUEL} strokeWidth={2.4} fill="none" strokeDasharray="5 4" />
      {/* moving fuel: filling, supply to the engine, return from the engine (the overflow only runs if the float switch fails) */}
      <Flow c="#fff" d="M260,400 L340,400 L340,430 M392,431 L392,120 L400,120 M612,214 L800,214 L800,330" />
      <Flow c="#fff" w={1.2} d="M860,330 L860,180 L612,180" />
      {/* generating set */}
      <rect x={740} y={330} width={240} height={140} rx={6} fill="#166534" stroke={INK} strokeWidth={1.8} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <line key={k} x1={760} y1={350 + k * 14} x2={860} y2={350 + k * 14} stroke="#4ade80" strokeWidth={2} />)}
      <Tx x={920} y={404} t="Generating set" fs={13} b c="#fff" />
      <Callout id={id} x={392} y={300} tx={240} ty={280} t={'Fill line from\ntransfer pump'} a="end" />
      <Callout id={id} x={376} y={445} tx={240} ty={510} t={'Transfer pump\nwith strainer'} a="end" />
      <Callout id={id} x={30} y={420} tx={20} ty={340} t={'Bund'} a="start" />
      <Callout id={id} x={360} y={200} tx={240} ty={180} t={'Overflow to\nbulk tank'} a="end" />
      <Callout id={id} x={431} y={180} tx={240} ty={90} t={'Level gauge'} a="end" />
      <Callout id={id} x={612} y={48} tx={680} ty={40} t={'Vent with breather'} />
      <Callout id={id} x={566} y={136} tx={680} ty={100} t={'Float switch levels'} />
      <Callout id={id} x={626} y={232} tx={680} ty={150} t={'Bund tray'} />
      <Callout id={id} x={660} y={220} tx={700} ty={268} t={'Fire valve (closes on fire)'} />
      <Callout id={id} x={476} y={274} tx={520} ty={310} t={'Drain valve\n(water and sludge)'} />
      <Callout id={id} x={860} y={240} tx={880} ty={250} t={'Engine\nreturn'} />
      <Tx x={760} y={206} t="supply" fs={11} c={MUTED} />
    </Drawing>
  );
}

export default function FuelDayTankSheet() {
  const e = DAY_TANK_EXAMPLE;
  const kW = e.kVA * e.pf;
  const lph = fuelLph(e.load * kW, kW);
  const need = lph * e.hours;
  const tank = nextRating(need, DAY_TANK_SIZES_L) ?? 0;
  return (
    <Sheet id="fuel-day-tank" title="Generator fuel day (buffer) tank: layout, sizing and care" sub="Keeps the set running when the main supply or pump fails">
      <Drawing1 />
      <Grid>
        <Card title="Sizing" tone="blue">
          <Formula>V<sub>tank</sub> ≥ fuel use (L/h) × hours between fills</Formula>
          <p>Use the engine maker&apos;s fuel curve at your load. Without it, our fuel-cost articles use this fit for diesel sets:</p>
          <Formula>L/h ≈ 0.273 × kW output + 0.033 × kW rated</Formula>
          <Formula>Bund ≥ 110 % of the tank</Formula>
        </Card>
        <Card title="Worked example" tone="green">
          <Rows head={['Given', 'Value']} rows={[['Set', `${e.kVA} kVA = ${kW} kW at pf ${e.pf}`], ['Load', `${e.load * 100} % = ${e.load * kW} kW`], ['Hours between fills', e.hours]]} />
          <p>Fuel: 0.273 × {e.load * kW} + 0.033 × {kW} = <strong>{f(lph)} L/h</strong>. For {e.hours} h: {f(need, 0)} L, so a <strong>{f(tank, 0)} L</strong> day tank, in a bund of at least <strong>{f(bundLitres(tank), 0)} L</strong>.</p>
        </Card>
        <Card title="Float switch levels" tone="amber">
          <Rows head={['Level', 'Action']} rows={[
            ['HH (high-high)', 'Overfill alarm; pump forced off'],
            ['H (high)', 'Transfer pump stops'],
            ['L (low)', 'Transfer pump starts'],
            ['LL (low-low)', 'Low fuel alarm before the engine starves'],
          ]} />
        </Card>
        <Card title="Care and key points" tone="slate">
          <Ticks items={[
            'Drain water from the day tank bottom regularly; water and sludge block filters and injectors.',
            'Keep the vent clear and fitted with its breather, or the tank pulls a vacuum and the engine starves.',
            'Test the float switches and the alarms, not only the gauge: lift each float and watch the pump.',
            'Take the engine supply a little above the tank bottom, so sediment stays in the tank.',
            'Keep the fire valve working and the bund empty of water and fuel.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
