'use client';

/**
 * Flood and riparian screening for a parcel, farm or property (owner request 2026-12-03 and 2026-12-07;
 * rebuilt for Building Suite Pro directive v2 stage 6, 2026-12-11).
 *
 * Calls GET /api/building/flood: rating HIGH / MODERATE / LOW MAPPED / UNKNOWN from separate evidence
 * (modelled river flooding, observed surface water, mapped flood events, ground elevation), plus the Kenyan
 * riparian rules that apply to the water mapped nearby (lib/flood/riparianLaw.ts). A screening, not a flood study.
 *
 * Replaced 2026-12-11: riparianAdvice() and RIPARIAN_CONFIRM_WITHIN_M (one 100 m rule for every kind of water,
 * no width stated because the 2021 text could not be confirmed). The Water (Resources) Regulations, 2025
 * (L.N. 58/2025, reg. 91) are now read from the Gazette text and give different reserves for watercourses,
 * lakes, springs and the sea; the API returns the rules that apply.
 */
import { useState } from 'react';

type Rating = 'HIGH' | 'MODERATE' | 'LOW MAPPED' | 'UNKNOWN';
interface EvidenceLine { key: string; title: string; status: string; finding: string; source: string }
interface Rule { key: string; instrument: string; provision: string; text: string; status: 'regulation' | 'planning guideline' }
interface Water { kind: string; distanceM: number; name: string | null; osmTag: string }
export interface FloodResult {
  rating: Rating;
  basis: string[];
  missing: string[];
  evidence: EvidenceLine[];
  openWater: boolean;
  riparian: { headline: string; status: string; nearest: Water[]; rules: Rule[]; steps: string[]; version: string };
  ground: { elevationM: number; source: string } | null;
  rainfall: { annualMm: number; wettestDayMm: number; source: string; note: string | null; role: string } | null;
  advice: string[];
  limitations: string[];
  method: string;
  version: string;
  dataSourcesCredit: string;
  credits: { key: string; text: string; licence: string; url: string }[];
}

const RATING_STYLE: Record<Rating, string> = {
  'HIGH': 'border-red-500/70 bg-red-950/50 text-red-100',
  'MODERATE': 'border-amber-500/70 bg-amber-950/40 text-amber-100',
  'LOW MAPPED': 'border-emerald-500/60 bg-emerald-950/40 text-emerald-100',
  'UNKNOWN': 'border-slate-400/60 bg-slate-900/70 text-slate-100',
};
const RATING_MEANING: Record<Rating, string> = {
  'HIGH': 'Flooding is modelled for a 1-in-20-year river flood (5 % or more chance a year), or water has been seen on this spot, or it lies inside a detailed mapped flood event.',
  'MODERATE': 'Flooding is modelled for a 1-in-100-year river flood (about 1-5 % chance a year), or water was seen here in rare satellite passes, or the spot is inside a coarse (375 m) satellite flood map.',
  'LOW MAPPED': 'No mapped river flooding up to the 1-in-100-year flood and no water seen here since 1984. Small streams, rain-on-ground and drainage flooding are not mapped.',
  'UNKNOWN': 'A source did not answer or is unreliable here, so no rating is given. A missing source never counts as "low".',
};
const STATUS_STYLE: Record<string, string> = {
  'positive': 'text-red-300', 'negative': 'text-emerald-300', 'unreliable': 'text-amber-300', 'unavailable': 'text-amber-300', 'not covered': 'text-slate-400', 'not assessed': 'text-slate-400',
};
const STATUS_LABEL: Record<string, string> = {
  'positive': 'water / flooding found', 'negative': 'none found', 'unreliable': 'unreliable here', 'unavailable': 'did not answer', 'not covered': 'not covered', 'not assessed': 'not assessed',
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

/** A self-contained HTML report of one screening (directive v2 section 6: "plus a report"). */
export function floodReportHtml(d: FloodResult, lat: number, lng: number, at: Date): string {
  const li = (xs: string[]) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Flood and riparian screening ${lat.toFixed(5)}, ${lng.toFixed(5)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem;color:#111}h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:1.6rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:.4rem;text-align:left;vertical-align:top;font-size:.9rem}.r{font-size:1.3rem;font-weight:700}small{color:#555}</style></head><body>
<h1>Flood and riparian screening</h1>
<p>Point: ${lat.toFixed(6)}, ${lng.toFixed(6)} (WGS 84). Screened ${esc(at.toISOString().slice(0, 16).replace('T', ' '))} UTC with EmersonEIMS Building Suite (${esc(d.version)}; ${esc(d.riparian.version)}).</p>
<p class="r">Flood rating: ${esc(d.rating)}</p><p>${esc(RATING_MEANING[d.rating])}</p>${li(d.basis)}
${d.missing.length ? `<p><b>Not available:</b></p>${li(d.missing)}` : ''}
<h2>Evidence, kept separate</h2><table><tr><th>Evidence</th><th>Result</th><th>Finding</th><th>Source</th></tr>
${d.evidence.map((e) => `<tr><td>${esc(e.title)}</td><td>${esc(STATUS_LABEL[e.status] ?? e.status)}</td><td>${esc(e.finding)}</td><td>${esc(e.source)}</td></tr>`).join('')}</table>
<h2>Riparian land</h2><p>${esc(d.riparian.headline)}</p>
${d.riparian.nearest.length ? `<table><tr><th>Mapped water</th><th>Kind</th><th>Distance from the point</th><th>OpenStreetMap tag</th></tr>${d.riparian.nearest.slice(0, 8).map((w) => `<tr><td>${esc(w.name ?? 'unnamed')}</td><td>${esc(w.kind)}</td><td>about ${w.distanceM} m</td><td>${esc(w.osmTag)}</td></tr>`).join('')}</table>` : ''}
${d.riparian.rules.length ? `<h2>Rules that apply (Kenya)</h2><table><tr><th>Instrument</th><th>Provision</th><th>What it says</th></tr>${d.riparian.rules.map((r) => `<tr><td>${esc(r.instrument)}${r.status === 'planning guideline' ? ' <small>(planning guideline)</small>' : ''}</td><td>${esc(r.provision)}</td><td>${esc(r.text)}</td></tr>`).join('')}</table>` : ''}
${d.riparian.steps.length ? `<h2>Next steps</h2>${li(d.riparian.steps)}` : ''}
<h2>What to do</h2>${li(d.advice)}
${d.ground ? `<p>Ground elevation: about ${Math.round(d.ground.elevationM)} m above sea level (${esc(d.ground.source)}).</p>` : ''}
${d.rainfall ? `<p>Rainfall (${esc(d.rainfall.role)}): average ${Math.round(d.rainfall.annualMm)} mm a year; wettest day in the record ${Math.round(d.rainfall.wettestDayMm)} mm (${esc(d.rainfall.source)}).</p>` : ''}
<h2>Limits</h2>${li(d.limitations)}
<p><small>${esc(d.method)} This screening is guidance, not a flood study or a legal opinion. ${esc(d.dataSourcesCredit)}</small></p>
</body></html>`;
}

export default function FloodRiparianCheck() {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<FloodResult | null>(null);
  const [checked, setChecked] = useState<{ lat: number; lng: number; at: Date } | null>(null);

  const useMyLocation = () => {
    setError(null);
    if (!('geolocation' in navigator)) { setError('This browser cannot share a location. Type the coordinates instead.'); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setLat(p.coords.latitude.toFixed(6)); setLng(p.coords.longitude.toFixed(6)); },
      () => setError('Location was not shared. Type the coordinates (from Google Maps: press and hold on the plot).'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const run = async () => {
    setError(null); setData(null);
    const la = Number(lat), lo = Number(lng);
    if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || (lat.trim() === '' || lng.trim() === '')) {
      setError('Enter a valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/building/flood?lat=${la}&lng=${lo}`);
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.success || !j.data) { setError(j?.error || `The flood screening did not answer (HTTP ${r.status}). Try again in a minute.`); return; }
      setData(j.data as FloodResult);
      setChecked({ lat: la, lng: lo, at: new Date() });
    } catch {
      setError('The flood screening could not be reached. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  const download = () => {
    if (!data || !checked) return;
    const blob = new Blob([floodReportHtml(data, checked.lat, checked.lng, checked.at)], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `flood-riparian-screening-${checked.lat.toFixed(5)}_${checked.lng.toFixed(5)}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <section id="flood-check" aria-labelledby="flood-check-title" className="max-w-5xl mx-auto px-4 py-10">
      <h2 id="flood-check-title" className="text-2xl font-bold text-white mb-2">Flood and Riparian Check for a Plot, Farm or Property</h2>
      <p className="text-slate-300 mb-4">
        Screen a site before you buy or build. The check keeps four kinds of evidence apart: modelled river flooding
        (JRC GloFAS flood hazard maps), water seen by satellite since 1984 (JRC Global Surface Water), mapped flood
        events in Kenya (Kenya Red Cross, UNOSAT) and mapped rivers, lakes and coast (OpenStreetMap), with the Kenyan
        riparian rules that apply. It is a screening, not a flood study.
      </p>
      <div className="flex flex-wrap items-end gap-3 mb-4">
        <label className="text-sm text-slate-300">Latitude
          <input inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="-1.2921"
            className="block mt-1 w-40 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white" />
        </label>
        <label className="text-sm text-slate-300">Longitude
          <input inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="36.8219"
            className="block mt-1 w-40 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-white" />
        </label>
        <button type="button" onClick={useMyLocation} className="rounded-lg border border-slate-500 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">
          Use my location
        </button>
        <button type="button" onClick={run} disabled={busy} className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60">
          {busy ? 'Checking…' : 'Check flood risk'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-500/60 bg-red-950/40 p-3 text-sm text-red-100">{error}</p>}
      {data && (
        <div className="space-y-5" data-testid="flood-result">
          <div className={`rounded-xl border p-4 ${RATING_STYLE[data.rating]}`}>
            <p className="text-lg font-bold">Flood rating: {data.rating}</p>
            <p className="text-sm mt-1">{RATING_MEANING[data.rating]}</p>
            <ul className="list-disc pl-6 text-sm mt-2 space-y-1">{data.basis.map((b) => <li key={b}>{b}</li>)}</ul>
            {data.missing.length > 0 && data.rating !== 'UNKNOWN' && <p className="text-xs mt-2 opacity-90">Not available: {data.missing.join('; ')}.</p>}
          </div>

          <div>
            <h3 className="font-semibold text-white mb-2">Evidence, kept separate</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.evidence.map((e) => (
                <li key={e.key} className="rounded-lg bg-slate-900/60 p-3 text-sm">
                  <p className="text-slate-200 font-medium">{e.title}: <span className={STATUS_STYLE[e.status] ?? 'text-slate-300'}>{STATUS_LABEL[e.status] ?? e.status}</span></p>
                  <p className="text-slate-300 mt-1">{e.finding}</p>
                  {e.source !== '-' && <p className="text-xs text-slate-500 mt-1">{e.source}</p>}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-sky-500/50 bg-sky-950/30 p-4 text-sm text-sky-100" data-testid="riparian-result">
            <h3 className="font-semibold mb-1">Riparian land</h3>
            <p>{data.riparian.headline}</p>
            {data.riparian.nearest.length > 0 && (
              <ul className="mt-2 space-y-0.5 text-sky-200/90">
                {data.riparian.nearest.slice(0, 5).map((w) => <li key={`${w.osmTag}-${w.distanceM}-${w.name}`}>{w.name ?? 'Unnamed'} ({w.kind}): about {w.distanceM} m</li>)}
              </ul>
            )}
            {data.riparian.rules.length > 0 && (
              <details className="mt-3" open={data.riparian.status === 'confirm on site'}>
                <summary className="cursor-pointer font-medium">The rules that apply ({data.riparian.rules.length})</summary>
                <ul className="mt-2 space-y-2">
                  {data.riparian.rules.map((r) => (
                    <li key={r.key}>
                      <p className="font-medium">{r.instrument}, {r.provision}{r.status === 'planning guideline' ? ' (planning guideline, not a regulation)' : ''}</p>
                      <p className="text-sky-100/90">{r.text}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {data.riparian.steps.length > 0 && <ul className="list-disc pl-6 mt-3 space-y-1">{data.riparian.steps.map((s) => <li key={s}>{s}</li>)}</ul>}
          </div>

          <div><h3 className="font-semibold text-white mb-1">What to do</h3>
            <ul className="list-disc pl-6 text-sm text-slate-300 space-y-1">{data.advice.map((m) => <li key={m}>{m}</li>)}</ul></div>

          <dl className="grid sm:grid-cols-2 gap-3 text-sm text-slate-200">
            {data.ground && <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Ground elevation</dt><dd>{Math.round(data.ground.elevationM)} m above sea level ({data.ground.source})</dd></div>}
            {data.rainfall && <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Rainfall (context only, not used in the rating)</dt><dd>Average {Math.round(data.rainfall.annualMm)} mm a year; wettest day in the record {Math.round(data.rainfall.wettestDayMm)} mm ({data.rainfall.source})</dd></div>}
          </dl>

          <div><h3 className="font-semibold text-white mb-1">Limits of this screening</h3>
            <ul className="list-disc pl-6 text-sm text-slate-400 space-y-1">{data.limitations.map((m) => <li key={m}>{m}</li>)}</ul></div>

          <button type="button" onClick={download} className="rounded-lg border border-sky-400 px-4 py-2 text-sm text-sky-200 hover:bg-sky-950">
            Download the screening report (HTML)
          </button>
          <p className="text-xs text-slate-500">{data.method} {data.dataSourcesCredit}</p>
        </div>
      )}
    </section>
  );
}
