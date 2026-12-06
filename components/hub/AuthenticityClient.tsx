'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, HubConnectStrip } from '@/components/hub/HubShell';
import { StatusBar, statusPalette, type StatusKey } from '@/components/charts/dataviz';

/**
 * Authenticity checklist — buyer-facing. Turns "is this the unit on my invoice?" into a list of
 * checks the buyer records as passed, failed or not yet checked.
 *
 * 2026-12-06 audit (M12): the previous version attached invented "verification risk" percentages
 * (22 % / 18 % / 8 % / 6 %) and brand-specific claims (seal designs, serial prefixes, weights) to four
 * named manufacturers, scored the checklist with made-up weights, and with nothing ticked told the
 * buyer to "Reject the unit". It is now a generic checklist per equipment category: no brand names,
 * no scores, and the verdict comes only from what the buyer recorded.
 */

export type CheckState = 'pass' | 'fail' | 'unknown';

interface CheckItem { id: string; title: string; detail: string }

export type Category = 'inverter' | 'battery' | 'panel' | 'ups';

const COMMON_END: CheckItem[] = [
  { id: 'invoice', title: 'Invoice from an authorised distributor', detail: 'Ask the seller which authorised distributor supplied the unit, and check that name on the manufacturer’s official website.' },
  { id: 'warranty', title: 'Warranty registered in your name', detail: 'Register the serial yourself where the manufacturer allows it; keep the confirmation.' },
];

export const CHECKLISTS: Record<Category, { label: string; items: CheckItem[]; cautions: string[] }> = {
  inverter: {
    label: 'Inverter',
    items: [
      { id: 'serial', title: 'Serial number matches label, carton and invoice', detail: 'The serial on the unit’s rating label, the carton and the invoice must be identical.' },
      { id: 'lookup', title: 'Serial or warranty lookup on the manufacturer’s website', detail: 'Where the manufacturer offers a lookup, it should return the same model.' },
      { id: 'rating', title: 'Rating label matches the data sheet', detail: 'Model, continuous power, battery voltage and PV input limits on the label match the published data sheet.' },
      { id: 'firmware', title: 'Display / app shows the expected model and firmware', detail: 'The model reported by the unit itself matches the label.' },
      ...COMMON_END,
    ],
    cautions: ['Rating label missing, re-printed or covered', 'Model reported by the unit differs from the label', 'Price far below the market for the same model with no explanation'],
  },
  battery: {
    label: 'Battery',
    items: [
      { id: 'serial', title: 'Serial numbers match labels, cartons and invoice', detail: 'Every module’s serial is recorded and matches its carton and the invoice.' },
      { id: 'lookup', title: 'Serial or warranty lookup on the manufacturer’s website', detail: 'Where offered, the lookup returns the same model and capacity.' },
      { id: 'bms', title: 'BMS communicates with the inverter (lithium)', detail: 'State of charge, voltage and current appear on the inverter after the battery is connected with the protocol the inverter maker lists for it.' },
      { id: 'capacity', title: 'Label capacity and voltage match the data sheet', detail: 'Ah, kWh and nominal voltage on the label agree with the published data sheet; weight is close to the data-sheet weight.' },
      ...COMMON_END,
    ],
    cautions: ['Modules delivered without original cartons', 'Labels with different fonts or capacities between modules', 'BMS software does not match the manufacturer’s published app'],
  },
  panel: {
    label: 'Solar panel',
    items: [
      { id: 'serial', title: 'Serial on the frame and back-sheet label match', detail: 'Both serials, and the pallet list, agree.' },
      { id: 'flash', title: 'Flash-test data supplied', detail: 'Per-module test data (Pmax, Voc, Isc) for the delivered serials.' },
      { id: 'certs', title: 'Certification marks name the certifier', detail: 'The label names the test body and the IEC 61215 / IEC 61730 certificates; ask for the certificate copies.' },
      { id: 'condition', title: 'No visible damage', detail: 'No cracked glass, chipped frames, burn marks or delamination.' },
      ...COMMON_END,
    ],
    cautions: ['Re-strapped pallets or mixed power classes on one pallet', 'Label power differs from the invoice', 'Visible micro-cracks or snail trails'],
  },
  ups: {
    label: 'UPS',
    items: [
      { id: 'serial', title: 'Serial matches label, carton and invoice', detail: 'Identical serial on the unit, carton and invoice.' },
      { id: 'lookup', title: 'Serial or warranty lookup on the manufacturer’s website', detail: 'Where offered, it returns the same model and rating.' },
      { id: 'rating', title: 'VA and W ratings on the label match the data sheet', detail: 'Many UPS are rated in VA with a lower W figure; both must match the data sheet.' },
      { id: 'battery', title: 'Batteries are the type and capacity the data sheet states', detail: 'Check the battery labels inside or in the external cabinet.' },
      ...COMMON_END,
    ],
    cautions: ['Battery blocks of a different capacity than the data sheet', 'Rating label missing or altered', 'Unit will not show its own model or serial'],
  },
};

export interface ChecklistVerdict { key: StatusKey; text: string; passed: number; failed: number; unchecked: number }

/** The verdict comes only from what the buyer recorded; nothing ticked is never a rejection. */
export function checklistVerdict(states: CheckState[]): ChecklistVerdict {
  const passed = states.filter((s) => s === 'pass').length;
  const failed = states.filter((s) => s === 'fail').length;
  const unchecked = states.length - passed - failed;
  if (failed > 0) return { key: 'danger', passed, failed, unchecked, text: `${failed} check${failed === 1 ? '' : 's'} failed. Do not accept or commission the unit until the supplier explains each failure in writing.` };
  if (states.length === 0 || passed === 0) return { key: 'info', passed, failed, unchecked, text: 'Nothing checked yet. Work through the list when the equipment is delivered.' };
  if (unchecked > 0) return { key: 'warning', passed, failed, unchecked, text: `${passed} passed, ${unchecked} not yet checked. Finish the list before accepting delivery.` };
  return { key: 'success', passed, failed, unchecked, text: 'All listed checks passed. Record the serial numbers and keep the invoice. This lowers the risk; it is not a guarantee of authenticity.' };
}

export default function AuthenticityClient() {
  const [cat, setCat] = React.useState<Category>('inverter');
  const list = CHECKLISTS[cat];
  const [states, setStates] = React.useState<Record<string, CheckState>>({});
  React.useEffect(() => { setStates({}); }, [cat]);
  const stateOf = (id: string): CheckState => states[id] ?? 'unknown';
  const verdict = checklistVerdict(list.items.map((i) => stateOf(i.id)));
  const vp = statusPalette(verdict.key);

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Step 1"
          title="What are you checking?"
          caption="A generic checklist per equipment type. It names no brand: the manufacturer’s own website and documents are the reference."
        />
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CHECKLISTS) as Category[]).map((k) => {
            const on = k === cat;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setCat(k)}
                aria-pressed={on}
                className="rounded-md border px-3 py-2 text-left text-sm font-semibold"
                style={{
                  borderColor: on ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)',
                  background: on ? 'var(--color-brand-blue)' : 'var(--color-surface-base)',
                  color: on ? '#fff' : 'var(--color-text-primary)',
                  minWidth: 140,
                }}
              >
                {CHECKLISTS[k].label}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <SectionHeading
            eyebrow="Step 2"
            title="Checklist"
            caption="Mark an item only after you have physically seen or tested it."
          />
          <ul className="space-y-2">
            {list.items.map((s) => {
              const st = stateOf(s.id);
              const p = statusPalette(st === 'pass' ? 'success' : st === 'fail' ? 'danger' : 'info');
              return (
                <li key={s.id} className="rounded-md border p-3"
                    style={{ borderColor: p.border, background: st === 'unknown' ? 'transparent' : p.bg }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold" style={{ color: st === 'unknown' ? undefined : p.fg }}>{s.title}</div>
                      <div className="mt-0.5 text-xs text-ink-secondary">{s.detail}</div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {(['pass', 'fail', 'unknown'] as const).map((opt) => {
                        const on = st === opt;
                        const c = statusPalette(opt === 'pass' ? 'success' : opt === 'fail' ? 'danger' : 'info').solid;
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={on}
                            aria-label={`${s.title}: ${opt === 'unknown' ? 'not checked' : opt}`}
                            onClick={() => setStates((prev) => ({ ...prev, [s.id]: opt }))}
                            className="rounded-md border px-2 py-1 text-xs font-semibold uppercase tracking-wider"
                            style={{ borderColor: on ? c : 'var(--color-border-subtle)', background: on ? c : 'transparent', color: on ? '#fff' : 'var(--color-text-secondary)' }}
                          >
                            {opt === 'unknown' ? 'not checked' : opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card>
            <SectionHeading eyebrow="Result" title="What your checks show" />
            <div className="rounded-md border p-3 text-sm" style={{ borderColor: vp.border, background: vp.bg, color: vp.fg }} data-testid="authenticity-verdict">
              {verdict.text}
            </div>
            <div className="mt-3 space-y-2">
              <StatusBar label="Checks passed" value={verdict.passed} max={list.items.length} unit="items"
                thresholds={{ warning: list.items.length * 0.6, success: list.items.length }} />
              <StatusBar label="Checks failed" value={verdict.failed} max={list.items.length} unit="items"
                thresholds={{ danger: 1, warning: 0.5, success: 0, invert: true }} />
            </div>
          </Card>

          <Card>
            <SectionHeading eyebrow="Reference" title="Where to check" />
            <p className="text-sm text-ink-secondary">
              Use the serial or warranty lookup and the distributor list on the manufacturer’s official website. Type the
              address yourself or find it through a search engine; do not rely on a link, QR code or phone number supplied by the seller.
            </p>
          </Card>

          <Card>
            <SectionHeading eyebrow="Watch out" title="Warning signs" />
            <ul className="space-y-1 text-sm text-ink-secondary">
              {list.cautions.map((rf) => (
                <li key={rf} className="flex items-start gap-2">
                  <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: statusPalette('warning').solid }} />
                  {rf}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Check what you were offered in{' '}
          <Link href="/hub/verifier" className="text-ink-link">Combination Verifier</Link> and{' '}
          <Link href="/hub/quote-audit" className="text-ink-link">Quotation Audit</Link>, and see{' '}
          <Link href="/hub/product-intelligence" className="text-ink-link">Product Intelligence</Link> for how to read a data sheet.
        </p>
      </Card>

      <HubConnectStrip active="/hub/authenticity" />
    </div>
  );
}
