'use client';

/**
 * Security planning calculators (2026-12-05): CCTV storage & network, electric-fence materials,
 * backup power. Preliminary estimates only; the maths and every assumption live in
 * lib/security/calculators.ts (tested). No data leaves the browser.
 */
import { useId, useMemo, useState } from 'react';
import {
  TYPICAL_BITRATE_MBPS, cctvStorage, fenceMaterials, backupPower,
  type FenceType, type BatteryChemistry,
} from '@/lib/security/calculators';

export type SecurityCalcTab = 'cctv' | 'fence' | 'power';

const TABS: Array<{ id: SecurityCalcTab; label: string }> = [
  { id: 'cctv', label: 'CCTV storage & network' },
  { id: 'fence', label: 'Electric fence materials' },
  { id: 'power', label: 'Backup power & solar' },
];

const fmt = (n: number, d = 0) => n.toLocaleString('en-KE', { maximumFractionDigits: d, minimumFractionDigits: d });
const box = 'rounded-xl border border-slate-700 bg-slate-900/60 p-4';
const inp = 'mt-1 w-full rounded-md bg-slate-950 border border-slate-600 px-2 py-1.5 text-white focus:border-amber-500 outline-none';

function Num({ label, value, onChange, min = 0, max, step = 1, hint }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-slate-300">{label}</label>
      <input id={id} type="number" inputMode="decimal" className={inp} value={Number.isFinite(value) ? value : ''} min={min} max={max} step={step}
        onChange={(e) => { const n = Number(e.target.value); onChange(Number.isFinite(n) && n >= min ? (max != null ? Math.min(max, n) : n) : min); }} />
      {hint ? <p className="mt-1 text-xs text-slate-300">{hint}</p> : null}
    </div>
  );
}

function Out({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-800 py-1.5">
      <dt className="text-slate-300">{label}</dt>
      <dd className={strong ? 'font-bold text-amber-300' : 'text-white'}>{value}</dd>
    </div>
  );
}

function Assumptions({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 list-disc pl-5 text-xs text-slate-300 space-y-1">
      {items.map((a) => <li key={a}>{a}</li>)}
    </ul>
  );
}

function CctvPanel() {
  const [cameras, setCameras] = useState(8);
  const [res, setRes] = useState<keyof typeof TYPICAL_BITRATE_MBPS>('4MP');
  const [codec, setCodec] = useState<'h265' | 'h264'>('h265');
  const [bitrate, setBitrate] = useState(TYPICAL_BITRATE_MBPS['4MP'].h265);
  const [hours, setHours] = useState(24);
  const [days, setDays] = useState(30);
  const [allowance, setAllowance] = useState(20);
  const [poe, setPoe] = useState(7);
  const r = useMemo(() => cctvStorage({ cameras, bitrateMbps: bitrate, hoursPerDay: hours, retentionDays: days, allowancePct: allowance, poeWattsPerCamera: poe }), [cameras, bitrate, hours, days, allowance, poe]);
  const resId = useId(); const codecId = useId();
  const pick = (k: keyof typeof TYPICAL_BITRATE_MBPS, c: 'h265' | 'h264') => { setRes(k); setCodec(c); setBitrate(TYPICAL_BITRATE_MBPS[k][c]); };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className={`${box} grid gap-3 sm:grid-cols-2`}>
        <Num label="Number of cameras" value={cameras} onChange={setCameras} max={512} />
        <div>
          <label htmlFor={resId} className="block text-sm text-slate-300">Camera resolution</label>
          <select id={resId} className={inp} value={res} onChange={(e) => pick(e.target.value as keyof typeof TYPICAL_BITRATE_MBPS, codec)}>
            {Object.entries(TYPICAL_BITRATE_MBPS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={codecId} className="block text-sm text-slate-300">Compression</label>
          <select id={codecId} className={inp} value={codec} onChange={(e) => pick(res, e.target.value as 'h265' | 'h264')}>
            <option value="h265">H.265</option>
            <option value="h264">H.264</option>
          </select>
        </div>
        <Num label="Bitrate per camera (Mbps)" value={bitrate} onChange={setBitrate} step={0.5} hint="Typical value filled in; use the camera’s own setting if known." />
        <Num label="Recording hours per day" value={hours} onChange={setHours} max={24} hint="24 = continuous; fewer for motion or scheduled recording." />
        <Num label="Days of footage kept" value={days} onChange={setDays} max={365} />
        <Num label="Spare capacity (%)" value={allowance} onChange={setAllowance} max={100} />
        <Num label="PoE power per camera (W)" value={poe} onChange={setPoe} step={0.5} hint="From the camera data sheet, with infrared on." />
      </div>
      <div className={box}>
        <dl>
          <Out label="Combined bitrate" value={`${fmt(r.combinedMbps, 1)} Mbps`} />
          <Out label="Footage per day" value={`${fmt(r.dailyGB, 1)} GB`} />
          <Out label="Storage needed" value={`${fmt(r.rawTB, 2)} TB`} />
          <Out label="With spare capacity" value={`${fmt(r.withAllowanceTB, 2)} TB`} strong />
          <Out label="Suggested drives" value={r.suggestedDrives.count ? `${r.suggestedDrives.count} × ${r.suggestedDrives.sizeTB} TB surveillance drive${r.suggestedDrives.count > 1 ? 's' : ''}` : '—'} />
          <Out label="Upload to view all cameras remotely" value={`${fmt(r.remoteViewAllMbps, 1)} Mbps (sub-streams need far less)`} />
          <Out label="PoE switch budget" value={r.poeBudgetW != null ? `${fmt(r.poeBudgetW)} W` : '—'} />
        </dl>
        <Assumptions items={[
          'Decimal units (1 TB = 1,000 GB), as drives are labelled.',
          'Typical bitrates assume 15–20 fps and average scene activity; busy, night-time or rain scenes use more.',
          'RAID redundancy, if wanted, needs extra drives on top of this.',
          'PoE budget includes 25 % headroom on the switch.',
        ]} />
      </div>
    </div>
  );
}

function FencePanel() {
  const [length, setLength] = useState(120);
  const [strands, setStrands] = useState(8);
  const [type, setType] = useState<FenceType>('wall-top');
  const [corners, setCorners] = useState(4);
  const [gates, setGates] = useState(1);
  const [zones, setZones] = useState(1);
  const r = useMemo(() => fenceMaterials({ perimeterM: length, strands, type, corners, gates, zones }), [length, strands, type, corners, gates, zones]);
  const typeId = useId();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className={`${box} grid gap-3 sm:grid-cols-2`}>
        <Num label="Perimeter to electrify (m)" value={length} onChange={setLength} max={20000} />
        <div>
          <label htmlFor={typeId} className="block text-sm text-slate-300">Fence type</label>
          <select id={typeId} className={inp} value={type} onChange={(e) => setType(e.target.value as FenceType)}>
            <option value="wall-top">Wall-top (on an existing wall)</option>
            <option value="free-standing">Free-standing (own posts)</option>
          </select>
        </div>
        <Num label="Number of strands" value={strands} onChange={setStrands} max={40} hint="Wall-top fences often use 4–12; free-standing security fences more." />
        <Num label="Corners / changes of direction" value={corners} onChange={setCorners} max={500} />
        <Num label="Gates or openings" value={gates} onChange={setGates} max={100} />
        <Num label="Alarm zones" value={zones} onChange={setZones} max={32} hint="More zones show where a cut or short happened." />
      </div>
      <div className={box}>
        <dl>
          <Out label="Fence wire" value={`${fmt(r.wireM)} m`} strong />
          <Out label="Intermediate brackets / posts" value={fmt(r.intermediateSupports)} />
          <Out label="Strain and corner supports" value={fmt(r.strainSupports)} />
          <Out label="Insulators" value={fmt(r.insulators)} />
          <Out label="Tensioners" value={fmt(r.tensioners)} />
          <Out label="Warning signs" value={fmt(r.warningSigns)} />
          <Out label="Earth spikes" value={fmt(r.earthSpikes)} />
          <Out label="HT cable (gates, leads)" value={`${fmt(r.htCableM)} m`} />
          <Out label="Gate contacts" value={fmt(r.gateContacts)} />
        </dl>
        <Assumptions items={r.assumptions} />
      </div>
    </div>
  );
}

function PowerPanel() {
  const [load, setLoad] = useState(120);
  const [hours, setHours] = useState(8);
  const [volts, setVolts] = useState<12 | 24 | 48>(24);
  const [chem, setChem] = useState<BatteryChemistry>('lithium');
  const [solar, setSolar] = useState(false);
  const [psh, setPsh] = useState(5);
  const r = useMemo(() => backupPower({ loadW: load, autonomyH: hours, batteryV: volts, chemistry: chem, solarHoursPerDay: solar ? 24 : 0, peakSunHours: psh }), [load, hours, volts, chem, solar, psh]);
  const vId = useId(); const cId = useId(); const sId = useId();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className={`${box} grid gap-3 sm:grid-cols-2`}>
        <Num label="Security load (W)" value={load} onChange={setLoad} max={20000} hint="Cameras + recorder + switch + energiser + router. Add the data-sheet watts." />
        <Num label="Hours on battery" value={hours} onChange={setHours} max={72} />
        <div>
          <label htmlFor={vId} className="block text-sm text-slate-300">Battery bank voltage</label>
          <select id={vId} className={inp} value={volts} onChange={(e) => setVolts(Number(e.target.value) as 12 | 24 | 48)}>
            <option value={12}>12 V</option><option value={24}>24 V</option><option value={48}>48 V</option>
          </select>
        </div>
        <div>
          <label htmlFor={cId} className="block text-sm text-slate-300">Battery type</label>
          <select id={cId} className={inp} value={chem} onChange={(e) => setChem(e.target.value as BatteryChemistry)}>
            <option value="lithium">Lithium (LiFePO4)</option><option value="lead-acid">Lead-acid / gel</option>
          </select>
        </div>
        <div className="sm:col-span-2 flex items-center gap-2">
          <input id={sId} type="checkbox" checked={solar} onChange={(e) => setSolar(e.target.checked)} />
          <label htmlFor={sId} className="text-sm text-slate-300">Run it fully on solar (off-grid site)</label>
        </div>
        {solar ? <Num label="Peak sun hours at the site" value={psh} onChange={setPsh} step={0.1} max={9} hint="Site-specific; the survey confirms it." /> : null}
      </div>
      <div className={box}>
        <dl>
          <Out label="Energy from the battery" value={`${fmt(r.energyWh)} Wh`} />
          <Out label="Battery capacity" value={`${fmt(r.batteryAh)} Ah at ${volts} V`} strong />
          <Out label="Inverter / power supply" value={`${fmt(r.inverterW)} W or more`} />
          <Out label="Solar array" value={r.solarArrayW != null ? `${fmt(r.solarArrayW)} W` : '—'} />
        </dl>
        <Assumptions items={r.assumptions} />
      </div>
    </div>
  );
}

export default function SecurityCalculators({ initial = 'cctv', only }: { initial?: SecurityCalcTab; only?: SecurityCalcTab[] }) {
  const tabs = only?.length ? TABS.filter((t) => only.includes(t.id)) : TABS;
  const [tab, setTab] = useState<SecurityCalcTab>(tabs.some((t) => t.id === initial) ? initial : tabs[0].id);
  return (
    <div data-testid="security-calculators">
      {tabs.length > 1 ? (
        <div role="tablist" aria-label="Security calculators" className="mb-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-sm border ${tab === t.id ? 'border-amber-500 bg-amber-500/15 text-amber-200' : 'border-slate-600 text-slate-200 hover:border-slate-400'}`}>
              {t.label}
            </button>
          ))}
        </div>
      ) : null}
      <div role="tabpanel">
        {tab === 'cctv' ? <CctvPanel /> : tab === 'fence' ? <FencePanel /> : <PowerPanel />}
      </div>
      <p className="mt-4 text-sm text-slate-300">
        Preliminary estimates for planning and quotation only, not an installation design. Every system we install is
        designed from a site survey.
      </p>
    </div>
  );
}
