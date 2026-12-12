import type { Metadata } from 'next';
import Link from 'next/link';
import Machine3D from '@/components/plant-oracle/Machine3D';
import { ALL_MODELS } from '@/lib/plant-oracle/three/all';
import { SYSTEM_LABEL } from '@/lib/plant-oracle/three/types';

/**
 * Plant Oracle 3D drawings (2026-12-13). Every machine and system as a 3D drawing with numbered
 * parts. The parts lists are server-rendered (readable with no JavaScript and by search engines);
 * the 3D viewer loads three.js and one model at a time only when it scrolls into view.
 * Its own page so the main Oracle page stays under the 1 MB HTML limit.
 */
export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/plant-equipment-oracle/3d-drawings' },
  title: 'Plant Machines in 3D: Every Part Named',
  description:
    '3D drawings of forklifts, tractors, combine harvesters, excavators, loaders and more, plus engine, fuel, cooling, hydraulic and electrical systems, with every part named.',
  robots: { index: true, follow: true },
  category: 'engineering',
};

export const revalidate = false;

export default function Plant3DPage() {
  const machines = ALL_MODELS.filter((m) => m.kind === 'machine');
  const systems = ALL_MODELS.filter((m) => m.kind === 'system');
  const parts = ALL_MODELS.reduce((n, m) => n + m.parts.length, 0);
  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      <div className="eims-shell py-0">
        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li>/</li>
            <li><Link href="/plant-equipment-oracle" className="hover:text-white">Plant &amp; Equipment Oracle</Link></li>
            <li>/</li>
            <li className="text-white">3D drawings</li>
          </ol>
        </nav>

        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-white via-amber-200 to-amber-400 bg-clip-text text-transparent">
            Plant machines and systems in 3D
          </h1>
          <p className="text-lg text-gray-300 max-w-3xl">
            {machines.length} machines and {systems.length} systems, {parts} parts named and explained. Turn each drawing through
            360 degrees, pull it apart, show one system at a time and watch it work: moving parts move, and oil, fuel, coolant,
            air and current flow through their circuits. Click any part to see what it is and what it does.
          </p>
        </div>

        <section aria-label="3D viewer" className="mb-12" id="viewer">
          <Machine3D />
        </section>

        <section aria-labelledby="lists-heading" className="mb-12">
          <h2 id="lists-heading" className="text-2xl md:text-3xl font-bold mb-2">Parts lists</h2>
          <p className="text-gray-400 max-w-3xl mb-6">
            The same numbers as in the 3D drawings. Choose &ldquo;View in 3D&rdquo; to open a drawing in the viewer above.
          </p>
          {[{ title: 'Machines', list: machines }, { title: 'Systems', list: systems }].map((g) => (
            <div key={g.title} className="mb-8">
              <h3 className="text-xl font-semibold text-white mb-3">{g.title}</h3>
              <div className="space-y-3">
                {g.list.map((m) => (
                  <details key={m.id} id={m.id} className="rounded-lg border border-white/10 p-4">
                    <summary className="cursor-pointer text-white font-semibold">
                      {m.title} <span className="font-normal text-gray-500">({m.parts.length} parts)</span>
                    </summary>
                    <p className="mt-3 text-sm text-gray-300 max-w-3xl">{m.intro}</p>
                    <p className="mt-2 text-sm"><a href={`#view-${m.id}`} className="text-amber-300 underline">View in 3D</a></p>
                    <ol className="mt-3 space-y-2 text-sm text-gray-300 list-decimal pl-6">
                      {m.parts.map((p) => (
                        <li key={p.id}>
                          <span className="text-white">{p.name}</span>{' '}
                          <span className="text-gray-500">({SYSTEM_LABEL[p.sys]})</span>: {p.does}
                        </li>
                      ))}
                    </ol>
                  </details>
                ))}
              </div>
            </div>
          ))}
        </section>

        <p className="text-sm text-gray-500 max-w-3xl border-t border-white/10 pt-4">
          These are our own simplified drawings to show where each part sits and how it works. They are not to scale and not any one
          maker&apos;s design; the operator&apos;s and service manuals for the machine show the exact arrangement, quantities and settings.
          For fault codes, diagnosis and workshop tools, go back to the <Link href="/plant-equipment-oracle" className="text-amber-300 underline">Plant &amp; Equipment Oracle</Link>.
        </p>
      </div>
    </div>
  );
}
