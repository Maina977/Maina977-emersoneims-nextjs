'use client';

import { Suspense, lazy, useEffect, useState } from 'react';
import { importWithRetry } from '@/lib/loading/resilientImport';
import DMCAProtection from '@/components/security/DMCAProtection';
import GeneratorOracleSEO from '@/components/seo/GeneratorOracleSEO';
import B2BCommercialBand from '@/components/b2b/B2BCommercialBand';
import { B2B_PROFILES } from '@/lib/b2b/pageProfiles';
import LiveBackendStatus from '@/components/generator-oracle/LiveBackendStatus';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';

// React.lazy + Suspense, as in production: the module is SERVER-RENDERED, so the
// page's H1 and tool content are in the HTML (Phase 2 gate, 2026-11-22: a
// client-only loader removed the H1 and failed the site audit and SEO compare).
// The download is retried on failure (3 attempts with back-off, lib/loading).
const GeneratorOracleModule = lazy(() => importWithRetry(() => import('@/components/generator-oracle/GeneratorOracleModule')));

/**
 * Generator Oracle
 * Premium diagnostic system compatible with generator controllers
 *
 * DISCLAIMER: Generator Oracle is an independently developed diagnostic tool.
 * It is NOT affiliated with, endorsed by, or sponsored by any controller manufacturer.
 * All brand names are trademarks of their respective owners.
 *
 * What it holds (2026-10-18 tool audit, owner chose an honest count; 2026-12-06 audit O2: the
 * public lookup gives meanings only for cited J1939 SPN/FMI data and OEM-published alarms, so
 * only those counts are shown):
 * - Hand-written controller alarm guides for 10 controller brands, one entry
 *   per brand + code, plus the J1939 SPN/FMI engine-code reference. Live
 *   totals come from /api/generator-oracle/health; never write them here.
 * - The ~397,401 range-generated "template" codes and the generated VODIA
 *   rows are gone, and nothing is described as manufacturer text.
 * - Reset steps per alarm, Repair Centre guides for symptoms, and a
 *   one-tap route to an EmersonEIMS engineer on every result.
 * - Simulators (dashboard, monitoring, controller displays) are training
 *   views on simulated data and say so on screen.
 * - English interface (the partial language picker was removed 2026-10-20)
 */
export default function GeneratorOraclePage() {
  return (
    <>
      {/* SEO Schema Markup - SoftwareApplication, FAQ, HowTo, Service */}
      <GeneratorOracleSEO pageType="diagnostic" />
      {/* Disable DevTools protection - it causes false positives on Windows with display scaling */}
      <DMCAProtection enableDevToolsProtection={false} />
      <Suspense fallback={<LoadingFallback />}>
        <GeneratorOracleModule />
      </Suspense>
      <div className="px-4 pt-4 max-w-7xl mx-auto">
        <LiveBackendStatus variant="compact" />
      </div>
      {/* B2B band moved BELOW the tool (2026-10-19 re-audit): above it, the band
          pushed the fault lookup ~2,800 px down on a phone. */}
      <B2BCommercialBand profile={B2B_PROFILES.generatorOracle} />
    </>
  );
}

/** Deterministic thousands separator — never toLocaleString() (hydration). */
function fmtNum(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

interface OracleTotals {
  /** Cited counts only (independent audit 2026-12-06, O2). */
  citedSpns?: number;
  citedFmis?: number;
  citedControllerAlarms?: number;
}

function LoadingFallback() {
  const [stats, setStats] = useState<OracleTotals | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/generator-oracle/health')
      .then((r) => r.json())
      .then((j) => { if (alive && j?.totals) setStats(j.totals as OracleTotals); })
      .catch(() => { /* leave the figures blank rather than guess */ });
    return () => { alive = false; };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
      <div className="text-center px-4">
        {/* Oracle Logo Animation */}
        <div className="relative w-24 h-24 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 animate-ping" />
          <div className="absolute inset-2 rounded-full border-4 border-amber-500/40 animate-pulse" />
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>

        {/* Loading Text */}
        <h2 className="text-2xl font-bold text-white mb-2">
          Generator Oracle
        </h2>
        <p className="text-amber-400 font-medium mb-4">
          Initializing Diagnostic System
        </p>

        {/* Progress Indicator */}
        <div className="w-64 h-2 bg-slate-800 rounded-full mx-auto overflow-hidden">
          <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full animate-pulse"
               style={{ width: '60%' }} />
        </div>

        {/* Loading Stats */}
        <div className="mt-6 flex justify-center gap-6 text-sm">
          {/*
            COUNTS COME FROM THE INDEX, NOT FROM A LITERAL (see the health endpoint).
            Independent audit 2026-12-06 (O2): this screen showed 375 "Controller Alarms" and 898
            "J1939 Engine Codes". Those are index rows; the public lookup gives a meaning only for
            the cited data (J1939 SPNs and FMIs named in public sources, and controller alarms
            published in an OEM document we hold). Every hand-written alarm is verified=false and
            is answered "no cited source". So the screen now shows only the cited counts, which
            is what a customer will actually get a meaning for. Blank until the fetch resolves.
          */}
          <div className="text-center">
            <div className="text-amber-400 font-bold">{stats?.citedSpns != null ? fmtNum(stats.citedSpns) : '—'}</div>
            <div className="text-slate-500">J1939 SPNs (cited)</div>
          </div>
          <div className="text-center">
            <div className="text-amber-400 font-bold">{stats?.citedFmis != null ? fmtNum(stats.citedFmis) : '—'}</div>
            <div className="text-slate-500">J1939 FMIs (cited)</div>
          </div>
          <div className="text-center">
            <div className="text-amber-400 font-bold">{stats?.citedControllerAlarms != null ? fmtNum(stats.citedControllerAlarms) : '—'}</div>
            <div className="text-slate-500">OEM controller alarms (cited)</div>
          </div>
        </div>
      </div>
      <PageVisuals topic="diagnosis" />
    </div>
  );
}
