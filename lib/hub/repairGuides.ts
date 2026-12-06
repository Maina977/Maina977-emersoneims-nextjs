/**
 * Links from the hub (Library, Diagnostics) to the site's own repair-centre guides
 * (audit 2026-12-06, M1 and C6). Built from the registry, on the server, so every link is a
 * page that exists (/repair-centre/{hub}/{slug}, the route app/repair-centre/[hub]/[slug]
 * serves) and only titles and short facts reach the client bundle, never article bodies.
 */
import { REPAIR_ARTICLES, REPAIR_HUBS } from '@/lib/repair-centre';

export interface GuideLink {
  title: string;
  href: string;
  summary: string;
  /** Repair-centre hub slug, e.g. 'ups'. */
  hub: string;
  hubTitle: string;
  /** YYYY-MM-DD from the article header. */
  lastReviewed: string;
}

/** Hubs relevant to solar, UPS, inverters and safe electrical work. */
export const SOLAR_UPS_REPAIR_HUBS = ['ups', 'inverters', 'solar', 'safety', 'testing-tools'] as const;

export function repairGuideLinks(hubs: readonly string[]): GuideLink[] {
  const titles = new Map(REPAIR_HUBS.map((h) => [h.slug, h.title]));
  return REPAIR_ARTICLES
    .filter((a) => hubs.includes(a.hub))
    .map((a) => ({
      title: a.header.title,
      href: `/repair-centre/${a.hub}/${a.slug}`,
      summary: a.header.equipmentCategory,
      hub: a.hub,
      hubTitle: titles.get(a.hub) ?? a.hub,
      lastReviewed: a.header.lastReviewed,
    }))
    .sort((x, y) => hubs.indexOf(x.hub) - hubs.indexOf(y.hub) || x.title.localeCompare(y.title));
}
