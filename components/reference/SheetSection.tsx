/**
 * A titled group of equipment drawing sheets for pages that need several (owner 2026-12-16: upgrade thin pages with
 * labelled drawings, formulas and worked examples). Server component.
 */
import CombinerBoxSheet from './CombinerBoxSheet';
import PvPlantSheet from './PvPlantSheet';
import BatteryBankSheet from './BatteryBankSheet';
import AtsPanelSheet from './AtsPanelSheet';
import SpdSheet from './SpdSheet';
import BilSheet from './BilSheet';
import FuelDayTankSheet from './FuelDayTankSheet';
import CanopySheet from './CanopySheet';
import EngineCoreSheet from './EngineCoreSheet';
import EngineLubeSheet from './EngineLubeSheet';
import EngineCoolingSheet from './EngineCoolingSheet';
import GovernorAvrSheet from './GovernorAvrSheet';
import BatteryConnectionsSheet from './BatteryConnectionsSheet';
import MotorStarterSheet from './MotorStarterSheet';
import VfdSheet from './VfdSheet';
import TransformerSheet from './TransformerSheet';
import PlcStarterSheet from './PlcStarterSheet';
import ElectricalBasicsSheet from './ElectricalBasicsSheet';
import FuelTransferSheet from './FuelTransferSheet';

const SHEETS = {
  combiner: CombinerBoxSheet, pvplant: PvPlantSheet, battery: BatteryBankSheet, ats: AtsPanelSheet,
  spd: SpdSheet, bil: BilSheet, daytank: FuelDayTankSheet, canopy: CanopySheet,
  engine: EngineCoreSheet, lube: EngineLubeSheet, cooling: EngineCoolingSheet, governor: GovernorAvrSheet,
  bconn: BatteryConnectionsSheet, starter: MotorStarterSheet, vfd: VfdSheet, transformer: TransformerSheet, plc: PlcStarterSheet, basics: ElectricalBasicsSheet, fueltransfer: FuelTransferSheet,
} as const;
export type SheetKey = keyof typeof SHEETS;

export default function SheetSection({ id, title, intro, sheets }: { id: string; title: string; intro: string; sheets: SheetKey[] }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mx-auto max-w-5xl px-4 py-14 scroll-mt-24">
      <h2 id={`${id}-h`} className="text-3xl font-bold text-white">{title}</h2>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-slate-300">{intro}</p>
      {sheets.map((k) => {
        const S = SHEETS[k];
        return <S key={k} />;
      })}
    </section>
  );
}
