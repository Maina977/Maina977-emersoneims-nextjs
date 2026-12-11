import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

// Site truth audit 2026-12-06 (batch 10): rewritten. The earlier text described surface-pump checks (listen for noise,
// look for seal drips) as a "borehole pump" checklist, although a submersible pump sits down the borehole where
// neither can be seen or heard; it explained cavitation as "air entering = seal failure" and left out the borehole
// water level. Removed unsourced figures: "KES 200K vs KES 30K", "five checks prevent 80% of failures", "1.5-3.5 bar",
// "+10% over 2 months", "20% drop", "KES 50-150K a year prevents KES 500K-2M".

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/water-pump-maintenance-5-checks' },
  title: 'Water Pump Maintenance: 5 Critical Checks',
  description: 'Five checks that catch pump problems early, for borehole submersible and surface pumps: water level, current, flow and pressure, insulation resistance, and controls and protection.',
};

export default function WaterPumpMaintenanceBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <Link href="/blog" className="text-teal-400 hover:text-teal-300 text-sm inline-block mb-4">
            ← Back to Blog
          </Link>
          <h1 className="text-5xl font-bold mb-4">Water Pump Maintenance: 5 Critical Checks</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 6, 2026 | Read time: 6 minutes</p>
        </header>

        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            Most pump failures give warning: the current creeps up, the flow drops, the water level falls, or the insulation
            weakens. These five checks catch those signs. The key is to record a baseline when the pump is new or freshly
            serviced, then compare each reading with it.
          </p>

          <p>
            A <strong>borehole submersible pump</strong> and its motor sit under water down the borehole, so you check them
            through the water level, the electrical readings and the output. A <strong>surface pump</strong> (booster,
            transfer, centrifugal) can also be seen and heard.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Check 1: Water Level (Boreholes)</h2>
          <p>
            Measure the resting level (pump off for some hours) and the pumping level (after a steady run) with a dip meter
            through the access tube. A pumping level that falls month by month means the pump is drawing more than the
            borehole can give, or a dry season is lowering the aquifer. If it approaches the pump intake, the pump will run
            dry: reduce the run time or pump rate, and check the dry-run protection works. Compare with the test-pumping
            record and the safe yield in your WRA permit.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Check 2: Motor Current</h2>
          <p>
            With a clamp meter, measure the running current on each phase and compare with the nameplate and your baseline.
            Rising current points to wear, a blockage or a voltage problem; falling current with less water can mean the pump
            is running partly dry or the impellers are worn. On three-phase motors the currents should be close to equal;
            keep any imbalance within the motor maker&apos;s limit, because unbalance overheats windings.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Check 3: Flow and Pressure</h2>
          <p>
            Read the flow meter (or time a known volume) and the discharge pressure gauge, and compare with the baseline at the
            same tank level and valve settings. Lower flow at the same pressure suggests wear or a blocked intake screen;
            higher pressure with lower flow suggests a blockage downstream; a pressure switch that cycles rapidly usually means
            the pressure tank has lost its air charge.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Check 4: Insulation Resistance</h2>
          <p>
            With the supply isolated and locked off, test the motor and drop cable from the starter with an insulation
            resistance tester at the voltage the motor maker specifies. A falling trend warns of water entering the cable
            joint or motor long before it trips. Record the reading each time; see our{' '}
            <Link href="/repair-centre/measurements/insulation-resistance-tester" className="text-teal-400 underline">insulation resistance guide</Link>{' '}
            for the method.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Check 5: Controls and Protection</h2>
          <p>
            Check that the starter, overload relay, phase-failure relay, dry-run protection and level controls actually
            operate, that terminals are tight and not discoloured, and that the panel is dry and free of insects. On surface
            pumps, also listen for new noise, feel for vibration and look for leaks at the shaft seal; a seal that leaks more
            than a few drops should be replaced before water reaches the bearings.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">How Often</h2>
          <ul className="list-disc list-inside space-y-2 mt-3 ml-2">
            <li><strong>Monthly (site staff):</strong> water level, currents, flow and pressure, controls, a look at the panel; log every reading.</li>
            <li><strong>Each service (technician):</strong> insulation resistance, protection settings and tests, pressure tank charge, a comparison of all readings with the baseline.</li>
            <li><strong>Whenever a reading changes noticeably:</strong> investigate before it becomes a failure.</li>
          </ul>

          <div className="bg-teal-900/20 border border-teal-500/30 rounded-lg p-6 mt-8">
            <p className="text-teal-300 mb-4">
              <strong>Pump giving trouble?</strong> We test the pump, motor, cable and controls and give you the repair cost
              before work starts; repairs carry a 6-month warranty.
            </p>
            <Link href="/contact?type=pump-service" className="inline-block px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg transition-all">
              Schedule Pump Service
            </Link>
          </div>
        </div>
        <PageVisuals topic="pumps" />
        <ArticleServiceLinks keys={['borehole-pumps']} />
    </article>
    </div>
  );
}
