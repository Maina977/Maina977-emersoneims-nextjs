/**
 * Installation calculator on /generators/installation. Rewritten 2026-12-19 on the shared engine
 * (lib/generators/desk/installation). The version before it asked eight questions, used a cable table that matched no
 * standard, and answered one 300 mm² cable for any large set instead of cables in parallel.
 */
import { InstallationCalculator } from './desk/GeneratorDesk';

export default function GeneratorInstallationSizer() {
  return (
    <section id="installation-sizer" className="border-t border-white/5 bg-gradient-to-b from-black via-slate-950 to-black py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="mb-8 text-center text-3xl font-bold text-emerald-300 md:text-4xl">Size your installation</h2>
        <InstallationCalculator />
      </div>
    </section>
  );
}
