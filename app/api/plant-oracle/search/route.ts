import { NextRequest, NextResponse } from 'next/server';
import { searchPlantCodes, getStats } from '@/lib/plant-oracle/coverage';
import { decodeJ1939 } from '@/lib/plant-oracle/j1939';
import { classifyCode, getSpaceCoverage } from '@/lib/plant-oracle/codeSpaces';
import { spnNamesByMake, isProprietarySpn, checkKindForFmi, CHECKS, searchEngineCodes, oemPairMatches } from '@/lib/plant-oracle/engineCodes';
import { OEM_FAULT_CODES } from '@/lib/plant-oracle/oemFaultCodes';

/**
 * Plant & Equipment Oracle search.
 *
 * Server-side because verifiedFaultCodes.ts is 516 KB — shipping 2,155 records
 * to a phone on a Kenyan mobile connection to filter them client-side would be
 * a poor trade for a technician standing next to a broken machine.
 *
 * Reads ONLY curated, sourced records (the OEM tables plus the engine code
 * lists by make in lib/plant-oracle/data/engine-codes.json). The generator side's template-expanded
 * code ranges are deliberately not reachable from here.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    /*
     * J1939 decode path. Composed on demand from the two verified tables —
     * nothing is pre-generated, so we can never hand back a combination we
     * have not actually been asked about as though it were catalogued.
     *
     * This is how John Deere, JCB, Komatsu and Doosan are served without a
     * manufacturer table: they all speak the same SAE standard.
     */
    const spnRaw = sp.get('spn');
    const fmiRaw = sp.get('fmi');
    if (spnRaw !== null && fmiRaw !== null) {
      const spnN = Number(spnRaw);
      const fmiN = Number(fmiRaw);
      const decoded = decodeJ1939(spnN, fmiN);
      const kind = Number.isInteger(fmiN) && fmiN >= 0 && fmiN <= 31 ? checkKindForFmi(fmiN) : null;
      return NextResponse.json({
        ok: true,
        mode: 'j1939',
        decoded,
        // What each engine maker in our set calls this SPN, and the exact rows that carry this pair.
        makerNames: Number.isInteger(spnN) ? spnNamesByMake(spnN) : [],
        proprietary: Number.isInteger(spnN) ? isProprietarySpn(spnN) : false,
        engineMatches: Number.isInteger(spnN) && Number.isInteger(fmiN) ? [...oemPairMatches(OEM_FAULT_CODES, spnN, fmiN), ...searchEngineCodes(`${spnN}-${fmiN}`, { limit: 12 }).filter((r) => r.matchedOn === 'spn-fmi')] : [],
        checks: kind ? CHECKS[kind] : null,
        provenance:
          'SAE J1939 standard tables. FMI values cross-checked across two independent references; ' +
          'SPN names triangulated from a published OEM J1939 fault table and shape-validated, with 8 ' +
          'confirmed against independent sources. Manufacturer-proprietary SPNs are deliberately excluded.',
      });
    }

    const q = (sp.get('q') ?? '').slice(0, 120);
    const brand = (sp.get('brand') ?? '').slice(0, 60) || undefined;
    const limit = Number(sp.get('limit') ?? 40);

    if (!q && !brand) {
      return NextResponse.json({ ok: true, results: [], stats: getStats() });
    }

    const results = searchPlantCodes(q, { brand, limit });
    const stats = getStats();

    /*
     * No curated record? Say what the code's SHAPE tells us rather than
     * nothing. P0217 may be absent from our Kubota table, but it is still an
     * SAE J2012 powertrain code in the fuel-and-air-metering group, and that
     * is a published fact worth handing over.
     *
     * Returned in its own field, never mixed into `results`, so a structural
     * classification can never be mistaken for a verified answer.
     */
    /*
     * Classify when there is no EXACT match, not only when there is nothing at
     * all. Searching a SANY "H999" prefix-matched a Bobcat "H9999" and returned
     * it as the sole result — a real code, but not the one asked for, and with
     * no hint that H999 is a SANY hydraulics code. One result was enough to
     * suppress the classification that would have helped most.
     *
     * Comparison ignores punctuation and case for the same reason search does:
     * monitors and manuals write the same code several ways.
     */
    const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '');
    const hasExact = q ? results.some((r) => norm(r.code) === norm(q)) : false;
    const classification = q && !hasExact ? classifyCode(q) : null;
    return NextResponse.json({
      ok: true,
      query: q,
      brand: brand ?? null,
      count: results.length,
      results,
      classification,
      coverage: getSpaceCoverage(),
      /*
       * Sent with every response so the interface can never present a result
       * as more authoritative than it is. Anything without a verified record
       * simply is not in here to return.
       */
      /*
       * Counts come from getStats(), never a literal — the same rule the
       * generator side now enforces via scripts/check-code-counts.mjs.
       */
      provenance:
        `EmersonEIMS curated reference data — ${stats.codes} records ` +
        `(${stats.engineCodes} engine-brand, ${stats.oemCodes} machine-maker) across ${stats.brands} brands. ` +
        'Code numbers and component names are reproduced as published by the engine or machine maker (sources listed on the page); explanations and checks are our own. ' +
        'For official documentation refer to the manufacturer service manual for the specific machine.',
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: 'search_failed', detail: e instanceof Error ? e.message : 'unknown' },
      { status: 500 }
    );
  }
}
