'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip, useHubAudience } from '@/components/hub/HubShell';
import { DcCableCalculator, type DcCablePreset } from '@/components/hub/EngineeringCalculators';

/**
 * Installation Visualizer — example single-line diagrams for three common architectures, with the
 * battery cable and fuse calculated (not looked up) and the earthing / surge-protection points a
 * customer should see in the design.
 *
 * Changed 2026-12-06 (audit C7 and the earth-resistance inconsistency), with reasons:
 *  - The "minimum copper sizing" strings ("10 mm² Cu battery" for 5 kW at 48 V, about 116 A;
 *    "25 mm² Cu battery" for 3 × 8 kW, about 555 A) would overheat. Withdrawn; the battery cable
 *    and fuse now come from lib/hub/dcCable.ts (I = P ÷ (V × η), device ≥ 1.25 I, IEC 60364-5-52
 *    ampacity with ambient and grouping derating, voltage drop), pre-filled from the architecture.
 *    The other cable sizes in the strings had no stated load or method, so they are not shown.
 *  - The earth-resistance "targets" (≤ 5 / 2 / 1 Ω) disagreed with the other hub tools (2, 5, 10 Ω)
 *    and no source was held. Withdrawn: the designer sets the target for the earthing system.
 *  - The ventilation "air-flow targets" (80 / 350 / 1200 CFM) had no room size or method.
 *    Withdrawn; the Safety module calculates battery-room ventilation from the room and battery.
 *  - Product make names in the stage notes, and the Pro "site capacity" bar (a fixed × 1.4 of the
 *    load, not a measurement), are removed.
 */

type Arch = 'residential' | 'sme' | 'datacentre';

interface Stage { id: string; label: string; rating: string; note: string; critical: boolean }

interface Architecture {
  id: Arch;
  label: string;
  caption: string;
  stages: Stage[];
  spd: string;
  /** Battery-to-inverter cable pre-fill; null where the battery belongs to a UPS (the UPS maker specifies it). */
  dcCable: DcCablePreset | null;
}

const ARCHS: Architecture[] = [
  {
    id: 'residential',
    label: 'Residential 5 kW hybrid',
    caption: 'Single-phase 230 V, hybrid inverter, lithium battery, 3 kWp PV.',
    stages: [
      { id: 'utility',  label: 'Utility supply',            rating: '230 V',          note: 'Utility service drop',                    critical: true  },
      { id: 'meter',    label: 'kWh meter + main isolator', rating: 'per utility',    note: 'Sealed by the utility',                   critical: true  },
      { id: 'spd1',     label: 'Surge protection',          rating: 'Type 2',         note: 'In the main distribution board',          critical: true  },
      { id: 'changeover', label: 'Manual changeover',       rating: 'to suit load',   note: 'Bypass for inverter service',             critical: false },
      { id: 'inverter', label: 'Hybrid inverter',           rating: '5 kW · 48 V',    note: 'Single unit',                             critical: true  },
      { id: 'battery',  label: 'Lithium battery',           rating: '48 V class · BMS', note: 'Fused at the battery end',              critical: true  },
      { id: 'pv',       label: 'PV array',                  rating: '3 kWp',          note: 'DC isolator at the inverter',             critical: false },
      { id: 'subdb',    label: 'Backed-up sub-board',       rating: 'to suit load',   note: 'Lighting, sockets, fridge',               critical: true  },
    ],
    spd: 'Type 2 at the main board (Type 1 + 2 where there is a direct-strike risk)',
    dcCable: { inverterKw: '5', batteryType: 'lfp', inverters: '1', oneWayM: '3' },
  },
  {
    id: 'sme',
    label: 'SME 24 kW hybrid + generator',
    caption: 'Three-phase 400 V, three paralleled 8 kW inverters, lithium, 15 kWp PV, standby generator.',
    stages: [
      { id: 'utility',   label: 'Utility supply',          rating: '400 V three-phase', note: 'Earthing system per the utility',      critical: true  },
      { id: 'spd1',      label: 'Surge protection',        rating: 'Type 1 + 2',     note: 'Service entrance',                         critical: true  },
      { id: 'ats',       label: 'ATS (generator transfer)', rating: '≥ generator full-load current', note: '4-pole where the neutral is switched', critical: true },
      { id: 'genset',    label: 'Standby generator',       rating: 'sized to the load', note: 'Automatic mains-failure start',         critical: true  },
      { id: 'inverter',  label: 'Inverter bank',           rating: '3 × 8 kW · 48 V', note: 'Paralleled, one per phase or per maker',  critical: true  },
      { id: 'battery',   label: 'Lithium rack',            rating: '48 V class · BMS', note: 'One fused cable pair per inverter',      critical: true  },
      { id: 'pv',        label: 'PV array',                rating: '15 kWp',         note: 'Strings per the inverter’s MPPT limits',   critical: false },
      { id: 'critdb',    label: 'Critical board',          rating: 'to suit load',   note: 'Servers, cold room, security',             critical: true  },
      { id: 'noncritdb', label: 'Non-critical board',      rating: 'to suit load',   note: 'Air-conditioning, kettles, lifts',         critical: false },
    ],
    spd: 'Type 1 + 2 at the service entrance; Type 2 at sub-boards far from it',
    dcCable: { inverterKw: '8', batteryType: 'lfp', inverters: '3', oneWayM: '3' },
  },
  {
    id: 'datacentre',
    label: 'Small data centre, 2N UPS',
    caption: 'Three-phase 400 V, two independent UPS trains, lithium, two generators, no PV.',
    stages: [
      { id: 'utility',  label: 'Utility A + B feeds',      rating: '400 V three-phase', note: 'Diverse routes where available',        critical: true  },
      { id: 'spd1',     label: 'Surge protection (per feed)', rating: 'Type 1 + 2',   note: 'Service entrance',                        critical: true  },
      { id: 'ats',      label: 'ATS A / ATS B',            rating: '≥ generator full-load current', note: 'One per train',              critical: true  },
      { id: 'genset',   label: 'Two standby generators',   rating: 'sized to the load', note: 'Fuel autonomy as the client requires',   critical: true  },
      { id: 'ups',      label: '2N UPS trains',            rating: 'each ≥ the full critical load', note: 'Online double-conversion', critical: true  },
      { id: 'battery',  label: 'UPS battery per train',    rating: 'runtime to client spec', note: 'Cabling per the UPS maker',          critical: true  },
      { id: 'pdu',      label: 'Rack PDUs A + B',          rating: 'per rack',       note: 'Each rack fed from both trains',           critical: true  },
      { id: 'cooling',  label: 'Precision cooling',        rating: 'to the heat load', note: 'Its own supply design',                  critical: true  },
    ],
    spd: 'Type 1 + 2 on each feed at the service entrance; Type 2 / 3 near the UPS inputs',
    dcCable: null,
  },
];

export default function InstallationClient() {
  const { audience } = useHubAudience();
  const [archId, setArchId] = React.useState<Arch>('residential');
  const arch = ARCHS.find((a) => a.id === archId) ?? ARCHS[0];

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Step 1"
          title="Pick the architecture"
          caption="Three example architectures. Each drives the diagram and the battery cable calculation below."
        />
        <div className="flex flex-wrap gap-2">
          {ARCHS.map((a) => {
            const on = a.id === archId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setArchId(a.id)}
                aria-pressed={on}
                className="rounded-md border px-3 py-2 text-left text-xs"
                style={{
                  borderColor: on ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)',
                  background: on ? 'var(--color-brand-blue)' : 'var(--color-surface-base)',
                  color: on ? '#fff' : 'var(--color-text-primary)',
                  minWidth: 220,
                }}
              >
                <div className="mt-0.5 text-sm font-semibold tracking-tight">{a.label}</div>
                <div className="mt-1 text-xs opacity-90">{a.caption}</div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <SectionHeading eyebrow="Single-line diagram" title={arch.label} caption={arch.caption} />
          <SampleBadge label="Example architecture, not a design" />
        </div>
        <div className="overflow-x-auto">
          <ol className="flex min-w-max items-stretch gap-2">
            {arch.stages.map((s, i) => (
              <React.Fragment key={s.id}>
                <li
                  className="flex w-44 flex-col rounded-lg border bg-surface-base p-3 shadow-sm"
                  style={{ borderColor: s.critical ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)' }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    Stage {i + 1}{s.critical ? ' · critical' : ''}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold tracking-tight">{s.label}</div>
                  <div className="mt-1 font-mono text-xs text-ink-secondary">{s.rating}</div>
                  <div className="mt-auto pt-1 text-xs text-ink-muted">{s.note}</div>
                </li>
                {i < arch.stages.length - 1 && <div aria-hidden className="flex items-center text-ink-muted">→</div>}
              </React.Fragment>
            ))}
          </ol>
        </div>
      </Card>

      {arch.dcCable ? (
        <DcCableCalculator key={arch.id} preset={arch.dcCable} title={`Battery cable and fuse for the ${arch.label.toLowerCase()}`} />
      ) : (
        <Card>
          <SectionHeading eyebrow="DC cable" title="UPS battery cabling" />
          <p className="text-sm text-ink-secondary">
            A UPS battery string runs at the UPS’s own DC voltage, and its cable, fuse and breaker sizes are set by the UPS maker’s installation manual. Use the battery cable calculator on the{' '}
            <Link href="/hub/solar-ups" className="text-ink-link">Solar &amp; UPS page</Link> for inverter battery banks.
          </p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <SectionHeading eyebrow="Earthing" title="Electrode resistance" />
          <p className="text-sm text-ink-secondary">
            There is no single figure for every site. The designer sets the target from the earthing system (TN-S, TN-C-S or TT), the residual-current devices used and the utility’s requirement, and the design should state it.
            The installer measures the electrode with a fall-of-potential (three-pole) earth tester at commissioning, records the reading against the target, and re-tests it at each service.
          </p>
        </Card>

        <Card>
          <SectionHeading eyebrow="Surge protection" title="SPD types" />
          <div className="rounded-lg border bg-surface-base p-3 text-sm" style={{ borderColor: 'var(--color-border-subtle)' }}>
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Typical for this example</div>
            <div className="mt-1 font-semibold">{arch.spd}</div>
          </div>
          <p className="mt-3 text-xs text-ink-secondary">
            Type 1 where a direct lightning strike is possible (overhead lines, a lightning protection system, exposed sites). Type 2 in the main board. Type 3 close to sensitive equipment that is far from the Type 2. PV strings need DC-rated SPDs. The lightning risk assessment decides.
          </p>
        </Card>

        <Card>
          <SectionHeading eyebrow="Battery room" title="Ventilation" />
          <p className="text-sm text-ink-secondary">
            Lead-acid batteries give off hydrogen on charge and need high-level ventilation; lithium needs heat removal. Calculate the air flow for your room and battery in{' '}
            <Link href="/hub/safety" className="text-ink-link">Safety &amp; Fire</Link>.
          </p>
        </Card>
      </div>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          {audience === 'client' ? 'Show this diagram to your installer before signing the quote, and ask for their single-line diagram with every cable size and breaker rating.' : 'Pair the diagram with'}{' '}
          <Link href="/hub/quote-audit" className="text-ink-link">Quotation Audit</Link>,{' '}
          <Link href="/hub/verifier" className="text-ink-link">Combination Verifier</Link>{' '}and{' '}
          <Link href="/hub/safety" className="text-ink-link">Safety &amp; Fire</Link> to confirm the proposal includes every stage shown above.
        </p>
      </Card>

      <HubConnectStrip active="/hub/installation" />
    </div>
  );
}
