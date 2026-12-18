/**
 * Content-safety withdrawal, 2026-11-25.
 *
 * Management rule: generator content the independent audit classed C
 * (CONTENT-SAFETY-CLASSIFICATION.md, oracle-content-audit-2026-11-25) is
 * withdrawn from the rendered page AND from any JSON-LD / metadata that
 * republishes it, until corrected and independently reviewed. A and B content
 * stays. Titles, URLs, canonicals, robots and sitemap entries do not change.
 *
 * Per-group checks live in ./content-safety-withdrawal/*. This file adds the
 * SEO-identity check against the snapshot taken at 4c2a6ee5 before any change.
 */
import { describe, it, expect } from 'vitest';
import snapshot from '../fixtures/content-safety-withdrawal-2026-11-25.routes.json';
import { collectRouteMeta, identityOf, type RouteMeta } from './content-safety-withdrawal/route-meta';
import { registerFaultsTests } from './content-safety-withdrawal/faults';
import { registerRepairCentreTests } from './content-safety-withdrawal/repair-centre';
import { registerTroubleshootingSolutionsTests } from './content-safety-withdrawal/troubleshooting-solutions';
import { registerServicesBibleKbTests } from './content-safety-withdrawal/services-bible-kb';
import { registerBlogGeneratorsPlantTests } from './content-safety-withdrawal/blog-generators-plant';
import { registerVerificationFollowupTests } from './content-safety-withdrawal/verification-followups';
import { CONTENT_SAFETY_WITHDRAWN_MESSAGE } from '@/lib/safety/contentWithdrawal';

describe('content-safety withdrawal 2026-11-25', () => {
  it('uses the agreed notice text', () => {
    expect(CONTENT_SAFETY_WITHDRAWN_MESSAGE).toBe(
      'These steps are temporarily withdrawn while safety checks are updated. Consult the OEM service manual for your model and a qualified technician.',
    );
  });

  describe('SEO identity of every affected route is unchanged', () => {
    let now: Record<string, RouteMeta>;
    it('collects current metadata', async () => {
      now = await collectRouteMeta();
      expect(Object.keys(now).sort()).toEqual(Object.keys(snapshot.routes).sort());
    }, 120000);

    it('titles, OG/Twitter titles, canonicals and robots match the pre-change snapshot', () => {
      // Deliberate title changes made after the snapshot, each reviewed on its own. Canonical and robots
      // must still match. 2026-12-06: service-title rewrites allowed once the template removal shipped.
      const T = 'Generator Repair Nairobi & Kenya | 24/7 | EmersonEIMS';
      // 2026-12-06 site truth audit batch 11: the buying guide's "Expert Tips to Get the Best Deal" title went with
      // the invented discounts it promised.
      const B = 'Generator Buying Guide for Kenya: Sizing, Ratings, New or Used, and Comparing Quotations';
      const INTENDED_TITLES: Record<string, { title: string | { absolute: string }; ogTitle: string; twitterTitle: string }> = {
        '/services/generator-repairs': { title: T, ogTitle: T, twitterTitle: T },
        // 2026-12-12 Bing Site Scan (title too long): a 53-character search title; OG/Twitter keep the headline.
        '/blog/generator-buying-guide-kenya': { title: { absolute: 'Generator Buying Guide for Kenya: Sizing, New or Used' }, ogTitle: B, twitterTitle: B },
      };
      // 2026-12-11 (owner request): the Plant & Equipment Oracle became a diagnostic machine, not only a code list.
      // Only its title changed; OG/Twitter titles stay as they were (none set).
      const PLANT = { title: 'Plant & Machinery Diagnostics and Fault Codes — Free' } as unknown as (typeof INTENDED_TITLES)[string];
      INTENDED_TITLES['/plant-equipment-oracle'] = PLANT;
      // 2026-12-12 Bing Site Scan (title too long): these keep their wording but drop the " | EmersonEIMS Kenya"
      // suffix that took them past 60 characters (seoTitle, lib/seo/pageTitle.ts). OG/Twitter titles unchanged.
      const ABS = (t: string) => ({ title: { absolute: t } }) as unknown as (typeof INTENDED_TITLES)[string];
      INTENDED_TITLES['/blog/generator-wont-start-5-fixes'] = ABS("Why Your Generator Won't Start: 5 Common Causes & Quick Fixes");
      INTENDED_TITLES['/blog/grid-reliability-africa'] = ABS('Grid Reliability Across Africa: Hidden Cost of Downtime');
      INTENDED_TITLES['/blog/ups-vs-generator-which-is-right'] = ABS('UPS vs Generator: Which Backup Power Is Right for You?');
      INTENDED_TITLES['/blog/solar-generator-hybrid-integration'] = ABS('Solar + Generator Hybrid Integration: Best of Both Worlds');
      INTENDED_TITLES['/blog/incinerator-systems-waste-management'] = ABS('Medical Incinerator Systems: Waste Management Solutions');
      // 2026-12-15 (owner: services must be found in Kenya searches): the title now names Kenya, as the page does.
      const DB = 'Distribution Boards & Panel Fabrication Kenya | EmersonEIMS';
      INTENDED_TITLES['/services/distribution-boards'] = { title: DB, ogTitle: DB, twitterTitle: DB };
      // 2026-12-16 (owner: "generator maintenance in Nairobi / Kenya" searches): repair page names maintenance too.
      const GR = 'Generator Repair & Maintenance Nairobi, Kenya | EmersonEIMS';
      INTENDED_TITLES['/services/generator-repairs'] = { title: GR, ogTitle: GR, twitterTitle: GR };
      INTENDED_TITLES['/generators/maintenance'] = { title: 'Generator Maintenance in Kenya & Nairobi' } as unknown as (typeof INTENDED_TITLES)[string];
      for (const [route, before] of Object.entries(snapshot.routes as Record<string, RouteMeta>)) {
        expect(identityOf(now[route]), route).toEqual({ ...identityOf(before), ...(INTENDED_TITLES[route] ?? {}) });
      }
    });

    it('sitemap URLs match the pre-change snapshot', async () => {
      const sitemap = (await import('@/app/sitemap')).default;
      const urls = (await sitemap()).map((e) => e.url).sort();
      // Real pages added after the snapshot, each reviewed on its own. The
      // snapshot itself stays the 2026-11-25 record.
      const ADDED_SINCE_SNAPSHOT = ['https://www.emersoneims.com/service-network', 'https://www.emersoneims.com/services/cctv-installation', 'https://www.emersoneims.com/services/electric-fencing', 'https://www.emersoneims.com/services/security-systems', 'https://www.emersoneims.com/warranty', 'https://www.emersoneims.com/services/generator-synchronisation', 'https://www.emersoneims.com/repair-centre/measurements', 'https://www.emersoneims.com/repair-centre/measurements/two-pole-voltage-tester', 'https://www.emersoneims.com/repair-centre/measurements/digital-multimeter', 'https://www.emersoneims.com/repair-centre/measurements/clamp-meter', 'https://www.emersoneims.com/repair-centre/measurements/insulation-resistance-tester', 'https://www.emersoneims.com/repair-centre/measurements/earth-resistance-tester', 'https://www.emersoneims.com/repair-centre/measurements/pv-tester', 'https://www.emersoneims.com/repair-centre/measurements/battery-tester', 'https://www.emersoneims.com/repair-centre/measurements/power-quality-analyser', 'https://www.emersoneims.com/repair-centre/measurements/frequency-meter-and-tachometer', 'https://www.emersoneims.com/repair-centre/measurements/infrared-thermometer-and-thermal-camera', 'https://www.emersoneims.com/repair-centre/measurements/non-contact-voltage-detector', 'https://www.emersoneims.com/repair-centre/cable-sizing', 'https://www.emersoneims.com/plant-equipment-oracle/3d-drawings', 'https://www.emersoneims.com/marine-oracle', 'https://www.emersoneims.com/marine-oracle/3d-drawings', 'https://www.emersoneims.com/east-africa/heavy-generators', 'https://www.emersoneims.com/east-africa/groupes-electrogenes', 'https://www.emersoneims.com/services/load-bank-testing', 'https://www.emersoneims.com/services/power-factor-correction', 'https://www.emersoneims.com/services/cold-rooms', 'https://www.emersoneims.com/services/water-treatment', 'https://www.emersoneims.com/solar-genius-pro/fault-codes/must-inverter', 'https://www.emersoneims.com/solar-genius-pro/fault-codes/shaoan-pump-inverter', 'https://www.emersoneims.com/plant-equipment-oracle/ecm-simulator']; // /plant-equipment-oracle/ecm-simulator 2026-12-19: live ECM fault simulator, explanations server-rendered (owner brief); /solar-genius-pro/fault-codes/shaoan-pump-inverter 2026-12-18: SHAOAN solar pump inverter codes from the maker's manual (owner request); /solar-genius-pro/fault-codes/must-inverter 2026-12-16: MUST inverter fault codes from the maker's manuals (owner request); /services/load-bank-testing, power-factor-correction, cold-rooms, water-treatment 2026-12-15: owner-approved pages for services offered with no page; /east-africa/heavy-generators and /east-africa/groupes-electrogenes 2026-12-14: one real heavy generator service page in English and French (owner directive, owner chose French too); /marine-oracle and /marine-oracle/3d-drawings 2026-12-13: boats and yachts guide with 3D drawings (owner request); /plant-equipment-oracle/3d-drawings 2026-12-13: machine and system 3D drawings with parts lists (owner request); owner-approved 2026-12-05 (network; security division); /warranty 2026-12-06: an existing page rewritten to owner terms; /services/generator-synchronisation 2026-12-06: new real service page (owner request: sync and repair searches); /repair-centre/measurements* 2026-12-06: measurement reference (owner request)
      expect(urls).toEqual([...snapshot.sitemapUrls, ...ADDED_SINCE_SNAPSHOT].sort());
    }, 120000);
  });

  registerFaultsTests();
  registerRepairCentreTests();
  registerTroubleshootingSolutionsTests();
  registerServicesBibleKbTests();
  registerBlogGeneratorsPlantTests();
  registerVerificationFollowupTests();
});
