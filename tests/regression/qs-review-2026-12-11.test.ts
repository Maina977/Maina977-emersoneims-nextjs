// @vitest-environment node
/**
 * Stage 7 professional review records (2026-12-11): acceptance L, "no forgery possible".
 * Real WebCrypto ECDSA P-256 keys; every forgery attempt below must be refused.
 */
import { describe, expect, it } from 'vitest';
import { addEvent, canonical, newRecord, newReviewerKeys, parseRecord, projectDigest, seal, verify, ReviewError, type Reviewer, type ReviewRecord } from '@/lib/qs/review';
import { APPOINTED_REVIEWERS } from '@/lib/qs/reviewers';
import { PROJECT_FORMAT, type ProjectFile } from '@/lib/qs/project';

const AT = '2026-12-11T10:00:00.000Z';
function project(over: Partial<ProjectFile> = {}): ProjectFile {
  return {
    format: PROJECT_FORMAT, schemaVersion: 4, savedAt: AT, notice: 'TEST', engines: ['TEST'],
    drawing: { name: 'TEST.pdf', size: 10, sha256: 'ab'.repeat(32), type: 'application/pdf' }, view: { page: 1, stated: { ratio: '', dpi: '' } },
    sheets: [], measurements: [], items: [], adjustments: { prelims: '', contingency: '', ohp: '', vat: '', vatFrom: '' }, revision: 'B', ...over,
  } as ProjectFile;
}
async function reviewer(id = 'qs1', status: Reviewer['status'] = 'active') {
  const k = await newReviewerKeys();
  const r: Reviewer = { id, name: `TEST Reviewer ${id}`, registration: { body: 'TEST body', number: '000' }, publicKeyJwk: k.publicKeyJwk, appointed: '2026-12-01', status };
  return { r, key: k.privateKey };
}
async function sealedRecord(p: ProjectFile, rv: { r: Reviewer; key: CryptoKey }): Promise<ReviewRecord> {
  let rec = await addEvent(newRecord(p), p, 'preparer', 'submitted', 'Please review', AT);
  rec = await addEvent(rec, p, `reviewer:${rv.r.id}`, 'comment', 'Checked walls', AT);
  rec = await addEvent(rec, p, `reviewer:${rv.r.id}`, 'accepted', '', AT);
  return seal(rec, p, rv.r, rv.key, AT);
}

describe('disabled until a reviewer is appointed', () => {
  it('the register shipped in the code is empty', () => { expect(APPOINTED_REVIEWERS).toEqual([]); });
  it('with no active reviewer, even a correctly sealed record is not accepted', async () => {
    const p = project(), rv = await reviewer();
    const rec = await sealedRecord(p, rv);
    expect((await verify(rec, p, [])).state).toBe('not active');
    expect((await verify(rec, p, [{ ...rv.r, status: 'withdrawn' }])).state).toBe('not active');
  });
});

describe('a genuine review verifies, and every forgery is refused', () => {
  it('a sealed record by an appointed reviewer is valid for the same project', async () => {
    const p = project(), rv = await reviewer();
    const c = await verify(await sealedRecord(p, rv), p, [rv.r]);
    expect(c.state).toBe('valid');
    expect(c.message).toMatch(/Reviewed and accepted by TEST Reviewer qs1/);
  });
  it('lock: any change to the project after the seal makes the review lapse', async () => {
    const p = project(), rv = await reviewer();
    const rec = await sealedRecord(p, rv);
    const changed = project({ adjustments: { prelims: '5', contingency: '', ohp: '', vat: '', vatFrom: '' } });
    expect((await verify(rec, changed, [rv.r])).state).toBe('changed after review');
    // Saving again (new savedAt, engines) is not a change of content.
    expect((await verify(rec, project({ savedAt: '2027-01-01T00:00:00.000Z', engines: ['X'] }), [rv.r])).state).toBe('valid');
  });
  it('a seal made with a key that is not in the register', async () => {
    const p = project(), real = await reviewer(), fake = await reviewer();
    const forged = await sealedRecord(p, { r: { ...real.r, publicKeyJwk: fake.r.publicKeyJwk }, key: fake.key }); // signs as qs1 with own key
    expect((await verify(forged, p, [real.r])).state).toBe('bad seal');
    const stranger = await sealedRecord(p, await reviewer('nobody'));
    expect((await verify(stranger, p, [real.r])).state).toBe('unknown reviewer');
  });
  it('an edited trail note, a removed event or a changed seal date', async () => {
    const p = project(), rv = await reviewer();
    const rec = await sealedRecord(p, rv);
    const note = structuredClone(rec); note.trail[1].note = 'Nothing checked';
    expect((await verify(note, p, [rv.r])).state).toBe('broken trail');
    const cut = structuredClone(rec); cut.trail.splice(1, 1); cut.trail[1].seq = 2;
    expect((await verify(cut, p, [rv.r])).state).toBe('broken trail');
    const date = structuredClone(rec); date.seal!.at = '2026-01-01T00:00:00.000Z';
    expect((await verify(date, p, [rv.r])).state).toBe('bad seal');
  });
  it('a record moved to another drawing or revision, a withdrawn reviewer, another algorithm', async () => {
    const p = project(), rv = await reviewer();
    const rec = await sealedRecord(p, rv);
    expect((await verify(rec, project({ revision: 'C' }), [rv.r])).state).toBe('other project');
    expect((await verify(rec, project({ drawing: { ...p.drawing, sha256: 'cd'.repeat(32) } }), [rv.r, (await reviewer('other')).r])).state).toBe('other project');
    expect((await verify(rec, p, [{ ...rv.r, status: 'withdrawn', withdrawn: '2026-12-10' }, (await reviewer('other')).r])).state).toBe('withdrawn reviewer');
    const alg = structuredClone(rec) as unknown as { seal: { alg: string } }; alg.seal.alg = 'none';
    expect((await verify(alg as unknown as ReviewRecord, p, [rv.r])).state).toBe('bad seal');
  });
  it('roles: the preparer cannot accept, the reviewer cannot submit; a sealed record is closed; a stale acceptance cannot be sealed', async () => {
    const p = project(), rv = await reviewer();
    const sub = await addEvent(newRecord(p), p, 'preparer', 'submitted', '', AT);
    await expect(addEvent(sub, p, 'preparer', 'accepted', '', AT)).rejects.toThrow(ReviewError);
    await expect(addEvent(newRecord(p), p, 'reviewer:qs1', 'submitted', '', AT)).rejects.toThrow(ReviewError);
    await expect(addEvent(newRecord(p), p, 'reviewer:qs1', 'accepted', '', AT)).rejects.toThrow(/not been submitted/);
    const sealed = await sealedRecord(p, rv);
    await expect(addEvent(sealed, p, 'reviewer:qs1', 'comment', '', AT)).rejects.toThrow(/sealed/);
    const acc = await addEvent(sub, p, 'reviewer:qs1', 'accepted', '', AT);
    await expect(seal(acc, project({ revision: 'B', items: [] , measurements: [], sheets: [], register: [{ sheetId: 'x', label: 'x', discipline: '', type: '', drawingNumber: '', revisionOnSheet: '', dateOnSheet: '', printedStatus: '', scale: null, confirmed: false }] }), rv.r, rv.key, AT)).rejects.toThrow(/changed/);
  });
  it('the private key cannot be exported', async () => {
    const { key } = await reviewer();
    expect(key.extractable).toBe(false);
    await expect(globalThis.crypto.subtle.exportKey('jwk', key)).rejects.toThrow();
  });
});

describe('record files', () => {
  it('a saved record reads back and still verifies; junk is refused', async () => {
    const p = project(), rv = await reviewer();
    const rec = await sealedRecord(p, rv);
    expect((await verify(parseRecord(JSON.stringify(rec)), p, [rv.r])).state).toBe('valid');
    for (const bad of ['', '{}', 'null', JSON.stringify({ ...rec, version: 2 }), JSON.stringify({ ...rec, trail: [{ ...rec.trail[0], actor: 'admin' }] })]) expect(() => parseRecord(bad)).toThrow(ReviewError);
  });
  it('canonical JSON ignores key order; the digest ignores the embedded drawing bytes', async () => {
    expect(canonical({ b: 1, a: [2, { d: 3, c: 4 }] })).toBe('{"a":[2,{"c":4,"d":3}],"b":1}');
    expect(await projectDigest(project())).toBe(await projectDigest(project({ drawing: { ...project().drawing, embeddedBase64: 'AAAA' } })));
  });
});
