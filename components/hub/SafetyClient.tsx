'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip, ProOnly } from '@/components/hub/HubShell';
import { KPICard, formatValue, statusPalette, type StatusKey } from '@/components/charts/dataviz';

/**
 * Safety & Fire Prevention — promoted from a Diagnostics sub-section
 * to a standalone module covering thermal-runaway risk, ventilation,
 * clearance, PPE and the fire-class extinguisher matrix.
 */

export interface SafetyInput {
  chemistry: 'lifepo4' | 'nmc' | 'agm' | 'flooded';
  bankKwh: number;
  roomVolumeM3: number;
  ambientC: number;
  hasBms: boolean;
  hasSmokeAlarm: boolean;
  clearanceMm: number;       // around the bank
  hasFireSeparation: boolean;
  /**
   * Lead-acid only: gas-producing current Igas, mA per Ah. Not entered: the FLOAT-charge value for the
   * chemistry (IGAS_FLOAT_MA_PER_AH). Boost / equalising charge gasses more: use the battery or charger
   * maker's figure for that.
   */
  igasMaPerAh?: number;
}

const DEFAULT_INPUT: SafetyInput = {
  chemistry: 'lifepo4',
  bankKwh: 10,
  roomVolumeM3: 18,
  ambientC: 30,
  hasBms: true,
  hasSmokeAlarm: false,
  clearanceMm: 200,
  hasFireSeparation: false,
};

interface ChemProfile {
  label: string;
  /** Relative thermal-runaway behaviour, in words. No onset temperature is shown: it depends on the cell
   *  design and the cell maker's test report gives it (2026-12-06 audit M11: 270 / 210 °C were unsourced). */
  runaway: string;
  needsHydrogenVent: boolean;
  /** Fire type in the EN 2 system used throughout this page (letters A, B, C, D, F; electrical has no letter). */
  fireClass: string;
  extinguisher: string;
  notes: string;
}

/*
 * 2026-12-06 audit (M11): the old profiles called Li-ion "Class D" (EN 2 class D is combustible METALS,
 * e.g. magnesium or lithium metal — not lithium-ion cells), mixed the US "Class C = electrical" with
 * the EN 2 letters, and named a branded extinguishing agent. One system is used now (EN 2), and the
 * battery entries state what EN 2 does and does not cover. The battery maker's safety data sheet /
 * emergency response guide governs the extinguishing method.
 */
const CHEM: Record<SafetyInput['chemistry'], ChemProfile> = {
  lifepo4:  { label: 'LiFePO4 (LFP)',  runaway: 'Possible but less violent than NMC: LFP cells are less flammable and release less heat; the electrolyte still burns.', needsHydrogenVent: false, fireClass: 'Electrical while energised (no EN 2 letter); lithium-ion cells are not class D', extinguisher: 'Isolate if safe; cool with large amounts of water as the battery maker’s emergency guide directs. CO₂ or powder only knock flames down — expect re-ignition.', notes: 'Still requires a BMS. Less flammable than NMC, not non-flammable.' },
  nmc:      { label: 'NMC Li-ion',     runaway: 'Higher risk than LFP: more energy released and faster propagation between cells.', needsHydrogenVent: false, fireClass: 'Electrical while energised (no EN 2 letter); lithium-ion cells are not class D', extinguisher: 'Isolate if safe; cool with large amounts of water as the battery maker’s emergency guide directs. CO₂ or powder only knock flames down — expect re-ignition.', notes: 'Higher energy density; separate modules where possible and follow the maker’s spacing.' },
  agm:      { label: 'AGM lead-acid',  runaway: 'Lead-acid can overheat on overcharge (thermal runaway of the charging current) but does not burn like lithium cells.', needsHydrogenVent: true,  fireClass: 'Electrical while energised (no EN 2 letter); hydrogen is a class C gas', extinguisher: 'CO₂ or dry powder on energised equipment; isolate first.', notes: 'Sealed but vents hydrogen on overcharge. High-level ventilation required.' },
  flooded:  { label: 'Flooded lead-acid', runaway: 'As AGM; gassing is greater, so hydrogen ventilation matters most.', needsHydrogenVent: true, fireClass: 'Electrical while energised (no EN 2 letter); hydrogen is a class C gas', extinguisher: 'CO₂ or dry powder on energised equipment; isolate first.', notes: 'Highest hydrogen output. Needs an acid-resistant tray or bund.' },
};

interface Risk { severity: 'success' | 'info' | 'warning' | 'danger'; title: string; detail: string }

/*
 * Lead-acid ventilation, review of the hub fix 2026-12-06. The old rule, need ≥ max(50, kWh × 6) CFM,
 * had no source and drove a "danger". It is replaced by the battery-room formula of EN 50272-2, carried
 * into IEC 62485-2:
 *     Q = 0.05 × n × Igas × Crt × 10⁻³   m³/h
 * n = cells, Crt = rated capacity (C10, Ah), Igas = gas-producing current, mA per Ah. The constant 0.05
 * is the standard's hydrogen dilution × release × safety factors combined. Natural ventilation needs
 * inlet and outlet openings of A = 28 × Q cm² each.
 * Sources checked (three angles): the ABB "UPS battery systems" guide reproduces the formula, the
 * float-charge Igas values (vented cells, Sb < 3 %: 5; VRLA: 1) and A = 28 × Q; the INOTEC battery
 * ventilation note gives the same Q and A = 28 × Q with Igas = 1 for sealed (VRLA) batteries; a third
 * calculator page gives the expanded form v·q·s·n·Igas·Cn. The BOOST-charge Igas values could not be
 * confirmed from a reproduction, so they are not built in: the user enters the maker's figure.
 * n × Crt is taken from the bank's nominal energy at 2 V per lead-acid cell: n × Crt = kWh × 1000 ÷ 2.
 */
/** Float-charge Igas, mA per Ah (EN 50272-2 / IEC 62485-2 as reproduced by ABB): VRLA (AGM, gel) 1, vented 5. */
export const IGAS_FLOAT_MA_PER_AH = { agm: 1, flooded: 5 } as const;
/** Nominal lead-acid cell voltage used to get n × Crt from the bank's kWh. */
export const LEAD_ACID_CELL_V = 2;
/** Lead-acid battery-room air flow, m³/h, and natural-ventilation opening, cm². */
export function leadAcidVentilation(bankKwh: number, igasMaPerAh: number): { cellAh: number; qM3h: number; openingCm2: number } {
  const cellAh = (Math.max(0, bankKwh) * 1000) / LEAD_ACID_CELL_V;
  const qM3h = 0.05 * cellAh * Math.max(0, igasMaPerAh) * 1e-3;
  return { cellAh, qM3h, openingCm2: 28 * qM3h };
}

/** Baseline natural ventilation assumed for the room: 4 air changes per hour (an assumption, stated in the result). */
export const ROOM_AIR_CHANGES_PER_HOUR = 4;
/** 1 ft³/min = 0.028317 m³ × 60 = 1.699 m³/h. */
export const M3H_PER_CFM = 1.699;

export function evaluate(i: SafetyInput): { risks: Risk[]; score: number; chem: ChemProfile } {
  const chem = CHEM[i.chemistry];
  const risks: Risk[] = [];

  // 1. BMS
  if ((i.chemistry === 'lifepo4' || i.chemistry === 'nmc') && !i.hasBms) {
    risks.push({ severity: 'danger', title: 'Lithium without BMS', detail: 'Mandatory. No BMS = thermal-runaway path on overcharge / over-discharge.' });
  }

  // 2. Ventilation for lead-acid: EN 50272-2 / IEC 62485-2 air flow (see leadAcidVentilation).
  // The room's own air flow is its volume × an ASSUMED 4 air changes per hour (m³/h; 1 CFM = 1.699 m³/h,
  // audit 2026-11-26). Lithium banks give off no hydrogen in normal use; their heat is covered by the
  // ambient check below (the old unsourced max(30, kWh × 2) CFM heat rule is withdrawn).
  if (i.chemistry === 'agm' || i.chemistry === 'flooded') {
    const igasEntered = typeof i.igasMaPerAh === 'number' && Number.isFinite(i.igasMaPerAh) && i.igasMaPerAh > 0;
    const igas = igasEntered ? (i.igasMaPerAh as number) : IGAS_FLOAT_MA_PER_AH[i.chemistry];
    const v = leadAcidVentilation(i.bankKwh, igas);
    const roomM3h = Math.max(0, i.roomVolumeM3) * ROOM_AIR_CHANGES_PER_HOUR;
    const basis = `Q = 0.05 × n × Igas × Crt × 10⁻³ = 0.05 × ${formatValue(v.cellAh, { decimals: 0 })} cell-Ah × ${igas} mA/Ah × 10⁻³ = ${formatValue(v.qM3h, { unit: 'm³/h', decimals: 2 })} (${formatValue(v.qM3h / M3H_PER_CFM, { unit: 'CFM', decimals: 2 })}); natural-vent openings ≥ 28 × Q = ${formatValue(v.openingCm2, { unit: 'cm²', decimals: 0 })} each, low inlet and high outlet. Igas ${igas} mA/Ah is ${igasEntered ? 'your entry' : 'the float-charge value (EN 50272-2 / IEC 62485-2); boost charging needs the maker’s higher figure'}; n × Crt from ${i.bankKwh} kWh at 2 V per cell.`;
    if (roomM3h < v.qM3h) {
      risks.push({ severity: 'danger', title: 'Insufficient hydrogen ventilation', detail: `Room ≈ ${formatValue(roomM3h, { unit: 'm³/h', decimals: 1 })} at an assumed ${ROOM_AIR_CHANGES_PER_HOUR} air changes per hour is below the required air flow. ${basis}` });
    } else {
      risks.push({ severity: 'info', title: 'Hydrogen ventilation', detail: `Required ${formatValue(v.qM3h, { unit: 'm³/h', decimals: 2 })}; the room gives ≈ ${formatValue(roomM3h, { unit: 'm³/h', decimals: 1 })} only if it really has ${ROOM_AIR_CHANGES_PER_HOUR} air changes per hour (assumed). A closed cabinet has far fewer: provide the openings. ${basis}` });
    }
  }

  // 3. Clearance
  if (i.clearanceMm < 100) {
    risks.push({ severity: 'danger', title: 'Clearance very tight', detail: 'Under 100 mm (screening value) leaves little room for service or cooling; check the battery maker’s installation manual.' });
  } else if (i.clearanceMm < 200) {
    risks.push({ severity: 'warning', title: 'Clearance tight', detail: 'Screening value 200 mm; the battery maker’s installation manual sets the actual clearance.' });
  }

  // 4. Smoke / heat alarm
  if (!i.hasSmokeAlarm) {
    risks.push({ severity: 'warning', title: 'No smoke / heat alarm', detail: 'Add a heat alarm in the battery room rated for the room temperature class.' });
  }

  // 5. Fire separation
  if (!i.hasFireSeparation && i.bankKwh >= 10) {
    risks.push({ severity: 'warning', title: 'No fire separation', detail: 'Screening trigger of 10 kWh (our assumption, not a code limit): keep larger banks away from sleeping areas and escape routes, and confirm any fire-rated separation the local fire authority or fire engineer requires.' });
  }

  // 6. Ambient
  if (i.ambientC >= 40) {
    risks.push({ severity: 'warning', title: 'Ambient too high', detail: `Batteries age faster when hot. For lead-acid (VRLA) the widely used rule of thumb is about half the service life for every 8–10 °C above 25 °C; for lithium check the data sheet's temperature range. Current ambient: ${i.ambientC} °C.` });
  }

  const weights = { danger: 30, warning: 12, info: 4, success: 0 };
  const score = Math.max(0, 100 - risks.reduce((a, r) => a + weights[r.severity], 0));
  return { risks, score, chem };
}

export default function SafetyClient() {
  const [input, setInput] = React.useState<SafetyInput>(DEFAULT_INPUT);
  const result = React.useMemo(() => evaluate(input), [input]);
  const sk: StatusKey = result.score >= 85 ? 'success' : result.score >= 60 ? 'warning' : 'danger';

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <SectionHeading eyebrow="Step 1" title="Battery room inputs" caption="Tell us what you have. Sample defaults shown." />
          <div className="grid gap-3 text-sm">
            <Field label="Chemistry">
              <select
                value={input.chemistry}
                onChange={(e) => setInput((p) => ({ ...p, chemistry: e.target.value as SafetyInput['chemistry'] }))}
                className="w-full rounded-md border bg-surface-base px-2 py-1.5"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                {(Object.keys(CHEM) as SafetyInput['chemistry'][]).map((k) => (
                  <option key={k} value={k}>{CHEM[k].label}</option>
                ))}
              </select>
            </Field>
            <Field label="Bank size (kWh)">
              <NumberInput value={input.bankKwh} step={1} onChange={(v) => setInput((p) => ({ ...p, bankKwh: v }))} />
            </Field>
            {(input.chemistry === 'agm' || input.chemistry === 'flooded') && (
              <Field label={`Gas current Igas (mA/Ah) — float ${IGAS_FLOAT_MA_PER_AH[input.chemistry]} if blank; boost: maker’s figure`}>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={input.igasMaPerAh ?? ''}
                  placeholder={String(IGAS_FLOAT_MA_PER_AH[input.chemistry])}
                  onChange={(e) => { const v = Number(e.target.value); setInput((p) => ({ ...p, igasMaPerAh: e.target.value === '' || !Number.isFinite(v) ? undefined : v })); }}
                  className="w-full rounded-md border bg-surface-base px-2 py-1.5 tabular-nums"
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                />
              </Field>
            )}
            <Field label="Room volume (m³)">
              <NumberInput value={input.roomVolumeM3} step={1} onChange={(v) => setInput((p) => ({ ...p, roomVolumeM3: v }))} />
            </Field>
            <Field label="Ambient (°C)">
              <NumberInput value={input.ambientC} step={1} onChange={(v) => setInput((p) => ({ ...p, ambientC: v }))} />
            </Field>
            <Field label="Clearance around bank (mm)">
              <NumberInput value={input.clearanceMm} step={10} onChange={(v) => setInput((p) => ({ ...p, clearanceMm: v }))} />
            </Field>
            <Toggle label="BMS installed" value={input.hasBms} onChange={(v) => setInput((p) => ({ ...p, hasBms: v }))} />
            <Toggle label="Smoke / heat alarm" value={input.hasSmokeAlarm} onChange={(v) => setInput((p) => ({ ...p, hasSmokeAlarm: v }))} />
            <Toggle label="Fire-rated separation" value={input.hasFireSeparation} onChange={(v) => setInput((p) => ({ ...p, hasFireSeparation: v }))} />
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <SectionHeading eyebrow="Screening" title="Fire-safety screening score" />
            <KPICard label="Screening score" value={result.score} unit="/100" status={sk} decimals={0} />
            <p className="mt-3 text-xs text-ink-secondary">
              {sk === 'success' && 'No major screening flags. This is not a compliance certificate: a qualified person inspects the room against the applicable codes and the battery maker’s manual.'}
              {sk === 'warning' && 'Several items must be closed before commissioning.'}
              {sk === 'danger' && 'Do not energise. Close the danger items first.'}
            </p>
          </Card>

          <Card>
            <SectionHeading eyebrow="Chemistry profile" title={result.chem.label} />
            <ul className="space-y-1 text-sm">
              <li><strong>Thermal runaway:</strong> {result.chem.runaway}</li>
              <li><strong>Hydrogen vent required:</strong> {result.chem.needsHydrogenVent ? 'YES' : 'No'}</li>
              <li><strong>Fire type (EN 2):</strong> {result.chem.fireClass}</li>
              <li><strong>Extinguishing:</strong> {result.chem.extinguisher}</li>
            </ul>
            <p className="mt-2 text-xs text-ink-muted">{result.chem.notes}</p>
          </Card>
        </div>
      </div>

      <Card>
        <SectionHeading eyebrow="Findings" title="Screening flags" />
        {result.risks.length === 0 ? (
          <p className="text-sm text-ink-muted">No risks at the current inputs. Re-score after commissioning.</p>
        ) : (
          <ul className="space-y-2">
            {result.risks.map((r, i) => {
              const p = statusPalette(r.severity);
              return (
                <li key={i} className="rounded-md border p-3" style={{ borderColor: p.border, background: p.bg }}>
                  <div className="text-sm font-semibold" style={{ color: p.fg }}>{r.title}</div>
                  <div className="text-xs text-ink-secondary">{r.detail}</div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <SectionHeading eyebrow="Reference" title="Fire classes and extinguishers (EN 2)" caption="One system on this page: the European EN 2 letters. Electrical fires have no EN 2 letter — never use water on live equipment." />
          <SampleBadge />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border-subtle)' }}>
                <th className="py-2 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Class</th>
                <th className="py-2 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Fuel</th>
                <th className="py-2 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Use</th>
                <th className="py-2 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">Avoid</th>
              </tr>
            </thead>
            <tbody className="text-ink-secondary">
              {[
                ['A', 'Solids: wood, paper, cloth',             'Water, foam, ABC dry powder',               '—'],
                ['B', 'Flammable liquids: petrol, diesel, oil', 'Foam, CO₂, dry powder',                     'Water jet (spreads fuel)'],
                ['C', 'Flammable gases (e.g. hydrogen, LPG)',   'Isolate the gas supply; dry powder',        'Extinguishing a gas fire before isolating it'],
                ['D', 'Combustible metals (e.g. magnesium, lithium METAL) — not lithium-ion batteries', 'Special metal-fire powder', 'Water, foam, CO₂'],
                ['F', 'Cooking oils and fats',                   'Wet chemical',                              'Water (boil-over)'],
                ['—', 'Electrical equipment while energised (no EN 2 letter)', 'CO₂ or dry powder; isolate first', 'Water or foam on live equipment'],
                ['—', 'Lithium-ion batteries (no EN 2 letter)', 'Isolate if safe; cool with large amounts of water per the battery maker’s emergency guide', 'Relying on CO₂ / powder alone (re-ignition)'],
              ].map((row) => (
                <tr key={row[0]} className="border-b" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  {row.map((c, i) => <td key={i} className="py-2 pr-3 align-top">{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ProOnly note="PPE & test thresholds — switch to Pro mode to view.">
        <Card>
          <SectionHeading eyebrow="Pro · PPE" title="PPE for battery work" />
          <ul className="grid gap-2 md:grid-cols-2 text-xs text-ink-secondary">
            <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Insulating gloves of the class for the system voltage (IEC 60903 / ASTM D120 Class 0: maximum use 1,000 V AC / 1,500 V DC)</li>
            <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Face shield and clothing with the arc rating the site’s arc-flash assessment requires</li>
            <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Acid-resistant apron (lead-acid only)</li>
            <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Insulated tools rated for the voltage</li>
            <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Emergency eyewash at the battery room (lead-acid electrolyte)</li>
            <li className="rounded border px-2 py-1" style={{ borderColor: 'var(--color-border-subtle)' }}>Lock-out / tag-out kit at the DC isolator</li>
          </ul>
        </Card>
      </ProOnly>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Confirm the SLD in{' '}
          <Link href="/hub/installation" className="text-ink-link">Installation Visualizer</Link>, schedule alarm tests in{' '}
          <Link href="/hub/maintenance" className="text-ink-link">Maintenance Planner</Link>, and pull symptoms in{' '}
          <Link href="/hub/diagnostics" className="text-ink-link">Diagnostics</Link>.
        </p>
      </Card>

      <HubConnectStrip active="/hub/safety" />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid grid-cols-[160px_1fr] items-center gap-2">
      <span className="text-ink-muted">{label}</span>
      {children}
    </label>
  );
}

function NumberInput({ value, onChange, step = 1 }: { value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <input
      type="number"
      value={value}
      step={step}
      onChange={(e) => onChange(Number(e.target.value) || 0)}
      className="w-full rounded-md border bg-surface-base px-2 py-1.5 tabular-nums"
      style={{ borderColor: 'var(--color-border-subtle)' }}
    />
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="grid grid-cols-[160px_1fr] items-center gap-2">
      <span className="text-ink-muted">{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4" />
    </label>
  );
}
