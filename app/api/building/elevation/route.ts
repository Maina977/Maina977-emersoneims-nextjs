/**
 * REAL Elevation API
 * Copernicus DEM GLO-30 (30-metre grid), read from the public AWS Open Data copy; no key.
 */

import { NextRequest, NextResponse } from 'next/server';
import { copernicusElevation, copernicusElevations, COPDEM_SOURCE, DEM_DEADLINE_MS } from '@/lib/data-sources/copernicusDem';
import { ipHeaders, limitPaidKeyRoute } from '@/lib/security/requestGuard';
import { dataSources } from '@/lib/data-sources/attribution';

interface ElevationRequest {
  latitude: number;
  longitude: number;
}

interface ElevationResponse {
  success: boolean;
  data?: {
    elevation: number;      // meters above sea level
    slope: number | null;   // degrees; null when a grid neighbour could not be read
    aspect: string;         // N, S, E, W, NE, NW, SE, SW, Flat, Unknown
    terrainType: string;
    resolution: string;
    source: string;
    dataSources: ReturnType<typeof dataSources>;
  };
  error?: string;
}

// Copernicus DEM GLO-30 from the public AWS Open Data copy (lib/data-sources/copernicusDem.ts).
// 2026-11-29: replaced Open-Elevation and Open Topo Data, whose public APIs have no
// terms permitting production commercial use (FREE-DATA-SOURCES-2026-11-29.md §6 item 5).

// Get elevations at a 3 x 3 grid (0.001° ≈ 111 m spacing) to calculate slope.
// Returns [] when any of the nine heights is missing, so slope is not computed from gaps.
async function getElevationGrid(lat: number, lng: number, resolution: number = 0.001, signal?: AbortSignal): Promise<number[][]> {
  const points = [
    [lat - resolution, lng - resolution],
    [lat - resolution, lng],
    [lat - resolution, lng + resolution],
    [lat, lng - resolution],
    [lat, lng],
    [lat, lng + resolution],
    [lat + resolution, lng - resolution],
    [lat + resolution, lng],
    [lat + resolution, lng + resolution],
  ];
  const { elevations: e } = await copernicusElevations(points.map(([la, lo]) => ({ lat: la, lon: lo })), { signal });
  if (e.some((v) => v === null)) return [];
  const v = e as number[];
  return [
    [v[0], v[1], v[2]],
    [v[3], v[4], v[5]],
    [v[6], v[7], v[8]],
  ];
}

function calculateSlope(grid: number[][]): number {
  if (grid.length < 3) return 0;

  // Simple slope calculation using 3x3 kernel
  const dzdx = ((grid[0][2] + 2 * grid[1][2] + grid[2][2]) - (grid[0][0] + 2 * grid[1][0] + grid[2][0])) / 8;
  const dzdy = ((grid[2][0] + 2 * grid[2][1] + grid[2][2]) - (grid[0][0] + 2 * grid[0][1] + grid[0][2])) / 8;

  // Cell size approximately 111m at equator
  const cellSize = 111;
  const slopeRadians = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy) / cellSize);
  const slopeDegrees = slopeRadians * (180 / Math.PI);

  return Math.round(slopeDegrees * 10) / 10;
}

function calculateAspect(grid: number[][]): string {
  if (grid.length < 3) return 'Flat';

  const dzdx = ((grid[0][2] + 2 * grid[1][2] + grid[2][2]) - (grid[0][0] + 2 * grid[1][0] + grid[2][0])) / 8;
  const dzdy = ((grid[2][0] + 2 * grid[2][1] + grid[2][2]) - (grid[0][0] + 2 * grid[0][1] + grid[0][2])) / 8;

  if (Math.abs(dzdx) < 0.001 && Math.abs(dzdy) < 0.001) return 'Flat';

  const aspectRadians = Math.atan2(dzdy, -dzdx);
  let aspectDegrees = aspectRadians * (180 / Math.PI);
  if (aspectDegrees < 0) aspectDegrees += 360;

  // Convert to cardinal direction
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'];
  const index = Math.round(aspectDegrees / 45);
  return directions[index];
}

function classifyTerrain(elevation: number, slope: number): string {
  if (slope < 2) return 'Flat';
  if (slope < 5) return 'Gentle Slope';
  if (slope < 10) return 'Moderate Slope';
  if (slope < 20) return 'Steep Slope';
  return 'Very Steep';
}

export async function POST(request: NextRequest) {
  // Nine DEM reads per call: per-IP limit like building/climate and building/flood (review N5, 2026-12-03).
  const limited = limitPaidKeyRoute(request, 'building-elevation', 60);
  if (limited) return limited;
  try {
    const body: ElevationRequest = await request.json();
    const { latitude, longitude } = body;

    if (typeof latitude !== 'number' || typeof longitude !== 'number' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return NextResponse.json(
        { success: false, error: 'Invalid coordinates' },
        { status: 400 }
      );
    }

    console.log(`[Elevation API] Fetching for ${latitude}, ${longitude}`);

    // One read of the 3 x 3 grid gives both the site height (centre cell) and the slope.
    // One deadline for every DEM read of this request (review S2).
    const demSignal = AbortSignal.timeout(DEM_DEADLINE_MS);
    const grid = await getElevationGrid(latitude, longitude, 0.001, demSignal);
    const elevation = grid.length ? grid[1][1] : await copernicusElevation(latitude, longitude, { signal: demSignal });
    const source = COPDEM_SOURCE;

    // Measured or nothing (2026-11-14): the "Regional Estimate" was
    // 1200 + |latitude| × 100 m in East Africa and 500 m elsewhere.
    if (elevation === null) {
      return NextResponse.json(
        { success: false, error: 'INSUFFICIENT EVIDENCE: the Copernicus DEM could not be read for this location.' },
        { status: 503 }
      );
    }

    // A missing neighbour means no slope, not a flat site.
    const slope = grid.length ? calculateSlope(grid) : null;
    const aspect = grid.length ? calculateAspect(grid) : 'Unknown';
    const terrainType = slope === null ? 'Unknown' : classifyTerrain(elevation, slope);

    const result: ElevationResponse = {
      success: true,
      data: {
        elevation: Math.round(elevation),
        slope,
        aspect,
        terrainType,
        resolution: '30m',
        source,
        dataSources: dataSources(['copernicusDem']),
      },
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('[Elevation API] Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch elevation' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  if (!lat || !lng) {
    return NextResponse.json(
      { success: false, error: 'Missing lat and lng parameters' },
      { status: 400 }
    );
  }

  const mockRequest = new Request(request.url, {
    method: 'POST',
    body: JSON.stringify({ latitude: parseFloat(lat), longitude: parseFloat(lng) }),
    headers: { 'Content-Type': 'application/json', ...ipHeaders(request) },
  });

  return POST(mockRequest as NextRequest);
}
