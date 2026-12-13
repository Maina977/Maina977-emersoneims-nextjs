import type { Metadata } from 'next';
import Link from 'next/link';
import Marine3D from '@/components/marine-oracle/Marine3D';
import { MARINE_MODELS } from '@/lib/marine-oracle/three/all';
import { SYSTEM_LABEL } from '@/lib/plant-oracle/three/types';

/**
 * Marine Oracle 3D drawings (2026-12-13). Every boat type and system as a 3D drawing with numbered
 * parts. The parts lists are server-rendered; the viewer loads three.js and one model at a time
 * only when it scrolls into view.
 */
export const metadata: Metadata = {
  alternates: { canonical: 'https://www.emersoneims.com/marine-oracle/3d-drawings' },
  title: 'Boats and Marine Systems in 3D: Every Part Named',
  description:
    '3D drawings of yachts, catamarans, sport-fishing boats, open boats, motor yachts and dhows, plus outboard, marine diesel, saildrive, generator, electrical and bilge systems.',
  robots: { index: true, follow: true },
  category: 'engineering',
};

export const revalidate = false;

export default function Marine3DPage() {
  const boats = MARINE_MODELS.filter((m) => m.kind === 'machine');
  const systems = MARINE_MODELS.filter((m) => m.kind === 'system');
  const parts = MARINE_MODELS.reduce((n, m) => n + m.parts.length, 0);
  return (
    <div className="eims-section min-h-screen pt-24 pb-12">
      <div className="eims-shell py-0">
        <nav className="mb-8 text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-gray-400">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li>/</li>
            <li><Link href="/marine-oracle" className="hover:text-white">Marine Oracle</Link></li>
            <li>/</li>
            <li className="text-white">3D drawings</li>
          </ol>
        </nav>

        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-white via-sky-200 to-sky-400 bg-clip-text text-transparent">
            Boats and marine systems in 3D
          </h1>
          <p className="text-lg text-gray-300 max-w-3xl">
            {boats.length} boat types and {systems.length} engines and systems, {parts} parts named and explained. Turn each drawing
            through 360 degrees, pull it apart, show one system at a time and watch it work: propellers, rudders and booms move, and
            fuel, sea water, coolant, exhaust and current flow through their circuits. Click any part to see what it is and what it does.
          </p>
        </div>

        <section aria-label="3D viewer" className="mb-12" id="viewer">
          <Marine3D />
        </section>

        <section aria-labelledby="lists-heading" className="mb-12">
          <h2 id="lists-heading" className="text-2xl md:text-3xl font-bold mb-2">Parts lists</h2>
          <p className="text-gray-400 max-w-3xl mb-6">
            The same numbers as in the 3D drawings. Choose &ldquo;View in 3D&rdquo; to open a drawing in the viewer above.
          </p>
          {[{ title: 'Boats', list: boats }, { title: 'Engines and systems', list: systems }].map((g) => (
            <div key={g.title} className="mb-8">
              <h3 className="text-xl font-semibold text-white mb-3">{g.title}</h3>
              <div className="space-y-3">
                {g.list.map((m) => (
                  <details key={m.id} id={m.id} className="rounded-lg border border-white/10 p-4">
                    <summary className="cursor-pointer text-white font-semibold">
                      {m.title} <span className="font-normal text-gray-500">({m.parts.length} parts)</span>
                    </summary>
                    <p className="mt-3 text-sm text-gray-300 max-w-3xl">{m.intro}</p>
                    <p className="mt-2 text-sm"><a href={`#view-${m.id}`} className="text-sky-300 underline">View in 3D</a></p>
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
          builder&apos;s or maker&apos;s design; the boat&apos;s and the equipment manuals show the exact arrangement, quantities and settings.
          For check lists, calculators and diagrams, go back to the <Link href="/marine-oracle" className="text-sky-300 underline">Marine Oracle</Link>.
        </p>
      </div>
    </div>
  );
}
