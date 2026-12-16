/**
 * Nameplate check sheet for /hub/authenticity (owner 2026-12-16: thin pages get labelled drawings, formulas and
 * worked examples). Original drawings: PV module rear label, battery block label, inverter nameplate. Arithmetic that
 * a printed label must satisfy: Pmax = Vmp x Imp, fill factor, Voc > Vmp and Isc > Imp; battery energy against weight.
 */
import { Sheet, Drawing, Callout, Tx, Card, Formula, Rows, Ticks, Grid, f, INK, STEEL, STEEL2, STEEL3, MUTED } from './SheetParts';

export const MODULE_LABEL = { pmax: 550, vmp: 41.96, imp: 13.11, voc: 49.6, isc: 13.9 } as const;
export const BATTERY_LABEL = { V: 12, Ah: 200, whPerKgLow: 30, whPerKgHigh: 45, claimedKg: 35 } as const;

/** Fill factor: Pmax / (Voc x Isc). */
export function fillFactor(pmax: number, voc: number, isc: number): number {
  return pmax / (voc * isc);
}
/** Weight range a lead-acid block of V x Ah needs at the given specific energy range (Wh/kg). */
export function leadAcidKgRange(V: number, Ah: number, whLow: number, whHigh: number): [number, number] {
  const wh = V * Ah;
  return [wh / whHigh, wh / whLow];
}

function Drawing1() {
  const id = 'eq-labels';
  const m = MODULE_LABEL;
  return (
    <Drawing id={id} w={1000} h={470} title="Where the label and serial are: PV module, battery block, inverter"
      caption="Every genuine item carries a fixed label with its ratings, the standards it was tested to and a serial number that also appears on the box and the invoice. Read the label, check its arithmetic, then look the serial up on the maker's own website.">
      {/* PV module rear */}
      <rect x={30} y={40} width={300} height={400} rx={4} fill={STEEL3} stroke={INK} strokeWidth={2} />
      <rect x={42} y={52} width={276} height={376} fill="#f8fafc" stroke={STEEL3} />
      <rect x={150} y={70} width={60} height={34} rx={4} fill="#1f2937" />
      <path d="M160,104 C150,150 90,140 80,180" stroke="#dc2626" strokeWidth={4} fill="none" />
      <path d="M200,104 C210,150 270,140 280,180" stroke="#111827" strokeWidth={4} fill="none" />
      <rect x={70} y={210} width={220} height={190} rx={4} fill="#fff" stroke={INK} />
      {[['Pmax', `${m.pmax} W`], ['Vmp', `${m.vmp} V`], ['Imp', `${m.imp} A`], ['Voc', `${m.voc} V`], ['Isc', `${m.isc} A`], ['Max system V', '1500 V DC'], ['Max series fuse', '25 A']].map(([k, v], i) => (
        <g key={k}><Tx x={80} y={232 + i * 19} t={k} fs={11} a="start" c={MUTED} /><Tx x={280} y={232 + i * 19} t={v} fs={11} a="end" b /></g>
      ))}
      <Tx x={180} y={374} t="IEC 61215 · IEC 61730" fs={10} b />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((k) => <rect key={k} x={92 + k * 10} y={380} width={k % 3 ? 4 : 6} height={14} fill={INK} />)}
      <Tx x={180} y={460} t="PV module, rear" fs={13} b />
      <Callout id={id} x={180} y={86} tx={380} ty={60} t="Junction box" />
      <Callout id={id} x={250} y={386} tx={380} ty={420} t="Serial barcode" />

      {/* battery block */}
      <rect x={470} y={170} width={200} height={190} rx={6} fill="#f8fafc" stroke={INK} strokeWidth={2} />
      <rect x={470} y={170} width={200} height={34} rx={6} fill="#475569" />
      <rect x={490} y={156} width={26} height={16} fill="#111827" /><rect x={624} y={156} width={26} height={16} fill="#dc2626" />
      <rect x={490} y={220} width={160} height={110} rx={4} fill="#fff" stroke={INK} />
      {[['Nominal', '12 V'], ['Capacity', '200 Ah (C10)'], ['Type', 'VRLA / AGM'], ['Weight', '__ kg'], ['Date code', 'YYMM']].map(([k, v], i) => (
        <g key={k}><Tx x={500} y={240 + i * 19} t={k} fs={11} a="start" c={MUTED} /><Tx x={640} y={240 + i * 19} t={v} fs={11} a="end" b /></g>
      ))}
      <Tx x={570} y={380} t="Battery block" fs={13} b />
      <Callout id={id} x={600} y={315} tx={570} ty={440} t={'Weight on the label:\nweigh it'} a="middle" />

      {/* inverter nameplate */}
      <rect x={760} y={120} width={210} height={250} rx={10} fill="#fff" stroke={INK} strokeWidth={2} />
      <rect x={760} y={120} width={14} height={250} fill={STEEL2} />
      <rect x={790} y={160} width={160} height={170} rx={4} fill={STEEL} stroke={INK} />
      {[['Model', '— —'], ['Rated output', '5 kW'], ['PV input max', '500 V'], ['Battery', '48 V'], ['IP rating', 'IP65'], ['Serial', '●●●●●●'], ['Made in', '— —']].map(([k, v], i) => (
        <g key={k}><Tx x={798} y={180 + i * 20} t={k} fs={11} a="start" c={MUTED} /><Tx x={942} y={180 + i * 20} t={v} fs={11} a="end" b /></g>
      ))}
      <Tx x={865} y={390} t="Inverter side label" fs={13} b />
      <Callout id={id} x={942} y={280} tx={900} ty={440} t={'Serial: same on box,\nunit and invoice'} a="middle" />
    </Drawing>
  );
}

export default function LabelCheckSheet() {
  const m = MODULE_LABEL, b = BATTERY_LABEL;
  const vi = m.vmp * m.imp;
  const ff = fillFactor(m.pmax, m.voc, m.isc);
  const [kgLo, kgHi] = leadAcidKgRange(b.V, b.Ah, b.whPerKgLow, b.whPerKgHigh);
  return (
    <Sheet id="label-checks" title="Reading a nameplate: where to look and the arithmetic it must pass" sub="A printed label that does not add up is a warning sign">
      <Drawing1 />
      <Grid>
        <Card title="Label arithmetic" tone="blue">
          <Formula>P<sub>max</sub> ≈ V<sub>mp</sub> × I<sub>mp</sub></Formula>
          <Formula>FF = P<sub>max</sub> / (V<sub>oc</sub> × I<sub>sc</sub>)</Formula>
          <p>Also V<sub>oc</sub> &gt; V<sub>mp</sub> and I<sub>sc</sub> &gt; I<sub>mp</sub>. For a lead-acid block, energy = V × Ah, and lead-acid stores roughly {b.whPerKgLow}–{b.whPerKgHigh} Wh per kg, so the weight must match the capacity.</p>
        </Card>
        <Card title="Worked example: PV module label" tone="green">
          <Rows head={['On the label', 'Value']} rows={[['Pmax', `${m.pmax} W`], ['Vmp × Imp', `${m.vmp} × ${m.imp} = ${f(vi)} W`], ['Voc, Isc', `${m.voc} V, ${m.isc} A`]]} />
          <p>V<sub>mp</sub> × I<sub>mp</sub> = {f(vi)} W against {m.pmax} W: consistent. FF = {m.pmax} / ({m.voc} × {m.isc}) = <strong>{f(ff, 3)}</strong>, a normal value for a crystalline module. A label where V<sub>mp</sub> × I<sub>mp</sub> falls well short of P<sub>max</sub>, or FF comes out above about 0.85, has been altered or invented.</p>
        </Card>
        <Card title="Worked example: battery weight" tone="amber">
          <p>A 12 V, 200 Ah lead-acid block stores {b.V} × {b.Ah} = {f(b.V * b.Ah, 0)} Wh. At {b.whPerKgLow}–{b.whPerKgHigh} Wh/kg it must weigh roughly <strong>{f(kgLo, 0)}–{f(kgHi, 0)} kg</strong>.</p>
          <p>A &quot;200 Ah&quot; block that weighs {b.claimedKg} kg can hold at most about {f(b.claimedKg * b.whPerKgHigh, 0)} Wh, near {f((b.claimedKg * b.whPerKgHigh) / b.V, 0)} Ah: the label is not true. Weigh it before you accept it.</p>
        </Card>
        <Card title="Key points" tone="slate">
          <Ticks items={[
            'Serial on the unit, the box and the invoice must match; look it up on the maker\'s own website, not a link from the seller.',
            'Labels are fixed, printed and legible; stickers over stickers, misspellings and missing standards are warning signs.',
            'Check the ratings against the maker\'s published datasheet for that exact model.',
            'Keep photographs of every label with the delivery note; warranty claims need them.',
          ]} />
        </Card>
      </Grid>
    </Sheet>
  );
}
