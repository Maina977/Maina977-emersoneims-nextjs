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

  it('batch 5: industry data states sourced market facts, owner-confirmed stats and no invented prices', () => {
    const ind = visible(read('lib/seo/industryData.ts'));
    // CBK 2024: 39 commercial banks; KNBS: manufacturing 7.3% of GDP 2024; Kenya is 4th, not 3rd, in cut flowers.
    expect(ind).not.toMatch(/43 banks|10% of GDP|world\\'s 3rd largest|Ksh 150 billion|Ksh 800\+ billion|12,000\+ NGOs|50,000\+ registered/);
    expect(ind).not.toMatch(/AGPO Registered|fully registered under AGPO|NSSF & NHIF|CBK Compliant|CBK compliance documentation/);
    expect(ind).not.toMatch(/Walmart|Tesco|Dutch Flower Group|Marks & Spencer|USAID|Auditor General|Turkana, Marsabit/);
    expect(ind).not.toMatch(/value: '99\.9+%'|ATMs Protected|Branches Served|Factories Served|Farms Served|Buildings Powered|Churches Served|Offices Powered|NGOs Served|MW Installed/);
    expect(ind).not.toMatch(/From Ksh [\d,]+|Custom - from Ksh|rent-to-own|payment plans with no interest|ROI is typically|ROI in 6-12 months/);
    expect(ind).not.toMatch(/quieter than normal conversation|super-silent 60dB|60-65dB at 7m|Instant changeover \(no flicker\)/);
    expect(ind).not.toMatch(/FREE (Hotel|Hospital|School|Church|Farm|Factory|Property)/);
    expect(ind).toMatch(/39 commercial banks/);
    expect(ind).not.toMatch(/Serving \$\{industry\.marketSize\}/);
    expect(ind).not.toMatch(/16,245|9,458/);
    expect(visible(read('app/industries/[industry]/page.tsx'))).not.toMatch(/With \{industry\.marketSize\} across Kenya|Get a FREE power assessment/);
  });

  it('batch 5: sector pages carry no invented availability targets, AGPO, seamless generator transfer or low noise figures', () => {
    const sp = visible(read('components/seo/SectorPowerContent.tsx'));
    expect(sp).not.toMatch(/99\.9|AGPO|CBK-aligned|zero transfer time|realistic availability target/);
    expect(sp).toMatch(/IEC 60364-7-710/);
    const ts = visible(read('lib/data/target-sectors.ts'));
    expect(ts).not.toMatch(/(60|65)dB or less|60-65dB|65-70dB|ultra-quiet|under 2 hours|seamless power transition|instant transfer switches|Zero downtime|flexible payment options|financing for/);
  });

  it('batch 5: Sally and the service catalogue state owner-confirmed warranty, response and turnaround terms', () => {
    const sally = visible(read('components/ai/SallyAIAssistant.tsx'));
    expect(sally).not.toMatch(/12-month warranty|Within 2 hours|24-72 hours|1,560\+|500m depth|NEMA & WHO compliant|5kVA - 3000kVA/);
    expect(sally).toMatch(/6 months on rewinding/);
    const svc = visible(read('lib/services/allServices.ts'));
    expect(svc).not.toMatch(/'5-Year installation warranty'|'10-Year inverter warranty'|label: 'Financing'|'3-7 Days'|'500HP'|'2-Year fabrication warranty'|label: 'Site Survey', value: 'Free'/);
    // Our own 2-year cover is for generators only (lib/commercial/policy.ts); installation is 1 year (owner 2026-11-06).
    expect((svc.match(/label: 'Our Warranty', value: '2 Years'/g) || []).length).toBe(1);
  });

  it('batch 5: no free-survey promise (the survey carries a fee) and no 2-hour response promise', () => {
    for (const p of ['components/seo/CountyPowerContent.tsx', 'components/seo/EnhancedSchemaMarkup.tsx', 'app/industries/commercial-property/page.tsx', 'app/industries/manufacturing/page.tsx', 'app/industry-solutions/manufacturing/page.tsx', 'components/analytics/AIEngagement.tsx']) {
      expect(visible(read(p)), p).not.toMatch(/Site surveys are free|free energy audit|Free Energy Audit|free load analysis|Free Factory Assessment|Book Free Consultation/);
    }
    for (const p of ['components/CTAForm.tsx', 'components/QuickContact.tsx', 'components/sections/CompetitiveAdvantage.tsx']) {
      expect(visible(read(p)), p).not.toMatch(/within 2 hours|< 2 hours/);
    }
    expect(visible(read('app/faq/page.tsx'))).not.toMatch(/AMC packages offer 15-25% savings/);
  });

  it('batch 5: generator-sized prices are never below the owner VOLTKA list; no 2-phase generator', () => {
    for (const p of ['app/industries/healthcare/page.tsx', 'app/industries/commercial-property/page.tsx', 'app/industries/manufacturing/page.tsx']) {
      const t = visible(read(p));
      expect(t, p).not.toMatch(/KES [\d.]+[KM] - [\d.]+[KM]/);
      expect(t, p).not.toMatch(/2-phase generator|\d+-\d+ weeks/);
    }
    const gen = visible(read('app/maintenance-hub/general/page.tsx'));
    expect(gen).not.toMatch(/'2,500\+'|'5,000\+'|'3,500\+'|'4,000\+'|'3,000\+'|'2,800\+'|ERC Licensed|AWS Certified|NWWDA Licensed/);
    // FAQ: survey carries a fee; no payment plans; no unconfirmed deposit, hours or certification; prices not rendered.
    expect(gen).not.toMatch(/Site visits are free|we offer payment plans|50% deposit is required|8am-6pm|trained, certified/);
    expect(gen).not.toMatch(/\{service\.priceRange\}|\{service\.duration\}|item\.priceMin\.toLocaleString/);
    expect(gen).toMatch(/Cost confirmed before work starts/);
    expect(visible(read('app/fabrication/page.tsx'))).not.toMatch(/12 months on all fabrication|Best rates in Kenya/);
  });

  it('batch 5: internal roadmap pages are withdrawn (404), originals kept unmounted', () => {
    for (const d of ['phase-4', 'phase-5', 'phase-6', 'phase-7', 'mobile-strategy']) {
      expect(read(`app/${d}/page.tsx`), d).toMatch(/notFound\(\)/);
      expect(read(`app/${d}/RoadmapWithdrawn.tsx`).length, d).toBeGreaterThan(1000);
    }
  });

  it('batch 5: engineering values in the Oracle data are physically consistent', () => {
    const p1 = visible(read('lib/generator-oracle/data/comprehensive-faults-part1.ts'));
    expect(p1).not.toMatch(/Resistance at terminal was 0\.8 ohms|This hospital now has/);
    expect(p1).toMatch(/15-20 milliohms/);
    // 6 V / 400 A = 15 mOhm; 6 V / 300 A = 20 mOhm
    expect(6 / 400).toBeCloseTo(0.015, 4);
    expect(6 / 300).toBeCloseTo(0.02, 4);
    const efd = visible(read('lib/generator-oracle/enhanced-fault-database.ts'));
    expect(efd).not.toMatch(/20,000 ohms at 20°C|typical VDO sender\)/);
    // NTC beta from 2.5 kOhm @ 20 °C and 180 Ohm @ 100 °C sits in the usual 3,400-4,000 band.
    const beta = Math.log(2500 / 180) / (1 / 293.15 - 1 / 373.15);
    expect(beta).toBeGreaterThan(3400);
    expect(beta).toBeLessThan(4000);
    expect(visible(read('lib/maintenance-hub/comprehensive-services-data.ts'))).not.toMatch(/Nairobi Hospital - We maintain|TechHub Kenya - /);
  });

  it('batch 6: no unrecorded certification claims anywhere in rendered source', { timeout: 30_000 }, () => {
    // Owner-confirmed: ISO 9001, KEBS, registered engineers. Technician/welder certification is not on record;
    // NEMA licenses facilities and does not certify equipment; KEBS certifies products, not installations.
    const { readdirSync, statSync } = require('node:fs') as typeof import('node:fs');
    const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
      const p = `${d}/${n}`;
      return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) && !/Withdrawn\.tsx$|withdrawn-data\.ts$/.test(n) ? [p] : [];
    });
    const bad: string[] = [];
    for (const root of ['app', 'components', 'lib']) {
      for (const f of walk(root)) {
        const t = visible(read(f));
        if (/certified (technician|welder|engineer)|NEMA [Cc]ompliant|KEBS electrical installation certification/i.test(t)) bad.push(f);
      }
    }
    expect(bad).toEqual([]);
  });

  it('batch 5: power-factor and fuel arithmetic quoted on the site is correct', () => {
    // industryData: 0.75 -> 0.95 PF cuts kVA for the same kW by about 21%.
    expect(1 - 0.75 / 0.95).toBeCloseTo(0.2105, 3);
    expect(visible(read('lib/seo/industryData.ts'))).toMatch(/about 21% \(1 − 0\.75\/0\.95\)/);
    // A 15 HP pump is 11.2 kW; 1.3-1.5x array oversize gives roughly 15-17 kWp.
    expect(15 * 0.7457).toBeCloseTo(11.19, 1);
    expect(15 * 0.7457 * 1.3).toBeGreaterThan(14.5);
    expect(15 * 0.7457 * 1.5).toBeLessThan(17);
  });

  it('batch 7: maintenance companion counts match the module; no AI predictor, parts prices or stock claims', async () => {
    const { partsDatabase, availabilityLabels } = await import('@/lib/maintenance-companion/partsDatabase');
    const hub = visible(read('app/generators/GeneratorsPageClient.tsx'));
    expect(hub).toContain(`>${partsDatabase.length}</span>`);
    expect(hub).not.toMatch(/AI Failure Predictor|AI Predictions|predict failures|30\+ parts with prices|50\+<\/span>/);
    const catalog = visible(read('components/maintenance-companion/PartsCatalog.tsx'));
    expect(catalog).not.toMatch(/1,560\+|KES \{part\.priceRange/);
    expect(catalog).toMatch(/On quotation/);
    expect(Object.values(availabilityLabels)).not.toContain('In Stock');
    expect(visible(read('app/brands/page.tsx'))).not.toMatch(/machine learning|AI Diagnostics|smart grids/i);
  });

  it('batch 7: PMI predictor withdrawn from /calculators; borehole blog states no invented rates', () => {
    const calc = read('app/calculators/page.tsx');
    expect(visible(calc)).not.toMatch(/id: 'pmi'|<PMICalculator \/>|proprietary algorithms/);
    const blog = visible(read('app/blog/borehole-drilling-avoid-dry-holes/page.tsx'));
    expect(blog).not.toMatch(/±20%|95%|1 in 5|Success Rates by County|30-50% less|Accuracy: 90%|KES \d/);
    expect(blog).toMatch(/Water Act 2016/);
    // Thiem: doubling radius 0.1 -> 0.2 m with R = 300 m raises yield ~10% at equal drawdown.
    const gain = Math.log(300 / 0.1) / Math.log(300 / 0.2);
    expect(gain).toBeCloseTo(1.095, 2);
    expect(blog).toMatch(/ln 3,000 = 8\.01/);
    expect(blog).toMatch(/ln 1,500 = 7\.31/);
    expect(blog).toMatch(/about 10%/);
  });

  it('batch 8: fuel blog numbers are worked from the HOMER fuel curve; no unsourced savings or free audit', () => {
    const blog = visible(read('app/blog/generator-fuel-efficiency-reduce-costs/page.tsx'));
    expect(blog).not.toMatch(/20-40%|10-20%|8-15%|5-12%|20-30%|15-20% less|60-80%|KES 384K|100-200 operating hours|±5% of rated|Free Efficiency Audit/);
    const F0 = 0.033, F1 = 0.273;
    const fuel = (rated: number, out: number) => F0 * rated + F1 * out;
    expect(Math.abs(fuel(50, 25) - 8.48)).toBeLessThanOrEqual(0.0051); // HOMER manual example
    expect(fuel(50, 50)).toBeCloseTo(15.3, 2);
    expect(fuel(40, 16)).toBeCloseTo(5.69, 2);
    expect(fuel(24, 16)).toBeCloseTo(5.16, 2);
    expect((fuel(40, 16) - fuel(24, 16)) / fuel(40, 16)).toBeCloseTo(0.093, 3);
    expect(fuel(50, 12.5) / 12.5).toBeCloseTo(0.41, 2);
    expect(fuel(50, 37.5) / 37.5).toBeCloseTo(0.32, 2);
    expect(blog).toMatch(/0\.53 L\/h, about 9%/);
    expect(blog).toMatch(/0\.41 L\/kWh/);
  });

  it('batch 8: net metering cites LN 104 of 2024 without a bill-saving percentage; contract FAQ has no 40%', () => {
    const faq = visible(read('app/faq/page.tsx'));
    expect(faq).toMatch(/Legal Notice 104 of 2024/);
    expect(faq).not.toMatch(/reduce your electricity bill by 50-80%|We handle the entire KPLC application and approval/);
    expect(visible(read('app/generators/GeneratorsPageClient.tsx'))).not.toMatch(/typically save 40%/);
  });

  it('batch 9: guarantees and warranties match owner-confirmed terms; incinerator blog states the reference conditions', () => {
    const gs = visible(read('app/generators/GeneratorsStaticSections.tsx'));
    expect(gs).not.toMatch(/Used and refurbished sets carry different terms|Money-Back|Price Match/);
    expect(gs).toMatch(/Warranty on Every Set We Sell/);
    const fab = visible(read('app/solutions/fabrication/page.tsx'));
    expect(fab).not.toMatch(/"12 Months"|"2-5 Years"|Adhesion guarantee|Re-work at no cost/);
    const solar = visible(read('app/solar/page.tsx'));
    expect(solar).not.toMatch(/Certified Installation|take 2-5 days/);
    expect(visible(read('app/maintenance-hub/general/page.tsx'))).not.toMatch(/Guaranteed Work/);
    expect(visible(read('app/gallery/page.tsx'))).not.toMatch(/Quality Guarantee/);
    const inc = visible(read('app/blog/incinerator-systems-waste-management/page.tsx'));
    expect(inc).not.toMatch(/30\+ seconds|non-hazardous|compliance guaranteed|KES \d|48 hours|Desktop/);
    expect(inc).toMatch(/850°C for at least 2 seconds/);
    expect(inc).toMatch(/2010\/75\/EU/);
  });

  it('batch 10: standalone blog posts carry no invented figures and their worked numbers are correct', () => {
    const b = (slug: string) => visible(read(`app/blog/${slug}/page.tsx`));
    const noKes = /KES ?\d+(\.\d+)?[KM]? ?[-–] ?\d/; // price bands; computed single figures are allowed
    expect(b('maintenance-contracts-roi')).not.toMatch(/Spark plug|KES 1\.2M|18-24 months|KES 30-50K/);
    expect(60000 + 6 * 40000).toBe(300000);
    expect(b('solar-generator-hybrid-integration')).not.toMatch(/South-facing preferred|Lithium Phosphate \(Better\)|5-Year Savings|60-80 sqm/);
    expect(10000 / 210).toBeCloseTo(47.6, 1);
    const roi = b('solar-roi-kenya-real-numbers');
    expect(roi).not.toMatch(/5-8% per year|15-25%|48-60 months/);
    const rate = 20.18 + 3.54 + 1.0031 + 0.013606 + 0.03 + 0.05 * 20.18 + 0.16 * (20.18 + 3.54 + 1.0031);
    expect(rate).toBeCloseTo(29.73, 2);
    expect(3 * 5.0 * 365 * 0.78).toBeCloseTo(4270.5, 1);
    expect(roi).toMatch(/29\.73/);
    const motor = b('motor-rewinding-repair-vs-replace');
    expect(motor).not.toMatch(/3-7 days|KES 450K|Bearings are seized/);
    expect((15 / 0.9 - 15 / 0.915) * 6000).toBeCloseTo(1639, 0);
    expect(b('ups-vs-generator-which-is-right')).not.toMatch(/80-90 dB|UPS stops discharging|Zero patient risk/);
    expect(4.8 * 0.92 / 3).toBeCloseTo(1.47, 2);
    const elm = b('electrical-load-management');
    expect(elm).not.toMatch(/15-minute power draw|25% lower bill|75% less energy/);
    expect(80 * (Math.tan(Math.acos(0.8)) - Math.tan(Math.acos(0.95)))).toBeCloseTo(33.7, 1);
    const hvac = b('hvac-sizing-kenya-climate');
    expect(hvac).not.toMatch(/150-300 watts|1 ton per 80 sqm|35-40°C/);
    expect(3000 + 2000 + 300 + 600 + 960 + 400 + 1.2 * 0.08 * 1006 * 6 + 440).toBeCloseTo(8279, 0);
    expect(b('grid-reliability-africa')).not.toMatch(/Infrastructure Report|ICASA|65-75%|Free Facility Assessment|href="#"/);
    expect((180 + 68) / 1001).toBeCloseTo(0.248, 3);
    expect(b('three-phase-power-explained')).not.toMatch(/one power wire|57 kW max|KES 1\.2-1\.5 per watt/);
    expect(Math.sqrt(3) * 415 * 63).toBeCloseTo(45285, -1);
    expect(b('water-pump-maintenance-5-checks')).not.toMatch(/prevent 80%|KES 200K|1\.5-3\.5 bar/);
    expect(b('high-voltage-systems-industrial-power')).not.toMatch(/5-15% energy|reliability is absolute|zero downtime|66kV, 132kV/);
    expect((11000 / 415) ** 2).toBeCloseTo(702.6, 1);
    expect(b('generator-wont-start-5-fixes')).not.toMatch(/80% of generator start failures|30-60 minutes|for 10 minutes|hand-crank/);
    expect(b('generator-roi')).not.toMatch(/6-18 months|KES 500K - 5M/);
    for (const slug of ['maintenance-contracts-roi', 'solar-generator-hybrid-integration', 'motor-rewinding-repair-vs-replace',
      'ups-vs-generator-which-is-right', 'electrical-load-management', 'three-phase-power-explained', 'water-pump-maintenance-5-checks',
      'high-voltage-systems-industrial-power', 'generator-roi']) {
      expect(b(slug)).not.toMatch(noKes);
    }
    const ex = read('lib/data/blog-directory-articles.ts');
    expect(ex).not.toMatch(/15–25% off|success rates by county|what they cost in Kenya|sub-Saharan grid reliability/);
  });

  it('batch 10: gallery shows no result metrics or unverifiable approvals on named projects', () => {
    const g = visible(read('app/gallery/page.tsx'));
    expect(g).not.toMatch(/100% Reliability|30% Cost Reduction|95% Downtime Reduction|KSh 1\.8M|70% Bill Reduction|reducing electricity bills by 70%|80% Energy Savings|10-Year Warranty|EPA Compliant|KPLC Approved|Welding Certified|5-Year Contract|Same-Day Dispatch|500-Hour Intervals/);
  });

  it('batch 11: data-driven blog articles carry no invented prices, stats or contradictory engineering', () => {
    const src = read('lib/data/blog-articles.ts');
    const art = (slug: string) => {
      const a = src.indexOf(`    id: '${slug}',`);
      expect(a).toBeGreaterThan(-1);
      const z = src.indexOf('\n  },', a + 10); // end of this article object, before the next one's audit comment
      return src.slice(a, z === -1 ? undefined : z);
    };
    expect(art('generator-maintenance-tips-kenya')).not.toMatch(/4-8 power outages|20,000\+ hours|Maintenance Packages|KES 50,000-200,000/);
    expect(art('generator-cost-saving-strategies')).not.toMatch(/40%|708,000|12-16/);
    const buy = art('generator-buying-guide-kenya');
    expect(buy).not.toMatch(/2,100,000|1,400,000|20-40% above|5-10% discount|5-15% typical|910,000|100,000 to several million|showroom in Nairobi|Cash transactions only|certified refurbished/);
    expect(buy).toMatch(/2-year warranty on every generator we sell, new or used/);
    expect(675 + (1200 - 200)).toBe(1675);
    expect((1675 * 1.25) / 1000 / 0.8).toBeCloseTo(2.6, 1);
    const safety = art('generator-safety-tips-kenya');
    expect(safety).not.toMatch(/Over 100 Kenyans|family of four|dozens of Kenyans|2\.4m|Class C for electrical|criminal charges|KEBS standards/);
    expect(safety).toMatch(/Kisii County/);
    expect(art('generator-fire-safety-prevention')).not.toMatch(/\(Class C\)|2kg minimum|every 5 years|1\.5m clearance|5\+ minutes/);
    const solar = art('solar-energy-solutions-kenya');
    expect(solar).not.toMatch(/KES 750,000|350,000-500,000|15-20% in recent|Zero VAT|Tier-1 panel|20-30% reduction| 150 \| 24 \| 3\.6/);
    expect((2.75 * 1.3) / 5).toBeCloseTo(0.72, 2);
    expect(1.6 / 0.8 / 0.9).toBeCloseTo(2.2, 1);
    expect(art('weather-impact-generators-kenya-counties')).not.toMatch(/~20%|~24%|~80kVA|compensation kit|winter-grade|150-200 hours/);
    expect(art('diesel-generator-best-practices')).not.toMatch(/50-80%|Total, Shell, Rubis|20,000-30,000|3-4 years|3-5 minutes/);
    const roi = art('generator-roi-analysis-kenya');
    expect(roi).not.toMatch(/6-18 months|4-8 outages|3-5% of purchase|2\.25 years|1\.7 years|Free consultation/);
    expect(0.273 * 12 + 0.033 * 16).toBeCloseTo(3.804, 3);
    expect(3.804 * 100 * 227.76).toBeCloseTo(86640, -1);
    expect(roi).toMatch(/3\.804 x 100 x 227\.76 = \*\*about KES 86,600 a year\*\*/);
    expect(art('solar-installation-tips-kenya')).not.toMatch(/ERC license|5-10% discount|5-15% typically|30-40% deposit/);
    expect(art('generator-procurement-kenya')).not.toMatch(/KES 700-900K|10-20% potential|40-60% cost|45-50%|25% import duty|Authorized Local Dealers/);
    expect(art('generator-servicing-cost-kenya')).not.toMatch(/KES \d|match or beat|2-3x longer|15,000-20,000 Hours/);
    const kwh = art('true-cost-per-kwh-kenya');
    expect(kwh).not.toMatch(/8-15|40-55|40-70%|3-5 years|nearly twice/);
    expect((0.273 * 60 + 0.033 * 80) * 227.76 / 60).toBeCloseTo(72.2, 1);
    expect(0.405 * 227.76).toBeCloseTo(92.2, 1);
    expect(0.361 * 227.76).toBeCloseTo(82.2, 1);
    expect(kwh).toMatch(/KES 227\.76/);
    expect(kwh).not.toMatch(/KES 170/);
    expect((0.273 * 20 + 0.033 * 80) / 20 / ((0.273 * 64 + 0.033 * 80) / 64)).toBeCloseTo(1.29, 2);
    expect(art('power-factor-correction-kenya')).not.toMatch(/within 12 months|within a year|0\.7-0\.8/);
    expect(200 * (Math.tan(Math.acos(0.75)) - Math.tan(Math.acos(0.95)))).toBeCloseTo(110.6, 0);
    expect(art('hv-intake-upgrade-kenya')).toMatch(/132kV, 220kV and 400kV/);
  });

  it('batch 11: /generators no longer mounts the invented "Hot Generator Deals" widget; sizing counts surge once', () => {
    const g = visible(read('app/generators/GeneratorsPageClient.tsx'));
    expect(g).not.toMatch(/<GeneratorSalesBooster|Hot Generator Deals|import\('@\/components\/generators\/GeneratorSalesBooster'\)/);
    const calc = read('components/generators/GeneratorSizingCalculator.tsx');
    expect(calc).toMatch(/appliance\.watts \* Math\.max\(appliance\.startupMultiplier - 1, 0\)/);
  });

  it('batch 12: AC, solar sizing, solar hub parts and Oracle wiring carry no unsourced prices or stock claims', () => {
    const ac = visible(read('app/solutions/ac/page.tsx'));
    expect(ac).not.toMatch(/KES \d|40-60% of electricity|30-50%|5-15%|24-36 Months|well-stocked/);
    const acLayout = read('app/solutions/ac/layout.tsx');
    expect(acLayout).not.toMatch(/KES \d|fixes 60%|× 25 BTU|25 BTU per square foot|0\.5 ton/);
    expect((12 * 10.764 * 25)).toBeLessThan(9000 / 2); // the removed formula disagreed with the table by > 2x
    const ss = visible(read('app/solutions/solar-sizing/page.tsx'));
    expect(ss).not.toMatch(/KES \d|1\.5 days|Full energy independence/);
    expect((4.8 * 0.8) / 3).toBeCloseTo(1.28, 2);
    expect((19.2 * 0.8) / 20).toBeCloseTo(0.77, 2);
    const manuals = read('lib/maintenance-hub/solar-repair-manuals.ts');
    expect(manuals).not.toMatch(/KES|availability: 'in-stock',/);
    expect(read('app/maintenance-hub/solar/page.tsx')).toMatch(/not manufacturer part numbers/);
    expect(read('components/generator-oracle/panels/WiringDiagnosticFlows.tsx')).not.toMatch(/KES/);
  });

  it('batch 12b: repair-cost bands follow the owner policy; KPLC tariff table and borehole fluoride corrected', () => {
    for (const f of ['lib/maintenance-hub/solar-fault-codes.ts', 'lib/maintenance-hub/solar-faults/inverter-faults-part1.ts',
      'lib/maintenance-hub/solar-faults/inverter-faults-part2.ts', 'lib/maintenance-hub/solar-faults/inverter-faults-part3.ts',
      'lib/maintenance-hub/comprehensive-fault-database.ts', 'lib/maintenance-hub/comprehensive-solar-faults.ts',
      'lib/technical/inverter-maintenance/index.ts', 'lib/maintenance-hub/motors-bible.ts', 'lib/solar/solarMaintenanceDatabase.ts',
      'lib/maintenance-hub/comprehensive-services-data.ts', 'lib/generator-oracle/controller-repair-manuals.ts', 'app/troubleshooting/page.tsx']) {
      expect(read(f), f).not.toMatch(/(KES|KSh|Ksh) ?\d/);
    }
    expect(read('lib/generator-oracle/controller-repair-manuals.ts')).not.toMatch(/availability: 'in-stock'\s*[,}]/);
    const el = read('app/maintenance-hub/electrical/page.tsx');
    expect(el).not.toMatch(/15\.80\/kWh|14\.50\/kWh|KES 150\/month|KES 1,600|16mm² minimum from pole|ERC registered|≤20Ω/);
    // Either the literal sourced table (truth branch) or r11's table built from lib/solar-genius/kplc-tariff-2023.json.
    expect(el).toMatch(/KES 12\.22 \/ 16\.40 \/ 20\.18 per kWh|KPLC_TARIFF_2023\.smallCommercial/);
    const sc3 = 20.18 + 3.54 + 1.0031 + 0.013606 + 0.03 + 0.05 * 20.18 + 0.16 * (20.18 + 3.54 + 1.0031);
    expect(sc3).toBeCloseTo(29.73, 2);
    const bh = read('app/maintenance-hub/borehole/page.tsx');
    expect(bh).not.toMatch(/drilling_cost: 'KES|Pump installation: KES|budget about KES 25,000/);
    expect(bh).toMatch(/county: 'Nairobi'[^\n]*fluoride: 'Often high'/);
    expect(bh).toMatch(/county: 'Nakuru'[^\n]*fluoride: 'High'/);
  });

  it('batch 13: diesel prices use the sourced EPRA Nairobi maximum (KES 227.76/L) everywhere; deep dive uses the HOMER curve', () => {
    const dd = read('components/generators/GeneratorEngineeringDeepDive.tsx');
    expect(dd).not.toMatch(/40–70%|≈ KSh 165|KSh&nbsp;47\/kWh|genuine 80&nbsp;kVA/);
    expect(dd).toMatch(/y: 8\.1 \}[\s\S]*y: 13\.6 \}[\s\S]*y: 19\.0 \}[\s\S]*y: 24\.5 \}/);
    expect(dd).toMatch(/19\.0&nbsp;L\/h × 227\.76 ÷ 60&nbsp;kW ≈ KSh&nbsp;72\/kWh/);
    // HOMER linear fuel curve, 80 kW set: F = 0.273·P + 0.033·80.
    expect([20, 40, 60, 80].map((p) => +(0.273 * p + 0.033 * 80).toFixed(1))).toEqual([8.1, 13.6, 19.0, 24.5]);
    expect(19.02 * 227.76 / 60).toBeCloseTo(72.2, 1);
    expect(read('lib/solar/sizing.ts')).toMatch(/DEFAULT_DIESEL_KES_PER_LITRE = 228;/);
    // r11 rewrote the hub Verifier and Lifecycle tools: no fuel price or tariff is prefilled.
    expect(read('components/hub/VerifierClient.tsx')).not.toMatch(/FUEL_PRICE_KES_PER_LITRE\s*=\s*195|GRID_TARIFF_KES_PER_KWH\s*=\s*28/);
    expect(read('components/hub/LifecycleClient.tsx')).not.toMatch(/fuelPrice: 195|tariff: 27,/);
    expect(read('lib/hub/quoteExporters.ts')).not.toMatch(/KES 195\/L|KES 28\/kWh/);
    expect(read('lib/data/blog-articles.ts')).not.toMatch(/KES 170 per litre|KES 170 a litre/);
  });

  it('r12 audit: worked figures match their own arithmetic; VOLTKA prices state their basis', () => {
    const roi = read('app/blog/solar-roi-kenya-real-numbers/page.tsx');
    // 3 kWp × 5.0 PSH × 365 × 0.78 = 4,270.5 kWh, shown to the nearest 10 as 4,270; 4,270 × 29.73 = 126,947.1; 70% = 88,863.
    expect(Math.round((3 * 5.0 * 365 * 0.78) / 10) * 10).toBe(4270);
    expect(Math.round(4270 * 29.73)).toBe(126947);
    expect(Math.round(4270 * 29.73 * 0.7)).toBe(88863);
    expect((500000 / 126947).toFixed(1)).toBe('3.9');
    expect(roi).toMatch(/Value: 4,270 × KES 29\.73<\/span><span>KES 126,947\/year/);
    expect(roi).toMatch(/falls to KES 88,863/);
    expect(roi).not.toMatch(/126,970|88,880/);
    // Diesel fuel cost against the grid: 72.2 ÷ 29.73 = 2.43, 92.2 ÷ 29.73 = 3.10 — never "two and a half".
    expect(72.2 / 29.73).toBeCloseTo(2.43, 2);
    expect(92.2 / 29.73).toBeCloseTo(3.1, 2);
    expect(read('components/generators/GeneratorEngineeringDeepDive.tsx')).toMatch(/about 2\.4 times the KSh&nbsp;29\.73/);
    const blog = read('lib/data/blog-articles.ts');
    expect(blog).toMatch(/about 2\.4 times grid power in fuel alone at 75% load \(72\.2 ÷ 29\.73\), and about 3\.1 times at 25% load \(92\.2 ÷ 29\.73\)/);
    expect(blog + read('components/generators/GeneratorEngineeringDeepDive.tsx')).not.toMatch(/two and a half times/);
    // Healthcare cards: list price with its basis (lib/pricing/voltkaConfirmedPrices.ts: open 312 = 4.0M, 100 = 2.1M).
    const hc = read('app/industries/healthcare/page.tsx');
    expect(hc).toMatch(/VOLTKA 312 kVA from KES 4,000,000 \(list of 5 Nov 2026; open frame, generator only, ex-warehouse, excl\. VAT\)/);
    expect(hc).toMatch(/VOLTKA 100 kVA from KES 2,100,000 \(list of 5 Nov 2026; open frame, generator only, ex-warehouse, excl\. VAT\)/);
    expect(hc).not.toMatch(/Typical Cost:/);
  });

  it('batch 14: /services/* price bands, tiers and ROI tables carry no unsourced KES; VOLTKA figures match the confirmed list', async () => {
    const { ALL_SERVICES: allServices } = await import('@/lib/services/allServices');
    const { VOLTKA_CONFIRMED_PRICES } = await import('@/lib/pricing/voltkaConfirmedPrices');
    const confirmed = new Set<number>();
    for (const r of VOLTKA_CONFIRMED_PRICES) for (const v of [r.openKes, r.silentKes]) if (typeof v === 'number') confirmed.add(v);
    for (const s of allServices) {
      const texts = [s.priceRange, s.startingPrice, s.metaDescription ?? '', ...(s.pricingTiers ?? []).map((t) => t.price)];
      for (const t of texts) {
        for (const m of t.matchAll(/KES ([\d,]+)/g)) {
          const n = Number(m[1].replace(/,/g, ''));
          expect(confirmed.has(n), `${s.slug}: ${t}`).toBe(true);
        }
      }
    }
    const ac = allServices.find((s) => s.slug === 'ac-installation')!;
    expect(ac.priceRange).toBe('Quoted after a site survey');
    expect(ac.metaDescription).not.toMatch(/KES/);
    const bibles = read('lib/services/serviceBibles.ts');
    const roiRows = bibles.split('\n').filter((l) => /\{ scenario: /.test(l));
    expect(roiRows.length).toBeGreaterThanOrEqual(40);
    for (const r of roiRows.filter((l) => !/VOLTKA/.test(l))) expect(r, r.slice(0, 80)).not.toMatch(/KES|KSh|~70%|10–15%|year 5/);
    expect(read('components/services/ServiceBiblePanel.tsx')).not.toMatch(/typical\s+ranges for the Kenyan market/);
  });

  it('batch 14b: /solutions/incinerators carries no unsourced prices; FAQ schema attributes the 850 °C / 2 s rule to EU IED', () => {
    const p = read('app/solutions/incinerators/page.tsx');
    expect(p).not.toMatch(/'KES [\d,]+ - [\d,]+'/);
    expect(p).toMatch(/price: 'On quotation', installation: 'Quoted per site'/);
    const l = read('app/solutions/incinerators/layout.tsx');
    expect(l).not.toMatch(/KES|Add 20-30%|<50mg\/Nm³/);
    expect(l).toMatch(/2010\/75\/EU, Article 50/);
    const v = visible(p);
    expect(v).not.toMatch(/WHO Guideline|EU WID compliant|minimum 50 meters|<50 mg\/Nm³|NEMA-accredited laboratories/);
    expect(p).toMatch(/Fourteenth Schedule/);
    expect(p).toMatch(/whoLimit: '0\.1 ng I-TEQ\/Nm³/);
  });

  it('batch 14d: high-voltage and fabrication pages carry no unsourced prices; unconfirmed portfolio values withdrawn', () => {
    for (const f of ['app/solutions/high-voltage/page.tsx', 'app/solutions/fabrication/page.tsx']) {
      const v = visible(read(f));
      expect(v, f).not.toMatch(/KES \d/);
      expect(v, f).toMatch(/priceRange: "On quotation",\s*leadTime: "Confirmed with the quote"/);
    }
    const fab = visible(read('app/solutions/fabrication/page.tsx'));
    expect(fab).not.toMatch(/Project Portfolio|Major Cement Manufacturer|\{project\.value\}|\{project\.client\}/);
    // Owner 2026-12-07: the six portfolio projects were not real; removed entirely.
    expect(fab).not.toMatch(/Cement Factory Expansion|Oil Terminal Storage Tanks|Geothermal Power Plant"|Beverage Processing Plant|Mining Crushing Plant|Airport Terminal Expansion|\{project\.title\}/);
    expect(fab).not.toMatch(/Indicative pricing for fabrication services/);
  });

  it('batch 14e: maintenance hubs (general, motors, HVAC) and enhanced-services data carry no unsourced cost bands', () => {
    for (const f of ['app/maintenance-hub/general/page.tsx', 'app/maintenance-hub/motors/page.tsx', 'app/maintenance-hub/hvac/page.tsx',
      'lib/maintenance-hub/enhanced-services-data.ts', 'lib/maintenance-hub/enhanced-services-part2.ts',
      'lib/maintenance-hub/enhanced-services-part3.ts', 'lib/maintenance-hub/enhanced-services-part4.ts']) {
      expect(visible(read(f)), f).not.toMatch(/KES \d/);
    }
  });
});
