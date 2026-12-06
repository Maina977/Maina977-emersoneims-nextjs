/**
 * Site truth audit 2026-12-06 (owner: "check all our over 400 pages and make sure nothing is misleading").
 * Scripted scan of the live pages (EmersonEIMS-proposals/site-truth-audit-2026-12-06) against owner-confirmed facts:
 * - VOLTKA new sets 10–3000 kVA (owner 2026-09-29); 17 /generators/sizes pages still said "10 to 2000 kVA".
 * - Repairs: "We confirm the repair cost and turnaround time with you before any work starts"; never a number of
 *   days (owner 2026-12-06). Motor rewinding said "2-5 days" etc.
 * - Warranty: 2 years on every generator sold; 6 months on rewinding, repairs and services (owner 2026-11-06).
 *   /brands said "5 Years Comprehensive"; motor rewinding said "6-10 months".
 * - New = VOLTKA only; other makes are sold used (owner 2026-09-25). /about-us labelled every make "New & Used"
 *   and paired VOLTKA with Aksa as "Turkish".
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CUMMINS_BRAND_INFO, CUMMINS_FAQ } from '@/lib/brands/cumminsData';

const read = (p: string) => readFileSync(p, 'utf8');
const visible = (s: string) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

describe('site truth audit 2026-12-06', () => {
  it('VOLTKA / Cummins supply range is 10–3000 kVA everywhere it is stated', () => {
    expect(CUMMINS_BRAND_INFO.powerRange).toMatchObject({ min: 10, max: 3000 });
    const faq = JSON.stringify(CUMMINS_FAQ);
    expect(faq).not.toMatch(/2000\s?KVA|We stock|full manufacturer warranty/i);
    expect(JSON.stringify(CUMMINS_BRAND_INFO.taglines) + JSON.stringify(CUMMINS_BRAND_INFO.benefits)).not.toMatch(/2000|Trusted Worldwide/); // the SEO keyword 'Cummins 2000KVA generator' is a real size within range
    const brands = visible(read('app/brands/page.tsx'));
    expect(brands).not.toMatch(/10\s?[-–]\s?2000 kVA|Gas \/ Hybrid|98\.7%|5 Years Comprehensive|< 65 dB|< 10 seconds/);
    expect(brands).toMatch(/2 years on every generator we sell/);
  });

  it('about-us: new = VOLTKA only; other makes used and serviced; no Aksa pairing', () => {
    const a = visible(read('app/about-us/page.tsx'));
    expect(a).not.toMatch(/New & Used/);
    expect(a).not.toMatch(/VOLTKA\/Aksa|Turkish quality|Global leader/);
    expect(a).toMatch(/name: 'VOLTKA', description: 'Our own make on Cummins engines, 10–3000 kVA/);
  });

  it('batch 2: brand pages carry no unsourced third-party kVA ranges or wrong founding claims', () => {
    const b = visible(read('lib/data/generator-brands.ts'));
    expect(b).not.toMatch(/\d ?kVA to [\d,]+ ?kVA/);
    expect(b).not.toMatch(/powerRange: '[\d.]+kVA/);
    expect(b).not.toMatch(/Volvo has built diesel engines in Sweden since 1927/);
    expect(b).not.toMatch(/John Deere has built engines in the USA since 1837/);
    expect(visible(read('app/brands/[brand]/page.tsx'))).not.toMatch(/offers generators across this power range/);
  });

  it('batch 2: new sets are VOLTKA 10–3000 kVA; other makes are not offered new', () => {
    expect(visible(read('app/faq/page.tsx'))).toMatch(/our own VOLTKA sets on Cummins engines, 10 to 3000 kVA/);
    expect(visible(read('app/east-africa/tanzania/page.tsx'))).not.toMatch(/Cummins, Perkins, FG Wilson — 20 kVA to 2000 kVA/);
    for (const p of ['app/africa/page.tsx', 'app/east-africa/page.tsx', 'lib/data/seo-services.ts']) {
      expect(visible(read(p)), p).not.toMatch(/20 kVA to 2000 kVA|10kVA to 2000kVA/);
    }
  });

  it('batch 2: no NEMA certification claim and no fixed fabrication days', () => {
    for (const p of ['app/fabrication/page.tsx', 'components/sections/PremiumServicesShowcase.tsx']) {
      const t = visible(read(p));
      expect(t, p).not.toMatch(/NEMA Certified|NEMA-approved|NEMA Compliant/);
    }
    expect(visible(read('app/fabrication/page.tsx'))).not.toMatch(/Most projects in 5-10 days/);
  });

  it('batch 3: no unconfirmed uptime or savings percentages; insulation criteria match IEEE 43 and the pump makers', () => {
    expect(visible(read('app/east-africa/page.tsx'))).not.toMatch(/99\.7% tower uptime/);
    const cp = visible(read('app/industries/commercial-property/page.tsx'));
    expect(cp).not.toMatch(/99\.5-99\.8% uptime SLA|25-50% energy cost reduction|never leave building without power/);
    const bib = read('lib/services/serviceBibles.ts');
    expect(bib).not.toMatch(/IR test motor wet & dry > 100 MΩ|Pumps & motors 24 mo standard/);
    const d = visible(read('components/services/BibleDiagrams.tsx'));
    expect(d).not.toMatch(/R₆₀\/R₃₀|415 V motor → ≥ 2 MΩ/);
    expect(d).toMatch(/PI = IR 10 min \/ IR 1 min/);
    expect(read('lib/technical/services/motorRewinding.ts')).not.toMatch(/ideally >100MΩ per kV/);
    expect(read('components/solutions/MotorRewindingEngineeringDeepDive.tsx')).not.toMatch(/rule: 1 MΩ\/kV \+ 1/);
  });

  it('batch 4: no invented case studies or results; stories come only from published records', () => {
    const invented = /zero tenant complaints|KES 60M annual production protected|child patients more stable|Real Results Across Nairobi|Factory Success Stories|Sanergy|300kVA CAT|Automatic compensation|Fixed pricing per service|5\+ year contracts/;
    for (const p of ['app/industries/commercial-property/page.tsx', 'app/industries/healthcare/page.tsx', 'app/industries/manufacturing/page.tsx', 'app/customer-success/page.tsx']) {
      const t = visible(read(p));
      expect(t, p).not.toMatch(invented);
      expect(t, p).not.toMatch(/99\.(6|7|8|9|95)% (uptime|Uptime)/);
      expect(t, p).not.toMatch(/\d+-\d+% (energy|fuel) (cost )?(reduction|savings)/);
    }
    expect(read('app/customer-success/page.tsx')).toMatch(/getPublishedCaseStudies\(\)\.map/);
    expect(visible(read('app/industries/healthcare/page.tsx'))).not.toMatch(/200ms/);
    expect(visible(read('app/services/page.tsx'))).not.toMatch(/Measured uptime &gt;98\.7%/);
  });

  it('motor rewinding: no fixed repair days; 6-month warranty', () => {
    const page = visible(read('app/solutions/motor-rewinding/page.tsx'));
    expect(page).not.toMatch(/turnaround: '\d+-\d+ days'/);
    expect(page).not.toMatch(/6-10 months/);
    expect(read('app/solutions/motor-rewinding/layout.tsx')).toMatch(/We confirm the repair cost and turnaround time with you before any work starts/);
    const svc = read('lib/services/allServices.ts');
    expect(svc).not.toMatch(/Standard motors completed in 2-5 days|Small motors \(up to 10HP\): 2-3 days/);
    expect(read('lib/maintenance-hub/enhanced-services-part2.ts')).not.toMatch(/2-5 days for standard rewinds/);
  });
});
