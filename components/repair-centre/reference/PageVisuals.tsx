/**
 * Illustrated "how it works" section for service, maintenance-hub and pricing pages (2026-12-10, page-depth batch 3).
 * Reuses the reference drawings by topic and links to the full engineering reference for that topic.
 * Server component. Renders nothing for an unknown topic.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import * as H from './HubFigures';
import * as S from './ServiceFigures';
import * as W from './SwitchingFigures';
import * as U from './Figures';

export type VisualTopic = 'generators' | 'motors' | 'solar' | 'borehole' | 'pumps' | 'aircon' | 'incinerators' | 'plumbing' | 'cctv' | 'fencing' | 'electrical' | 'ups' | 'safety';

const TOPICS: Record<VisualTopic, { heading: string; figs: ReactNode[]; ref?: [string, string] }> = {
  generators: { heading: 'How a generating set works', figs: [<H.GensetAnatomy key="a" />, <H.ControllerIO key="b" />], ref: ['/repair-centre/generators', 'generator repair reference'] },
  motors: { heading: 'How a motor is connected and tested', figs: [<H.StarDelta key="a" />], ref: ['/repair-centre/motors', 'motor repair reference'] },
  solar: { heading: 'How a solar system is wired', figs: [<H.SolarString key="a" />], ref: ['/repair-centre/solar', 'solar repair reference'] },
  borehole: { heading: 'How a borehole is built and pumped', figs: [<S.BoreholeSection key="a" />, <H.PumpCurve key="b" />], ref: ['/repair-centre/pumps', 'pump repair reference'] },
  pumps: { heading: 'How a pump meets its system', figs: [<H.PumpCurve key="a" />, <S.BoreholeSection key="b" />], ref: ['/repair-centre/pumps', 'pump repair reference'] },
  aircon: { heading: 'How air conditioning works', figs: [<S.RefrigerationCycle key="a" />] },
  incinerators: { heading: 'How an incinerator works', figs: [<S.IncineratorChambers key="a" />] },
  plumbing: { heading: 'How a building water supply works', figs: [<S.WaterSupply key="a" />, <H.PumpCurve key="b" />], ref: ['/repair-centre/pumps', 'pump repair reference'] },
  cctv: { heading: 'How a CCTV system fits together', figs: [<S.CctvLayout key="a" />], ref: ['/services/security-systems', 'full security systems guide'] },
  fencing: { heading: 'How an electric fence works', figs: [<S.FenceLayout key="a" />], ref: ['/services/security-systems', 'full security systems guide'] },
  electrical: { heading: 'How a distribution board and earthing work', figs: [<W.DbAnatomy key="a" />, <W.EarthingSystems key="b" />], ref: ['/services/distribution-boards', 'distribution boards reference'] },
  ups: { heading: 'UPS types and sizes', figs: [<U.UpsTopologies key="a" />, <U.UpsSizes key="b" />], ref: ['/repair-centre/ups', 'UPS engineering reference'] },
  safety: { heading: 'Working safely', figs: [<H.Loto key="a" />, <H.MeterUse key="b" />], ref: ['/repair-centre/safety', 'safety reference'] },
};

/* Which topic each page shows. Keys are route slugs. */
export const SERVICE_TOPIC: Record<string, VisualTopic> = {
  'air-conditioning': 'aircon', 'ac-installation': 'aircon', 'borehole-drilling': 'borehole', 'borehole-pumps': 'pumps',
  'cctv-installation': 'cctv', 'electric-fencing': 'fencing', plumbing: 'plumbing', 'solar-inverters': 'solar', 'solar-energy': 'solar',
  'generator-repairs': 'generators', 'cummins-generators': 'generators', 'motor-rewinding': 'motors', 'hospital-incinerators': 'incinerators',
};
export const PRICING_TOPIC: Record<string, VisualTopic> = {
  'generator-prices-kenya': 'generators', 'generator-service-cost-kenya': 'generators', 'ups-price-kenya': 'ups', 'borehole-cost-kenya': 'borehole',
  'borehole-drilling-cost-kenya': 'borehole', 'solar-installation-cost-kenya': 'solar', 'motor-rewinding-cost-kenya': 'motors',
  'air-conditioning-cost-kenya': 'aircon', 'incinerator-price-kenya': 'incinerators', 'electrical-repair-cost-kenya': 'electrical',
};
export const MAINTENANCE_TOPIC: Record<string, VisualTopic> = {
  generators: 'generators', motors: 'motors', solar: 'solar', borehole: 'borehole', hvac: 'aircon', incinerators: 'incinerators',
  plumbing: 'plumbing', electrical: 'electrical', general: 'safety', welding: 'safety', fabrication: 'safety',
};

export default function PageVisuals({ topic }: { topic?: VisualTopic }) {
  if (!topic) return null;
  const t = TOPICS[topic];
  return (
    <section className="max-w-5xl mx-auto px-4 py-10" aria-labelledby={`visuals-${topic}`}>
      <h2 id={`visuals-${topic}`} className="text-2xl font-bold text-white">{t.heading}</h2>
      {t.figs}
      {t.ref && <p className="mt-2 text-slate-300">Step-by-step fault-finding, checks and standards are in the <Link href={t.ref[0]} className="text-cyan-400 hover:text-cyan-300 underline">{t.ref[1]}</Link>.</p>}
    </section>
  );
}
