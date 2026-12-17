/**
 * r48 (owner, 2026-12-17: "WE AS EMERSONEIMS APPROVE EVERYTHING"): a client
 * submits the exact current revision; a verified EmersonEIMS company approver
 * approves or rejects it with a fresh code; the document then prints
 * "APPROVED FOR ISSUE BY EMERSONEIMS", never "certified" or a registration
 * number. Also the production mailer and the production database role.
 * PGlite only; TEST data only (no real names, addresses or numbers).
 */
import { describe, expect, it, vi } from 'vitest';
import { newTestEnv, makeUser, freshCode, type TestEnv, type TestUser } from '../helpers/accountsTestDb';
import { acceptInvite, createOrg, invite } from '@/lib/accounts/orgs';
import { autosave, createProject } from '@/lib/accounts/projects';
import {
  approvalStatus, companyDecide, companyQueue, companyReadSubmission, companyRevoke, isCompanyApprover, registerReviewer,
  solarProposalApproval, submissionFor, submitForApproval, verifyApprovalChain, verifyReviewer, withdrawSubmission,
} from '@/lib/accounts/reviewers';
import { verifyAuditLog } from '@/lib/accounts/audit';
import { COMPANY_LABEL, documentLabel } from '@/lib/accounts/documentLabels';
import { COMPANY_APPROVAL } from '@/lib/accounts/config';
import { liveMail, mailInfo, resolveMailer } from '@/lib/accounts/testMail';
import { nullMailer } from '@/lib/accounts/mailer';

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

async function rejects(p: Promise<unknown>, status: number, msg?: RegExp) {
  try { await p; } catch (e) {
    const err = e as { status?: number; message: string };
    expect(err.status, err.message).toBe(status);
    if (msg) expect(err.message).toMatch(msg);
    return err;
  }
  throw new Error(`expected a ${status} rejection`);
}

interface World { env: TestEnv; staff: TestUser; admin: TestUser; client: TestUser; outsider: TestUser; company: string; clientOrg: string; reviewerId: string }

async function world(): Promise<World> {
  const env = await newTestEnv();
  const staff = await makeUser(env, 'staff@test.example', { totp: true });
  const admin = await makeUser(env, 'registry@test.example', { totp: true, registryAdmin: true });
  const client = await makeUser(env, 'client@test.example', { totp: true });
  const outsider = await makeUser(env, 'outsider@test.example', { totp: true });
  const company = (await createOrg(env.ctx, staff.actor, 'TEST company org')).id;
  const clientOrg = (await createOrg(env.ctx, client.actor, 'TEST client org')).id;
  await createOrg(env.ctx, outsider.actor, 'TEST other org');
  const r = await registerReviewer(env.ctx, staff.actor, company, {
    legalName: 'TEST Approver One', professionalBody: 'EMERSONEIMS', registrationNumber: 'TEST-STAFF-1',
    scope: [{ tool: 'solar', documentType: 'proposal' }, { tool: 'building', documentType: 'boq-certification' }],
  });
  return { env, staff, admin, client, outsider, company, clientOrg, reviewerId: r.id };
}
const verify = (w: World) => verifyReviewer(w.env.ctx, w.admin.actor, w.reviewerId, {
  identityCheckStatus: 'checked', evidenceRef: 'TEST staff record', validFrom: '2026-01-01', validUntil: '2027-12-31', totp: freshCode(w.env, w.admin),
});
const newProject = (w: World, content: object = { pvKwp: 5, note: 'TEST' }) =>
  createProject(w.env.ctx, w.client.actor, w.clientOrg, { tool: 'solar', name: 'TEST client proposal', content });
const submit = (w: World, p: { id: string; revisionId: string; contentSha256: string }, by = w.client, org = w.clientOrg) =>
  submitForApproval(w.env.ctx, by.actor, org, p.id, p.revisionId, { documentType: 'proposal', revisionHash: p.contentSha256 });
const decide = (w: World, id: string, hash: string, body: Record<string, unknown> = {}, who = w.staff) =>
  companyDecide(w.env.ctx, who.actor, id, { decision: 'approve', revisionHash: hash, totp: freshCode(w.env, who), ...body });

describe('EmersonEIMS company approval', () => {
  it('submit → queue → read → approve with a fresh code → the client sees APPROVED FOR ISSUE BY EMERSONEIMS; the PDF lookup finds it', async () => {
    const w = await world();
    // Not an approver until a registry administrator verifies the profile.
    expect(await isCompanyApprover(w.env.ctx, w.staff.actor)).toBe(false);
    await rejects(companyQueue(w.env.ctx, w.staff.actor), 404);
    await verify(w);
    expect(await isCompanyApprover(w.env.ctx, w.staff.actor)).toBe(true);
    expect(await isCompanyApprover(w.env.ctx, w.client.actor)).toBe(false);

    const p = await newProject(w);
    const sent = await submit(w, p);
    expect(sent.approversNotified).toBe(1);
    expect(w.env.mailer.sent.some((m) => m.to === 'staff@test.example' && m.kind === 'submission')).toBe(true);
    expect((await submissionFor(w.env.ctx, w.client.actor, w.clientOrg, p.revisionId, 'proposal'))?.id).toBe(sent.id);

    // Only company approvers see the queue; clients and others get 404.
    await rejects(companyQueue(w.env.ctx, w.client.actor), 404);
    await rejects(companyReadSubmission(w.env.ctx, w.outsider.actor, sent.id), 404);
    const q = await companyQueue(w.env.ctx, w.staff.actor);
    expect(q).toHaveLength(1);
    expect(q[0]).toMatchObject({ id: sent.id, orgName: 'TEST client org', state: 'awaiting', revisionHash: p.contentSha256, submittedBy: 'client@test.example' });
    const doc = await companyReadSubmission(w.env.ctx, w.staff.actor, sent.id);
    expect(doc).toMatchObject({ content: { pvKwp: 5, note: 'TEST' }, intact: true, current: true, revisionHash: p.contentSha256 });

    // Refusals: no fresh code, wrong hash, a code used twice.
    await rejects(companyDecide(w.env.ctx, w.staff.actor, sent.id, { decision: 'approve', revisionHash: p.contentSha256, totp: '000000' }), 403);
    await rejects(decide(w, sent.id, 'f'.repeat(64)), 409, /not the hash of this revision/);
    const out = await decide(w, sent.id, p.contentSha256);
    expect(out.decision).toBe('approved');
    await rejects(decide(w, sent.id, p.contentSha256), 409, /already approved/);

    const st = await approvalStatus(w.env.ctx, w.client.actor, w.clientOrg, p.id, p.revisionId, 'proposal');
    expect(st.approved).toBe(true);
    expect(st.label).toBe(COMPANY_LABEL);
    expect(st.label).not.toMatch(/certif/i);
    expect(st.reviewer).toMatchObject({ name: 'TEST Approver One', registration: COMPANY_APPROVAL });
    expect(JSON.stringify(st)).not.toContain('TEST-STAFF-1'); // the staff number is never printed
    expect(w.env.mailer.sent.some((m) => m.to === 'client@test.example' && m.kind === 'decision' && /Approved for issue by EmersonEIMS/.test(m.subject))).toBe(true);
    expect((await companyQueue(w.env.ctx, w.staff.actor))[0].state).toBe('approved');

    // Solar FOR ISSUE lookup: found for the client (member of the org), not for an outsider.
    const mine = await solarProposalApproval(w.env.ctx, w.client.actor, p.contentSha256);
    expect(mine?.verifiedApproval?.registration).toBe(COMPANY_APPROVAL);
    expect((await solarProposalApproval(w.env.ctx, w.outsider.actor, p.contentSha256))?.verifiedApproval).toBeNull();

    expect((await verifyApprovalChain(w.env.db)).ok).toBe(true);
    expect((await verifyAuditLog(w.env.db, w.env.ctx.secret)).ok).toBe(true);

    // Revoked → no longer approved.
    const approvalId = (await w.env.pg.query<{ id: string }>('SELECT id FROM acct_approvals')).rows[0].id;
    await rejects(companyRevoke(w.env.ctx, w.client.actor, approvalId, { totp: freshCode(w.env, w.client) }), 404);
    await companyRevoke(w.env.ctx, w.staff.actor, approvalId, { totp: freshCode(w.env, w.staff) });
    expect((await approvalStatus(w.env.ctx, w.client.actor, w.clientOrg, p.id, p.revisionId, 'proposal')).approved).toBe(false);
  });

  it('any later change is a new revision: not approved, leaves the queue, and the old submission cannot be decided', async () => {
    const w = await world();
    await verify(w);
    const p = await newProject(w);
    const s = await submit(w, p);
    const r2 = await autosave(w.env.ctx, w.client.actor, w.clientOrg, p.id, { baseVersion: 1, content: { pvKwp: 6, note: 'TEST changed' } });
    expect(await companyQueue(w.env.ctx, w.staff.actor)).toHaveLength(0);
    await rejects(decide(w, s.id, p.contentSha256), 409, /changed this document/);
    expect((await approvalStatus(w.env.ctx, w.client.actor, w.clientOrg, p.id, r2.revisionId, 'proposal')).approved).toBe(false);
    // Submitting the old revision again is refused (only the current one).
    await rejects(submit(w, p), 409, /current revision/);
  });

  it('rejection with a reason; the approver cannot decide their own submission; withdrawn submissions disappear', async () => {
    const w = await world();
    await verify(w);
    const p = await newProject(w);
    const s = await submit(w, p);
    await rejects(companyDecide(w.env.ctx, w.staff.actor, s.id, { decision: 'reject', revisionHash: p.contentSha256, totp: freshCode(w.env, w.staff) }), 400, /reason/);
    await decide(w, s.id, p.contentSha256, { decision: 'reject', reason: 'TEST: battery autonomy not justified' });
    const st = await approvalStatus(w.env.ctx, w.client.actor, w.clientOrg, p.id, p.revisionId, 'proposal');
    expect(st.approved).toBe(false);
    expect(st.label).toBe('DRAFT');
    expect(st.rejection).toMatchObject({ registration: COMPANY_APPROVAL, reason: 'TEST: battery autonomy not justified' });
    expect((await companyQueue(w.env.ctx, w.staff.actor))[0].state).toBe('rejected');
    expect(w.env.mailer.sent.some((m) => m.to === 'client@test.example' && m.kind === 'decision' && /Not approved/.test(m.subject))).toBe(true);

    // The approver is also a member of a client organisation and submits there: another approver must decide.
    await invite(w.env.ctx, w.client.actor, w.clientOrg, { email: w.staff.email, role: 'engineer' });
    await acceptInvite(w.env.ctx, w.staff.actor, w.env.mailer.lastToken(w.staff.email, 'invite'));
    const own = await createProject(w.env.ctx, w.staff.actor, w.clientOrg, { tool: 'solar', name: 'TEST own', content: { pvKwp: 3 } });
    const so = await submit(w, own, w.staff);
    await rejects(decide(w, so.id, own.contentSha256), 403, /another EmersonEIMS approver/);

    // Withdrawn: gone from the queue, cannot be decided.
    await withdrawSubmission(w.env.ctx, w.staff.actor, w.clientOrg, so.id);
    expect((await companyQueue(w.env.ctx, w.staff.actor)).map((x) => x.id)).not.toContain(so.id);
    await rejects(decide(w, so.id, own.contentSha256), 404);
  });

  it('out of scope, unverified, or no signing key → refused; viewers cannot submit', async () => {
    const w = await world();
    await verify(w);
    const oracle = await createProject(w.env.ctx, w.client.actor, w.clientOrg, { tool: 'oracle', name: 'TEST job card', content: { job: 'TEST' } });
    const so = await submitForApproval(w.env.ctx, w.client.actor, w.clientOrg, oracle.id, oracle.revisionId, { documentType: 'service-signoff', revisionHash: oracle.contentSha256 });
    expect(so.approversNotified).toBe(0); // nobody holds that scope
    await rejects(decide(w, so.id, oracle.contentSha256), 403, /outside your scope/);
    await rejects(submitForApproval(w.env.ctx, w.client.actor, w.clientOrg, oracle.id, oracle.revisionId, { documentType: 'proposal', revisionHash: oracle.contentSha256 }), 400);

    await invite(w.env.ctx, w.client.actor, w.clientOrg, { email: w.outsider.email, role: 'viewer' });
    await acceptInvite(w.env.ctx, w.outsider.actor, w.env.mailer.lastToken(w.outsider.email, 'invite'));
    const p = await newProject(w);
    await rejects(submit(w, p, w.outsider), 403);

    const s = await submit(w, p);
    w.env.ctx.env = { ...w.env.ctx.env, PROPOSAL_APPROVAL_SIGNING_KEY: '' };
    await rejects(decide(w, s.id, p.contentSha256), 503);
  });

  it('labels: company approval prints APPROVED FOR ISSUE BY EMERSONEIMS for every approvable document; otherwise unchanged', () => {
    expect(documentLabel('solar', 'proposal', true, true)).toBe(COMPANY_LABEL);
    expect(documentLabel('oracle', 'service-signoff', true, true)).toBe(COMPANY_LABEL);
    expect(documentLabel('building', 'boq-certification', true, true)).toBe(COMPANY_LABEL);
    expect(documentLabel('solar', 'proposal', false, true)).toBe('DRAFT');
    expect(documentLabel('solar', 'proposal', true)).toBe('FOR ISSUE');
    expect(documentLabel('aquascan', 'anything', true, true)).toBe('NOT VERIFIED');
  });
});

describe('production mail (company sender) and preview test mail', () => {
  const SMTP = { ACCOUNTS_MAIL_MODE: 'smtp', ACCOUNTS_SMTP_URL: 'smtps://user:pass@mail.test.example:465', ACCOUNTS_MAIL_FROM: 'TEST <noreply@test.example>' };
  it('production + smtp = live mail to any address; the outbox never runs in production; previews stay test-only', async () => {
    const env = await newTestEnv();
    expect(liveMail({ ...SMTP, VERCEL_ENV: 'production' })).toBe(true);
    expect(liveMail({ ...SMTP, VERCEL_ENV: 'preview' })).toBe(false);
    expect(liveMail({ ACCOUNTS_MAIL_MODE: 'outbox', VERCEL_ENV: 'production' })).toBe(false);
    expect(mailInfo({ ...SMTP, VERCEL_ENV: 'production' })).toEqual({ mode: 'smtp', testDomains: [], live: true });
    expect(mailInfo({ ACCOUNTS_MAIL_MODE: 'outbox', ACCOUNTS_TEST_EMAIL_DOMAINS: 'test.example', VERCEL_ENV: 'production' })).toEqual({ mode: 'none', testDomains: [], live: false });
    expect(resolveMailer({ ACCOUNTS_MAIL_MODE: 'outbox', ACCOUNTS_TEST_EMAIL_DOMAINS: 'test.example', VERCEL_ENV: 'production' }, env.db)).toBe(nullMailer);
    expect(resolveMailer({ ...SMTP, VERCEL_ENV: 'preview' }, env.db)).toBe(nullMailer); // preview smtp without test domains
    expect(resolveMailer({ ...SMTP, VERCEL_ENV: 'production', ACCOUNTS_SMTP_URL: '' }, env.db)).toBe(nullMailer); // no sender configured
  });
  it('the preview outbox accepts the two new message kinds (migration 006) and still refuses unknown kinds', async () => {
    const env = await newTestEnv();
    const box = resolveMailer({ ACCOUNTS_MAIL_MODE: 'outbox', ACCOUNTS_TEST_EMAIL_DOMAINS: 'test.example', VERCEL_ENV: 'preview' }, env.db);
    await box.send({ to: 'a@test.example', kind: 'submission', subject: 'TEST s', text: 'TEST' });
    await box.send({ to: 'a@test.example', kind: 'decision', subject: 'TEST d', text: 'TEST' });
    await box.send({ to: 'real@customer.example', kind: 'decision', subject: 'TEST x', text: 'TEST' }); // not a test address: refused
    expect((await env.pg.query<{ kind: string }>('SELECT kind FROM acct_test_outbox ORDER BY kind')).rows.map((r) => r.kind)).toEqual(['decision', 'submission']);
    await expect(env.pg.query("INSERT INTO acct_test_outbox (id, to_addr, kind, subject, body, created_at) VALUES (gen_random_uuid(), 'a@test.example', 'other', 's', 'b', now())")).rejects.toThrow();
  });
});
