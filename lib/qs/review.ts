/**
 * Building Suite Pro Stage 7: professional review records (2026-12-11).
 * BUILT BUT DISABLED: it is active only when lib/qs/reviewers.ts lists an appointed,
 * active reviewer. Until management appoints one, every review record is refused
 * and all exports stay drafts.
 *
 * Why a separate record. A project file can never carry an approval (lib/qs/project
 * refuses one). A review is a separate "review record" file that is only accepted
 * when its seal verifies against:
 *   - the reviewer's public key in the appointed-reviewer register (a code change,
 *     so every appointment and withdrawal is in the repository history);
 *   - a digest of exactly the project content that was reviewed.
 *
 * No forgery:
 *   - The seal is ECDSA P-256 / SHA-256 (WebCrypto) over the project digest, the
 *     reviewer id and the head of a hash-chained audit trail. Without the
 *     reviewer's private key (created in the reviewer's own browser, never sent
 *     anywhere) no valid seal can be made.
 *   - Any change to the project after the seal changes the digest: the review
 *     lapses ("changed after review"). This is the lock: a reviewed project cannot
 *     be edited and still show as reviewed.
 *   - Any change to the trail (an edited note, a removed or reordered event) breaks
 *     the hash chain or the seal.
 *   - A key not in the register, a withdrawn reviewer, another algorithm, or a
 *     record for another project or revision is refused.
 * Roles: the preparer (anyone) records "submitted"; the reviewer records comments,
 * "returned" or "accepted", and only "accepted" is sealed.
 */
import type { ProjectFile } from './project';

export const REVIEW_VERSION = 'qs-review 1.0.0 (2026-12-11)';
export const REVIEW_FORMAT = 'emersoneims-qs-review-record';
export const SEAL_ALG = 'ECDSA-P256-SHA256';

export interface Reviewer {
  id: string;
  name: string;
  /** Professional body and registration number, checked by management before appointment. */
  registration: { body: string; number: string };
  publicKeyJwk: JsonWebKey;
  appointed: string;
  status: 'active' | 'withdrawn';
  withdrawn?: string;
}
export type Actor = 'preparer' | `reviewer:${string}`;
export type ReviewAction = 'submitted' | 'comment' | 'returned' | 'accepted';
export interface TrailEvent { seq: number; at: string; actor: Actor; action: ReviewAction; note: string; projectDigest: string; prev: string; hash: string }
export interface ReviewRecord {
  format: typeof REVIEW_FORMAT;
  version: 1;
  drawingSha256: string;
  revision: string;
  trail: TrailEvent[];
  seal?: { reviewerId: string; at: string; alg: typeof SEAL_ALG; value: string };
}
export type ReviewState =
  | 'not active' | 'unsealed' | 'valid' | 'changed after review' | 'other project' | 'unknown reviewer' | 'withdrawn reviewer'
  | 'broken trail' | 'bad seal' | 'not a review record';
export interface ReviewCheck { state: ReviewState; message: string; reviewer?: Reviewer; at?: string }

export class ReviewError extends Error {}

const subtle = () => {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new ReviewError('This browser has no Web Crypto: review records cannot be checked here');
  return s;
};
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (b: ArrayBuffer) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
const unb64 = (s: string) => { const t = atob(s); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
export async function sha256(text: string): Promise<string> { return hex(await subtle().digest('SHA-256', enc.encode(text))); }

/** JSON with keys sorted at every level, so the same content always gives the same text. */
export function canonical(v: unknown): string {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`;
}

/** The reviewed content: drawing identity, sheets, measurements, items, adjustments, revision, register, contract, procurement.
 *  Not included: when it was saved, engine versions, the view, the embedded drawing bytes (the hash covers them). */
export async function projectDigest(p: ProjectFile): Promise<string> {
  const { embeddedBase64: _bytes, ...drawing } = p.drawing;
  void _bytes;
  return sha256(canonical({ drawing, sheets: p.sheets, measurements: p.measurements, items: p.items, adjustments: p.adjustments, revision: p.revision, register: p.register ?? [], contract: p.contract ?? null, procurement: p.procurement ?? null }));
}

const eventBody = (e: Omit<TrailEvent, 'hash'>) => canonical({ seq: e.seq, at: e.at, actor: e.actor, action: e.action, note: e.note, projectDigest: e.projectDigest, prev: e.prev });

export function newRecord(p: ProjectFile): ReviewRecord {
  return { format: REVIEW_FORMAT, version: 1, drawingSha256: p.drawing.sha256, revision: p.revision, trail: [] };
}
/** Appends an event to the hash-chained trail. A sealed record cannot be added to. */
export async function addEvent(r: ReviewRecord, p: ProjectFile, actor: Actor, action: ReviewAction, note: string, at: string): Promise<ReviewRecord> {
  if (r.seal) throw new ReviewError('This review is sealed: start a new review for a new revision');
  if (action === 'submitted' && actor !== 'preparer') throw new ReviewError('Only the preparer submits a project for review');
  if (action !== 'submitted' && actor === 'preparer') throw new ReviewError('Only the reviewer comments, returns or accepts');
  if (action !== 'submitted' && !r.trail.some((e) => e.action === 'submitted')) throw new ReviewError('The project has not been submitted for review');
  if (note.length > 2000) throw new ReviewError('A note is at most 2,000 characters');
  const prev = r.trail.length ? r.trail[r.trail.length - 1].hash : '0'.repeat(64);
  const body = { seq: r.trail.length + 1, at, actor, action, note, projectDigest: await projectDigest(p), prev };
  return { ...r, trail: [...r.trail, { ...body, hash: await sha256(eventBody(body)) }] };
}

const sealText = (r: ReviewRecord, reviewerId: string, at: string) =>
  canonical({ format: r.format, version: r.version, drawingSha256: r.drawingSha256, revision: r.revision, head: r.trail[r.trail.length - 1]?.hash ?? '', reviewerId, at, alg: SEAL_ALG });

/** Reviewer onboarding: a key pair made in the reviewer's browser. The public key goes to management for the register.
 *  The private key is not extractable: it can sign in this browser but can never be copied out of it. */
export async function newReviewerKeys(): Promise<{ privateKey: CryptoKey; publicKeyJwk: JsonWebKey }> {
  const k = await subtle().generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']) as CryptoKeyPair;
  return { privateKey: k.privateKey, publicKeyJwk: await subtle().exportKey('jwk', k.publicKey) };
}

/** The reviewer accepts and seals. The last event must be the reviewer's "accepted" on the current project. */
export async function seal(r: ReviewRecord, p: ProjectFile, reviewer: Reviewer, privateKey: CryptoKey, at: string): Promise<ReviewRecord> {
  const last = r.trail[r.trail.length - 1];
  if (!last || last.action !== 'accepted' || last.actor !== `reviewer:${reviewer.id}`) throw new ReviewError('Record "accepted" as this reviewer before sealing');
  if (last.projectDigest !== await projectDigest(p)) throw new ReviewError('The project changed after it was accepted: review it again');
  const sig = await subtle().sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, enc.encode(sealText(r, reviewer.id, at)));
  return { ...r, seal: { reviewerId: reviewer.id, at, alg: SEAL_ALG, value: b64(sig) } };
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
/** Strict shape check of a review record read from a file. */
export function parseRecord(text: string): ReviewRecord {
  let o: unknown;
  try { o = JSON.parse(text); } catch { throw new ReviewError('This is not a review record (not JSON)'); }
  const r = o as ReviewRecord;
  const ok = !!r && typeof r === 'object' && r.format === REVIEW_FORMAT && r.version === 1 && /^[0-9a-f]{64}$/.test(r.drawingSha256) && typeof r.revision === 'string' && r.revision.length <= 16
    && Array.isArray(r.trail) && r.trail.length <= 500 && r.trail.every((e, i) => e && e.seq === i + 1 && ISO.test(e.at) && (e.actor === 'preparer' || /^reviewer:[A-Za-z0-9_-]{1,40}$/.test(e.actor))
      && ['submitted', 'comment', 'returned', 'accepted'].includes(e.action) && typeof e.note === 'string' && e.note.length <= 2000
      && /^[0-9a-f]{64}$/.test(e.projectDigest) && /^[0-9a-f]{64}$/.test(e.prev) && /^[0-9a-f]{64}$/.test(e.hash))
    && (r.seal === undefined || (typeof r.seal === 'object' && /^[A-Za-z0-9_-]{1,40}$/.test(r.seal.reviewerId) && ISO.test(r.seal.at) && typeof r.seal.alg === 'string' && typeof r.seal.value === 'string' && r.seal.value.length <= 200));
  if (!ok) throw new ReviewError('This is not a valid review record');
  return r;
}

/** Checks a review record against the open project and the register. Never throws for a bad record: it reports why. */
export async function verify(r: ReviewRecord, p: ProjectFile, register: Reviewer[]): Promise<ReviewCheck> {
  if (!register.some((x) => x.status === 'active')) return { state: 'not active', message: 'Professional review is not active: no reviewer has been appointed. This record cannot be accepted, and exports remain drafts.' };
  if (r.drawingSha256 !== p.drawing.sha256 || r.revision !== p.revision) return { state: 'other project', message: 'This review record is for another drawing or revision.' };
  // Hash chain.
  let prev = '0'.repeat(64);
  for (const e of r.trail) {
    if (e.prev !== prev || e.hash !== await sha256(eventBody(e))) return { state: 'broken trail', message: `The audit trail was altered at event ${e.seq}: the record is refused.` };
    prev = e.hash;
  }
  if (!r.seal) return { state: 'unsealed', message: r.trail.length ? `In review: ${r.trail.length} event(s), last "${r.trail[r.trail.length - 1].action}". Not reviewed yet.` : 'Not submitted for review.' };
  if (r.seal.alg !== SEAL_ALG) return { state: 'bad seal', message: 'The seal uses an algorithm this workbench does not accept.' };
  const reviewer = register.find((x) => x.id === r.seal!.reviewerId);
  if (!reviewer) return { state: 'unknown reviewer', message: 'The seal is not from an appointed reviewer.' };
  if (reviewer.status !== 'active') return { state: 'withdrawn reviewer', reviewer, message: `${reviewer.name}'s appointment was withdrawn${reviewer.withdrawn ? ` on ${reviewer.withdrawn}` : ''}: their seals are no longer accepted.` };
  const last = r.trail[r.trail.length - 1];
  if (!last || last.action !== 'accepted' || last.actor !== `reviewer:${reviewer.id}`) return { state: 'bad seal', message: 'The sealed trail does not end with this reviewer\'s acceptance.' };
  let good = false;
  try {
    const key = await subtle().importKey('jwk', reviewer.publicKeyJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    good = await subtle().verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(r.seal.value), enc.encode(sealText(r, reviewer.id, r.seal.at)));
  } catch { good = false; }
  if (!good) return { state: 'bad seal', message: 'The seal does not verify: the record was altered or not made by the appointed reviewer.' };
  if (last.projectDigest !== await projectDigest(p)) return { state: 'changed after review', reviewer, at: r.seal.at, message: `Reviewed by ${reviewer.name} on ${r.seal.at.slice(0, 10)}, but the project has changed since: the review has lapsed.` };
  return { state: 'valid', reviewer, at: r.seal.at, message: `Reviewed and accepted by ${reviewer.name} (${reviewer.registration.body} ${reviewer.registration.number}) on ${r.seal.at.slice(0, 10)}, for revision ${r.revision}. Any change to the project makes this review lapse.` };
}
