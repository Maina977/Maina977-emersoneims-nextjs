/**
 * Stage 7 review panel (2026-12-11). As shipped (empty register) it only says review is not active.
 * With a TEST register injected, a sealed record verifies and a tampered one is refused on screen.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ReviewPanel from '@/components/qs/ReviewPanel';
import { addEvent, newRecord, newReviewerKeys, seal, type Reviewer } from '@/lib/qs/review';
import { PROJECT_FORMAT, type ProjectFile } from '@/lib/qs/project';

const AT = '2026-12-11T10:00:00.000Z';
const P = {
  format: PROJECT_FORMAT, schemaVersion: 4, savedAt: AT, notice: 'TEST', engines: ['TEST'],
  drawing: { name: 'TEST.pdf', size: 10, sha256: 'ab'.repeat(32), type: 'application/pdf' }, view: { page: 1, stated: { ratio: '', dpi: '' } },
  sheets: [], measurements: [], items: [], adjustments: { prelims: '', contingency: '', ohp: '', vat: '', vatFrom: '' }, revision: 'B',
} as unknown as ProjectFile;

const origCreate = URL.createObjectURL, origRevoke = URL.revokeObjectURL;
beforeAll(() => { URL.createObjectURL = () => 'blob:test'; URL.revokeObjectURL = () => {}; });
afterAll(() => { URL.createObjectURL = origCreate; URL.revokeObjectURL = origRevoke; });

describe('professional review panel', { timeout: 30_000 }, () => {
  it('as shipped: not active, no controls', () => {
    render(createElement(ReviewPanel, { current: () => P }));
    expect(screen.getByText(/Not active: no reviewer has been appointed/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('with an appointed TEST reviewer: a sealed record is shown as valid; a tampered one is refused', async () => {
    const k = await newReviewerKeys();
    const rv: Reviewer = { id: 'qs1', name: 'TEST Reviewer', registration: { body: 'TEST body', number: '000' }, publicKeyJwk: k.publicKeyJwk, appointed: '2026-12-01', status: 'active' };
    let r = await addEvent(newRecord(P), P, 'preparer', 'submitted', '', AT);
    r = await addEvent(r, P, 'reviewer:qs1', 'accepted', 'Measured walls checked', AT);
    r = await seal(r, P, rv, k.privateKey, AT);
    const { unmount } = render(createElement(ReviewPanel, { current: () => P, register: [rv] }));
    fireEvent.change(screen.getByLabelText(/Open a review record/), { target: { files: [new File([JSON.stringify(r)], 'rec.json', { type: 'application/json' })] } });
    await waitFor(() => expect(screen.getAllByText(/Reviewed and accepted by TEST Reviewer \(TEST body 000\)/).length).toBeGreaterThan(0), { timeout: 8000 });
    unmount();
    const bad = structuredClone(r); bad.trail[1].note = 'Nothing checked';
    render(createElement(ReviewPanel, { current: () => P, register: [rv] }));
    fireEvent.change(screen.getByLabelText(/Open a review record/), { target: { files: [new File([JSON.stringify(bad)], 'rec.json', { type: 'application/json' })] } });
    await waitFor(() => expect(screen.getAllByText(/audit trail was altered at event 2/).length).toBeGreaterThan(0), { timeout: 8000 });
  });
  it('the preparer can submit; the record starts "in review"', async () => {
    const k = await newReviewerKeys();
    const rv: Reviewer = { id: 'qs1', name: 'TEST Reviewer', registration: { body: 'TEST body', number: '000' }, publicKeyJwk: k.publicKeyJwk, appointed: '2026-12-01', status: 'active' };
    render(createElement(ReviewPanel, { current: () => P, register: [rv] }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit for review' }));
    await waitFor(() => expect(screen.getByText(/In review: 1 event\(s\), last "submitted"/)).toBeInTheDocument());
  });
});
