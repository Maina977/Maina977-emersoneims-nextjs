'use client';

/**
 * Restored-surfaces switch for the screens (2026-11-29). On by default; when the server
 * reports the kill switch (ORACLE_RESTORED_SURFACES=off) the screens show the withdrawal
 * notice instead. The routes enforce the same switch on every request, so a panel that
 * gets HTTP 503 also falls back to the notice.
 */
import { useEffect, useState } from 'react';

let cached: boolean | null = null;

export function useRestoredSurfaces(): boolean {
  const [on, setOn] = useState<boolean>(cached ?? true);
  useEffect(() => {
    let live = true;
    // Review e6cf26cc S-5: asked again on every mount (no stale page-long cache), so a switch flipped
    // while a tab is open applies the next time a panel is opened; the last answer is only the initial state.
    fetch('/api/generator-oracle/restored-status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : {}))
      .then((j: { restored?: unknown }) => { cached = j.restored !== false; if (live) setOn(cached); })
      .catch(() => { /* network error: keep the default; the routes still enforce the switch */ });
    return () => { live = false; };
  }, []);
  return on;
}

/** For tests. */
export function resetRestoredSurfacesCache(v: boolean | null = null) { cached = v; }
