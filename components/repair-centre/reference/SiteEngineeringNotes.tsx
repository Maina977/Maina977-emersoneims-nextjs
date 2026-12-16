/**
 * Page-depth batch 4 (2026-12-11): what an engineer checks before specifying backup power for a site, shown on the
 * country, county-hub and location pages, with the standby-power drawings. Server component; no figures are invented:
 * every value here is either a standard relationship or comes from the equipment's own data sheet.
 */
import Link from 'next/link';
import PageVisuals from './PageVisuals';

const REGULATOR: Record<'kenya' | 'eastafrica', string> = {
  kenya:
    'In Kenya, electrical installation work is done by contractors and workers licensed by the Energy and Petroleum Regulatory Authority (EPRA), and the supply is Kenya Power’s 415/240 V, 50 Hz.',
  eastafrica:
    'All four countries supply at 50 Hz, so a Kenyan-specified 50 Hz generator, UPS or inverter suits them; confirm the nominal voltage with the local utility before ordering. Each country licenses its own electrical installers and regulates its own grid connections: EPRA in Kenya, ERA in Uganda, EWURA in Tanzania and RURA in Rwanda. Installation and any grid-tied solar connection are signed off under the rules of the country where the site is.',
};

export default function SiteEngineeringNotes({ region }: { region: 'kenya' | 'eastafrica' }) {
  return (
    <section className="max-w-5xl mx-auto px-4 py-10" aria-labelledby={`site-notes-${region}`}>
      <h2 id={`site-notes-${region}`} className="text-2xl font-bold text-white">What we check before specifying backup power for a site</h2>
      <p className="mt-3 text-slate-300">{REGULATOR[region]}</p>
      <ol className="mt-4 list-decimal list-inside space-y-2 text-slate-300">
        <li><strong className="text-white">Measured loads.</strong> A load survey or a week of logging gives the running kW, the power factor and the largest motor start. A generator is rated in kVA at 0.8 power factor, so 60 kW of load needs at least 60 ÷ 0.8 = 75 kVA before allowing for motor starting and growth.</li>
        <li><strong className="text-white">Site altitude and temperature.</strong> Engines lose output in thin, hot air. Highland sites such as Nairobi or Kigali take the derating from the engine maker&apos;s data sheet for that altitude and ambient temperature; it is never assumed.</li>
        <li><strong className="text-white">Which loads must not break.</strong> Servers, controls and medical equipment go on a UPS; the generator and transfer switch carry everything that can tolerate the few seconds of changeover.</li>
        <li><strong className="text-white">Outage pattern and fuel.</strong> An outage log sets the fuel autonomy: runtime = usable fuel ÷ consumption at the expected load, from the data sheet.</li>
        <li><strong className="text-white">Earthing, cables and switchgear.</strong> The changeover, cable sizes, protection and earthing are designed for the site&apos;s supply, then tested and recorded at commissioning.</li>
      </ol>
      <p className="mt-3 text-slate-300">
        Price and delivery are given on a written quotation for the specific site. Our{' '}
        <Link href="/blog/ups-vs-generator-which-is-right" className="text-cyan-400 hover:text-cyan-300 underline">UPS versus generator guide</Link>{' '}
        and{' '}
        <Link href="/blog/emergency-response-plan" className="text-cyan-400 hover:text-cyan-300 underline">outage plan guide</Link>{' '}
        show the calculations.
      </p>
      <PageVisuals topic="backup" sheets={region !== 'eastafrica'} />
    </section>
  );
}
