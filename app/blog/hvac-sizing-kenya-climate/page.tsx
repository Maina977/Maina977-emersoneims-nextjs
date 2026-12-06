import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. The earlier text sized cooling at "150-300 W per m²" and then
// said "Nairobi needs 1 ton per 80 m²" (about 44 W/m²), a contradiction of 3-7 times; listed Nairobi in two climate
// zones; gave Mombasa "35-40°C"; applied unsourced regional factors (+30%, -20%, -40%), lifespans (15-20 / 8-10 years),
// cost and energy penalties (+30-50%, +20-30%, KES 300-500K) and "computer 200-500 W". The rewrite gives the
// component heat-gain method with every input labelled, ASHRAE occupant gains and the ISO 5151 rating condition.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/hvac-sizing-kenya-climate' },
  title: 'HVAC Sizing for Kenya Climate: Don\'t Buy the Wrong AC Unit',
  description: 'How to size an air conditioner properly: the heat gains that make up a cooling load, a worked example, converting kW to BTU/h and tons, and why rules of thumb mislead.',
};

export default function HVACSizingBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <div className="mb-4">
            <Link href="/blog" className="text-cyan-400 hover:text-cyan-300 text-sm">
              ← Back to Blog
            </Link>
          </div>
          <h1 className="text-5xl font-bold mb-4">HVAC Sizing for Kenya Climate: Don&apos;t Buy the Wrong AC Unit</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 8 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            Sizing an air conditioner by floor area alone is the most common mistake. Two rooms of the same size can need very
            different capacity depending on glass, roof, people and equipment. The right size comes from adding up the heat
            that enters and is produced in the room.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Why Size Matters</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Too small:</strong> runs flat out on hot afternoons and cannot hold the set temperature.</li>
            <li><strong>Too large (fixed-speed units):</strong> cools the air quickly and switches off before it has removed much moisture, so the room feels cold and damp, and frequent starts wear the compressor. Inverter units modulate, which reduces but does not remove the problem.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">The Heat Gains That Make Up the Load</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Sun through glass:</strong> glass area × solar heat gain coefficient (SHGC, from the glazing data) × solar irradiance on that face. East and west glass take the low morning and afternoon sun and usually dominate.</li>
            <li><strong>Roof and walls:</strong> U-value × area × temperature difference. A sun-heated roof behaves as if the outside were much hotter than the air, so top floors under uninsulated roofs carry far more load.</li>
            <li><strong>People:</strong> about 75 W sensible and 55 W latent (moisture) each for moderately active office work (ASHRAE Handbook of Fundamentals).</li>
            <li><strong>Equipment and lighting:</strong> the actual power drawn; a typical desktop PC with monitor draws on the order of 100–150 W, LED lighting a few W per m².</li>
            <li><strong>Fresh air:</strong> ventilation air must be cooled from outdoor to indoor temperature: 1.2 kg/m³ × airflow (m³/s) × 1,006 J/kg·K × temperature difference.</li>
          </ul>

          <p className="mt-3">
            Use the outdoor design temperature for your town from meteorological records. The coast is warm and humid all
            year; the highlands are cooler but have strong sun at altitude, so glass and roof gains still matter.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Worked Example</h2>

          <div className="bg-slate-800/50 border border-cyan-500/20 rounded-lg p-6 my-6 text-sm space-y-1">
            <p className="font-bold text-cyan-400 mb-2">50 m² top-floor office, 8 people, 10 m² of west glass (all inputs are examples)</p>
            <div className="flex justify-between"><span>Glass: 10 m² × SHGC 0.6 × 500 W/m²</span><span>3,000 W</span></div>
            <div className="flex justify-between"><span>Roof: 50 m² × U 2.0 W/m²K × 20 K (sun-heated)</span><span>2,000 W</span></div>
            <div className="flex justify-between"><span>Walls (small, shaded)</span><span>300 W</span></div>
            <div className="flex justify-between"><span>People sensible: 8 × 75 W</span><span>600 W</span></div>
            <div className="flex justify-between"><span>Computers: 8 × 120 W</span><span>960 W</span></div>
            <div className="flex justify-between"><span>LED lighting: 50 m² × 8 W/m²</span><span>400 W</span></div>
            <div className="flex justify-between"><span>Fresh air: 1.2 × 0.080 m³/s × 1,006 × 6 K</span><span>579 W</span></div>
            <div className="flex justify-between"><span>People latent: 8 × 55 W</span><span>440 W</span></div>
            <div className="flex justify-between font-bold border-t border-slate-600 pt-2 mt-2"><span>Total cooling load</span><span>8,279 W ≈ 8.3 kW</span></div>
            <p className="mt-2 text-gray-400">
              That is about 166 W per m², but a ground-floor room with shaded glass could need half as much: the area alone
              tells you little. Fresh air here is 10 L/s per person.
            </p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Converting Units</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>1 kW = 3,412 BTU/h, so 8.3 kW ≈ 28,250 BTU/h.</li>
            <li>1 ton of refrigeration = 12,000 BTU/h = 3.517 kW, so 8.3 kW ≈ 2.35 tons.</li>
            <li>Nominal ratings are measured at the ISO 5151 T1 condition (35°C outdoor, 27°C indoor). At hotter outdoor temperatures the real capacity is lower; read the data-sheet capacity table at your design condition and choose the size that meets the load there.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Common Mistakes</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Sizing by floor area alone:</strong> as the example shows, glass and roof can be more than half the load.</li>
            <li><strong>One split unit for an open-plan floor:</strong> a single wall unit cannot distribute air evenly over a large or divided space; consider several units, cassettes or a ducted system.</li>
            <li><strong>Ignoring humidity at the coast:</strong> include the latent load and check the unit&apos;s sensible heat ratio.</li>
            <li><strong>Large margins &quot;to be safe&quot;:</strong> plan for known growth, but do not add margin on margin.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Sizing Checklist</h2>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li>Room dimensions, floor level and roof construction</li>
            <li>Glass area, orientation and shading for each face</li>
            <li>Occupants, equipment and lighting actually used</li>
            <li>Fresh-air requirement</li>
            <li>Outdoor design temperature and humidity for the town</li>
            <li>Room layout: single room, several rooms or open plan</li>
          </ul>

          <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-6 mt-8">
            <p className="text-cyan-300 mb-4">
              <strong>Want the cooling load calculated for your building?</strong> Our building tools work through the heat
              gains above; we then quote the equipment and installation in writing.
            </p>
            <Link href="/solutions/building" className="inline-block px-6 py-3 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-all">
              Calculate Your HVAC Load
            </Link>
          </div>
        </div>
        <ArticleServiceLinks keys={['ac-installation', 'hvac']} />
    </article>
    </div>
  );
}
