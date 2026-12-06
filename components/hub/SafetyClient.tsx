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

  // 2. Ventilation for lead-acid
  const requiredCfm = chem.needsHydrogenVent ? Math.max(50, i.bankKwh * 6) : Math.max(30, i.bankKwh * 2);
  // 4 air changes per hour of the room volume is m³/h, not CFM: convert
  // (1 CFM = 1.699 m³/h). Audit 2026-11-26: the m³/h figure was shown and
  // compared as CFM, overstating the room's ventilation 1.7x, so an
  // under-ventilated lead-acid room could pass the hydrogen check.
  const roomCfm = (i.roomVolumeM3 * ROOM_AIR_CHANGES_PER_HOUR) / M3H_PER_CFM;
  if (chem.needsHydrogenVent && roomCfm < requiredCfm) {
    risks.push({ severity: 'danger', title: 'Insufficient hydrogen ventilation', detail: `Need ≥ ${formatValue(requiredCfm, { unit: 'CFM' })} (screening rule; IEC 62485-2 gives the exact figure for the charger and cells); room provides ≈ ${formatValue(roomCfm, { unit: 'CFM' })} at an assumed ${ROOM_AIR_CHANGES_PER_HOUR} air changes per hour.` });
  } else if (!chem.needsHydrogenVent && i.ambientC > 35 && roomCfm < requiredCfm) {
    risks.push({ severity: 'warning', title: 'Heat-removal ventilation low', detail: `Ambient ${i.ambientC} °C — increase ACH or add forced ventilation.` });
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
