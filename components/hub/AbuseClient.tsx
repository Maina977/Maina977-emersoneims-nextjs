'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, HubConnectStrip } from '@/components/hub/HubShell';
import { statusPalette } from '@/components/charts/dataviz';

/**
 * Misuse guide (rewritten 2026-12-06, audit M3).
 *
 * Withdrawn: the state-of-health curves, "expected life normal / abuse" years and "10-year cost
 * multiplier" for each scenario. None had a source, and one was wrong in kind: an unwashed PV
 * array was drawn ageing to 61 % health with a 12-year life, but soiling is a RECOVERABLE yield
 * loss that cleaning removes, not ageing. How fast equipment wears under misuse depends on the
 * product and the site, so the page now gives what can be said generally: what breaks, the
 * early warnings, and the habit that prevents it. Operating limits are the data sheet's.
 */

interface Scenario {
  id: string;
  title: string;
  caption: string;
  asset: string;
  whatHappens: string;
  recoverable: string;
  earlyWarnings: string[];
  instead: string[];
}

const SCENARIOS: Scenario[] = [
  {
    id: 'overdischarge',
    title: 'Running a battery below its low-voltage cut-off',
    asset: 'Battery (lithium or lead-acid)',
    caption: 'Overriding the BMS or inverter cut-off to get more evening hours.',
    whatHappens: 'Deep discharge beyond the maker’s limit causes permanent capacity loss. Lead-acid plates sulphate when left discharged; lithium cells driven too low can be damaged and the BMS may lock the battery out.',
    recoverable: 'Usually not fully recoverable. Lead-acid may partly recover with a controlled charge; damaged lithium cells do not.',
    earlyWarnings: ['Runtime getting shorter month by month', 'Voltage dropping sharply as soon as a load starts', 'BMS alarms or cell-imbalance warnings in the app'],
    instead: ['Keep the cut-off and depth of discharge at the battery data sheet values', 'Size the battery for the evening load instead of draining it', 'Recharge promptly after an outage'],
  },
  {
    id: 'no-protection',
    title: 'Running electronics with no surge or voltage protection',
    asset: 'Inverter / electronics',
    caption: 'No SPD and no voltage protection on a supply with surges and swings.',
    whatHappens: 'Surges and repeated over- or under-voltage stress power electronics: input stages, capacitors and control boards are the usual casualties.',
    recoverable: 'Board-level repair is sometimes possible; a surge can also destroy the unit outright.',
    earlyWarnings: ['Random restarts or alarms during voltage dips', 'Cooling fans running hard at light load', 'Failures clustered after storms or supply switching'],
    instead: ['Fit SPDs at the main board (and on PV DC lines)', 'Use the inverter’s or a separate under/over-voltage protection set to the equipment’s input range from its data sheet', 'Measure the supply first: see Power Quality'],
  },
  {
    id: 'undervolt',
    title: 'Running motors and pumps on low voltage',
    asset: 'Motors / pumps',
    caption: 'Letting the pump run through a brown-out.',
    whatHappens: 'At low voltage a loaded motor draws more current to deliver the same output, so the windings run hotter; insulation ages faster and can fail to earth.',
    recoverable: 'A burnt winding needs rewinding or a new motor.',
    earlyWarnings: ['Motor body hotter than usual', 'Overload trips or slow starting', 'Hum or rough running'],
    instead: ['Fit under-voltage and overload protection matched to the motor nameplate', 'Check the supply voltage at the motor terminals under load', 'Size cables so the voltage drop at start is acceptable'],
  },
  {
    id: 'dust',
    title: 'Leaving PV modules dirty',
    asset: 'PV modules',
    caption: 'Dust, bird droppings or leaves left on the array.',
    whatHappens: 'Soiling cuts the light reaching the cells, so energy yield falls; this is a loss you get back by cleaning, not ageing. Heavy, uneven dirt (a dropping covering a cell) can make that cell run hot.',
    recoverable: 'Yes: cleaning restores the yield lost to soiling. Hot spots that have already damaged a cell are not recoverable.',
    earlyWarnings: ['Daily yield falling against the same sunny days last month', 'Visible patchy dirt or droppings', 'A thermal image showing single hot cells'],
    instead: ['Clean as often as your site’s yield data shows it pays', 'Clean with water and a soft brush, from the ground or with fall protection, never by standing on modules', 'Follow the module maker’s cleaning instructions'],
  },
];

export default function AbuseClient() {
  const [id, setId] = React.useState<string>(SCENARIOS[0].id);
  const s = SCENARIOS.find((x) => x.id === id)!;
  const warn = statusPalette('warning');
  const ok = statusPalette('success');

  return (
    <div className="space-y-6">
      <Card>
        <SectionHeading
          eyebrow="Pick a scenario"
          title="What happens if you ignore the rule?"
          caption="General engineering guidance. How quickly equipment wears depends on the product, the site and how far the limit is exceeded, so no life or cost figure is given."
        />
        <div className="grid gap-2 md:grid-cols-2">
          {SCENARIOS.map((x) => {
            const on = x.id === id;
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => setId(x.id)}
                aria-pressed={on}
                className="rounded-md border px-3 py-2 text-left text-xs"
                style={{
                  borderColor: on ? 'var(--color-brand-blue)' : 'var(--color-border-subtle)',
                  background: on ? 'var(--color-brand-blue)' : 'var(--color-surface-base)',
                  color: on ? '#fff' : 'var(--color-text-primary)',
                }}
              >
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-80">{x.asset}</div>
                <div className="mt-0.5 text-sm font-semibold tracking-tight">{x.title}</div>
                <div className="mt-1 text-xs opacity-90">{x.caption}</div>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionHeading eyebrow="What breaks" title="What actually happens" />
          <p className="text-sm text-ink-secondary">{s.whatHappens}</p>
          <p className="mt-2 text-sm text-ink-secondary"><strong>Can it be undone?</strong> {s.recoverable}</p>
        </Card>
        <Card>
          <SectionHeading eyebrow="Early warnings" title="Catch it before the failure" />
          <ul className="space-y-1 text-sm text-ink-secondary">
            {s.earlyWarnings.map((w) => (
              <li key={w} className="flex items-start gap-2">
                <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: warn.solid }} />
                {w}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <SectionHeading eyebrow="Do this instead" title="The habit that prevents it" caption="Limits come from the equipment's own data sheet and manual." />
        <ul className="space-y-1 text-sm text-ink-secondary">
          {s.instead.map((w) => (
            <li key={w} className="flex items-start gap-2">
              <span aria-hidden className="mt-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: ok.solid }} />
              {w}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionHeading eyebrow="Use this with" title="Connected workflow" />
        <p className="text-sm text-ink-secondary">
          Schedule the checks in the{' '}
          <Link href="/hub/maintenance" className="text-ink-link">Maintenance Planner</Link>, measure your supply in{' '}
          <Link href="/hub/power-quality" className="text-ink-link">Power Quality</Link>, and for a fault already present see the{' '}
          <Link href="/repair-centre/inverters" className="text-ink-link">inverter</Link> and{' '}
          <Link href="/repair-centre/solar" className="text-ink-link">solar</Link> repair guides.
        </p>
      </Card>

      <HubConnectStrip active="/hub/abuse" />
    </div>
  );
}
