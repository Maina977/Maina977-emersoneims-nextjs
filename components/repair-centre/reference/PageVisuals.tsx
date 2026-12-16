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
import * as A from './ArticleFigures';
import CombinerBoxSheet from '@/components/reference/CombinerBoxSheet';
import PvPlantSheet from '@/components/reference/PvPlantSheet';
import BatteryBankSheet from '@/components/reference/BatteryBankSheet';
import AtsPanelSheet from '@/components/reference/AtsPanelSheet';
import SpdSheet from '@/components/reference/SpdSheet';
import BilSheet from '@/components/reference/BilSheet';
import FuelDayTankSheet from '@/components/reference/FuelDayTankSheet';

export type VisualTopic = 'generators' | 'motors' | 'solar' | 'borehole' | 'pumps' | 'aircon' | 'incinerators' | 'plumbing' | 'cctv' | 'fencing' | 'electrical' | 'ups' | 'safety'
  | 'threephase' | 'backup' | 'hv' | 'loadmgmt' | 'outage' | 'diagnosis' | 'plantcodes' | 'maintenance';

/* Equipment drawing sheets (owner 2026-12-16: labelled equipment drawings with elevations, formulas and worked examples). */
const SHEETS: Partial<Record<VisualTopic, ReactNode[]>> = {
  solar: [<CombinerBoxSheet key="cb" />, <PvPlantSheet key="pv" />],
  ups: [<BatteryBankSheet key="bat" />],
  backup: [<AtsPanelSheet key="ats" />],
  outage: [<AtsPanelSheet key="ats" />],
  electrical: [<SpdSheet key="spd" />],
  hv: [<BilSheet key="bil" />],
  generators: [<FuelDayTankSheet key="fuel" />],
  maintenance: [<FuelDayTankSheet key="fuel" />],
};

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
  threephase: { heading: 'Single-phase and three-phase in a distribution board', figs: [<W.DbSingleVsThree key="a" />, <H.StarDelta key="b" />], ref: ['/services/distribution-boards', 'distribution boards reference'] },
  backup: { heading: 'How a generator, transfer switch and UPS fit together', figs: [<W.AtsSingleLine key="a" />, <U.UpsTopologies key="b" />], ref: ['/services/ats-changeover', 'ATS and changeover reference'] },
  hv: { heading: 'How a medium-voltage supply reaches your board', figs: [<A.HvSupplyChain key="a" />, <W.EarthingSystems key="b" />], ref: ['/repair-centre/safety', 'safety reference'] },
  loadmgmt: { heading: 'Maximum demand and how staggering lowers it', figs: [<A.LoadStagger key="a" />, <W.DbSingleVsThree key="b" />], ref: ['/services/distribution-boards', 'distribution boards reference'] },
  outage: { heading: 'The outage sequence your plan has to cover', figs: [<A.OutageResponseFlow key="a" />, <W.AtsSingleLine key="b" />], ref: ['/services/ats-changeover', 'ATS and changeover reference'] },
  diagnosis: { heading: 'How a generator fault is found', figs: [<A.GeneratorDiagnosisFlow key="a" />, <H.ControllerIO key="b" />, <H.Loto key="c" />], ref: ['/repair-centre/generators', 'generator repair reference'] },
  plantcodes: { heading: 'How an engine fault code is read', figs: [<H.J1939Dtc key="a" />, <A.GeneratorDiagnosisFlow key="b" />], ref: ['/repair-centre/generators', 'generator repair reference'] },
  maintenance: { heading: 'What a generator service checks', figs: [<H.GensetAnatomy key="a" />, <H.FuelPath key="b" />], ref: ['/repair-centre/generators', 'generator repair reference'] },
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

/** panel: draw on its own dark panel, for light-themed pages such as the Hub. sheets: false leaves out the equipment
 *  drawing sheets, whose worked examples use a 400 V supply (pages about other countries state no voltages). */
export default function PageVisuals({ topic, panel = false, sheets = true }: { topic?: VisualTopic; panel?: boolean; sheets?: boolean }) {
  if (!topic) return null;
  const t = TOPICS[topic];
  return (
    <section className={panel ? 'mt-6 rounded-xl bg-slate-950 px-4 py-6' : 'max-w-5xl mx-auto px-4 py-10'} aria-labelledby={`visuals-${topic}`}>
      <h2 id={`visuals-${topic}`} className="text-2xl font-bold text-white">{t.heading}</h2>
      {t.figs}
      {sheets && SHEETS[topic]}
      {t.ref && <p className="mt-2 text-slate-300">Step-by-step fault-finding, checks and standards are in the <Link href={t.ref[0]} className="text-cyan-400 hover:text-cyan-300 underline">{t.ref[1]}</Link>.</p>}
    </section>
  );
}
