/**
 * The /generators sales desk (owner brief 2026-12-19). Server component: every word and table is in the page HTML;
 * only the calculators and animations hydrate. DeskTop sits above the quotation form, DeskGuide below it.
 * No <section> elements here: the page fades every <section> in with GSAP, and calculators must never be hidden.
 */
import type { ReactNode } from 'react';
import Link from 'next/link';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';
import { GENERATOR_SIZES } from '@/lib/products/generatorSizes';
import { priceLine } from '@/lib/generators/desk/choices';
import { DESK_SIZES, fuelTable } from '@/lib/generators/desk/setData';
import { cableText, designInstallation, type Installation } from '@/lib/generators/desk/installation';
import { SYNC_STAGES } from '@/lib/generators/desk/choices';
import GeneratorDesk from './GeneratorDesk';
import { SyncAnimation, SyncPlanner } from './SyncExplorer';
import SolarCompare from './SolarCompare';
import SmartTank from './SmartTank';

const f1 = (v: number) => v.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const wrap = 'mx-auto max-w-7xl px-4 sm:px-6';
const h2 = 'text-3xl font-bold text-white md:text-5xl';
const lead = 'mt-4 max-w-3xl text-lg leading-relaxed text-white/75';
const gold = 'rounded-xl bg-amber-500 px-6 py-3 text-center font-bold text-black hover:bg-amber-400';
const wa = (m: string) => getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, m);

const GUIDE: ReadonlyArray<readonly [string, string, string]> = [
  ['#find-my-size', 'Find my size', 'Tick what you run and get the kVA'],
  ['#installation-calculator', 'Cables and installation', 'Give one distance, get the whole list'],
  ['#outputs', 'Sizes and fuel', '10 to 3,000 kVA, litres per hour'],
  ['#synchronisation', 'Two sets in sync', 'Watch how they share the load'],
  ['#generator-or-solar', 'Generator or solar?', 'Compare them for your building'],
  ['#plinth-and-shade', 'Plinth and shade', 'Why your generator needs both'],
  ['#smart-tank', 'Smart fuel tank', 'Fuel that looks after itself'],
  ['#customer-care', 'After you buy', 'Warranty, service and breakdowns'],
];

export function DeskTop() {
  return (
    <div data-sales-desk id="sales-desk" className="scroll-mt-28 bg-gradient-to-b from-black via-slate-950 to-black py-14">
      <div className={wrap}>
        <h2 className={h2}>Choose the right generator in two steps</h2>
        <p className={lead}>
          Tell us what you run and where the generator will stand. You get the size, the fuel it will burn, the cable, breaker
          and changeover it needs, and the plinth to stand it on. Then ask for a written price.
        </p>
        <nav aria-label="Generator buying guide" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GUIDE.map(([href, t, d]) => (
            <a key={href} href={href} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 hover:border-amber-400">
              <span className="block font-bold text-amber-300">{t}</span><span className="text-sm text-white/65">{d}</span>
            </a>
          ))}
        </nav>
        <div className="mt-10"><GeneratorDesk /></div>
      </div>
    </div>
  );
}

/* ── Outputs and fuel ───────────────────────────────────────────────────────────────────────── */

function Outputs() {
  const at30 = (k: number) => designInstallation(k, 30) as Installation;
  return (
    <div id="outputs" className="scroll-mt-28 py-14">
      <h2 className={h2}>Every size from 10 to 3,000 kVA, with fuel per hour</h2>
      <p className={lead}>
        New VOLTKA sets on Cummins engines, open or silent. kVA is the size on the nameplate; kW is the work it can do.
        The cable shown is for a set 30 metres from the meter board.
      </p>
      <div className="mt-6 max-h-[42rem] overflow-auto rounded-2xl border border-white/10" tabIndex={0} role="region" aria-label="Generator outputs and fuel table">
        <table className="w-full min-w-[860px] text-left text-sm text-white/85">
          <caption className="sr-only">Generator sizes, output current, fuel per hour, cable at 30 metres and price</caption>
          <thead className="sticky top-0 bg-slate-900 text-amber-300">
            <tr>
              <th scope="col" className="p-3">Size</th><th scope="col" className="p-3">Power</th><th scope="col" className="p-3">Full current</th>
              <th scope="col" className="p-3">Litres/hour, half load</th><th scope="col" className="p-3">Litres/hour, 75% load</th><th scope="col" className="p-3">Litres/hour, full load</th>
              <th scope="col" className="p-3">Cable at 30 m</th><th scope="col" className="p-3">Price, excl. VAT</th>
            </tr>
          </thead>
          <tbody>
            {DESK_SIZES.map((k) => {
              const [a, b, c] = fuelTable(k);
              const i = at30(k);
              const page = GENERATOR_SIZES.find((s) => s.kva === k);
              return (
                <tr key={k} className="border-t border-white/10 odd:bg-white/[0.02]">
                  <th scope="row" className="whitespace-nowrap p-3 font-bold text-white">{page ? <Link href={`/generators/sizes/${page.slug}`} className="underline decoration-amber-500/60 underline-offset-4 hover:text-amber-300">{k.toLocaleString('en-GB')} kVA</Link> : `${k.toLocaleString('en-GB')} kVA`}</th>
                  <td className="p-3">{(k * 0.8).toLocaleString('en-GB')} kW</td>
                  <td className="whitespace-nowrap p-3">{Math.round(i.ib).toLocaleString('en-GB')} A{i.phase === 'single' ? ', 1-phase' : ''}</td>
                  <td className="p-3">{f1(c)}</td><td className="p-3 font-semibold text-amber-200">{f1(b)}</td><td className="p-3">{f1(a)}</td>
                  <td className="p-3">{cableText(i.cable).replace(' copper armoured', '')}</td>
                  <td className="p-3">{priceLine(k)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-white/60">
        Fuel figures are typical published values for 50 Hz sets of these ratings; the data sheet with your quotation governs.
        Above 3,000 kVA, sets work together in sync.
      </p>
    </div>
  );
}

/* ── Synchronising ──────────────────────────────────────────────────────────────────────────── */

function Sync() {
  const li = 'rounded-xl border border-white/10 bg-white/[0.04] p-4';
  return (
    <div id="synchronisation" className="scroll-mt-28 py-14">
      <h2 className={h2}>Synchronisation: two generators working as one</h2>
      <p className={lead}>
        Synchronising joins generators onto one busbar while the power stays on. At night one set runs. When the load grows, the
        second starts, matches the first and shares the work. If one fails, the other is already there.
      </p>
      <div className="mt-8"><SyncAnimation /></div>
      <ol className="mt-6 grid gap-4 md:grid-cols-5">
        {SYNC_STAGES.map(([t, d], i) => <li key={t} className={li}><p className="font-bold text-sky-300">{i + 1}. {t}</p><p className="mt-1 text-sm text-white/75">{d}</p></li>)}
      </ol>
      <div className="mt-10"><SyncPlanner /></div>
      <h3 className="mt-10 text-2xl font-bold text-white">Your options</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {([
          ['Two sets sharing', 'For a load that changes through the day: hotels, estates, factories with shifts. One set rests while the other works.'],
          ['N+1: one spare', 'For hospitals, cold stores and data rooms. Any set can fail or be serviced and the whole load stays on.'],
          ['Add to the set you have', 'Your load has outgrown the generator. We add a second and a sync panel, so you keep the first one working.'],
          ['No-break return to KPLC', 'The building moves back to the mains without a blink. The generator runs in parallel with KPLC for a moment, so Kenya Power must approve it first.'],
        ] as const).map(([t, d]) => <div key={t} className={li}><p className="font-bold text-amber-300">{t}</p><p className="mt-1 text-sm text-white/75">{d}</p></div>)}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className={li}>
          <p className="font-bold text-white">What goes into the panel</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/75">
            <li>A synchronising and load-sharing controller for each set</li><li>A motorised breaker for each set, closed only by the controller</li>
            <li>One busbar sized for all the sets together</li><li>A data cable between controllers to share the load</li>
            <li>Protection: reverse power, over-current, earth fault, voltage and frequency</li>
          </ul>
        </div>
        <div className={li}>
          <p className="font-bold text-white">When one set is the better buy</p>
          <p className="mt-2 text-sm text-white/75">
            One generator is simpler and costs less to connect. Choose it when your load stays steady above about 30% of the set’s
            size and you can live with a stop for servicing. We price both ways so you can see the difference.
          </p>
          <p className="mt-3"><Link href="/services/generator-synchronisation" className="text-amber-300 underline underline-offset-4">Our synchronisation service, faults and retrofits</Link></p>
        </div>
      </div>
      <a href={wa('Hello EmersonEIMS, I want to run generators in sync. Please advise me.')} target="_blank" rel="noopener noreferrer" className={`mt-6 inline-block ${gold}`}>Ask about synchronising</a>
    </div>
  );
}

/* ── Generator against solar ────────────────────────────────────────────────────────────────── */

const VERSUS: ReadonlyArray<readonly [string, string, string]> = [
  ['Cost to start', 'Lower for the same power', 'Higher: panels, inverter and battery'],
  ['Cost to run', 'Diesel every hour it runs', 'No fuel; batteries are replaced in time'],
  ['Night and cloudy weeks', 'Runs as long as there is diesel', 'Limited by the size of the battery'],
  ['Big motors, pumps, lifts, welders', 'Strong: made for heavy starting loads', 'Needs a large inverter'],
  ['Long daily outages', 'Fuel bill grows every day', 'Pays back fastest here'],
  ['When KPLC is on', 'Stands idle', 'Keeps cutting your KPLC bill'],
  ['Noise and smoke', 'Yes; a silent canopy lowers the noise', 'None'],
  ['Space', 'A plinth', 'Roof or ground for the panels, and a battery room'],
  ['Care', 'Oil, filters and coolant on a schedule', 'Cleaning the panels and a yearly check'],
];
function Versus() {
  return (
    <div id="generator-or-solar" className="scroll-mt-28 py-14">
      <h2 className={h2}>Generator or solar?</h2>
      <p className={lead}>We sell and install both, so we have no reason to push you one way. Here is the honest comparison.</p>
      <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10" tabIndex={0} role="region" aria-label="Generator and solar comparison">
        <table className="w-full min-w-[620px] text-left text-white/85">
          <thead className="bg-slate-900"><tr><th scope="col" className="p-3 text-white/70">What matters</th><th scope="col" className="p-3 text-amber-300">Generator</th><th scope="col" className="p-3 text-sky-300">Solar with battery</th></tr></thead>
          <tbody>{VERSUS.map(([a, b, c]) => <tr key={a} className="border-t border-white/10"><th scope="row" className="p-3 font-semibold text-white">{a}</th><td className="p-3">{b}</td><td className="p-3">{c}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="mt-8"><SolarCompare /></div>
      <p className="mt-4 text-white/75">Ready to look at solar? <Link href="/solar" className="text-amber-300 underline underline-offset-4">See our solar systems</Link>.</p>
    </div>
  );
}

/* ── Plinth and shade ───────────────────────────────────────────────────────────────────────── */

const T = ({ x, y, t, c = '#0f172a', s = 15, a = 'middle', b = false }: { x: number; y: number; t: string; c?: string; s?: number; a?: 'start' | 'middle' | 'end'; b?: boolean }) => (
  <text x={x} y={y} fill={c} fontSize={s} textAnchor={a} fontWeight={b ? 700 : 400}>{t}</text>
);
/** Label outside the drawing with a straight leader to the part. */
const Lead = ({ x, y, tx, ty, t, a }: { x: number; y: number; tx: number; ty: number; t: string; a: 'start' | 'end' | 'middle' }) => (
  <g><line x1={tx + (a === 'start' ? -5 : a === 'end' ? 5 : 0)} y1={ty - 5} x2={x} y2={y} stroke="#1d4ed8" strokeWidth="1.5" /><circle cx={x} cy={y} r="3.5" fill="#1d4ed8" /><T x={tx} y={ty} t={t} c="#1d4ed8" a={a} b /></g>
);

function SetSide({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6" fill="#b45309" stroke="#451a03" strokeWidth="2" />
      {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={x + 14 + k * 12} y1={y + 16} x2={x + 14 + k * 12} y2={y + h - 18} stroke="#451a03" strokeWidth="4" />)}
      <rect x={x + w * 0.38} y={y + 12} width={w * 0.28} height={h - 26} rx="3" fill="#92400e" stroke="#451a03" />
      <rect x={x + w * 0.74} y={y + 14} width={w * 0.2} height={h * 0.36} rx="3" fill="#0f172a" />
      <rect x={x} y={y + h - 8} width={w} height="10" fill="#1f2937" />
    </g>
  );
}

function PlinthDrawing() {
  return (
    <svg viewBox="0 0 860 430" className="h-auto w-full min-w-[600px] sm:min-w-0" role="img" aria-labelledby="plinth-draw-t">
      <title id="plinth-draw-t">Section through a generator plinth: reinforced concrete raised above the ground on compacted hardcore, with rubber mounts, a cable duct and drainage</title>
      <rect width="860" height="430" fill="#fff" />
      <rect y="262" width="860" height="168" fill="#e7d8bd" />
      <line x1="0" y1="262" x2="860" y2="262" stroke="#8a6d3b" strokeWidth="3" />
      <rect x="182" y="322" width="496" height="46" fill="#c4b59a" stroke="#8a6d3b" strokeDasharray="4 4" />
      <rect x="196" y="234" width="468" height="88" fill="#cbd5e1" stroke="#475569" strokeWidth="2.5" />
      {[252, 304].map((y) => <line key={y} x1="212" y1={y} x2="648" y2={y} stroke="#b91c1c" strokeWidth="3.5" />)}
      {Array.from({ length: 15 }, (_, k) => [258, 298].map((y) => <circle key={`${k}-${y}`} cx={222 + k * 30} cy={y} r="3.6" fill="#b91c1c" />))}
      <SetSide x={246} y={86} w={368} h={132} />
      {[276, 396, 520, 584].map((x) => <rect key={x} x={x} y="220" width="22" height="14" rx="3" fill="#111827" />)}
      <path d="M560 226 V350 H856" fill="none" stroke="#64748b" strokeWidth="22" strokeLinejoin="round" />
      <path d="M560 214 V350 H856" fill="none" stroke="#f97316" strokeWidth="8" strokeLinejoin="round" />
      <path d="M664 268 l64 10" stroke="#0284c7" strokeWidth="5" /><path d="M728 278 l-14 -8 m14 8 l-15 4" stroke="#0284c7" strokeWidth="4" />
      <Lead x={430} y={96} tx={452} ty={44} t="Generator, bolted down" a="start" />
      <Lead x={287} y={227} tx={170} ty={196} t="Rubber mounts" a="end" />
      <Lead x={208} y={252} tx={170} ty={236} t="Steel mesh, two layers" a="end" />
      <Lead x={204} y={314} tx={160} ty={312} t="Concrete" a="end" />
      <Lead x={192} y={346} tx={160} ty={360} t="Compacted hardcore" a="end" />
      <Lead x={648} y={234} tx={690} ty={196} t="Raised above" a="start" /><T x={694} y={216} t="flood water" c="#1d4ed8" a="start" b />
      <T x={742} y={302} t="Rain drains away" c="#0369a1" b />
      <T x={762} y={384} t="Cable duct cast in" c="#c2410c" b />
      <g stroke="#475569" strokeWidth="1.5"><line x1="246" y1="72" x2="246" y2="84" /><line x1="196" y1="72" x2="196" y2="232" strokeDasharray="4 4" /><line x1="196" y1="78" x2="246" y2="78" /></g>
      <T x={190} y={84} t="300 mm all round" c="#475569" s={14} a="end" b />
      <T x={430} y={418} t="The concrete weighs at least as much as the generator with a full tank." s={16} b />
    </svg>
  );
}

function ShadeDrawing() {
  return (
    <svg viewBox="0 0 860 430" className="h-auto w-full min-w-[600px] sm:min-w-0" role="img" aria-labelledby="shade-draw-t">
      <title id="shade-draw-t">Generator under an open-sided shade: sloping roof, cool air in at one end, hot air and exhaust out at the other, walking space and a lockable gate</title>
      <rect width="860" height="430" fill="#f0f9ff" />
      <rect y="352" width="860" height="78" fill="#e7d8bd" /><line x1="0" y1="352" x2="860" y2="352" stroke="#8a6d3b" strokeWidth="3" />
      <circle cx="52" cy="120" r="28" fill="#facc15" />
      <path d="M150 128 L724 80 L724 94 L150 142 Z" fill="#475569" stroke="#1e293b" strokeWidth="2" />
      {[176, 694].map((x) => <rect key={x} x={x} y={x < 400 ? 138 : 96} width="12" height={x < 400 ? 214 : 256} fill="#64748b" />)}
      <g stroke="#94a3b8" strokeWidth="1.5">{Array.from({ length: 8 }, (_, k) => <line key={k} x1={196 + k * 9} y1="236" x2={196 + k * 9} y2="352" />)}<line x1="188" y1="240" x2="266" y2="240" /><line x1="188" y1="344" x2="266" y2="344" /></g>
      <rect x="290" y="322" width="340" height="30" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
      <SetSide x={320} y={204} w={284} h={108} />
      <path d="M336 204 V120" stroke="#334155" strokeWidth="11" /><path d="M336 122 V66" stroke="#334155" strokeWidth="11" /><path d="M326 62 l22 -10" stroke="#334155" strokeWidth="6" />
      <g fill="none" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round"><path d="M352 44 q14 -10 28 0 t28 0" /><path d="M366 26 q14 -10 28 0 t28 0" /></g>
      <g stroke="#0284c7" strokeWidth="6" fill="none"><path d="M692 258 H622" /><path d="M634 248 L618 258 L634 268" /></g>
      <g stroke="#dc2626" strokeWidth="6" fill="none"><path d="M312 258 H276" /><path d="M288 248 L272 258 L288 268" /></g>
      <T x={790} y={250} t="Cool air in" c="#0369a1" b /><T x={110} y={250} t="Hot air out" c="#b91c1c" b />
      <Lead x={480} y={108} tx={560} ty={48} t="Roof slopes, rain runs off" a="start" />
      <Lead x={336} y={84} tx={250} ty={40} t="Exhaust above the roof" a="end" />
      <Lead x={228} y={300} tx={150} ty={306} t="Lockable fence" a="end" />
      <g stroke="#475569" strokeWidth="1.5"><line x1="606" y1="300" x2="692" y2="300" /><path d="M606 300 l8 -4 v8 z M692 300 l-8 -4 v8 z" fill="#475569" /></g>
      <T x={650} y={292} t="1.5 m" c="#334155" s={14} b /><T x={790} y={300} t="Space to work" c="#334155" s={14} /><T x={790} y={318} t="at the panel" c="#334155" s={14} />
      <T x={430} y={398} t="Open sides let the engine breathe. 1 m clear on the other sides for servicing." s={16} b />
    </svg>
  );
}

function PlinthAndShade() {
  const list = (items: ReadonlyArray<readonly [string, string]>): ReactNode => (
    <dl className="mt-5 space-y-3">{items.map(([t, d]) => <div key={t}><dt className="font-bold text-amber-300">{t}</dt><dd className="text-white/75">{d}</dd></div>)}</dl>
  );
  return (
    <div id="plinth-and-shade" className="scroll-mt-28 py-14">
      <h2 className={h2}>Why your generator needs a plinth and a shade</h2>
      <p className={lead}>They are a small part of the price and they protect everything else you paid for.</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-3 text-2xl font-bold text-white">The plinth</h3>
          <p className="mb-2 text-xs text-white/60 sm:hidden">Swipe the drawing sideways to see all of it.</p>
          <div className="overflow-x-auto rounded-xl" tabIndex={0} role="region" aria-label="Plinth drawing"><PlinthDrawing /></div>
          {list([
            ['It stays level', 'A set that sinks on one corner strains the engine mounts, the coupling and the fuel pipes.'],
            ['It stops the shaking', 'Heavy concrete soaks up vibration, so cables, pipes and nearby walls do not shake loose or crack.'],
            ['It stays dry', 'Raised above the ground, the base frame, tank and alternator are clear of rain water and mud.'],
            ['It protects the cables', 'Ducts are cast in, so no cable is cut, stepped on or chewed.'],
            ['It makes servicing clean', 'Oil and fuel drips show up at once and are easy to wipe up.'],
          ])}
        </div>
        <div className="min-w-0">
          <h3 className="mb-3 text-2xl font-bold text-white">The shade</h3>
          <p className="mb-2 text-xs text-white/60 sm:hidden">Swipe the drawing sideways to see all of it.</p>
          <div className="overflow-x-auto rounded-xl" tabIndex={0} role="region" aria-label="Shade drawing"><ShadeDrawing /></div>
          {list([
            ['A cooler engine', 'Out of direct sun, the set pulls in cooler air and has more in hand on a hot afternoon.'],
            ['Longer life outside', 'Paint, rubber seals, door locks, wiring and the control screen last longer out of sun and rain.'],
            ['Work in any weather', 'A technician can open the doors and repair the set in the rain.'],
            ['Safer', 'A fence and a lockable gate keep children, animals and fuel thieves away.'],
            ['Built the right way', 'The sides stay open and the exhaust goes above the roof. A closed store room would cook the engine and trap poisonous exhaust gas.'],
          ])}
        </div>
      </div>
      <p className="mt-6 text-white/75">
        The <a href="#installation-calculator" className="text-amber-300 underline underline-offset-4">installation calculator</a> gives the plinth and shade size for your generator. We build both.
      </p>
    </div>
  );
}

/* ── Smart tank ─────────────────────────────────────────────────────────────────────────────── */

function Tank() {
  return (
    <div id="smart-tank" className="scroll-mt-28 py-14">
      <h2 className={h2}>The smart reserve tank: fuel that looks after itself</h2>
      <p className={lead}>
        The tank under a generator lasts hours. A reserve tank beside it lasts days. Our controller moves the fuel across by
        itself, measures every litre, and calls for help with a siren and a strobe light when something is wrong.
      </p>
      <div className="mt-8"><SmartTank /></div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {([
          ['Level sensors', 'A probe in each tank tells the PLC how much fuel is left, every moment.'],
          ['Two flow meters', 'One where fuel leaves, one where it arrives. If the readings differ, there is a leak and the PLC shuts the line.'],
          ['PLC control board', 'The brain. It starts and stops the pumps, opens the valve, checks the sensors and keeps a record of fuel used.'],
          ['Siren and strobe', 'You hear it and you see it, even beside a running engine. The message on the panel says what is wrong.'],
        ] as const).map(([t, d]) => <div key={t} className="rounded-xl border border-white/10 bg-white/[0.04] p-4"><p className="font-bold text-amber-300">{t}</p><p className="mt-1 text-sm text-white/75">{d}</p></div>)}
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a href={wa('Hello EmersonEIMS, I want a smart reserve tank with automatic fuel transfer for my generator.')} target="_blank" rel="noopener noreferrer" className={gold}>Ask for a smart tank price</a>
        <Link href="/solutions/diesel-automation" className="rounded-xl border border-white/25 px-6 py-3 text-center font-bold text-white hover:border-amber-400">See the full engineering drawing</Link>
      </div>
    </div>
  );
}

/* ── Customer care and product support ──────────────────────────────────────────────────────── */

const link = (href: string, t: string) => <Link href={href} className="text-amber-300 underline underline-offset-4">{t}</Link>;
const CARE: ReadonlyArray<{ title: string; qa: ReadonlyArray<readonly [string, ReactNode]> }> = [
  { title: 'Before you buy', qa: [
    ['How much is a generator?', <>New VOLTKA sets from 100 to 750 kVA have their prices in the <a href="#outputs" className="text-amber-300 underline underline-offset-4">table above</a>. For any other size, ask for the current price. Delivery, installation, cables and the changeover are separate lines on your quotation, so you see what each costs.</>],
    ['New or used?', <>A new VOLTKA set has a 2-year warranty and a free first service. {link('/generators/used', 'Used sets')} of other makes cost less to buy and also carry our 2-year warranty.</>],
    ['Can I hire one instead?', <>Yes. See {link('/generators/rental', 'generator hire')} for short jobs and {link('/generators/leasing', 'leasing')} for longer ones.</>],
    ['Open or silent?', <>Choose silent for homes, offices, schools, hotels and hospitals, or anywhere outdoors. Choose open for a proper plant room away from people.</>],
  ] },
  { title: 'While we install', qa: [
    ['What happens after I ask for a price?', <>An engineer checks your size with you, visits or measures the site if needed, and sends a written quotation. Once you approve it, we prepare the plinth, deliver, connect, test on load and show your staff how to run the set.</>],
    ['What should I have ready?', <>Your KPLC meter location, the distance to where the set will stand, a list of your big motors, and a clear way in for the truck and crane.</>],
    ['Will it start by itself?', <>Yes, with an automatic changeover. When KPLC fails it starts the set and moves your building across. When KPLC returns it moves you back and cools the engine before stopping.</>],
  ] },
  { title: 'After you buy', qa: [
    ['What does the warranty cover?', <>2 years on every generator we sell, new or used, and 6 months on repairs, rewinding and other services. {link('/warranty', 'Read the warranty terms')}.</>],
    ['Who services it?', <>We do, in all 47 counties, by mobile workshop. See {link('/generators/maintenance', 'generator maintenance')} and {link('/generators/spare-parts', 'spare parts')}. We also service makes we did not sell.</>],
    ['It has stopped or shows an alarm. What now?', <>Press the emergency stop if there is smoke, a fuel leak or a loud knock. Then call {CONTACT.PRIMARY_PHONE_INTL}, day or night. You can look up the code yourself in {link('/generator-oracle', 'Generator Oracle')} or read the {link('/repair-centre', 'repair guides')}.</>],
  ] },
];

function Care() {
  return (
    <div id="customer-care" className="scroll-mt-28 py-14">
      <h2 className={h2}>We stay with you after the sale</h2>
      <p className={lead}>Open a question, or talk to a person: call {CONTACT.PRIMARY_PHONE_INTL} at any hour.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {CARE.map((g) => (
          <div key={g.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <h3 className="text-xl font-bold text-white">{g.title}</h3>
            {g.qa.map(([q, a]) => (
              <details key={q} className="border-t border-white/10 py-3 first-of-type:mt-3">
                <summary className="cursor-pointer font-semibold text-amber-200">{q}</summary>
                <p className="mt-2 leading-relaxed text-white/80">{a}</p>
              </details>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <a href="#quote" className={gold}>Ask for a written quotation</a>
        <a href={wa('Hello EmersonEIMS, I need help choosing a generator.')} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-emerald-400/60 px-6 py-3 text-center font-bold text-emerald-300 hover:bg-emerald-500/10">Chat on WhatsApp</a>
        <a href={`tel:${CONTACT.PRIMARY_PHONE_INTL}`} className="rounded-xl border border-white/25 px-6 py-3 text-center font-bold text-white hover:border-amber-400">Call {CONTACT.PRIMARY_PHONE_INTL}</a>
      </div>
    </div>
  );
}

export function DeskGuide() {
  return (
    <div data-sales-desk className="bg-gradient-to-b from-black via-slate-950 to-black">
      <div className={`${wrap} divide-y divide-white/10`}>
        <Outputs /><Sync /><Versus /><PlinthAndShade /><Tank /><Care />
      </div>
    </div>
  );
}
