/**
 * Elevation / terrain API for solar siting.
 * Copernicus DEM GLO-30 read from the public AWS Open Data copy
 * (lib/data-sources/copernicusDem.ts).
 *
 * 2026-11-29: replaced Open-Elevation → Open Topo Data → Google Elevation.
 * The two public APIs have no terms that permit production commercial use
 * (FREE-DATA-SOURCES-2026-11-29.md §6 item 5). Google Elevation was a paid,
 * keyed fallback whose Maps Platform terms tie the results to a Google map;
 * the Copernicus DEM needs neither a key nor a payment, so it was dropped too.
 *
 * Provides terrain elevation for slope analysis and shading calculations
 */

import { NextRequest, NextResponse } from 'next/server';
import { ipHeaders, limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { copernicusElevations, COPDEM_SOURCE, DEM_DEADLINE_MS } from '@/lib/data-sources/copernicusDem';
import { dataSources } from '@/lib/data-sources/attribution';

interface ElevationRequest {
  latitude: number;
  longitude: number;
  includeSlope?: boolean;
  gridSize?: number;  // meters, for slope calculation
}

interface ElevationPoint {
  latitude: number;
  longitude: number;
  elevation: number;  // meters
  /** Which service answered (centre point only). */
  source?: string;
}

interface ElevationResponse {
  success: boolean;
  data?: {
    location: ElevationPoint;
    terrain: {
      slope: number;           // degrees
      aspect: number;          // degrees from north
      slopeDirection: string;  // N, NE, E, SE, S, SW, W, NW
      terrainType: 'flat' | 'gentle' | 'moderate' | 'steep' | 'very_steep';
    };
    solarImpact: {
      suitability: 'excellent' | 'good' | 'moderate' | 'challenging';
      shadeRisk: 'low' | 'medium' | 'high';
      optimalOrientation: string;
      recommendations: string[];
    };
    surroundingElevations?: ElevationPoint[];
    dataSources: ReturnType<typeof dataSources>;
  };
  error?: string;
}

function getTerrainType(slope: number): 'flat' | 'gentle' | 'moderate' | 'steep' | 'very_steep' {
  if (slope < 2) return 'flat';
  if (slope < 5) return 'gentle';
  if (slope < 15) return 'moderate';
  if (slope < 30) return 'steep';
  return 'very_steep';
}

function getAspectDirection(aspect: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(aspect / 45) % 8;
  return directions[index];
}

function getSolarSuitability(slope: number, aspect: number, latitude: number): 'excellent' | 'good' | 'moderate' | 'challenging' {
  const isNorthernHemisphere = latitude >= 0;
  const idealAspect = isNorthernHemisphere ? 180 : 0; // South-facing in NH, North-facing in SH

  // Calculate aspect deviation from ideal (0-180)
  let aspectDeviation = Math.abs(aspect - idealAspect);
  if (aspectDeviation > 180) aspectDeviation = 360 - aspectDeviation;

  if (slope < 5 && aspectDeviation < 45) return 'excellent';
  if (slope < 15 && aspectDeviation < 90) return 'good';
  if (slope < 30 && aspectDeviation < 135) return 'moderate';
  return 'challenging';
}

/** REQ-27: the answering source is reported with the value, so a pre-filled elevation can name its source. */
const ELEVATION_SOURCE = `${COPDEM_SOURCE}, value of the 30-metre grid cell at the coordinates`;

async function fetchElevationWithSource(lat: number, lon: number, signal?: AbortSignal): Promise<{ elevation: number; source: string } | null> {
  const v = (await copernicusElevations([{ lat, lon }], { signal })).elevations[0];
  return v === null ? null : { elevation: v, source: ELEVATION_SOURCE };
}

async function fetchElevation(lat: number, lon: number, signal?: AbortSignal): Promise<number | null> {
  // The four slope neighbours sit in the same DEM tile, which is cached after the centre read.
  return (await copernicusElevations([{ lat, lon }], { signal })).elevations[0];
}

export async function POST(request: NextRequest) {
  // Paid/quota API key behind this route: per-IP limit (security sweep 2026-11-26; lib/security/requestGuard.ts).
  const limited = limitPaidKeyRoute(request, 'solar-elevation', 20);
  if (limited) return limited;
  try {
    const body: ElevationRequest = await request.json();
    const { latitude, longitude, includeSlope = true, gridSize = 30 } = body;

    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return NextResponse.json(
        { success: false, error: 'Invalid coordinates' },
        { status: 400 }
      );
    }

    console.log(`[Elevation] Fetching data for ${latitude}, ${longitude}`);

    // Fetch center point elevation
    // One deadline for every DEM read of this request (review S2).
    const demSignal = AbortSignal.timeout(DEM_DEADLINE_MS);
    const center = await fetchElevationWithSource(latitude, longitude, demSignal);
    const centerElevation = center ? center.elevation : null;

    if (centerElevation === null) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unable to read the Copernicus DEM for this location (service unavailable, or open sea with no land tile).',
        },
        { status: 503 }
      );
    }

    const result: ElevationResponse = {
      success: true,
      data: {
        location: {
          latitude,
          longitude,
          elevation: Math.round(centerElevation * 10) / 10,
          source: center!.source,
        },
        terrain: {
          slope: 0,
          aspect: 0,
          slopeDirection: 'N',
          terrainType: 'flat',
        },
        solarImpact: {
          suitability: 'excellent',
          shadeRisk: 'low',
          optimalOrientation: latitude >= 0 ? 'South-facing' : 'North-facing',
          recommendations: [],
        },
        dataSources: dataSources(['copernicusDem']),
      },
    };

    // Calculate slope if requested
    if (includeSlope) {
      // Fetch surrounding points for slope calculation
      // 1 degree ≈ 111km, so gridSize meters ≈ gridSize/111000 degrees
      const offset = gridSize / 111000;

      const [northElev, southElev, eastElev, westElev] = await Promise.all([
        fetchElevation(latitude + offset, longitude, demSignal),
        fetchElevation(latitude - offset, longitude, demSignal),
        fetchElevation(latitude, longitude + offset, demSignal),
        fetchElevation(latitude, longitude - offset, demSignal),
      ]);

      if (northElev !== null && southElev !== null && eastElev !== null && westElev !== null) {
        // Calculate slope using gradient
        const dz_dx = (eastElev - westElev) / (2 * gridSize);
        const dz_dy = (northElev - southElev) / (2 * gridSize);

        const slope = Math.atan(Math.sqrt(dz_dx * dz_dx + dz_dy * dz_dy)) * (180 / Math.PI);
        const aspect = Math.atan2(dz_dx, dz_dy) * (180 / Math.PI);
        const normalizedAspect = aspect < 0 ? aspect + 360 : aspect;

        result.data!.terrain = {
          slope: Math.round(slope * 10) / 10,
          aspect: Math.round(normalizedAspect),
          slopeDirection: getAspectDirection(normalizedAspect),
          terrainType: getTerrainType(slope),
        };

        result.data!.surroundingElevations = [
          { latitude: latitude + offset, longitude, elevation: northElev },
          { latitude: latitude - offset, longitude, elevation: southElev },
          { latitude, longitude: longitude + offset, elevation: eastElev },
          { latitude, longitude: longitude - offset, elevation: westElev },
        ];

        // Update solar suitability based on terrain
        result.data!.solarImpact.suitability = getSolarSuitability(slope, normalizedAspect, latitude);

        // Add recommendations
        const recommendations: string[] = [];

        if (slope > 20) {
          recommendations.push('Steep terrain - specialized mounting required');
          result.data!.solarImpact.shadeRisk = 'high';
        } else if (slope > 10) {
          recommendations.push('Moderate slope - tilted racking recommended');
          result.data!.solarImpact.shadeRisk = 'medium';
        }

        // Check aspect for optimal orientation
        const isNorthernHemisphere = latitude >= 0;
        const idealAspect = isNorthernHemisphere ? 180 : 0;
        let aspectDeviation = Math.abs(normalizedAspect - idealAspect);
        if (aspectDeviation > 180) aspectDeviation = 360 - aspectDeviation;

        if (aspectDeviation > 90) {
          recommendations.push('Suboptimal orientation - consider adjustable mounts');
        } else if (aspectDeviation > 45) {
          recommendations.push('Slightly off ideal orientation - minor efficiency impact');
        } else {
          recommendations.push('Good orientation for solar panel placement');
        }

        if (centerElevation > 2000) {
          recommendations.push('High altitude - increased UV, may improve efficiency');
        }

        result.data!.solarImpact.recommendations = recommendations;
      }
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('[Elevation] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch elevation data'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');

  if (!lat || !lon) {
    return NextResponse.json(
      { success: false, error: 'Missing lat and lon parameters' },
      { status: 400 }
    );
  }

  const body: ElevationRequest = {
    latitude: parseFloat(lat),
    longitude: parseFloat(lon),
    includeSlope: searchParams.get('slope') !== 'false',
  };

  const mockRequest = new Request(request.url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...ipHeaders(request) },
  });

  return POST(mockRequest as NextRequest);
}
