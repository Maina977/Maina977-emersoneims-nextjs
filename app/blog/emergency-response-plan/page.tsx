import Link from 'next/link';
import { Metadata } from 'next';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import ArticleServiceLinks from '@/components/blog/ArticleServiceLinks';

export const metadata: Metadata = {
  // Self-referential canonical. Declared here so this route does not depend
  // on the root layout reading headers() — that call forced the whole site
  // to render dynamically and disabled browser caching everywhere.
  alternates: { canonical: 'https://www.emersoneims.com/blog/emergency-response-plan' },
  title: 'Emergency Response Plan: Before Power Fails',
  description: 'A power outage plan for a site with a generator and UPS: the automatic sequence, first checks, fuel runtime, load shedding, safety, return to mains and the yearly drill.',
};

export default function EmergencyPlanBlogPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <article className="max-w-3xl mx-auto px-4 py-20">
        <header className="mb-12">
          <Link href="/blog" className="text-red-400 hover:text-red-300 text-sm inline-block mb-4">
            ← Back to Blog
          </Link>
          <h1 className="text-5xl font-bold mb-4">Emergency Response Plan: Before Power Fails</h1>
          <p className="text-gray-400 text-sm">Published: July 24, 2026 | Updated: December 11, 2026 | Read time: 7 minutes</p>
        </header>

        {/* 2026-12-11 page-depth batch 4: rewritten. Removed the unsourced "wait 2-5 minutes for the grid to
            stabilise" and "voltage surge" advice (retransfer timing is a controller setting, proved by the drill),
            added the automatic sequence, fuel runtime, load-shedding order and carbon-monoxide safety. */}
        <div className="prose prose-invert max-w-none space-y-6 text-gray-300">
          <p className="text-lg leading-relaxed">
            On a well-prepared site, most of what happens in the first minute of a power cut is automatic: the UPS
            carries the critical loads, the generator starts and the transfer switch changes over. The plan covers
            everything around that sequence: who checks it worked, what to switch off if the generator is too small,
            how long the fuel lasts, how to come back to mains, and how you prove all of it before the real outage.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">1. Know What Happens Automatically</h2>
          <p>
            Write down, for your own site, which loads are on the UPS, which are on the generator only, and which are
            on neither. Then record the settings that decide the timing: the generator controller&apos;s start delay
            (so a flicker does not start the engine), the transfer switch&apos;s delay before moving the load, its
            retransfer delay when the mains returns, and the engine cool-down time. These are adjustable on the
            controller and the transfer switch; the plan should state the values set, not guesses.
          </p>
          <p>
            The UPS must last longer than the generator takes to start and take the load, with a margin for a failed
            first start. Our <Link href="/blog/ups-vs-generator-which-is-right" className="text-red-400 underline">UPS
            versus generator guide</Link> shows the runtime calculation.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">2. Contacts</h2>
          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li>Your generator service provider (we answer 24/7)</li>
            <li>Kenya Power&apos;s fault-reporting channels, as printed on your bill and on its website, with your account or meter number ready</li>
            <li>Your electrician, and the person allowed to operate the switchgear</li>
            <li>The people who must decide on shutting down processes or informing customers</li>
            <li>Keep a printed copy by the generator and switchroom: phones and networks may be down too</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">3. First Checks After the Changeover</h2>
          <div className="bg-slate-800/50 border border-red-500/20 rounded-lg p-4 my-4 text-sm space-y-2">
            <p>□ The generator is running with no warning or shutdown alarm on the controller</p>
            <p>□ The transfer switch shows the generator side closed, and the essential board is live</p>
            <p>□ The UPS shows it is on mains input again (fed by the generator) and recharging</p>
            <p>□ The generator load (kW or %) on the controller is within its rating</p>
            <p>□ Fuel level noted, with the time, so the consumption rate can be worked out</p>
          </div>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">4. How Long the Fuel Lasts</h2>
          <p>Runtime (h) = usable fuel in the tank (L) ÷ consumption at the actual load (L/h)</p>
          <div className="bg-slate-800/50 border border-red-500/20 rounded-lg p-4 my-4 text-sm space-y-1">
            <p className="font-bold text-red-400 mb-2">Worked example (inputs are examples)</p>
            <div className="flex justify-between"><span>Usable fuel above the pick-up pipe</span><span>400 L</span></div>
            <div className="flex justify-between"><span>Consumption at the present load, from the set&apos;s data sheet</span><span>20 L/h</span></div>
            <div className="flex justify-between"><span>Runtime: 400 ÷ 20</span><span>20 hours</span></div>
          </div>
          <p>
            Use the data-sheet consumption at the load the controller shows (data sheets give it at 25%, 50%, 75% and
            100% load), not at full load. Decide in advance at what level you order fuel, and who orders it, so a long
            outage does not end with a dry tank and air in the fuel system.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">5. If the Generator Is Too Small</h2>
          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li>Keep a written shedding order: water heaters, non-essential air conditioning, then other comfort loads, before anything critical</li>
            <li>Better: wire non-essential loads to a board on the mains side of the transfer switch, so they never reach the generator</li>
            <li>When adding loads back, start the largest motor first while the set is lightly loaded, then the smaller ones one at a time: each motor start dips the generator voltage</li>
            <li>A set that is often overloaded needs a load survey and resizing, not a longer list</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">6. Safety</h2>
          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li>Never run a portable generator indoors, in a garage or near open windows: its exhaust contains carbon monoxide, which cannot be seen or smelled and kills</li>
            <li>Never back-feed a building through a socket: without a transfer switch the generator can energise the utility line and endanger people working on it</li>
            <li>Keep people away from the exhaust and the radiator air outlet; do not refuel a hot, running set</li>
            <li>A standby set can start by itself: lock it off before anyone works on it</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">7. When the Mains Returns</h2>
          <div className="bg-slate-800/50 border border-red-500/20 rounded-lg p-4 my-4 text-sm space-y-2">
            <p>1. The transfer switch waits for its retransfer delay, checking the mains voltage and frequency stay within limits, then moves the load back</p>
            <p>2. The generator runs its cool-down off load and stops; check it returns to Auto, ready for the next outage</p>
            <p>3. Bring back any loads you shed, largest first, in steps</p>
            <p>4. Check systems that may not restart by themselves: pumps on manual starters, process equipment, IT services</p>
            <p>5. Record the outage start and end, the generator start, alarms and fuel used, then tell customers service is normal</p>
          </div>
          <p>
            If the mains is unstable (repeated drops or low voltage), extending the retransfer delay keeps the load on
            the generator until the supply settles; agree the setting with the person who maintains the switch.
          </p>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Scenario Training</h2>

          <p>
            Annually, run a drill:
          </p>
          <ol className="list-decimal list-inside space-y-2 mt-3 ml-2 text-sm">
            <li>Turn off grid power (controlled test)</li>
            <li>Verify generator activates</li>
            <li>Run through communication steps</li>
            <li>Test load management (if needed)</li>
            <li>Verify recovery procedures</li>
            <li>Document any issues</li>
          </ol>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Post-Outage Review</h2>

          <p>
            After each outage:
          </p>
          <ul className="list-disc list-inside space-y-2 mt-3 ml-2 text-sm">
            <li>Review what worked</li>
            <li>Identify what didn't</li>
            <li>Update the plan</li>
            <li>Retrain staff if needed</li>
            <li>Check generator for issues</li>
          </ul>

          <h2 className="text-3xl font-bold text-white mt-8 mb-4">Plan Template Checklist</h2>

          <div className="bg-slate-800/50 border border-red-500/20 rounded-lg p-6 my-6 text-sm space-y-2">
            <p>□ Emergency contacts list (printed + digital)</p>
            <p>□ Generator manual + startup guide</p>
            <p>□ ATS operation guide</p>
            <p>□ Load management procedures</p>
            <p>□ Customer communication templates (email, SMS, website)</p>
            <p>□ Safety procedures</p>
            <p>□ Recovery checklist</p>
            <p>□ Post-outage review form</p>
            <p>□ Staff training schedule</p>
            <p>□ Annual drill schedule</p>
          </div>

          <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-6 mt-8">
            <p className="text-red-300 mb-4">
              <strong>Need help creating an emergency plan?</strong> We develop custom procedures for your facility and train your team.
            </p>
            <Link href="/contact?type=emergency-planning" className="inline-block px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all">
              Develop Emergency Plan
            </Link>
          </div>
        </div>
        <PageVisuals topic="outage" />
        <ArticleServiceLinks keys={['generator-repairs', 'generator-maintenance']} />
    </article>
    </div>
  );
}
