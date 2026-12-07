'use client';

/**
 * Flood and riparian screening for a parcel, farm or property (owner request 2026-12-03 and 2026-12-07).
 * Calls the existing screening engine GET /api/building/flood (NASA POWER rainfall history, Copernicus DEM
 * ground elevation, OpenStreetMap rivers and lakes). It is a screening, not a flood study.
 *
 * Riparian width: the Water Resources Management Rules 2007 (6-30 m from the high water mark, as commonly
 * cited) were repealed by the Water Resources Regulations 2021 (L.N. 170/2021); the current width could not
 * be confirmed against the primary text on 2026-12-07, so no width is stated here. The user is told to confirm
 * the riparian boundary with WRA and the county when a river or lake is close.
 */
import { useState } from 'react';

type FloodData = {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  floodZone: string;
  method: string;
  factors: {
    elevation: number;
    elevationSource: string;
    nearestWaterBody: { name: string; type: string; distance: number } | null;
    historicalPrecipitation: number;
    maxDailyPrecipitation: number;
  };
  mitigations: string[];
  limitations: string[];
  buildingRecommendations: string[];
  projectedDepthNote: string;
  source: string;
  dataSourcesCredit: string;
};

const RISK_STYLE: Record<FloodData['riskLevel'], string> = {
  low: 'border-emerald-500/60 bg-emerald-950/40 text-emerald-100',
  medium: 'border-amber-500/60 bg-amber-950/40 text-amber-100',
  high: 'border-orange-500/60 bg-orange-950/40 text-orange-100',
  critical: 'border-red-500/60 bg-red-950/40 text-red-100',
};

/** Distance below which the riparian boundary must be confirmed before buying or building. */
export const RIPARIAN_CONFIRM_WITHIN_M = 100;

export function riparianAdvice(distanceM: number | null | undefined): string {
  if (distanceM == null) {
    return 'No river or lake was found within 2 km in OpenStreetMap. Small streams and seasonal watercourses are often not mapped: walk the site and ask neighbours about past flooding.';
  }
  if (distanceM <= RIPARIAN_CONFIRM_WITHIN_M) {
    return `A river or lake is about ${Math.round(distanceM)} m away. Part of the land may lie in a riparian reserve, where building is restricted under the Water Act 2016 and the Water Resources Regulations 2021. Confirm the riparian boundary with the Water Resources Authority (WRA) and the county physical planning office before you buy or build.`;
  }
  return `The nearest mapped river or lake is about ${Math.round(distanceM)} m away. Check the title deed and survey plan for any riparian reserve, and ask the county planning office if the site is in a flood-prone area.`;
}

export default function FloodRiparianCheck() {
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<FloodData | null>(null);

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
      setData(j.data as FloodData);
    } catch {
      setError('The flood screening could not be reached. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  return (
    <section id="flood-check" aria-labelledby="flood-check-title" className="max-w-5xl mx-auto px-4 py-10">
      <h2 id="flood-check-title" className="text-2xl font-bold text-white mb-2">Flood and Riparian Check for a Plot, Farm or Property</h2>
      <p className="text-slate-300 mb-4">
        Screen a site before you buy or build. The check uses rainfall history (NASA POWER), ground elevation
        (Copernicus 30-metre DEM) and mapped rivers and lakes (OpenStreetMap). It is a screening, not a flood study:
        no flood depths or return periods are given.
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
        <div className="space-y-4" data-testid="flood-result">
          <div className={`rounded-xl border p-4 ${RISK_STYLE[data.riskLevel]}`}>
            <p className="text-lg font-bold">Screening result: {data.riskLevel.toUpperCase()} ({data.riskScore}/100)</p>
            <p className="text-sm mt-1">{data.floodZone}</p>
          </div>
          <dl className="grid sm:grid-cols-2 gap-3 text-sm text-slate-200">
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Ground elevation</dt><dd>{Math.round(data.factors.elevation)} m above sea level ({data.factors.elevationSource})</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Nearest mapped river or lake</dt><dd>{data.factors.nearestWaterBody ? `${data.factors.nearestWaterBody.name || 'Unnamed'} (${data.factors.nearestWaterBody.type}), about ${Math.round(data.factors.nearestWaterBody.distance)} m` : 'None within 2 km'}</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Average yearly rainfall</dt><dd>{Math.round(data.factors.historicalPrecipitation)} mm</dd></div>
            <div className="rounded-lg bg-slate-900/60 p-3"><dt className="text-slate-400">Wettest day on record (in the data period)</dt><dd>{Math.round(data.factors.maxDailyPrecipitation)} mm</dd></div>
          </dl>
          <div className="rounded-xl border border-sky-500/50 bg-sky-950/30 p-4 text-sm text-sky-100">
            <p className="font-semibold mb-1">Riparian land</p>
            <p>{riparianAdvice(data.factors.nearestWaterBody?.distance)}</p>
          </div>
          {data.buildingRecommendations.length > 0 && (
            <div><h3 className="font-semibold text-white mb-1">Building recommendations</h3>
              <ul className="list-disc pl-6 text-sm text-slate-300 space-y-1">{data.buildingRecommendations.map((m) => <li key={m}>{m}</li>)}</ul></div>
          )}
          {data.mitigations.length > 0 && (
            <div><h3 className="font-semibold text-white mb-1">Mitigations</h3>
              <ul className="list-disc pl-6 text-sm text-slate-300 space-y-1">{data.mitigations.map((m) => <li key={m}>{m}</li>)}</ul></div>
          )}
          <div><h3 className="font-semibold text-white mb-1">Limits of this screening</h3>
            <ul className="list-disc pl-6 text-sm text-slate-400 space-y-1">{data.limitations.map((m) => <li key={m}>{m}</li>)}<li>{data.projectedDepthNote}</li></ul></div>
          <p className="text-xs text-slate-500">{data.method} {data.dataSourcesCredit}</p>
        </div>
      )}
    </section>
  );
}
