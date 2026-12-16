/**
 * Worked examples for /solar-genius-pro/design-studio and /solar-genius-pro/solar-dashboard (2026-12-16 thin-page
 * upgrade). Numbers come from the functions below and are hand-checked in
 * tests/regression/solar-worked-examples-2026-12-16.test.tsx. Module and inverter figures are illustrative and labelled.
 */
import { Fig, T, AC, DC, PE, TXT, SUB, EDGE, WARN } from '@/components/repair-centre/reference/Figures';
import { PERFORMANCE_RATIO, PANEL_WATT } from '@/lib/solar/sizing';

/* Illustrative module and inverter (the same module as the fault-code page's Voc example). */
export const MODULE = { voc: 49.5, vmp: 41.5, betaVoc: -0.0027, gammaVmp: -0.0035, watt: PANEL_WATT };
export const INVERTER = { maxDcV: 550, mpptMin: 150, mpptMax: 500, acKw: 6 };
export const SITE = { tMinC: 5, tCellMaxC: 65, psh: 5, dailyKwh: 30 };

export function stringVoltages(n: number) {
  const vocCold = n * MODULE.voc * (1 + MODULE.betaVoc * (SITE.tMinC - 25));
  const vmpHot = n * MODULE.vmp * (1 + MODULE.gammaVmp * (SITE.tCellMaxC - 25));
  return { vocCold, vmpHot };
}

export function designExample() {
  const kwp = SITE.dailyKwh / (SITE.psh * PERFORMANCE_RATIO);
  const panels = Math.ceil((kwp * 1000) / MODULE.watt);
  const perModuleCold = MODULE.voc * (1 + MODULE.betaVoc * (SITE.tMinC - 25));
  const maxSeries = Math.floor(INVERTER.maxDcV / perModuleCold);
  return { kwp, panels, arrayKwp: (panels * MODULE.watt) / 1000, perModuleCold, maxSeries };
}

/** IEC 61724-1 yields: reference yield Yr = H / 1 kW/m², final yield Yf = E / P0, PR = Yf / Yr. */
export function prExample(HkWhm2: number, EkWh: number, P0kWp: number) {
  const Yr = HkWhm2 / 1;
  const Yf = EkWh / P0kWp;
  return { Yr, Yf, PR: Yf / Yr };
}

const f1 = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-b border-white/10">
              <th scope="row" className="py-2 pr-4 text-left align-top font-medium text-white/70">{a}</th>
              <td className="py-2 text-white/85">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StringWindow() {
  const id = 'fig-string-window';
  const X = (v: number) => 60 + (v / 600) * 780;
  const s7 = stringVoltages(7), s10 = stringVoltages(10), s11 = stringVoltages(11);
  const pts: [string, number, string, number][] = [
    ['7 in series, hot Vmp', s7.vmpHot, AC, 118],
    ['7 in series, cold Voc', s7.vocCold, PE, 150],
    ['10 in series, cold Voc', s10.vocCold, DC, 182],
    ['11 in series, cold Voc', s11.vocCold, WARN, 214],
  ];
  return (
    <Fig id={id} w={900} h={260} title="String voltage against the inverter’s window"
      caption={`Illustrative 550 W module (Voc ${MODULE.voc} V, Vmp ${MODULE.vmp} V, Voc coefficient −0.27 %/°C, Vmp coefficient −0.35 %/°C) on an inverter with a ${INVERTER.maxDcV} V maximum and a ${INVERTER.mpptMin}–${INVERTER.mpptMax} V MPPT window. Coldest dawn 5 °C sets the highest Voc; a hot cell at 65 °C sets the lowest Vmp. Eleven modules exceed the maximum on a cold morning.`}>
      <rect x={X(INVERTER.mpptMin)} y={40} width={X(INVERTER.mpptMax) - X(INVERTER.mpptMin)} height={30} fill={PE} opacity={0.25} />
      <T x={(X(INVERTER.mpptMin) + X(INVERTER.mpptMax)) / 2} y={60} t={`MPPT window ${INVERTER.mpptMin}–${INVERTER.mpptMax} V`} c={TXT} fs={12} a="middle" b />
      <line x1={X(INVERTER.maxDcV)} y1={30} x2={X(INVERTER.maxDcV)} y2={230} stroke={WARN} strokeWidth={2} strokeDasharray="6 4" />
      <T x={X(INVERTER.maxDcV) + 4} y={30} t={`max ${INVERTER.maxDcV} V`} c={WARN} fs={11} />
      <line x1={60} y1={232} x2={840} y2={232} stroke={EDGE} />
      {[0, 100, 200, 300, 400, 500, 600].map((v) => <T key={v} x={X(v)} y={250} t={`${v} V`} fs={11} a="middle" />)}
      {pts.map(([t, v, c, y]) => (
        <g key={t}>
          <circle cx={X(v)} cy={y} r={6} fill={c} />
          <T x={X(v) - 10} y={y + 4} t={`${t}: ${f1(v)} V`} c={c} fs={12} a="end" b />
        </g>
      ))}
    </Fig>
  );
}

export function DesignStudioWorked() {
  const d = designExample();
  const s7 = stringVoltages(7);
  return (
    <section id="design-worked-example" className="mt-8 space-y-4 text-white/80">
      <h3 className="text-xl font-semibold text-white">Worked example: 30 kWh a day, from array size to strings</h3>
      <StringWindow />
      <Rows rows={[
        ['Array size', `kWp = daily kWh ÷ (sun hours × performance ratio) = 30 ÷ (5 × ${PERFORMANCE_RATIO}) = ${f2(d.kwp)} kWp`],
        ['Modules', `${f2(d.kwp)} kWp ÷ 550 W = ${f2((d.kwp * 1000) / 550)}, so ${d.panels} modules (${f1(d.arrayKwp)} kWp)`],
        ['Most modules in one string', `cold Voc per module 49.5 × (1 + (−0.0027)(5 − 25)) = ${f2(d.perModuleCold)} V; ${INVERTER.maxDcV} ÷ ${f2(d.perModuleCold)} = ${f2(INVERTER.maxDcV / d.perModuleCold)}, so at most ${d.maxSeries}`],
        ['Chosen layout', `2 strings of 7: cold Voc ${f1(s7.vocCold)} V (below ${INVERTER.maxDcV} V); hot Vmp ${f1(s7.vmpHot)} V (inside the ${INVERTER.mpptMin}–${INVERTER.mpptMax} V window)`],
        ['Inverter', `${f1(d.arrayKwp)} kWp on a ${INVERTER.acKw} kW inverter: DC/AC ratio ${f2(d.arrayKwp / INVERTER.acKw)}. Higher ratios clip more midday energy; check the inverter’s maximum DC input power`],
      ]} />
      <p className="text-sm text-white/55">Module, inverter and temperatures are illustrative. Use the data sheets of the parts offered and the site’s record low temperature.</p>
    </section>
  );
}

function YieldBars({ Yr, Yf }: { Yr: number; Yf: number }) {
  const id = 'fig-pr-yields';
  const sc = 600 / Yr;
  return (
    <Fig id={id} w={900} h={200} title="Reference yield, final yield and the performance ratio"
      caption="Reference yield is the sunlight on the array plane expressed in hours at 1 kW/m²; final yield is the energy delivered per kWp. Their ratio is the performance ratio, so it does not change with a cloudy month: a falling PR points to soiling, shading, a string fault or inverter downtime.">
      <T x={170} y={66} t="Reference yield Yr" c={TXT} fs={13} a="end" b />
      <rect x={180} y={46} width={Yr * sc} height={30} rx={4} fill={DC} opacity={0.8} />
      <T x={190 + Yr * sc} y={66} t={`${f1(Yr)} kWh/kWp`} c={TXT} fs={12} />
      <T x={170} y={126} t="Final yield Yf" c={TXT} fs={13} a="end" b />
      <rect x={180} y={106} width={Yf * sc} height={30} rx={4} fill={PE} opacity={0.8} />
      <T x={190 + Yf * sc} y={126} t={`${f1(Yf)} kWh/kWp`} c={TXT} fs={12} />
      <T x={180} y={170} t={`PR = Yf ÷ Yr = ${f3(Yf / Yr)}   (the gap is losses: temperature, wiring, inverter, soiling, downtime)`} c={SUB} fs={12} />
    </Fig>
  );
}

export function DashboardWorked() {
  const a = prExample(165, 990, 7.7);
  const b = prExample(165, 880, 7.7);
  return (
    <section id="dashboard-worked-example" className="mt-8 space-y-4 text-white/80">
      <h3 className="text-xl font-semibold text-white">Worked example: one month’s performance ratio</h3>
      <YieldBars Yr={a.Yr} Yf={a.Yf} />
      <Rows rows={[
        ['System', '7.7 kWp array (the Design Studio example)'],
        ['Sunlight on the array plane', '165 kWh/m² in the month (about 5.5 kWh/m² a day), from the irradiance sensor or a satellite data set'],
        ['Reference yield', `Yr = 165 kWh/m² ÷ 1 kW/m² = ${f1(a.Yr)} h`],
        ['Energy delivered', `990 kWh, so final yield Yf = 990 ÷ 7.7 = ${f1(a.Yf)} kWh/kWp`],
        ['Performance ratio', `PR = ${f1(a.Yf)} ÷ ${f1(a.Yr)} = ${f3(a.PR)}: in line with the 0.78 used in the design`],
        ['Next month, same sun, 880 kWh', `PR = ${f3(b.PR)}. A drop of ${f1((a.PR - b.PR) * 100)} points with the same sunlight is a fault to find: compare the two strings, then check for soiling, shading and inverter downtime`],
      ]} />
    </section>
  );
}
