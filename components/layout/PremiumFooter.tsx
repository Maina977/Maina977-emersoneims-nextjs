import Link from 'next/link';
import { TEAM_EMAILS } from '@/lib/contact/emails';
import CookieSettingsButton from '@/components/compliance/CookieSettingsButton';

/**
 * Regression-pinned strings (tests/regression/site-invariants.test.ts test 6):
 * canonical email: info@emersoneims.com
 * primary phones:  +254768860665, +254782914717
 * The footer surfaces all entries from TEAM_EMAILS — `info@emersoneims.com`
 * is the first entry and is rendered visibly. Phones are rendered inline below.
 */

/*
 * LinkedIn removed 2026-08-29: linkedin.com/company/emersoneims returns HTTP
 * 404 — the page does not exist, so the link sent visitors to an error and
 * told Google the business had a presence it does not have. Restore it with
 * the real URL if a company page is created.
 *
 * The X account is the one on the verified Google Business Profile. Facebook is
 * kept as-is: it is a profile.php URL rather than a guessed vanity name, which
 * is what a real page without a custom handle looks like, and Facebook answers
 * 400 to every automated request so it cannot be checked from here either way.
 */
const SOCIAL_LINKS = [
  // X (@mitumba_s) link removed 2026-12-05 at the owner's request: login lost. Restore when access is regained.
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=100090175376280' },
  { label: 'Instagram', href: 'https://www.instagram.com/emersoneims' },
  // TikTok @emersoneims removed 2026-12-12: tiktok.com answers "Couldn't find this account" (checked in a browser; no archived copy, no other handle found). It was owner-confirmed and live on 2026-10-06, so restore the URL if the account is recovered or re-created.
] as const;

const FOOTER_LINKS = {
  company: [
    { label: 'About Us', href: '/about-us' },
    { label: 'All Services', href: '/services' },
    // Pricing (added 2026-08-25). /pricing had existed for a long time with no
    // crawlable inbound link and no sitemap entry, so the one part of the site
    // that answers "what does it cost" was effectively unreachable.
    { label: 'Prices & Costs', href: '/pricing' },
    { label: 'Book a Service', href: '/booking' },
    { label: 'Project Gallery', href: '/gallery' },
    { label: 'Case Studies', href: '/case-studies' },
    { label: 'Industries Served', href: '/industries' },
    { label: 'Careers', href: '/careers' },
    { label: 'Contact Us', href: '/contact' },
  ],
  // Comprehensive B2B service inventory — every entry is a working route.
  // Sourced from lib/services/allServices.ts (canonical /services/<slug>) plus
  // /solutions/<slug> deep-dive pages. Keep groups <= 8 entries for scannability.
  servicesPower: [
    // VOLTKA leads: it is the only make we sell, and until 2026-09-24 the page
    // for it was linked from two pages on a site of 4,791. See the note in
    // app/voltka/page.tsx.
    { label: 'VOLTKA Generators (our own brand)', href: '/voltka' },
    { label: 'Cummins-powered generators (new VOLTKA, used Cummins)', href: '/services/cummins-generators' },
    { label: 'Generator Repairs & Maintenance', href: '/services/generator-repairs' },
    { label: 'ATS / Changeovers', href: '/services/ats-changeover' },
    { label: 'Generator Sales', href: '/generators' },
    { label: 'Generator Rental', href: '/generators/rental' },
    { label: 'Generator Installation', href: '/generators/installation' },
    { label: 'Generator Spare Parts', href: '/generators/spare-parts' },
    // Workshop Repairs & Fabrication (added 2026-07-21). The page had only ONE
    // crawlable inbound link (/generators) because the nav mega-menu renders
    // client-side and crawlers never see it. The footer gives every page a
    // server-rendered link, which is what brief section 10 asked for.
    { label: 'Workshop Repairs & Fabrication', href: '/generators/workshop-services' },
    { label: 'Power Interruption Solutions', href: '/solutions/power-interruptions' },
  ],
  servicesRenewable: [
    { label: 'Solar Energy Solutions', href: '/services/solar-energy' },
    { label: 'Commercial / Industrial Solar', href: '/solar' },
    { label: 'Solar System Sizing', href: '/solutions/solar-sizing' },
    { label: 'Solar Genius Pro™', href: '/solar-genius-pro' },
    { label: 'Inverter & Battery Fault Codes', href: '/solar-genius-pro/fault-codes' },
    { label: 'MUST Inverter Fault Codes', href: '/solar-genius-pro/fault-codes/must-inverter' },
    { label: 'SHAOAN Solar Pump Inverter Codes', href: '/solar-genius-pro/fault-codes/shaoan-pump-inverter' },
    { label: 'UPS Systems', href: '/services/ups-systems' },
    { label: 'UPS Lab', href: '/hub/ups-lab' },
    { label: 'Solar / UPS Hub', href: '/hub' },
    { label: 'Borehole Pumps', href: '/services/borehole-pumps' },
  ],
  servicesElectrical: [
    { label: 'Distribution Boards & Panels', href: '/services/distribution-boards' },
    { label: 'Motor Rewinding', href: '/services/motor-rewinding' },
    { label: 'Transformers, RMU & High Voltage', href: '/solutions/high-voltage' },
    // 2026-12-16: r42 service pages (owner 15 Dec), server-rendered links on every page.
    { label: 'Power Factor Correction', href: '/services/power-factor-correction' },
    { label: 'PLC & VFD Repair', href: '/repair-centre/industrial-electronics' },
    { label: 'Diesel Automation', href: '/solutions/diesel-automation' },
    { label: 'Industrial Controls', href: '/services/ats-changeover' },
    { label: 'Steel Fabrication', href: '/solutions/fabrication' },
    { label: 'AC / HVAC Installation', href: '/services/ac-installation' },
    { label: 'Plumbing & Water Systems', href: '/services/plumbing' },
    // 2026-12-05: Electronic Security & Perimeter Protection division.
    { label: 'Electric Fencing', href: '/services/electric-fencing' },
    { label: 'CCTV Installation', href: '/services/cctv-installation' },
    { label: 'Security Systems', href: '/services/security-systems' },
  ],
  servicesSpecialised: [
    { label: 'Hospital Incinerators', href: '/services/hospital-incinerators' },
    { label: 'Generator Load Bank Testing', href: '/services/load-bank-testing' },
    { label: 'Cold Rooms', href: '/services/cold-rooms' },
    { label: 'Water Treatment', href: '/services/water-treatment' },
    { label: 'Incinerator Construction Guide', href: '/solutions/incinerators' },
    { label: 'Building Engineering Suite', href: '/solutions/building' },
    { label: 'EIMS PRO Workspace', href: '/eims-pro' },
    { label: 'AquaScan Pro™', href: '/aquascan-pro-v3' },
    { label: 'Generator Oracle™', href: '/generator-oracle' },
    { label: 'Plant & Equipment Oracle', href: '/plant-equipment-oracle' },
    { label: 'Marine Oracle', href: '/marine-oracle' },
    { label: 'Diagnostics Hub', href: '/diagnostics' },
    { label: 'Troubleshooting Wizard', href: '/troubleshooting' },
  ],
  maintenanceHubs: [
    { label: 'Generator Maintenance', href: '/maintenance-hub/generators' },
    { label: 'Solar Maintenance', href: '/maintenance-hub/solar' },
    { label: 'HVAC Maintenance', href: '/maintenance-hub/hvac' },
    { label: 'Borehole Maintenance', href: '/maintenance-hub/borehole' },
    { label: 'Electrical Maintenance', href: '/maintenance-hub/electrical' },
    { label: 'Motors Maintenance', href: '/maintenance-hub/motors' },
    { label: 'Incinerator Maintenance', href: '/maintenance-hub/incinerators' },
    { label: 'Fabrication & Welding', href: '/maintenance-hub/fabrication' },
    { label: 'Plumbing Maintenance', href: '/maintenance-hub/plumbing' },
    { label: 'Welding Maintenance', href: '/maintenance-hub/welding' },
    { label: 'General Maintenance', href: '/maintenance-hub/general' },
  ],
  /*
   * THE 15 REPAIR CENTRE HUBS.
   *
   * /repair-centre is listed in the group below and receives 4,790 inbound
   * links, because this footer renders on every page. Its hubs received
   * between 5 and 22, and the 60 articles beneath them between 3 and 20 —
   * measured on the build of 2026-09-24. The authority arriving at the index
   * collapsed by 99.6% in a single step, because the index passes each hub
   * exactly one link.
   *
   * That content is 242,834 words averaging 4,047 per article, and every one
   * of the 60 scores full marks on title, description, single h1, canonical,
   * sitemap inclusion and Article schema. Nothing is wrong with it except
   * that nothing points at it.
   *
   * Listing the hubs here is the same reasoning the group below already
   * records: this footer is the site's only server-rendered link surface, so
   * it is the only place a link reliably reaches a crawler. Each hub goes
   * from ~12 inbound links to 4,791, and passes that on to its articles.
   *
   * Labelled by fault rather than by section name — someone searching
   * "inverter overheating" is looking for a repair, not for a taxonomy.
   */
  diagnosticHubs: [
    { label: 'Generator Repair & Troubleshooting', href: '/repair-centre/generators' },
    { label: 'Inverter Repair & Troubleshooting', href: '/repair-centre/inverters' },
    { label: 'UPS Repair & Troubleshooting', href: '/repair-centre/ups' },
    { label: 'PCB & Motherboard Repair', href: '/repair-centre/pcb-motherboards' },
    { label: 'ATS & Changeover Panel Diagnosis', href: '/repair-centre/ats-changeover' },
    { label: 'Fuel & Combustion Diagnosis', href: '/repair-centre/fuel-systems' },
    { label: 'Industrial Electronics & Drives', href: '/repair-centre/industrial-electronics' },
    { label: 'Pump Diagnosis & Repair', href: '/repair-centre/pumps' },
    { label: 'Solar PV Diagnosis & Repair', href: '/repair-centre/solar' },
    { label: 'Controller Diagnostics', href: '/repair-centre/controllers' },
    { label: 'Engine Mechanical Diagnosis', href: '/repair-centre/engine-systems' },
    { label: 'Motor Diagnosis & Rewinding', href: '/repair-centre/motors' },
    { label: 'Test Instruments & Measurement', href: '/repair-centre/testing-tools' },
    { label: 'Fault Codes & Diagnostic Messages', href: '/repair-centre/fault-codes' },
    { label: 'Electrical Safety & Safe Isolation', href: '/repair-centre/safety' },
  ],

  resources: [
    /*
     * Repair Centre, the marketplace, sectors, brands and the tools index are
     * listed HERE because the footer is the site's only server-rendered link
     * surface. The main navigation is a mega-menu whose panel renders only when
     * opened, so a crawler receives its button labels and no hrefs at all — a
     * live crawl on 2026-07-31 reached none of these sections from any path,
     * despite /repair-centre alone owning 76 published routes.
     */
    { label: 'Repair Centre — 60 free guides', href: '/repair-centre' },
    { label: 'Spare Parts Marketplace', href: '/marketplace' },
    { label: 'Sectors We Serve', href: '/sectors' },
    { label: 'Brands We Service', href: '/brands' },
    // NOT /all-tools — that is a Building Suite Pro console feature that
    // redirects into /solutions/building, so labelling it "All Engineering
    // Tools" sent people somewhere they did not ask for. /ai-tools is the
    // actual index of Generator Oracle, Solar Genius Pro, AquaScan Pro etc.
    { label: 'All Engineering Tools', href: '/ai-tools' },
    { label: 'Resources & Learning Hub', href: '/resources' },
    { label: 'Knowledge Base', href: '/knowledge-base' },
    { label: 'Technical Bible', href: '/technical-bible' },
    { label: 'Power Calculators', href: '/calculators' },
    { label: 'Fault Code Database', href: '/faults' },
    { label: 'Blog & Articles', href: '/blog' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Emergency Response Guide', href: '/guides/emergency-response' },
  ],
  serviceAreas: [
    { label: 'All Kenya — 47 Counties', href: '/kenya' },
    { label: 'Nationwide Service Network', href: '/service-network' },
    { label: 'Nairobi', href: '/kenya/nairobi' },
    { label: 'Mombasa', href: '/kenya/mombasa' },
    { label: 'Kisumu', href: '/kenya/kisumu' },
    { label: 'Nakuru', href: '/kenya/nakuru' },
    { label: 'Kiambu', href: '/kenya/kiambu' },
    { label: 'All Service Locations', href: '/locations' },
    /*
     * East Africa. The 36 city pages under /uganda, /tanzania, /rwanda and
     * /south-sudan were all in the sitemap and reachable by nothing — and the
     * /east-africa hub itself linked to three routes that returned 404. Capitals
     * are listed here; the full city list is on /site-directory.
     */
    { label: 'East Africa', href: '/east-africa' },
    // Kampala, Dar es Salaam, Kigali and Juba city links removed 2026-12-04:
    // /<country>/<city> answers 410 Gone (middleware guard 0-T, SEO recovery
    // plan step 2). /east-africa above links the country hubs.
    { label: 'Site Directory — every page', href: '/site-directory' },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
  ],
} as const;

export default function PremiumFooter() {
  const currentYear = new Date().getFullYear();
  const buildId =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.NEXT_PUBLIC_BUILD_ID ||
    'local';
  const buildShort = typeof buildId === 'string' ? buildId.slice(0, 8) : 'local';

  return (
    <footer className="bg-black text-white pt-24 pb-12 border-t border-white/10 relative overflow-hidden">
      {/* Background Elements */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-gold to-transparent opacity-30 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -top-40 -right-40 w-96 h-96 bg-brand-gold/5 rounded-full blur-3xl pointer-events-none"
      />
      
      <div className="max-w-7xl mx-auto px-6 lg:px-12 relative z-10">
        {/* ═══════════════════════════════════════════════════════════════════
            SERVICES DIRECTORY — full B2B service inventory.
            Every link below resolves to a working route. Sourced from
            lib/services/allServices.ts and the /solutions/* deep dives so
            buyers reach the right page in one click.
        ═══════════════════════════════════════════════════════════════════ */}
        <nav aria-label="Services directory" className="mb-20 pb-16 border-b border-white/10">
          <div className="flex items-baseline justify-between mb-10">
            <h3 className="text-xs font-mono text-brand-gold tracking-[0.3em] uppercase">
              Services Directory
            </h3>
            <Link
              href="/services"
              className="text-xs text-gray-400 hover:text-white transition-colors uppercase tracking-wider"
            >
              View all services →
            </Link>
          </div>

          {/* Diagnostic guides. Its own row rather than a fifth column, so
              the four-column services grid above is unchanged. */}
          <div className="mb-12">
            <h4 className="text-sm font-mono text-brand-gold mb-5 tracking-wider uppercase">
              Diagnostic Guides — free, no sign-up
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3">
              {FOOTER_LINKS.diagnosticHubs.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="eims-footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {[
              { title: 'Power & Generators', items: FOOTER_LINKS.servicesPower },
              { title: 'Renewable & UPS', items: FOOTER_LINKS.servicesRenewable },
              { title: 'Electrical, HVAC, Plumbing & Security', items: FOOTER_LINKS.servicesElectrical },
              { title: 'Specialised & AI Suites', items: FOOTER_LINKS.servicesSpecialised },
            ].map((group) => (
              <div key={group.title}>
                <h4 className="text-sm font-mono text-brand-gold mb-5 tracking-wider uppercase">
                  {group.title}
                </h4>
                <ul className="space-y-3">
                  {group.items.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="eims-footer-link"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 mt-12 pt-12 border-t border-white/5">
            {[
              { title: 'Maintenance Hubs', items: FOOTER_LINKS.maintenanceHubs },
              { title: 'Resources & Tools', items: FOOTER_LINKS.resources },
              { title: 'Service Areas', items: FOOTER_LINKS.serviceAreas },
            ].map((group) => (
              <div key={group.title}>
                <h4 className="text-sm font-mono text-brand-gold mb-5 tracking-wider uppercase">
                  {group.title}
                </h4>
                <ul className="space-y-3">
                  {group.items.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="eims-footer-link"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 mb-20">
          
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-8">
            {/* No aria-label. The wordmark below is real text — "EMERSON" and
                "EiMS" — so it already names the link. The override read
                "Emerson EiMS home", which did not contain the rendered text as
                a substring, and WCAG 2.5.3 requires that it does. Letting the
                content supply the name is both correct and self-maintaining. */}
            <Link
              href="/"
              className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-sm"
            >
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <span className="text-3xl font-display font-bold tracking-tighter text-white">EMERSON</span>
                  <span className="text-sm font-mono text-brand-gold tracking-[0.3em]">EiMS</span>
                </div>
              </div>
            </Link>
            <p className="text-gray-400 leading-relaxed max-w-sm">
              Engineering-grade reliability for East Africa's critical infrastructure.
              Power systems built to perform.
            </p>
            <ul className="flex gap-4" aria-label="Social links">
              {SOCIAL_LINKS.map((social) => (
                <li key={social.href}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    title={social.label}
                    className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white hover:text-black transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  >
                    <span className="sr-only">{social.label}</span>
                    <span className="text-xs">{'\u2197'}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Links Columns */}
          <nav aria-label="Footer" className="lg:col-span-5 lg:col-start-6 grid grid-cols-1 sm:grid-cols-2 gap-12 lg:gap-6">
            <div>
              <h4 className="text-sm font-mono text-brand-gold mb-6 tracking-wider uppercase">Company</h4>
              <ul className="space-y-4">
                {FOOTER_LINKS.company.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="eims-footer-link"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-mono text-brand-gold mb-6 tracking-wider uppercase">Quick Links</h4>
              <ul className="space-y-4">
                {[
                  { label: 'Generator Sales', href: '/generators' },
                  { label: 'Solar Energy', href: '/solar' },
                  { label: 'Diagnostic Suite', href: '/diagnostics' },
                  { label: 'Solar / UPS Hub', href: '/hub' },
                  { label: 'Generator Oracle', href: '/generator-oracle' },
                  { label: 'Knowledge Base', href: '/knowledge-base' },
                  { label: 'FAQ', href: '/faq' },
                ].map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="eims-footer-link"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="lg:col-span-3">
            <h4 className="text-sm font-mono text-brand-gold mb-6 tracking-wider uppercase">Contact</h4>
            <address className="not-italic">
              <ul className="space-y-4 text-sm text-gray-400">
                <li>
                  <span className="block text-white mb-1">Nairobi HQ</span>
                  Embakasi, off Airport North Road, Nairobi<br />
                  (Near KEMSA Head Office)
                </li>
                <li>
                  <span className="block text-white mb-1">Department Emails</span>
                  <ul className="space-y-2">
                    {TEAM_EMAILS.map((entry) => (
                      <li key={entry.address}>
                        {/* No aria-label. The two spans below already read as
                            "General Inquiries info@emersoneims.com", which is
                            exactly what a screen reader should announce. The
                            aria-label here said "General Inquiries \u2014 info@..."
                            and that em-dash meant the visible text was NOT a
                            substring of the accessible name, which is the WCAG
                            2.5.3 failure Lighthouse reported as "Elements with
                            visible text labels do not have matching accessible
                            names". It also breaks voice control: someone saying
                            "click General Inquiries info at emersoneims dot
                            com" would not match the announced name. Deleting a
                            redundant override is the fix; the content already
                            names the link. */}
                        <a
                          href={`mailto:${entry.address}`}
                          className="block hover:text-brand-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-sm"
                        >
                          <span className="block text-xs text-gray-400 uppercase tracking-wider">
                            {entry.label}
                          </span>
                          <span className="block text-sm">{entry.address}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
                <li>
                  <span className="block text-white mb-1">Phone</span>
                  <div className="space-y-1">
                    <a
                      href="tel:+254782914717"
                      className="hover:text-brand-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-sm"
                    >
                      +254782914717
                    </a>
                    <div>
                      <a
                        href="tel:+254768860665"
                        className="hover:text-brand-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-sm"
                      >
                        +254768860665
                      </a>
                    </div>
                  </div>
                </li>
              </ul>
            </address>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            {/* 2026-12-06: the registered company name (owner: state who we are; do not mention other companies). */}
            <p className="text-xs text-gray-400">
              © {currentYear} EmersonEIMS · Emerson Industrial Maintenance Services Limited, Nairobi, Kenya. All rights reserved.
            </p>
            <span className="ml-3 px-2 py-1 rounded bg-brand-gold/10 text-xs font-semibold text-brand-gold border border-brand-gold/30" title="Protected by Generator Oracle / EmersonEIMS">
              PROTECTED BY GENERATOR ORACLE / EMERSONEIMS
            </span>
          </div>
          <div className="flex gap-6">
            {FOOTER_LINKS.legal.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs text-gray-400 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-sm"
              >
                {link.label}
              </Link>
            ))}
            {/* Privacy correction 2026-11-27: the way back to the cookie choice. */}
            <CookieSettingsButton className="text-xs text-gray-400 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black rounded-sm" />
          </div>
          {/* gray-600 (#4b5563) on black measured 2.77:1, against the 4.5:1
              minimum for text this size — it was effectively invisible to
              anyone with reduced contrast sensitivity. gray-400 (#9ca3af)
              measures about 7.5:1 and keeps the same quiet, recessive look. */}
          <div className="text-xs text-gray-400 font-mono">
            ENGINEERED IN NAIROBI, KENYA
          </div>
        </div>
      </div>
    </footer>
  );
}
