import HeavyPowerPage, { heavyPowerMetadata } from '@/components/east-africa/HeavyPowerPage';
import SheetSection from '@/components/reference/SheetSection';

export const metadata = heavyPowerMetadata('en');

export default function Page() {
  return (
    <>
      <HeavyPowerPage lang="en" />
      <div className="bg-black">
        <SheetSection id="overhaul-drawings" title="Overhaul drawings: inside the engine, its cooling and its air"
          intro="What an in-frame or major overhaul opens up: the cylinder, piston, crank and timing gears, then the cooling circuit, belt drive and turbocharged air path, with the numbers an overhaul works to. Each drawing comes with the formula and a worked example."
          sheets={['engine', 'cooling']} />
      </div>
    </>
  );
}
