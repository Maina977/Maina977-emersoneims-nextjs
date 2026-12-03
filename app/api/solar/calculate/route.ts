import { NextRequest, NextResponse } from 'next/server';
import { sizeSolar, publicSizing, KENYA_TOWNS, type SystemType, type RoofType } from '@/lib/solar/sizing';
import { marketReferenceLines } from '@/lib/solar/marketLines';
import { fetchNasaSun } from '@/lib/solar/nasa';

/**
 * Solar Genius Pro calculator API (rewritten 2026-10-18, tool audit).
 *
 * Sun-hours come from NASA POWER climatology for the chosen town or
 * coordinates (yearly average for sizing, cloudiest month for off-grid). If
 * NASA cannot be reached the response says so and uses a stated Kenyan
 * typical value instead of pretending. Maths: lib/solar/sizing.ts.
 *
 * Units: annualProduction is kWh/year (it used to be Wh, shown as "MWh").
 */

const KENYA_TYPICAL_PSH = 5.5;

interface SunHours {
  annual: number;
  worstMonth: number;
  source: 'nasa-power' | 'kenya-typical';
  note: string;
}

async function sunHoursFor(lat: number, lon: number): Promise<SunHours> {
  try {
    const n = await fetchNasaSun(lat, lon);
    return {
      annual: n.annual,
      worstMonth: n.worstMonth,
      source: 'nasa-power',
      note: `NASA POWER long-term average for ${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    };
  } catch {
    return {
      annual: KENYA_TYPICAL_PSH,
      worstMonth: 4.5,
      source: 'kenya-typical',
      note: 'NASA POWER could not be reached, so a typical Kenyan value of 5.5 sun-hours was used. Try again for your exact location',
    };
  }
}

const SYSTEM_TYPES: SystemType[] = ['grid-tied', 'hybrid', 'off-grid'];
const ROOF_TYPES: RoofType[] = ['pitched', 'flat', 'ground'];
const num = (v: unknown) => (v === null || v === undefined || v === '' ? undefined : Number(v));

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a JSON body.' }, { status: 400 });
  }
  // "null" and arrays parse as JSON but are not an object (a null body was a 500).
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Send a JSON object, for example {"consumption": 300}.' }, { status: 400 });
  }

  // A list or text is not a number of kWh (audit 2026-11-05: [450] was accepted).
  const monthlyKwh = typeof body.consumption === 'number' || (typeof body.consumption === 'string' && body.consumption.trim() !== '') ? Number(body.consumption) : NaN;
  // Below ~10 kWh/month there is nothing to size (2026-10-25 audit: 1e-9 kWh
  // gave an 887-billion-year payback).
  // Up to about a 1 MWp commercial roof; beyond that is a utility-scale plant
  // needing a site study, not this tool (2026-10-30 audit: 2M kWh/month gave
  // a KES 14.8 billion "result").
  if (!Number.isFinite(monthlyKwh) || monthlyKwh < 10 || monthlyKwh > 150_000) {
    return NextResponse.json({ error: 'consumption must be between 10 and 150,000 kWh per month (larger sites need an engineered design: contact us)' }, { status: 400 });
  }
  // Out-of-range inputs are refused, not silently clamped (tariff -5 became 1
  // and a 244-year payback; systemType "banana" became hybrid).
  const given = (k: string) => body[k] !== undefined && body[k] !== null && body[k] !== '';
  if (given('systemType') && !(SYSTEM_TYPES as string[]).includes(String(body.systemType))) {
    return NextResponse.json({ error: `systemType must be one of: ${SYSTEM_TYPES.join(', ')}` }, { status: 400 });
  }
  if (given('roofType') && !(ROOF_TYPES as string[]).includes(String(body.roofType))) {
    return NextResponse.json({ error: `roofType must be one of: ${ROOF_TYPES.join(', ')}` }, { status: 400 });
  }
  const RANGES: Record<string, [number, number, string]> = {
    // Kenyan all-in tariffs run about KES 15-35/kWh: a higher one was accepted and
    // gave a 0.7-year payback with no warning (audit 2026-10-31).
    tariff: [5, 45, 'KES per kWh'],
    daytimeUsePct: [0, 100, '%'],
    nightUsePct: [0, 100, '%'],
    autonomyDays: [0.5, 5, 'days'],
    peakLoadKw: [0.1, 5000, 'kW'],
    dieselKesPerLitre: [100, 300, 'KES per litre'],
    // Battery datasheet values (P0 audit 2026-11-13, R7): fractions, not %.
    batteryDod: [0.3, 1, '(fraction)'],
    dischargePathEfficiency: [0.5, 1, '(fraction)'],
    // The customer's own quoted installed cost (a user-provided assumption).
    installedCostKes: [10_000, 2_000_000_000, 'KES'],
  };
  for (const [k, [lo, hi, unit]] of Object.entries(RANGES)) {
    if (!given(k)) continue;
    const v = Number(body[k]);
    if (!Number.isFinite(v) || v < lo || v > hi) {
      return NextResponse.json({ error: `${k} must be between ${lo} and ${hi} ${unit}` }, { status: 400 });
    }
  }
  // A peak that could not run even 30 minutes a day on the stated monthly use
  // is a typing error (2026-10-27 audit: 5,000 kW on a home gave a 1,597-year
  // payback; 2026-10-29: 60 kW on 450 kWh/month still passed at 15 minutes).
  if (given('peakLoadKw') && Number(body.peakLoadKw) * 0.5 * 30 > monthlyKwh) {
    return NextResponse.json({
      error: `peakLoadKw ${Number(body.peakLoadKw)} kW does not fit ${monthlyKwh} kWh a month: it could not run even 30 minutes a day. Check both figures (the most for this consumption is ${Math.floor(monthlyKwh / 15)} kW).`,
    }, { status: 400 });
  }
  // Daytime and night shares describe the same day: together at most 100%
  // (2026-10-30 audit: both were accepted and the night share was ignored).
  if (given('daytimeUsePct') && given('nightUsePct') && Number(body.daytimeUsePct) + Number(body.nightUsePct) > 100) {
    return NextResponse.json({ error: 'daytimeUsePct + nightUsePct must not exceed 100%' }, { status: 400 });
  }
  const systemType = given('systemType') ? (body.systemType as SystemType) : 'hybrid';
  const roofType = given('roofType') ? (body.roofType as RoofType) : 'pitched';

  // Location: explicit coordinates win; otherwise a known Kenyan town.
  let lat = num(body.lat);
  let lon = num(body.lon);
  // Coordinates supplied but unusable used to fall back to Nairobi (2026-10-19).
  const latGiven = body.lat !== undefined && body.lat !== null && body.lat !== '';
  const lonGiven = body.lon !== undefined && body.lon !== null && body.lon !== '';
  if ((latGiven || lonGiven) && !(Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat!) <= 90 && Math.abs(lon!) <= 180)) {
    return NextResponse.json({ error: 'lat and lon must be valid coordinates (lat ±90, lon ±180)' }, { status: 400 });
  }
  let locationName = 'Custom location';
  if (!(Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat!) <= 90 && Math.abs(lon!) <= 180)) {
    // An unknown town used to fall back to Nairobi silently (2026-10-19 re-audit).
    const given = body.location !== undefined && String(body.location).trim() !== '';
    const key = String(given ? body.location : 'nairobi').toLowerCase().replace(/[^a-z]/g, '');
    const town = KENYA_TOWNS.find((t) => t.key === key);
    if (!town) {
      return NextResponse.json(
        { error: `Unknown location "${String(body.location)}". Send lat and lon, or one of: ${KENYA_TOWNS.map((t) => t.name).join(', ')}.` },
        { status: 400 },
      );
    }
    lat = town.lat;
    lon = town.lon;
    locationName = given ? town.name : `${town.name} (no location given)`;
  }

  const sun = await sunHoursFor(lat!, lon!);
  // Prices, tariffs and the grid factor are Kenyan (2026-10-30 audit: lat 60
  // was sized as if in Kenya with no word).
  const inKenya = lat! >= -4.9 && lat! <= 5.1 && lon! >= 33.8 && lon! <= 42.0;

  try {
    const sized = sizeSolar({
      monthlyKwh,
      pshAnnual: sun.annual,
      pshWorstMonth: sun.worstMonth,
      systemType,
      roofType,
      // Large users are not on the domestic rate (audit 2026-10-31): 150,000 kWh a
      // month at KES 25 gave a 2.3-year payback.
      tariffKesPerKwh: num(body.tariff) ?? (Number(body.consumption) > 15000 ? 18 : undefined),
      tariffAssumed: num(body.tariff) === undefined,
      daytimeUsePct: num(body.daytimeUsePct),
      nightUsePct: num(body.nightUsePct),
      autonomyDays: num(body.autonomyDays),
      peakLoadKw: num(body.peakLoadKw),
      dieselKesPerLitre: num(body.dieselKesPerLitre),
      batteryDod: num(body.batteryDod),
      dischargePathEfficiency: num(body.dischargePathEfficiency),
    });
    // Price policy (management decision 2026-11-13): no unsourced prices; savings
    // only from the customer's own tariff or diesel price; payback only with a
    // cost (verified prices, or the customer's quoted installedCostKes).
    const r = publicSizing(sized, {
      tariffGiven: num(body.tariff) !== undefined,
      dieselPriceGiven: num(body.dieselKesPerLitre) !== undefined,
      customerCostKes: num(body.installedCostKes) ?? null,
    });
    return NextResponse.json({
      ...r,
      // Owner decision 2026-11-29: sourced component prices (market reference,
      // Nov 2026), each with its reference row and the indicative label.
      pricing: { ...r.pricing, marketReference: marketReferenceLines(r) },
      location: locationName,
      lat,
      lon,
      sunHours: sun,
      ...(inKenya ? {} : { warning: 'This location is outside Kenya: the sun hours are for the location, but prices, tariffs and the grid CO₂ factor are Kenyan.' }),
      // Field names the rest of the Solar app already reads (all in kWh / KES).
      systemKw: r.pvKwp,
      totalCost: r.cost ? r.cost.midKes : null,
      monthlySaving: r.monthlySavingKes,
      annualProduction: r.annualEnergyKwh,
      peakSunHours: sun.annual,
      carbonOffsetKgPerYear: r.co2AvoidedKgPerYear ?? null,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Calculation failed' }, { status: 400 });
  }
}
