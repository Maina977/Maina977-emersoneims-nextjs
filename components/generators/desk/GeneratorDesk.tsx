'use client';

/**
 * The sales desk calculator on /generators (owner brief 2026-12-19): step 1 finds the size from what the customer
 * runs; step 2 designs the installation from ONE answer, the distance from the KPLC meter board. The chosen size
 * flows from step 1 to step 2 and into the quotation form (event `eims:generator-choice`) or WhatsApp.
 */
import { useId, useMemo, useState } from 'react';
import { CONTACT, getWhatsAppUrl } from '@/lib/constants/contact';
import { adviseSize, deskSize, DESK_LOADS, PLACES, PREMISES, priceLine, SIZING_MARGIN_PCT } from '@/lib/generators/desk/choices';
import { cableText, CONTROL_CORES, designInstallation, MAX_DISTANCE_M, VD_LIMIT_PCT, type Installation } from '@/lib/generators/desk/installation';
import { DESK_SIZES, fuelAtLoad } from '@/lib/generators/desk/setData';

const GROUPS = [...new Set(DESK_LOADS.map((l) => l.group))];
const n1 = (v: number) => v.toLocaleString('en-GB', { maximumFractionDigits: 1 });
const n0 = (v: number) => Math.round(v).toLocaleString('en-GB');
const field = 'w-full rounded-lg border border-white/20 bg-black/60 px-3 py-2.5 text-white focus:border-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50';
const card = 'rounded-2xl border border-white/10 bg-white/[0.04] p-5 md:p-7';

export const CHOICE_EVENT = 'eims:generator-choice';
function sendToQuote(kva: number, notes: string) {
  window.dispatchEvent(new CustomEvent(CHOICE_EVENT, { detail: { kva, notes } }));
  const form = document.getElementById('quote');
  if (form) form.scrollIntoView({ behavior: 'smooth' });
  else window.location.href = '/generators#quote'; // the installation page has no quotation form of its own
}

function summary(i: Installation): string {
  return [
    `${i.kva} kVA (${n0(i.kw)} kW) generator, ${i.distanceM} m from the KPLC meter board.`,
    `Power cable: ${cableText(i.cable)}${i.earth ? `, earth ${i.earth.runs > 1 ? `${i.earth.runs} × ` : ''}${i.earth.mm2} mm²` : ''}.`,
    `Breaker ${i.breakerA} A, ATS ${i.atsA} A, control cable ${i.control.cores} × ${i.control.mm2 ?? 'to be designed'} mm².`,
    `Plinth ${i.plinth.lengthM} × ${i.plinth.widthM} × ${i.plinth.depthM} m.`,
  ].join('\n');
}

/** Single-line picture of the installation; every label comes from the calculation. */
function InstallationPicture({ i }: { i: Installation }) {
  const t = (x: number, y: number, s: string, fill = '#e2e8f0', size = 15, anchor: 'start' | 'middle' | 'end' = 'middle', bold = false) => (
    <text x={x} y={y} fill={fill} fontSize={size} textAnchor={anchor} fontWeight={bold ? 700 : 400}>{s}</text>
  );
  return (
    <svg viewBox="0 0 920 400" className="h-auto w-full min-w-[640px]" role="img" aria-labelledby="inst-pic-t">
      <title id="inst-pic-t">{`Layout of a ${i.kva} kVA installation: KPLC meter board, automatic changeover panel, cable trench of ${i.distanceM} metres, and the generator on its plinth`}</title>
      <rect width="920" height="400" rx="14" fill="#0b1220" />
      <rect y="292" width="920" height="108" fill="#292117" />
      <line x1="0" y1="292" x2="920" y2="292" stroke="#78613c" strokeWidth="3" />
      {/* building */}
      <path d="M20 108 L150 48 L318 108 Z" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      <rect x="32" y="108" width="274" height="184" fill="#111c30" stroke="#475569" strokeWidth="2" />
      {t(168, 98, 'Your building', '#94a3b8', 14)}
      {/* meter board */}
      <rect x="52" y="146" width="84" height="104" rx="5" fill="#e2e8f0" />
      <circle cx="94" cy="182" r="22" fill="#fff" stroke="#334155" strokeWidth="3" />
      <path d="M94 182 L108 170" stroke="#dc2626" strokeWidth="3" />
      <rect x="66" y="216" width="56" height="20" rx="2" fill="#334155" />
      {t(94, 136, 'KPLC meter', '#fde68a', 14, 'middle', true)}
      {/* ats */}
      <rect x="178" y="136" width="108" height="122" rx="5" fill="#cbd5e1" />
      <rect x="192" y="150" width="80" height="26" rx="2" fill="#064e3b" />
      {t(232, 168, 'AUTO', '#6ee7b7', 13, 'middle', true)}
      <circle cx="206" cy="194" r="7" fill="#ef4444" /><circle cx="232" cy="194" r="7" fill="#22c55e" /><circle cx="258" cy="194" r="7" fill="#f59e0b" />
      {t(232, 226, `ATS ${i.atsA} A`, '#0f172a', 16, 'middle', true)}
      {t(232, 246, `${i.poles}-pole`, '#0f172a', 13)}
      <path d="M136 198 H178" stroke="#f59e0b" strokeWidth="6" />
      {/* trench */}
      <path d="M232 258 V338 H700 V262" fill="none" stroke="#f97316" strokeWidth="9" strokeLinejoin="round" />
      <path d="M216 258 V354 H716 V262" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="9 6" strokeLinejoin="round" />
      <path d="M248 258 V322 H684 V262" fill="none" stroke="#22c55e" strokeWidth="4" strokeLinejoin="round" />
      {t(466, 314, i.earth ? `Earth ${i.earth.runs > 1 ? `${i.earth.runs} × ` : ''}${i.earth.mm2} mm²` : 'Earth', '#86efac', 14)}
      {t(466, 375, `Control ${i.control.cores} × ${i.control.mm2 ?? '?'} mm² screened`, '#7dd3fc', 14)}
      {t(466, 394, i.cable?.method === 'ladder' ? 'On ladder in a covered trench' : 'In a duct, buried with warning tape', '#d6c7a8', 12)}
      {/* distance */}
      <line x1="330" y1="232" x2="612" y2="232" stroke="#fbbf24" strokeWidth="2" />
      <path d="M330 232 l11 -6 v12 z M612 232 l-11 -6 v12 z" fill="#fbbf24" />
      {t(471, 222, `${i.distanceM} m`, '#fde68a', 22, 'middle', true)}
      {t(471, 160, cableText(i.cable), '#fdba74', 16, 'middle', true)}
      {i.cable && t(471, 182, `volt drop ${i.cable.dropPct.toFixed(2)}%`, '#fdba74', 14)}
      {/* plinth and set */}
      <rect x="624" y="262" width="266" height="36" fill="#94a3b8" />
      {t(757, 286, `Plinth ${i.plinth.lengthM} × ${i.plinth.widthM} × ${i.plinth.depthM} m`, '#0f172a', 13, 'middle', true)}
      <rect x="640" y="138" width="234" height="124" rx="7" fill="#b45309" stroke="#fbbf24" strokeWidth="2" />
      {[654, 666, 678, 690].map((x) => <line key={x} x1={x} y1="158" x2={x} y2="236" stroke="#451a03" strokeWidth="5" />)}
      <rect x="706" y="152" width="74" height="96" rx="4" fill="#92400e" stroke="#451a03" />
      <rect x="790" y="152" width="70" height="46" rx="4" fill="#0f172a" />
      <rect x="798" y="160" width="54" height="18" fill="#065f46" />
      <path d="M850 138 V112 h14" fill="none" stroke="#94a3b8" strokeWidth="8" />
      {t(743, 206, `${i.kva} kVA`, '#fff', 17, 'middle', true)}
      {t(825, 218, `${i.breakerA} A`, '#fff', 14, 'middle', true)}
      {t(825, 235, 'breaker', '#fed7aa', 12)}
    </svg>
  );
}

function InstallStep({ kva, setKva, alone = false }: { kva: number; setKva: (v: number) => void; alone?: boolean }) {
  const id = useId();
  const [dist, setDist] = useState('30');
  const d = Number(dist);
  const i = useMemo(() => designInstallation(kva, d), [kva, d]);
  const rows: [string, string, string][] = i ? [
    ['Full-load current', `${n0(i.ib)} A`, `${i.phase === 'single' ? 'single-phase, 240 V' : 'three-phase, 415 V'}`],
    ['Power cable', cableText(i.cable), i.cable ? `XLPE/SWA/PVC. Carries ${n0(i.cable.capacityA)} A as laid. Volt drop ${i.cable.dropV.toFixed(1)} V (${i.cable.dropPct.toFixed(2)}%) over a ${i.routeM} m route.` : i.notes[0]],
    ['Earth cable', i.earth ? `${i.earth.runs > 1 ? `${i.earth.runs} × ` : ''}${i.earth.mm2} mm² copper, green/yellow` : 'Set with the power cable', 'Plus earth electrodes at the set, tested and recorded at commissioning.'],
    ['Signal and control cable', i.control.mm2 ? `${i.control.cores}-core ${i.control.mm2} mm², screened and armoured` : 'Relay or data link design', `${i.control.vdc} V DC. ${CONTROL_CORES.map(([t]) => t).join('; ')}.`],
    ['Battery charger and heater supply', i.aux.mm2 ? `3-core ${i.aux.mm2} mm², ${i.aux.breakerA} A breaker` : 'Local supply at the set', `240 V, allowing ${i.aux.kw} kW, so the set is warm and charged when the mains fails.`],
    ['Generator breaker', `${i.breakerA} A, ${i.poles}-pole`, 'On the set. Trips are set to protect both the alternator and the cable.'],
    ['Automatic changeover (ATS)', `${i.atsA} A, ${i.poles}-pole`, 'Beside the meter board. If your KPLC main switch is bigger than this, the ATS goes up to match it.'],
    ['Fuel use', `${n1(i.fuel.threeQuarter)} litres an hour at 75% load`, `${n1(i.fuel.full)} at full load, ${n1(i.fuel.half)} at half load.`],
    ['Base tank', `About ${n0(i.fuel.tankL)} litres, ${n1(i.fuel.tankHours)} hours`, `For 24 hours without refuelling, add a reserve tank of about ${n0(i.fuel.reserve24L)} litres.`],
    ['Plinth', `${i.plinth.lengthM} × ${i.plinth.widthM} m, ${n0(i.plinth.depthM * 1000)} mm thick`, `${i.plinth.volumeM3} m³ of reinforced concrete, ${n0(i.plinth.concreteKg)} kg, under a set of about ${n0(i.plinth.wetKg)} kg with fuel.`],
    ['Shade or room', `${i.shade.lengthM} × ${i.shade.widthM} m, ${i.shade.heightM} m high`, 'Leaves 1 m to walk round the set and 1.5 m at the control panel.'],
  ] : [];
  const msg = i ? `Hello EmersonEIMS, please quote this installation.\n${summary(i)}` : '';
  return (
    <div id="installation-calculator" className={`${card} scroll-mt-28 border-amber-500/30`}>
      {!alone && <p className="text-sm font-semibold text-amber-400">Step 2</p>}
      <h3 className="mt-1 text-2xl font-bold text-white md:text-3xl">What will the installation need?</h3>
      <p className="mt-2 max-w-3xl text-white/75">Tell us one thing: how far the generator will stand from your KPLC meter board. We work out the cables, breaker, changeover, plinth and tank.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-d`} className="mb-1 block font-semibold text-amber-300">Distance from the KPLC meter board (metres)</label>
          <input id={`${id}-d`} type="number" inputMode="decimal" min={1} max={MAX_DISTANCE_M} value={dist} onChange={(e) => setDist(e.target.value)} className={`${field} text-2xl font-bold`} />
        </div>
        <div>
          <label htmlFor={`${id}-k`} className="mb-1 block text-white/80">{alone ? 'Generator size' : 'Generator size (already filled from step 1)'}</label>
          <select id={`${id}-k`} value={kva} onChange={(e) => setKva(Number(e.target.value))} className={`${field} text-2xl font-bold`}>
            {DESK_SIZES.map((s) => <option key={s} value={s}>{s.toLocaleString('en-GB')} kVA</option>)}
          </select>
        </div>
      </div>
      <div aria-live="polite">
        {!i && <p role="alert" className="mt-5 rounded-lg border border-red-400/40 bg-red-500/10 p-4 text-red-200">Enter a distance between 1 and {MAX_DISTANCE_M.toLocaleString('en-GB')} metres.</p>}
        {i && (
          <>
            <p className="mt-6 text-xs text-white/60 sm:hidden">Swipe the drawing sideways to see all of it.</p>
            <div className="mt-2 overflow-x-auto sm:mt-6" tabIndex={0} role="region" aria-label="Installation drawing"><InstallationPicture i={i} /></div>
            <dl className="mt-6 grid gap-x-8 md:grid-cols-2">
              {rows.map(([k, v, h]) => (
                <div key={k} className="border-t border-white/10 py-3">
                  <dt className="text-sm text-white/60">{k}</dt>
                  <dd className="text-lg font-semibold text-amber-200">{v}</dd>
                  <dd className="text-sm text-white/65">{h}</dd>
                </div>
              ))}
            </dl>
            {i.cable && i.notes.map((x) => <p key={x} className="mt-2 text-sm text-sky-200">{x}</p>)}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => sendToQuote(kva, summary(i))} className="rounded-xl bg-amber-500 px-6 py-3 font-bold text-black hover:bg-amber-400">Get a written quotation for this</button>
              <a href={getWhatsAppUrl(CONTACT.PRIMARY_WHATSAPP, msg)} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-emerald-400/60 px-6 py-3 text-center font-bold text-emerald-300 hover:bg-emerald-500/10">Send it on WhatsApp</a>
            </div>
            <details className="mt-5 text-sm text-white/70">
              <summary className="cursor-pointer font-semibold text-white/85">How these sizes are worked out</summary>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                <li>Route length = your distance + 10% for bends + 3 m at each end = {i.routeM} m.</li>
                <li>The breaker is the next standard size above the full-load current. The cable, as laid, carries at least the breaker rating.</li>
                <li>Volt drop from the set to the changeover is held to {VD_LIMIT_PCT}%, so the circuits inside the building keep the rest of their allowance.</li>
                <li>Up to 250 A the cable is rated in a buried duct in 25 °C ground. Above that it is rated on ladder in a covered trench at 40 °C, with the reduction for cables side by side.</li>
                <li>The control cable keeps a relay circuit of 0.2 A within 10% of the {i.control.vdc} V battery supply.</li>
                <li>The plinth is 300 mm wider than the set all round and weighs at least as much as the set when full.</li>
                <li>Fuel, size and weight are typical published figures for this rating. The data sheet of the set we quote, and a site visit, settle the final design: ground, cable route, fault level and the KPLC main switch.</li>
              </ul>
            </details>
          </>
        )}
      </div>
    </div>
  );
}

export default function GeneratorDesk() {
  const id = useId();
  const [premise, setPremise] = useState('office');
  const [counts, setCounts] = useState<Record<string, number>>(PREMISES[2].loads);
  const [extra, setExtra] = useState('');
  const [place, setPlace] = useState('nairobi');
  const [picked, setPicked] = useState<number | null>(null);
  const r = useMemo(() => adviseSize(counts, Number(extra), place), [counts, extra, place]);
  const advised = deskSize(r);
  const kva = picked ?? advised ?? 100;
  const change = (fn: () => void) => { setPicked(null); fn(); };
  const setCount = (k: string, v: number) => change(() => setCounts((p) => ({ ...p, [k]: Math.max(0, Math.min(5000, Math.floor(v) || 0)) })));
  const load = r && advised ? (r.runningKW / (advised * 0.8)) * 100 : 0;

  return (
    <div className="space-y-8">
      <div id="find-my-size" className={`${card} scroll-mt-28`}>
        <p className="text-sm font-semibold text-amber-400">Step 1</p>
        <h3 className="mt-1 text-2xl font-bold text-white md:text-3xl">What size generator do you need?</h3>
        <p className="mt-2 max-w-3xl text-white/75">Choose your type of building, then correct the quantities. The answer changes as you type.</p>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Type of building">
          {PREMISES.map((p) => (
            <button key={p.id} type="button" aria-pressed={premise === p.id} onClick={() => change(() => { setPremise(p.id); setCounts(p.loads); })}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${premise === p.id ? 'border-amber-400 bg-amber-500 text-black' : 'border-white/20 text-white hover:border-amber-400'}`}>{p.name}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-5">
            {GROUPS.map((g) => (
              <fieldset key={g}>
                <legend className="mb-2 font-semibold text-white">{g}</legend>
                <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {DESK_LOADS.filter((l) => l.group === g).map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-3 border-b border-white/5 py-1">
                      <label htmlFor={`${id}-${l.id}`} className="text-sm text-white/80">{l.name} <span className="text-white/50">{l.watts >= 1000 ? `${n1(l.watts / 1000)} kW` : `${l.watts} W`}</span></label>
                      <span className="flex items-center gap-1">
                        <button type="button" aria-label={`One less: ${l.name}`} onClick={() => setCount(l.id, (counts[l.id] ?? 0) - 1)} className="h-9 w-9 rounded-md bg-white/10 text-lg text-white hover:bg-white/20">−</button>
                        <input id={`${id}-${l.id}`} type="number" inputMode="numeric" min={0} value={counts[l.id] ?? 0} onChange={(e) => setCount(l.id, Number(e.target.value))} className="h-9 w-14 rounded-md border border-white/15 bg-black/50 text-center text-white" />
                        <button type="button" aria-label={`One more: ${l.name}`} onClick={() => setCount(l.id, (counts[l.id] ?? 0) + 1)} className="h-9 w-9 rounded-md bg-white/10 text-lg text-white hover:bg-white/20">+</button>
                      </span>
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-x`} className="mb-1 block text-sm text-white/80">Anything else, or your known load (kW)</label>
                <input id={`${id}-x`} type="number" inputMode="decimal" min={0} value={extra} onChange={(e) => change(() => setExtra(e.target.value))} className={field} placeholder="e.g. 45" />
              </div>
              <div>
                <label htmlFor={`${id}-p`} className="mb-1 block text-sm text-white/80">Where will it stand?</label>
                <select id={`${id}-p`} value={place} onChange={(e) => change(() => setPlace(e.target.value))} className={field}>
                  {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <button type="button" onClick={() => change(() => { setCounts({}); setExtra(''); setPremise(''); })} className="text-sm text-amber-300 underline underline-offset-4">Clear everything and start from zero</button>
          </div>

          <div className="h-fit rounded-2xl border border-amber-500/40 bg-black/60 p-6 lg:sticky lg:top-28" aria-live="polite">
            {!r && <p className="text-white/80">Add what you run, or type your load in kW, to see the size.</p>}
            {r && !advised && <p className="text-white/80">This load needs more than 3,000 kVA. Several sets working together will carry it: send us the list and we will design the power station.</p>}
            {r && advised && (
              <>
                <p className="text-white/70">We recommend</p>
                <p className="text-5xl font-extrabold text-amber-400">{advised.toLocaleString('en-GB')} kVA</p>
                <p className="mt-1 text-white/80">{priceLine(advised)}{priceLine(advised) !== 'Request current price' && <span className="block text-xs text-white/55">New VOLTKA, ex-warehouse, excluding VAT</span>}</p>
                <dl className="mt-4 space-y-1.5 text-sm">
                  {([
                    ['Running together', `${n1(r.runningKW)} kW`],
                    ['When the biggest motor starts', `${n1(r.peakStartKW)} kW`],
                    ['Smallest set that copes', `${n0(r.minimumKVA)} kVA`],
                    ['Load on the set', `${n0(load)}%`],
                    ['Fuel at this load', `${n1(fuelAtLoad(advised, r.runningKW))} litres an hour`],
                  ] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-white/10 pt-1.5"><dt className="text-white/65">{k}</dt><dd className="text-right font-semibold text-white">{v}</dd></div>)}
                </dl>
                {load < 30 && <p className="mt-3 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-200">This set would run lightly, because a motor’s starting surge decides the size. A soft starter or variable-speed drive on that motor may let you buy a smaller one. Ask us.</p>}
                <p className="mt-3 text-xs text-white/55">Includes {SIZING_MARGIN_PCT}% for growth and an allowance for height and heat at your location. Appliance figures are typical: your nameplates and a load measurement settle the final size.</p>
                <a href="#installation-calculator" className="mt-4 block rounded-xl bg-amber-500 px-5 py-3 text-center font-bold text-black hover:bg-amber-400">Next: cables and installation</a>
              </>
            )}
          </div>
        </div>
      </div>
      <InstallStep kva={kva} setKva={setPicked} />
    </div>
  );
}

/** The installation step on its own, for /generators/installation. */
export function InstallationCalculator({ defaultKva = 100 }: { defaultKva?: number }) {
  const [kva, setKva] = useState(defaultKva);
  return <InstallStep kva={kva} setKva={setKva} alone />;
}
