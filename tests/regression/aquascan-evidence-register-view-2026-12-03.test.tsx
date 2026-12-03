// @vitest-environment jsdom
/**
 * AquaScan Pro upgrade, Phase 1 (2026-12-03): the results screen shows "What this
 * means for you", the evidence classification and the three depths, from the
 * same functions as the reports. Strong (Lodwar) and no-evidence (Makuyu) sites,
 * from the real shipped records. No network.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup, within } from '@testing-library/react';
import EvidenceRegisterView from '@/external/borehole-ai-engine/src/EvidenceRegisterView';
import { computeRegionalGuidance } from '@/external/borehole-ai-engine/src/regionalGuidance';
import { EVIDENCE_STATUSES } from '@/external/borehole-ai-engine/src/evidenceRegister';
import type { AnalysisResult } from '@/external/borehole-ai-engine/src/types';

afterEach(cleanup);
const DATA = path.resolve(__dirname, '../../public/data');
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const inputs = { wra: read('wra-boreholes.json'), gov: read('gov-wells-kenya.json'), measured: read('kenya-gw-measured.json'), bgs: null };

const result = (lat: number, lon: number) => ({
  siteEvidence: { depth: false, yield: false, methods: [] },
  site: { latitude: lat, longitude: lon },
  recommendedDepth: 333, estimatedYield: 77.7, probability: 0.7,
  waterQuality: {},
  regionalGuidance: computeRegionalGuidance(lat, lon, inputs),
}) as unknown as AnalysisResult;

describe('Results screen: evidence register view', () => {
  it('Lodwar (strong records): Regional estimate badges with n and radius; no modelled depth or yield', () => {
    const { container } = render(<EvidenceRegisterView result={result(3.12, 35.6)} />);
    const reg = screen.getByTestId('evidence-register');
    for (const b of reg.querySelectorAll('[data-status]')) expect(EVIDENCE_STATUSES as readonly string[]).toContain(b.getAttribute('data-status'));
    expect(within(reg).getAllByText('Regional estimate').length).toBeGreaterThanOrEqual(4);
    expect(reg.textContent).toMatch(/records within 10 km/);
    const depths = screen.getByTestId('three-depths');
    expect(within(depths).getAllByText('Not yet supplied')).toHaveLength(6);
    expect(container.textContent).not.toMatch(/\b333\b|\b77\.7\b/);
  });

  it('Makuyu (no records): availability undetermined, Unknown everywhere, links to survey booking and quotation, no /api/contact', () => {
    const { container } = render(<EvidenceRegisterView result={result(-0.900584, 37.186523)} />);
    const g = screen.getByTestId('what-this-means');
    expect(g.textContent).toMatch(/Groundwater availability undetermined/);
    expect(g.textContent).toMatch(/Should you try another location\?/);
    const hrefs = [...g.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
    expect(hrefs).toEqual(expect.arrayContaining(['/booking?type=site-survey', '/contact?type=quote']));
    expect(hrefs.join(' ')).not.toMatch(/\/api\/contact/);
    expect(decodeURIComponent(hrefs.find((h) => h.startsWith('https://wa.me/'))!)).not.toMatch(/\d\s?m\b|m³/);
    expect(screen.getByTestId('evidence-register').querySelectorAll('[data-status="Regional estimate"]')).toHaveLength(0);
    expect(screen.getByTestId('three-depths').querySelectorAll('[data-status="Unknown"]')).toHaveLength(9);
    expect(container.textContent).not.toMatch(/\b\d{2,3}\s?m\b(?! ?(³|3)\/)/);
  });
});
