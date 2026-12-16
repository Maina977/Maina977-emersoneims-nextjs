import Link from 'next/link';
import { Metadata } from 'next';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import { seoTitle } from '@/lib/seo/pageTitle';

// Site truth audit 2026-12-06 (batch 9): rewritten. The earlier text gave unsourced capacity/price/power bands
// ("desktop" 10-50 kg/day at KES 500K-1.5M etc.), operating costs (KES 200-400K a year), outsourcing at KES 500-1.5K
// per kg with "environmental compliance guaranteed", a "30+ seconds" retention time (the reference figure is
// 2 seconds in the secondary chamber), "ash is non-hazardous" (fly ash can carry heavy metals and dioxins and is
// normally handled as hazardous), "up to 48 hours" storage, and "100+ kg/day" / "10+ years" decision thresholds.
// The rewrite states the combustion reference (EU Industrial Emissions Directive 2010/75/EU, Art. 50), points to
// NEMA licensing for the Kenyan conditions, and quotes no price.

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/incinerator-systems-waste-management' },
  title: seoTitle('Medical Incinerator Systems: Waste Management Solutions'),
  description: 'How medical-waste incinerators work, the combustion conditions that matter (temperature, residence time), ash handling, NEMA licensing, maintenance and when to outsource.',
};

export default function IncineratorBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <Link href="/blog" className="text-slate-400 hover:text-slate-300 text-sm inline-block mb-4">
            ← Back to Blog
          </Link>
          <h1 className="text-5xl font-bold mb-4">Medical Incinerator Systems: Waste Management Solutions</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 6 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            Hospitals, clinics and laboratories produce infectious and sharp waste that must be treated before final disposal.
            Incineration is one treatment route; autoclaving with shredding is another. This guide explains what makes an
            incinerator work properly and what the owner is responsible for.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">How a Medical Incinerator Works</h2>

          <p>
            A proper unit has two chambers. Waste burns in the primary chamber; the gases then pass to a secondary chamber
            where a burner holds them at high temperature long enough to destroy the organic compounds and pathogens carried
            in the smoke. A single-chamber drum or brick burner cannot do this and produces heavy smoke.
          </p>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li><strong>Size by waste, not by bed count:</strong> weigh a few weeks of segregated infectious waste first. The unit is chosen on kg per hour and hours run per day.</li>
            <li><strong>Fuel and power:</strong> burners usually run on diesel or gas; fans and controls need a small electrical supply, which should be on the generator if the mains is unreliable.</li>
            <li><strong>Price:</strong> depends on capacity, chamber build, stack height and emission controls, so it is quoted per site.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Combustion Conditions That Matter</h2>

          <p>
            The internationally used reference is the EU Industrial Emissions Directive (2010/75/EU, Article 50): the gas from
            combustion must be raised to at least <strong>850°C for at least 2 seconds</strong>, and to at least
            <strong> 1,100°C</strong> where the waste contains more than 1% halogenated organic substances (as chlorine).
            In Kenya, incinerators are licensed by NEMA under the waste management regulations, and the licence and the
            environmental assessment set the conditions and the emission tests for each unit.
          </p>

          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li><strong>Secondary chamber temperature and residence time:</strong> the two figures above; a temperature recorder shows they are met.</li>
            <li><strong>Stack emissions:</strong> tested as the NEMA licence requires.</li>
            <li><strong>Ash:</strong> bottom ash and especially fly ash can contain heavy metals and dioxins. Handle and dispose of it as the licence directs, normally as hazardous waste; do not treat it as ordinary rubbish.</li>
            <li><strong>Records:</strong> waste type, weight and date burnt, temperatures, maintenance and test results.</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Maintenance</h2>

          <p><strong>Each operating day:</strong></p>
          <ul className="list-disc list-inside space-y-1 mt-2 ml-2 text-sm">
            <li>Preheat the secondary chamber to temperature before loading</li>
            <li>Remove cooled ash safely (gloves, mask) into the designated container</li>
            <li>Check temperature readings and record them</li>
            <li>Look for cracks in the refractory and door seals</li>
          </ul>

          <p className="mt-4"><strong>Periodically, as the maker&apos;s manual sets out:</strong></p>
          <ul className="list-disc list-inside space-y-1 mt-2 ml-2 text-sm">
            <li>Burner service: nozzle, electrodes, fuel filter, air setting</li>
            <li>Refractory repair, door gaskets and grates</li>
            <li>Stack inspection for blockage and corrosion</li>
            <li>Calibration of thermocouples and the controller</li>
            <li>Emission testing as the licence requires</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Common Problems</h2>

          <p>
            <strong>Will not reach temperature:</strong> poor fuel, blocked nozzle, wrong combustion air, wet or overloaded
            charge, or damaged refractory letting heat out.
          </p>

          <p className="mt-3">
            <strong>Black smoke:</strong> incomplete combustion, usually overloading, too little air or a secondary chamber that
            is not at temperature. Stop loading and correct it; visible smoke is a breach of most licences.
          </p>

          <p className="mt-3">
            <strong>Unburnt waste in the ash:</strong> overloaded or wet charge, or burn cycle too short.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Alternative: a Licensed Waste Contractor</h2>

          <p>
            Facilities with small quantities often use a NEMA-licensed contractor who collects and treats the waste off site.
            The facility still has a duty of care: segregate waste at source, store it in a secure, marked area for as short a
            time as possible, keep the collection records, and confirm the contractor&apos;s licence is valid.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Own or Outsource?</h2>

          <p>
            Compare, over the expected life, the cost of the unit, its installation, fuel, maintenance, operator time, testing
            and licensing against the contractor&apos;s rate for your measured waste. Distance to a licensed treatment facility
            and the reliability of collection often decide it for remote facilities.
          </p>

          <div className="bg-slate-900/20 border border-slate-500/30 rounded-lg p-6 mt-8">
            <p className="text-slate-300 mb-4">
              <strong>Need incinerator installation, maintenance or repair?</strong> We install, service and repair
              incinerators; the cost is confirmed before work starts.
            </p>
            <Link href="/contact?type=incinerator-service" className="inline-block px-6 py-3 bg-slate-600 hover:bg-slate-700 text-white font-bold rounded-lg transition-all">
              Schedule Incinerator Service
            </Link>
          </div>
        </div>
        <ArticleServiceLinks keys={['incinerators']} />
    </article>
    {/* Drawings (2026-12-16 thin-page upgrade) */}
    <PageVisuals topic="incinerators" />
    </div>
  );
}
