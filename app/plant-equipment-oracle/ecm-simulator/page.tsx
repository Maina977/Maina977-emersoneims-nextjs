import type { Metadata } from 'next';
import Link from 'next/link';
import EcmSimulator from '@/components/plant-oracle/ecm-simulator/EcmSimulator';
import { FAULTS, SENSORS, SENSOR_BY_ID, SYSTEM_EFFECT, CLEAR_RULES, CLEAR_METHODS } from '@/lib/plant-oracle/ecmSim';
import { getStats } from '@/lib/plant-oracle/coverage';

/**
 * ECM fault simulator (owner brief 19 Dec 2026). Its own page so the main Plant Oracle page stays inside its
 * HTML budget. The explanations, the fault list and the clearing guide are server-rendered (readable with no
 * JavaScript); the live simulator hydrates on top. SIMULATE ONLY (owner decision 19 Dec).
 */
export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/plant-equipment-oracle/ecm-simulator' },
  title: 'ECM Fault Code Simulator and Code Clearing',
  description:
    'Live diesel engine ECM simulator: introduce faults, read and clear active and stored codes, test sensors with a multimeter, watch the gauges, derate and shutdown, with drawings for every code.',
  robots: { index: true, follow: true },
  category: 'engineering',
};

export const revalidate = false;

function fmt(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function EcmSimulatorPage() {
  const stats = getStats();
  const codes = new Set(FAULTS.flatMap((f) => f.expect.map((e) => `${e.spn}-${e.fmi}`)));
  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      <div className="eims-shell py-0">
        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li><li>/</li>
            <li><Link href="/plant-equipment-oracle" className="hover:text-white">Plant &amp; Equipment Oracle</Link></li><li>/</li>
            <li className="text-white">ECM fault simulator</li>
          </ol>
        </nav>

        <header className="mb-8">
          <div className="inline-block px-4 py-1 rounded-full bg-amber-400/10 text-amber-400 text-sm mb-4">Free &middot; no signup &middot; training simulator</div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-white via-amber-200 to-amber-400 bg-clip-text text-transparent">ECM fault simulator</h1>
          <p className="text-lg text-gray-300 max-w-3xl mb-3">
            A live diesel engine and its engine control module (ECM). Put a fault into a sensor, a wire, an injector,
            the fuel or cooling system, the exhaust aftertreatment or the CAN bus, and watch what the ECM does: the gauges,
            the check-engine lamps, the power limit and the shutdown. Then find the fault with the multimeter and the
            sensor reader, repair it, and clear the codes from the machine&apos;s display or a service tool, with the same
            rules a real ECM follows.
          </p>
          <p className="text-gray-400 max-w-3xl mb-3">
            Type any fault code or question into the box below. It decodes any SPN and FMI pair, the maker codes,
            P-codes and blink codes in our checked library ({fmt(stats.codes)} codes across {stats.brands} brands), and every answer comes with
            drawings: the circuit and its test points, what the fault means for the whole machine, and how to erase it.
          </p>
          <p className="text-sm text-amber-200/80 max-w-3xl">
            Simulator only: nothing on this page connects to a machine. To read and clear codes on a real machine, use
            the <Link href="/plant-equipment-oracle#machine-reader" className="underline">machine diagnostic reader</Link> with a USB-CAN adapter.
            Thresholds, sensor curves, resistances and times here are illustrative training values, and time runs faster
            than on a real engine; each engine&apos;s own values are in its manual.
          </p>
        </header>

        <EcmSimulator />

        <section className="mt-12 space-y-4" aria-labelledby="faults-h">
          <h2 id="faults-h" className="text-2xl font-bold">The {FAULTS.length} faults in the simulator</h2>
          <p className="text-gray-400 max-w-3xl">{SENSORS.length} sensors, actuators and circuits, {codes.size} different codes. Every code the simulator raises appears in the engine makers&apos; lists we hold.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-fault-table>
              <thead><tr className="text-left text-gray-400"><th className="pr-3 py-1">Fault</th><th className="pr-3">System</th><th className="pr-3">Codes the ECM sets</th><th>Repair</th></tr></thead>
              <tbody>{FAULTS.map((f) => (
                <tr key={f.id} className="border-t border-white/10">
                  <td className="pr-3 py-1">{f.title}</td>
                  <td className="pr-3">{SYSTEM_EFFECT[SENSOR_BY_ID[f.sensor].system].system}</td>
                  <td className="pr-3 font-mono">{f.expect.map((e) => `SPN ${e.spn} FMI ${e.fmi}`).join(', ')}</td>
                  <td>{f.repair}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        <section className="mt-12 space-y-4" aria-labelledby="clear-h">
          <h2 id="clear-h" className="text-2xl font-bold">How to clear fault codes on a real machine</h2>
          <ol className="list-decimal ml-6 space-y-1 text-gray-300 max-w-3xl">{CLEAR_RULES.map((r, i) => <li key={i}>{r}</li>)}</ol>
          <div className="grid gap-4 md:grid-cols-3">
            {CLEAR_METHODS.map((m) => (
              <div key={m.method} className="rounded border border-white/10 p-4">
                <h3 className="font-semibold mb-2">{m.method}</h3>
                <ol className="list-decimal ml-5 text-sm text-gray-300 space-y-1">{m.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 space-y-3" aria-labelledby="systems-h">
          <h2 id="systems-h" className="text-2xl font-bold">What a fault means for the whole machine</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {Object.values(SYSTEM_EFFECT).map((e) => (
              <div key={e.system} className="rounded border border-white/10 p-4">
                <h3 className="font-semibold">{e.system}</h3>
                <p className="text-sm text-gray-400">{e.meaning}</p>
                <p className="text-sm text-gray-300 mt-1">{e.risk}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded border border-white/10 p-4">
          <h2 className="text-xl font-bold mb-2">Need the fault found on site?</h2>
          <p className="text-gray-300">EmersonEIMS engineers diagnose and repair engine and machine control faults across Kenya. <Link href="/plant-equipment-oracle#contact-section" className="text-amber-300 underline">Request a quotation</Link> with the machine make, model and the codes on its display.</p>
        </section>
      </div>
    </div>
  );
}
