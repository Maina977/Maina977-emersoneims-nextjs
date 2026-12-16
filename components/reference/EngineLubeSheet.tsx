/**
 * Diesel engine lubrication sheet (owner 2026-12-16: spare-parts pages need drawings that teach). Original
 * schematic of a pressure-fed lubrication circuit and a chart of the SAE J300 viscosity grades; values from
 * lib/reference/equipmentCalcs.ts (SAE J300 limits; bar to psi).
 */
import { SAE_J300_WINTER, SAE_J300_HOT, PSI_PER_BAR } from '@/lib/reference/equipmentCalcs';
import {
  Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f,
  INK, STEEL, STEEL3, MUTED,
  Flow,
} from './SheetParts';

export const OIL_GAUGE_BAR = 3.5;
const OIL = '#b45309', COOL = '#2563eb';

function Box({ x, y, w, h, t, fill = STEEL }: { x: number; y: number; w: number; h: number; t: string; fill?: string }) {
  const lines = t.split('\n');
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={fill} stroke={INK} strokeWidth={1.8} />
      {lines.map((l, i) => <Tx key={l} x={x + w / 2} y={y + h / 2 + 5 + (i - (lines.length - 1) / 2) * 16} t={l} fs={13} b />)}
    </g>
  );
}

function Circuit() {
  const id = 'eq-lube';
  const pipe = { stroke: OIL, strokeWidth: 5, fill: 'none', strokeLinejoin: 'round' as const };
  const ret = { stroke: OIL, strokeWidth: 2.4, fill: 'none', strokeDasharray: '7 5' };
  return (
    <Drawing id={id} w={1000} h={560} anim title="Diesel engine lubrication circuit"
      caption="The pump draws oil from the sump through the strainer and pushes it through the oil cooler and the full-flow filter into the main gallery. The relief valve sends excess back to the sump so the pressure cannot rise too high when the oil is cold; the filter bypass valve opens if the filter blocks, so the engine still gets (unfiltered) oil. From the gallery, oil feeds the main bearings and through drillings in the crankshaft the big-end bearings, the camshaft and rocker shaft, the piston cooling jets and the turbocharger bearing; it all drains back to the sump (dashed). The pressure sender reads the gallery pressure that the gauge and the controller show. The moving marks show the oil flowing: white under pressure, yellow draining back.">
      {/* sump */}
      <path d="M40,450 L60,520 L940,520 L960,450" fill="#fff" stroke={INK} strokeWidth={2} />
      <path d="M48,478 L952,478 L940,518 L60,518 Z" fill={OIL} opacity={0.3} />
      <Tx x={500} y={505} t="Sump" fs={14} b />
      {/* pickup, strainer, pump */}
      <path d="M120,490 L120,372" {...pipe} />
      <rect x={100} y={482} width={40} height={18} rx={4} fill="#fff" stroke={INK} strokeDasharray="3 2" />
      <Box x={80} y={316} w={80} h={56} t={'Oil\npump'} fill="#dbeafe" />
      {/* relief valve */}
      <path d="M160,344 L240,344" {...pipe} />
      <path d="M200,344 L200,400" {...pipe} strokeWidth={3} />
      <rect x={186} y={400} width={28} height={30} fill="#fde68a" stroke={INK} />
      <path d="M200,430 L200,476" {...ret} />
      {/* oil cooler */}
      <Box x={240} y={304} w={110} h={80} t={'Oil\ncooler'} />
      <path d="M262,384 L262,414 M328,384 L328,414" stroke={COOL} strokeWidth={3} />
      <Tx x={295} y={428} t="coolant in / out" fs={11} c={COOL} />
      <path d="M350,344 L410,344" {...pipe} />
      {/* filter with bypass */}
      <rect x={410} y={290} width={80} height={110} rx={14} fill="#fff" stroke={INK} strokeWidth={1.8} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <line key={k} x1={420 + k * 10} y1={302} x2={420 + k * 10} y2={388} stroke={STEEL3} strokeWidth={2} />)}
      <Tx x={450} y={282} t="Full-flow filter" fs={13} b />
      <path d="M430,400 L430,428 L470,428 L470,400" stroke={OIL} strokeWidth={3} fill="none" />
      <rect x={440} y={420} width={20} height={16} fill="#fde68a" stroke={INK} />
      {/* main gallery */}
      <path d="M490,344 L520,344 L520,220 L930,220" {...pipe} />
      <Tx x={800} y={244} t="Main oil gallery" fs={14} b />
      {/* pressure sender */}
      <path d="M560,220 L560,186" stroke={OIL} strokeWidth={3} />
      <circle cx={560} cy={172} r={14} fill="#fff" stroke={INK} strokeWidth={2} />
      <line x1={560} y1={172} x2={568} y2={164} stroke={INK} strokeWidth={2} />
      {/* main and big-end bearings */}
      {[620, 740, 860].map((x) => (
        <g key={x}>
          <path d={`M${x},220 L${x},300`} {...pipe} strokeWidth={4} />
          <circle cx={x} cy={318} r={18} fill={STEEL} stroke={OIL} strokeWidth={5} />
          <path d={`M${x + 14},330 L${x + 36},370`} stroke={OIL} strokeWidth={2.4} />
          <circle cx={x + 44} cy={382} r={12} fill={STEEL} stroke={OIL} strokeWidth={4} />
          <path d={`M${x + 44},394 L${x + 44},476`} {...ret} />
          <path d={`M${x},336 L${x},476`} {...ret} />
        </g>
      ))}
      {/* upward branches: rocker shaft, piston jets, turbo */}
      <path d="M640,220 L640,90 L720,90" {...pipe} strokeWidth={4} />
      <rect x={720} y={78} width={110} height={24} rx={5} fill={STEEL} stroke={INK} />
      <path d="M700,220 L700,140" {...pipe} strokeWidth={3} />
      <path d="M700,140 L690,118 M700,140 L700,116 M700,140 L710,118" stroke={OIL} strokeWidth={2} />
      <path d="M930,220 L930,80" {...pipe} strokeWidth={4} />
      <circle cx={930} cy={64} r={18} fill={STEEL} stroke={INK} strokeWidth={2} />
      <path d="M948,70 L970,70 L970,476" {...ret} />
      <path d="M830,102 L830,150 L790,150 L790,476" {...ret} />
      {/* moving oil: pressure side solid, drains dashed */}
      <Flow c="#fff" d="M120,490 L120,372 M160,344 L240,344 M350,344 L410,344 M490,344 L520,344 L520,220 L930,220 L930,82 M640,220 L640,90 L720,90 M700,220 L700,140 M620,220 L620,300 M740,220 L740,300 M860,220 L860,300" />
      <Flow c="#fde68a" w={1.4} d="M200,430 L200,476 M664,394 L664,476 M784,394 L784,476 M904,394 L904,476 M620,336 L620,476 M740,336 L740,476 M860,336 L860,476 M948,70 L970,70 L970,476 M830,102 L830,150 L790,150 L790,476" />
      {/* labels */}
      <Callout id={id} x={110} y={488} tx={40} ty={405} t="Strainer" />
      <Callout id={id} x={200} y={415} tx={140} ty={250} t={'Relief\nvalve'} a="end" />
      <Callout id={id} x={450} y={428} tx={330} ty={470} t={'Filter bypass\nvalve'} a="end" />
      <Callout id={id} x={548} y={176} tx={500} ty={180} t={'Pressure\nsender'} a="end" />
      <Callout id={id} x={724} y={86} tx={700} ty={40} t="Camshaft and rocker shaft" a="end" />
      <Callout id={id} x={700} y={118} tx={600} ty={126} t={'Piston\ncooling jet'} a="end" />
      <Callout id={id} x={930} y={46} tx={880} ty={28} t="Turbo bearing" a="end" />
      <Callout id={id} x={638} y={318} tx={680} ty={270} t="Main bearings" />
      <Callout id={id} x={652} y={382} tx={600} ty={410} t="Big-end bearings" a="end" />
    </Drawing>
  );
}

function Grades() {
  const id = 'eq-sae';
  const x0 = 140, sx = 30; // mm2/s scale
  return (
    <Drawing id={id} w={1000} h={330} title="SAE J300 engine oil grades: what the two numbers mean"
      caption="The number after the W is the hot grade: the oil's kinematic viscosity at 100 °C must fall in that grade's band (top). The number before the W is the winter grade: the coldest temperature at which the oil still lets the engine crank (cranking viscosity limit) and the oil pump draw it (pumping limit 60,000 mPa·s, 5 °C colder). A 15W-40 is a 40 when hot and a 15W when cold.">
      <Tx x={20} y={30} t="Hot grade: viscosity at 100 °C (mm²/s)" fs={14} b a="start" />
      <line x1={x0} y1={140} x2={x0 + 24 * sx} y2={140} stroke={INK} strokeWidth={1.6} />
      {[0, 4, 8, 12, 16, 20, 24].map((v) => (
        <g key={v}>
          <line x1={x0 + v * sx} y1={140} x2={x0 + v * sx} y2={146} stroke={INK} />
          <Tx x={x0 + v * sx} y={162} t={String(v)} fs={12} c={MUTED} />
        </g>
      ))}
      {SAE_J300_HOT.map((g, i) => (
        <g key={g.grade}>
          <rect x={x0 + g.min * sx} y={52 + i * 28} width={(g.max - g.min) * sx} height={22} rx={4} fill={['#fde68a', '#f59e0b', '#b45309'][i]} stroke={INK} />
          <Tx x={x0 + g.min * sx - 8} y={68 + i * 28} t={`SAE ${g.grade}`} fs={13} b a="end" />
          <Tx x={x0 + g.max * sx + 8} y={68 + i * 28} t={`${f(g.min, 1)} to under ${f(g.max, 1)}`} fs={12} a="start" />
        </g>
      ))}
      <Tx x={20} y={198} t="Winter grade: cranking viscosity limit (mPa·s) at its test temperature" fs={14} b a="start" />
      <line x1={x0} y1={290} x2={x0 + 24 * sx} y2={290} stroke={INK} strokeWidth={1.6} />
      {[-40, -35, -30, -25, -20, -15, -10, -5, 0].map((t) => (
        <g key={t}>
          <line x1={x0 + (t + 40) * 18} y1={290} x2={x0 + (t + 40) * 18} y2={296} stroke={INK} />
          <Tx x={x0 + (t + 40) * 18} y={312} t={`${t} °C`} fs={11} c={MUTED} />
        </g>
      ))}
      {SAE_J300_WINTER.map((g) => {
        const x = x0 + (g.crankC + 40) * 18;
        return (
          <g key={g.grade}>
            <line x1={x} y1={290} x2={x} y2={266} stroke={STEEL3} strokeWidth={1.4} />
            <circle cx={x} cy={290} r={5} fill={COOL} />
            <Tx x={x} y={238} t={g.grade} fs={14} b />
            <Tx x={x} y={258} t={g.cranking.toLocaleString('en-GB')} fs={12} />
          </g>
        );
      })}
    </Drawing>
  );
}

export default function EngineLubeSheet() {
  const w15 = SAE_J300_WINTER.find((g) => g.grade === '15W')!;
  const h40 = SAE_J300_HOT.find((g) => g.grade === '40')!;
  const psi = OIL_GAUGE_BAR * PSI_PER_BAR;
  return (
    <Sheet id="engine-lube" title="Diesel engine lubrication: circuit, oil grades and oil pressure" sub="Where the oil goes, what the grade on the drum means, and how to read the gauge">
      <Circuit />
      <Grades />
      <Grid>
        <Card title="Reading 15W-40 (worked example)" tone="green">
          <Rows head={['Part of the grade', 'What it guarantees (SAE J300)']} rows={[
            ['15W', `Cranking viscosity no more than ${w15.cranking.toLocaleString('en-GB')} mPa·s at ${w15.crankC} °C; pumping limit 60,000 mPa·s at ${w15.pumpC} °C`],
            ['40', `${f(h40.min, 1)} to under ${f(h40.max, 1)} mm²/s at 100 °C`],
            ['HTHS (high temperature, high shear)', 'At least 3.7 mPa·s at 150 °C for a 15W-40'],
          ]} />
          <p>In Kenya the cold limit rarely decides anything; what matters is the hot grade and the oil class the engine manual names. Use both, and keep to them at every change.</p>
        </Card>
        <Card title="Oil pressure: units and what changes it" tone="blue">
          <Formula>1 bar = 100 kPa = {f(PSI_PER_BAR, 2)} psi</Formula>
          <p>A gauge reading {OIL_GAUGE_BAR} bar is {f(OIL_GAUGE_BAR * 100, 0)} kPa, or <strong>{f(psi, 1)} psi</strong>. Compare it with the manual&apos;s figure for the same speed and oil temperature.</p>
          <Ticks items={[
            'Low when hot and at idle is normal; low at rated speed is not.',
            'Falling over months: bearing wear, a weak pump or relief valve, or fuel thinning the oil.',
            'Sudden loss: stop the engine; check the level, the sender wiring and the filter.',
            'High when cold: thick oil and the relief valve working, as designed.',
          ]} />
        </Card>
        <Card title="Service points" tone="amber">
          <Ticks items={[
            'Change oil and filter at the interval in the manual, by hours or by months, whichever comes first.',
            'Fill the new filter with clean oil before fitting where the manual allows it, to shorten the dry start.',
            'Check the level with the engine stopped and level, after the oil has drained down.',
            'Take an oil sample at changes on large sets; rising metals or fuel show wear before a failure.',
          ]} />
        </Card>
        <Card title="Signs in the oil" tone="red">
          <Rows head={['What you see', 'Likely cause']} rows={[
            ['Level rising, oil thin, smells of diesel', 'Fuel dilution: injector or pump leak'],
            ['Milky or grey oil', 'Coolant leak: oil cooler, liner O-rings, head gasket'],
            ['Metal glitter on the filter or plug', 'Bearing or gear wear: investigate before running'],
            ['Level falling fast, blue smoke', 'Oil burning: rings, liners, valve seals, turbo seals'],
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
