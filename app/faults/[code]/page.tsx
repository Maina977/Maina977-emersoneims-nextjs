import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FAULT_CODES, faultLabel } from '@/lib/data/faultCodes';
import { FMI_BY_SPN } from '@/lib/data/faultFmi';
import FaultCodeRepairLinks from '@/components/repair-centre/FaultCodeRepairLinks';
import SafetyChecksWithdrawnNotice from '@/components/safety/SafetyChecksWithdrawnNotice';
import {
  FAULT_CONTENT_WITHDRAWN,
  buildFaultFaqPage,
  buildFaultHowTo,
  faultMetaDescription,
} from '@/lib/faults/faultPageSchema';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import SheetSection from '@/components/reference/SheetSection';
import { FAULT_SHEETS } from '@/lib/data/faultSheets';

/**
 * Individual Fault Code Page
 *
 * SEO-optimized page for each fault code.
 * Numbered codes (SPN, Cummins fault codes) print their number; DSE / ComAp
 * text alarms print the alarm name via faultLabel() — see lib/data/faultCodes.ts.
 */

interface Props {
  params: Promise<{ code: string }>;
}

// Generate static pages for all fault codes
export async function generateStaticParams() {
  return FAULT_CODES.map((fault) => ({
    code: fault.code.toLowerCase(),
  }));
}

// Generate SEO metadata
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const fault = FAULT_CODES.find(
    (f) => f.code.toLowerCase() === decodeURIComponent(code).toLowerCase()
  );

  if (!fault) {
    return { title: 'Fault Code Not Found' };
  }

  /*
   * TITLE AND DESCRIPTION TUNED FROM REAL SEARCH CONSOLE DATA (July 2026).
   *
   * The fault pages are the site's best RANKERS and its worst CONVERTERS:
   *     /faults/spn-100   1,233 impressions   3 clicks   0.2% CTR   position 7.6
   *     /faults/spn-190     855 impressions   7 clicks   0.8% CTR   position 6.1
   *     /faults/spn-157     379 impressions   4 clicks   1.1% CTR   position 8.0
   * 17 fault pages pulled 2,977 impressions and 21 clicks — 0.71% CTR while
   * sitting on page one. Ranking is not the problem.
   *
   * TWO CAUSES, BOTH FIXED HERE.
   *
   * 1. The old title ANSWERED THE QUERY COMPLETELY.
   *    "Cummins SPN-100 - Engine Oil Pressure Low" tells a technician searching
   *    "spn 100 fmi 2" exactly what they wanted to know, in the search result.
   *    They have no reason to click. The title now names the fault AND promises
   *    what the SERP cannot deliver — the causes and the fix.
   *
   * 2. It was 80 characters. Google truncates near 60, so "| Generator Oracle |
   *    EmersonEIMS Kenya" was cut off — three wasted words on every listing.
   *    "Generator Oracle" is an internal product name and means nothing to
   *    someone searching a fault code, so it is dropped. The root layout still
   *    appends "| EmersonEIMS Kenya" for the brand.
   *
   * The description was 244 characters, also truncated mid-sentence, and ended
   * in an ellipsis followed by boilerplate. It now leads with the answer and
   * states the action, inside the limit.
   */
  // Text alarms have no number, so their title names the alarm instead.
  // "CUMMINS-111" reads as "Cummins 111", not "Cummins CUMMINS-111" (2026-10-20).
  const brandPrefix = fault.brand.toUpperCase() + '-';
  const codeLabel = fault.code.toUpperCase().startsWith(brandPrefix)
    ? `${fault.brand} ${fault.code.slice(brandPrefix.length)}`
    : `${fault.brand} ${fault.code}`;
  const fullBase = fault.alarm ? `${fault.brand} ${fault.title} Alarm` : `${codeLabel}: ${fault.title}`;
  // Over 60: drop a trailing "(…)", then a " — …" qualifier (2026-10-27:
  // "SPN-102: Intake Manifold (Boost) Pressure — High, Low and Sensor Faults"
  // was 77 characters). The page itself keeps the full name.
  const noParen = fullBase.length > 60 ? fullBase.replace(/\s*\([^)]*\)\s*$/, '') : fullBase;
  const base = noParen.length > 60 ? noParen.replace(/\s+—\s+.*$/, '') : noParen;
  // Keep within ~60 characters before the site suffix.
  const title = base.length <= 44 ? `${base} — Causes & Fix` : base;
  // Identification wording (content-safety withdrawal 2026-11-25): no promise
  // of "steps to clear the fault". See lib/faults/faultPageSchema.ts.
  const description = faultMetaDescription(fault);
  return {
    title,
    description,
    keywords: fault.searchKeywords?.join(', '),
    openGraph: {
      title: fault.alarm ? `${fault.brand} ${fault.title} alarm` : `${codeLabel} - ${fault.title}`,
      description: fault.description.slice(0, 200),
      type: 'article',
    },
    alternates: {
      canonical: `https://www.emersoneims.com/faults/${fault.code.toLowerCase()}`,
    },
  };
}

const SEVERITY_CONFIG = {
  critical: {
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    text: 'text-red-400',
    label: 'CRITICAL',
    icon: '🚨',
  },
  warning: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    label: 'WARNING',
    icon: '⚠️',
  },
  info: {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    text: 'text-blue-400',
    label: 'INFO',
    icon: 'ℹ️',
  },
};

export default async function FaultCodePage({ params }: Props) {
  const { code } = await params;
  const fault = FAULT_CODES.find(
    (f) => f.code.toLowerCase() === decodeURIComponent(code).toLowerCase()
  );

  if (!fault) {
    notFound();
  }

  const severity = SEVERITY_CONFIG[fault.severity];
  const relatedFaults = FAULT_CODES.filter(
    (f) => f.code !== fault.code && (fault.relatedCodes?.includes(f.code) || f.category === fault.category)
  ).slice(0, 4);

  const label = faultLabel(fault);
  const withdrawn = FAULT_CONTENT_WITHDRAWN[fault.code] ?? {};
  const howTo = buildFaultHowTo(fault);
  const faqPage = buildFaultFaqPage(fault);
  const whatsappLink = `https://wa.me/254768860665?text=${encodeURIComponent(`Hi, I need help with ${fault.brand} ${fault.alarm ? `"${fault.title}" alarm` : `fault code ${(fault.code.toUpperCase().startsWith(fault.brand.toUpperCase() + '-') ? fault.code.slice(fault.brand.length + 1) : fault.code)}`}`)}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-black text-white">
      {/* Hero */}
      <section className="py-12 px-4 border-b border-white/10">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumbs */}
          <nav className="mb-6 text-sm">
            <ol className="flex items-center gap-2 text-slate-400">
              <li><Link href="/" className="hover:text-amber-400">Home</Link></li>
              <li>/</li>
              <li><Link href="/faults" className="hover:text-amber-400">Fault Codes</Link></li>
              <li>/</li>
              <li className="text-white">{label}</li>
            </ol>
          </nav>

          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <span className="text-sm text-gray-500 uppercase tracking-wider">{fault.brand}</span>
              {fault.alarm ? (
                <>
                  <h1 className="text-4xl md:text-5xl font-bold text-amber-400 mb-2">{fault.title}</h1>
                  <p className="text-lg text-gray-400">
                    {fault.brand} controllers show this as a text alarm on the display, not as a numbered code.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-4xl md:text-5xl font-bold text-amber-400 mb-2">
                    {fault.code.toUpperCase().startsWith(fault.brand.toUpperCase() + '-') ? `${fault.brand} ${fault.code.slice(fault.brand.length + 1)}` : `${fault.brand} ${fault.code}`}
                    <span className="block text-2xl text-white font-semibold mt-2">{fault.title}</span>
                  </h1>
                </>
              )}
            </div>
            <div className={`px-4 py-2 rounded-lg border ${severity.bg} ${severity.border}`}>
              <span className={`${severity.text} font-bold flex items-center gap-2`}>
                <span>{severity.icon}</span>
                {severity.label}
              </span>
            </div>
          </div>

          <p className="text-lg text-gray-300 leading-relaxed">{fault.description}</p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Column */}
            <div className="lg:col-span-2 space-y-8">
              {/* Possible Causes */}
              <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <span className="text-2xl">🔍</span> Possible Causes
                </h2>
                <ul className="space-y-3">
                  {fault.possibleCauses.map((cause, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-amber-400 mt-1">•</span>
                      <span className="text-gray-300">{cause}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Troubleshooting Steps. Withdrawn steps (content-safety
                  withdrawal 2026-11-25) are replaced by the notice; with no
                  steps left the list and its HowTo are not emitted. */}
              {fault.troubleshootingSteps.length > 0 ? (
                <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <span className="text-2xl">🔧</span> Troubleshooting Steps
                  </h2>
                  <ol className="space-y-4">
                    {fault.troubleshootingSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-4">
                        <span className="w-8 h-8 bg-amber-500/10 border border-amber-500/30 rounded-full flex items-center justify-center text-amber-400 font-bold flex-shrink-0">
                          {i + 1}
                        </span>
                        <span className="text-gray-300 pt-1">{step}</span>
                      </li>
                    ))}
                  </ol>
                  {withdrawn.steps && (
                    <SafetyChecksWithdrawnNotice surface="fault-page-steps" className="mt-4" />
                  )}
                </div>
              ) : withdrawn.steps ? (
                <SafetyChecksWithdrawnNotice surface="fault-page-steps" />
              ) : null}

              {/* FMI meanings — only for the SPNs in lib/data/faultFmi.ts */}
              {FMI_BY_SPN[fault.code] && (
                <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                  <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                    <span className="text-2xl">🔢</span> What the FMI number means for {fault.code}
                  </h2>
                  <p className="text-gray-400 text-sm mb-4">
                    {fault.code} reports {FMI_BY_SPN[fault.code].measures}. The FMI (Failure Mode Identifier) shown
                    beside it says how the reading is wrong. FMI meanings follow the SAE J1939 standard used by
                    Cummins and most modern diesel engine controllers.
                  </p>
                  <div className="space-y-3">
                    {FMI_BY_SPN[fault.code].entries.map((e) => (
                      <div key={e.fmi} className="p-4 bg-slate-800/50 rounded-lg">
                        <p className="font-semibold text-white">
                          {fault.code} FMI {e.fmi}
                        </p>
                        <p className="text-gray-300 text-sm mt-1">{e.meaning}</p>
                        {e.firstCheck && (
                          <p className="text-gray-400 text-sm mt-1">
                            <span className="text-amber-400">Check first:</span> {e.firstCheck}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  {FMI_BY_SPN[fault.code].note && (
                    <p className="mt-4 text-sm text-amber-300">{FMI_BY_SPN[fault.code].note}</p>
                  )}
                </div>
              )}

              {/* Related Parts */}
              <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <span className="text-2xl">🛠️</span> Parts You May Need
                </h2>
                <div className="flex flex-wrap gap-2">
                  {fault.relatedParts.map((part, i) => (
                    <span
                      key={i}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-gray-300"
                    >
                      {part}
                    </span>
                  ))}
                </div>
                <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                  <p className="text-amber-400 text-sm">
                    <strong>Need parts?</strong> Call us with your engine or controller model and we will confirm what we can supply and when.
                    <a href="tel:+254768860665" className="underline ml-1">Call +254 768 860 665</a>
                  </p>
                </div>
              </div>

              {/* FAQ Section */}
              {fault.faqQuestions && fault.faqQuestions.length > 0 && (
                <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <span className="text-2xl">❓</span> Frequently Asked Questions
                  </h2>
                  <div className="space-y-4">
                    {fault.faqQuestions.map((faq, i) => (
                      <details key={i} className="group">
                        <summary className="flex items-center justify-between cursor-pointer list-none p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors">
                          <span className="font-medium text-white">{faq.question}</span>
                          <svg className="w-5 h-5 text-amber-400 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </summary>
                        <p className="mt-2 px-4 pb-4 text-gray-400">{faq.answer}</p>
                      </details>
                    ))}
                  </div>
                  {withdrawn.faq && (
                    <SafetyChecksWithdrawnNotice surface="fault-page-faq" className="mt-4" />
                  )}
                </div>
              )}
              {(!fault.faqQuestions || fault.faqQuestions.length === 0) && withdrawn.faq && (
                <SafetyChecksWithdrawnNotice surface="fault-page-faq" />
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Expert Help CTA */}
              <div className="p-6 bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-xl">
                <h3 className="text-lg font-bold mb-3">Need Expert Help?</h3>
                <p className="text-gray-400 text-sm mb-4">
                  Send us the code or alarm and what the generator is doing, and one of our engineers will help you diagnose it.
                </p>
                <div className="space-y-3">
                  <a
                    href={whatsappLink}
                    className="w-full px-4 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-500 transition-colors flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    WhatsApp Engineer
                  </a>
                  <a
                    href="tel:+254768860665"
                    className="w-full px-4 py-3 border border-white/30 text-white font-semibold rounded-lg hover:bg-white/10 transition-colors text-center"
                  >
                    Call +254 768 860 665
                  </a>
                </div>
              </div>

              {/* Guided Diagnosis CTA. The Generator Oracle fault-code lookup
                  is withdrawn (safety withdrawal 2026-11-25), so this points
                  to Guided Diagnosis, which opens by default on the Oracle's
                  Fault Center, not to the lookup. */}
              <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                <h3 className="text-lg font-bold mb-3">Guided Diagnosis</h3>
                <p className="text-gray-400 text-sm mb-4">
                  Work through Guided Diagnosis in Generator Oracle, or send the code to our engineers.
                </p>
                <Link
                  href="/generator-oracle"
                  className="w-full px-4 py-3 bg-amber-500 text-black font-semibold rounded-lg hover:bg-amber-400 transition-colors flex items-center justify-center gap-2"
                >
                  Open Guided Diagnosis →
                </Link>
              </div>

              {/* Related Codes */}
              {relatedFaults.length > 0 && (
                <div className="p-6 bg-white/5 border border-white/10 rounded-xl">
                  <h3 className="text-lg font-bold mb-4">Related Fault Codes</h3>
                  <div className="space-y-2">
                    {relatedFaults.map((related) => (
                      <Link
                        key={related.code}
                        href={`/faults/${related.code.toLowerCase()}`}
                        className="block p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        <span className="text-amber-400 font-bold">{related.alarm ? `${related.brand} alarm` : related.code}</span>
                        <span className="text-gray-400 text-sm ml-2">{related.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bridge into the Repair Centre. Fault-code pages carry the site's
              most diagnostic-intent traffic and previously linked to none of
              the 50+ guides that diagnose these exact faults. */}
          <div className="max-w-7xl mx-auto">
            <FaultCodeRepairLinks category={fault.category} code={fault.code} />
          </div>
          {/* Page depth (2026-12-11): the reviewed drawings for reading an engine code or finding a controller alarm. */}
          <div className="max-w-7xl mx-auto">
            <PageVisuals panel topic={/^(SPN|CUMMINS|PERKINS)-/i.test(fault.code) ? 'plantcodes' : 'diagnosis'} />
          </div>
          {FAULT_SHEETS[fault.code] && (
            <div className="max-w-7xl mx-auto">
              <SheetSection id="system-drawings" title="The system behind this code" intro={FAULT_SHEETS[fault.code].intro} sheets={FAULT_SHEETS[fault.code].sheets} />
            </div>
          )}
        </div>
      </section>

      {/* Schema Markup */}
      {howTo && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howTo) }}
        />
      )}

      {/* FAQ Schema */}
      {faqPage && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage) }}
        />
      )}
    </div>
  );
}
