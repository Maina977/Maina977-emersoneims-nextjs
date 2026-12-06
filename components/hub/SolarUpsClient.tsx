'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, SampleBadge, HubConnectStrip } from '@/components/hub/HubShell';
import { KPICard, Gauge, StatusBar, LockedChart } from '@/components/charts/dataviz';
import { UpsTopologyBoard } from '@/components/hub/cockpit/UpsTopologyBoard';
import { GRID_CO2_KG_PER_KWH } from '@/lib/solar/sizing';
import { upsRuntimeMinutes, UPS_RUNTIME_DOD } from '@/lib/hub/upsMath';
import EngineeringCalculators from '@/components/hub/EngineeringCalculators';

/**
 * Solar + UPS section pages — combined under one route with three tabs: the engineering
 * calculators (added 2026-12-06: battery bank, inverter with surge, DC cable and fuse, runtime
 * with Peukert, generator + solar fuel saving) and two example dashboards.
 *
 * Audit 2026-12-06 M6: the example dashboards read as live ("Today's generation", "Avoided CO₂
 * today", "Live UPS one-line", "Last 24 h") with no badge on most cards. Every card on them now
 * carries an example badge and the "live" / "today" wording is gone. The UPS topology cards' fixed
 * efficiency, transfer-time and kVA-band figures had no source and are replaced by how each
 * topology behaves.
 */

type Tab = 'calc' | 'solar' | 'ups';

const TAB_LABEL: Record<Tab, string> = { calc: 'Calculators', solar: 'Solar PV example', ups: 'UPS example' };

function ExampleNote({ what }: { what: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
      <SampleBadge label="Example site, not a measurement" />
      <span>{what}</span>
    </div>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

// PV generation (sample, kW). Audit 2026-11-26: the old curve summed to
// 898 kWh and peaked at 128 kW on a 120 kWp array while the card beside it
// said 540 kWh; it is scaled (× 540/898) so the curve, the card and the
// performance ratio agree: Σ = 540 kWh, peak 77 kW.
export const PV_GEN = [0,0,0,0,0,0,2,11,25,43,59,71,77,75,66,53,36,17,5,0,0,0,0,0];
// Site demand (sample, kW)
const SITE   = [82,78,75,72,70,71,84,110,132,145,158,162,160,158,154,150,148,156,168,162,142,122,104,92];

export default function SolarUpsClient() {
  const [tab, setTab] = React.useState<Tab>('calc');

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-md border" style={{ borderColor: 'var(--color-border-subtle)' }}>
        {(['calc', 'solar', 'ups'] as const).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`px-4 py-2 text-sm font-medium ${
              tab === t ? 'bg-surface-sunken text-ink-primary' : 'text-ink-secondary hover:bg-surface-sunken/60'
            }`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {tab === 'calc' ? <EngineeringCalculators /> : tab === 'solar' ? <SolarSection /> : <UpsSection />}

      <HubConnectStrip active="/hub/solar-ups" />
    </div>
  );
}

/* ────────── Solar PV ────────── */

function SolarSection() {
  const arrayKwp = 120;
  // Daily generation is the area under the example curve below (kWh = Σ kW × 1 h).
  const dailyKwh = PV_GEN.reduce((a, b) => a + b, 0);
  const performanceRatio = 0.81;
  // The repo's sourced Kenya grid factor (Climate Watch / KPLC 2023), the one
  // every other solar tool uses; 0.45 had no source and doubled the CO₂.
  const co2KgPerKwh = GRID_CO2_KG_PER_KWH;

  return (
    <>
      <ExampleNote what="A 120 kWp commercial array on one example day: how a monitoring dashboard should read, not your site. Use the Calculators tab for your own figures." />
      <div className="grid gap-3 md:grid-cols-4">
        <KPICard label="Array size (example)" value={arrayKwp} unit="kWp" />
        <KPICard label="Generation, example day" value={dailyKwh} unit="kWh" thresholds={{ danger: 200, warning: 350, success: 500 }} />
        <KPICard label="Performance ratio (example)" value={performanceRatio*100} unit="%" decimals={1} thresholds={{ danger: 65, warning: 75, success: 80 }} />
        <KPICard label="Avoided CO₂, example day" value={dailyKwh * co2KgPerKwh / 1000} unit="t" decimals={2} caption={`Grid factor ${co2KgPerKwh} kg/kWh (Kenya grid, Climate Watch / KPLC 2023)`} />
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <SectionHeading eyebrow="Profile" title="PV vs. site demand" caption="Example day, hourly" />
          <SampleBadge />
        </div>
        <LockedChart
          type="line"
          title="Generation and demand"
          unit="kW"
          decimals={0}
          labels={HOURS}
          series={[
            { label: 'PV generation', data: PV_GEN },
            { label: 'Site demand',   data: SITE },
          ]}
        />
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <SectionHeading eyebrow="String 1" title="String health" />
          <SampleBadge />
          <Gauge label="Isolation" value={12} min={0} max={20} unit="MΩ" decimals={1}
            thresholds={{ danger: 1, warning: 5, success: 10 }} />
        </Card>
        <Card>
          <SectionHeading eyebrow="String 2" title="String health" />
          <SampleBadge />
          <Gauge label="Isolation" value={0.62} min={0} max={20} unit="MΩ" decimals={2}
            thresholds={{ danger: 1, warning: 5, success: 10 }} />
        </Card>
        <Card>
          <SectionHeading eyebrow="Inverter" title="DC bus" />
          <SampleBadge />
          <Gauge label="DC voltage" value={538} min={400} max={600} unit="V DC" decimals={0}
            thresholds={{ danger: 460, warning: 500, success: 530 }} />
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <SectionHeading eyebrow="Sizing" title="PV sizing indicators" caption="Example values; replace with project-specific irradiance and load." />
          <SampleBadge />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <StatusBar label="Roof utilisation"       value={680} max={900} unit="m²" thresholds={{ success: 600, warning: 300, danger: 100 }} />
          <StatusBar label="Inverter loading ratio" value={1.18} max={1.4} unit=""  thresholds={{ success: 1.1, warning: 1.25, danger: 1.35 }} />
          <StatusBar label="Battery autonomy"       value={6}  max={12} unit="h"   thresholds={{ danger: 2, warning: 4, success: 8 }} />
          <StatusBar label="Self-consumption"       value={72} max={100} unit="%"  thresholds={{ danger: 30, warning: 50, success: 70 }} />
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Solar values on this tab are a sample site, not a measurement.{' '}
          Browse models in <Link href="/hub/product-intelligence" className="text-ink-link">Product Intelligence</Link>;
          run a full sizing in <Link href="/hub/simulator" className="text-ink-link">Smart Sizing</Link>.
        </p>
      </Card>
    </>
  );
}

/* ────────── UPS ────────── */

function UpsSection() {
  const ratedKva = 10;
  const loadKva = 4.1;
  const loadPct = (loadKva / ratedKva) * 100;
  const efficiency = 95.2;
  const batteryKwh = 1.4;
  const loadKw = loadKva * 0.9;
  // Same runtime rule as the UPS Live Lab (audit 2026-11-26: a fixed 14 min
  // was shown for a 1.4 kWh battery that gives about 19.5 min at this load).
  const runtimeMin = upsRuntimeMinutes(batteryKwh * 1000, loadKw * 1000, efficiency / 100, UPS_RUNTIME_DOD);

  return (
    <>
      <ExampleNote what="A 10 kVA online UPS on one example day. Use the runtime calculator on the Calculators tab, or the UPS Live Lab, for your own unit." />
      <div className="grid gap-3 md:grid-cols-4">
        <KPICard label="UPS rating (example)" value={ratedKva} unit="kVA" />
        <KPICard label="Load (example)" value={loadKva} unit="kVA" decimals={1} />
        <KPICard label="Load percentage"   value={loadPct}                  unit="%"   decimals={1}
          thresholds={{ warning: 70, danger: 90, invert: true }} />
        <KPICard label="Efficiency (example)" value={efficiency}               unit="%"   decimals={1}
          thresholds={{ danger: 88, warning: 92, success: 94 }} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <SectionHeading eyebrow="Trend" title="Load profile" caption="Example day, hourly" />
            <SampleBadge />
          </div>
          <LockedChart
            type="line"
            title="UPS load"
            unit="kVA"
            decimals={1}
            labels={HOURS}
            series={[{ label: 'Load', data: SITE.map(v => +(v / 32).toFixed(2)) }]}
          />
        </Card>

        <Card>
          <SectionHeading eyebrow="Battery" title="Backup capacity" />
          <SampleBadge />
          <div className="space-y-4">
            <Gauge label="State of charge" value={84} min={0} max={100} unit="%" decimals={0}
              thresholds={{ danger: 20, warning: 40, success: 80 }} />
            <StatusBar label="Autonomy at the example load" value={Math.round(runtimeMin)} max={30} unit="min"
              thresholds={{ danger: 5, warning: 10, success: 15 }} />
            <StatusBar label="Battery age" value={2.8} max={5} unit="years"
              thresholds={{ warning: 3, danger: 4.5, invert: true }} />
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <SectionHeading
            eyebrow="Schematic"
            title="UPS one-line (example)"
            caption="Schematic drawn from the example values above: mains, rectifier, DC bus, battery, inverter, bypass and load."
          />
          <SampleBadge />
        </div>
        <UpsTopologyBoard
          state={{
            mainsPresent: true,
            upsCount: 1,
            upsCapacityKw: ratedKva * 0.9,
            loadKw,
            inputKw: loadKw / (efficiency / 100),
            outputKw: loadKw,
            batteryKwh,
            runtimeMin,
            overloaded: loadPct > 100,
            highLoad: loadPct > 85,
            topologyLabel: 'Online double-conversion',
          }}
        />
        <p className="mt-2 text-xs text-ink-muted">
          For a fully driveable schematic — add UPS units, change loads, drop the mains —
          open the <Link href="/hub/ups-lab" className="text-ink-link">UPS Live Lab</Link>.
        </p>
      </Card>

      <Card>
        <SectionHeading eyebrow="Topology" title="Choose the right UPS" />
        <div className="grid gap-3 md:grid-cols-3">
          <TopologyCard title="Standby (offline)" tag="Small loads"
            spec="The load runs on mains; on a failure it switches to battery with a short break. Suits single PCs and small loads that tolerate it." />
          <TopologyCard title="Line-interactive" tag="Offices, branches"
            spec="Adds voltage regulation (boost / buck) without using the battery; still switches with a short break on a failure." />
          <TopologyCard title="Double-conversion online" tag="Critical loads"
            spec="The inverter feeds the load all the time, so there is no break when mains fails and the output is regenerated. The choice for servers, medical and process loads; check its efficiency on the data sheet." />
        </div>
      </Card>

      <p className="text-xs text-ink-muted">
        UPS values are an example. Autonomy assumes {Math.round(UPS_RUNTIME_DOD * 100)} % of the battery usable at the
        UPS efficiency, before high-rate losses. Specify model and battery string in
        {' '}<Link href="/hub/product-intelligence" className="text-ink-link">Product Intelligence</Link> and
        confirm autonomy in <Link href="/hub/simulator" className="text-ink-link">Smart Sizing</Link>.
      </p>
    </>
  );
}

function TopologyCard({ title, tag, spec }: { title: string; tag: string; spec: string }) {
  return (
    <div
      className="rounded-md border bg-surface-base p-3"
      style={{ borderColor: 'var(--color-border-subtle)' }}
    >
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold">{title}</span>
        <span className="status-chip status-chip--neutral">{tag}</span>
      </div>
      <p className="mt-1 text-xs text-ink-muted">{spec}</p>
    </div>
  );
}
