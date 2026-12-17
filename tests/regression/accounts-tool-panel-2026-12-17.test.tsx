// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://preview.test/solar-genius-pro/design-studio#/proposal"}
/**
 * r48: the EmersonEIMS account panel inside a tool, end to end. The panel's
 * fetch calls go into the REAL accounts API route on PGlite (as in
 * accounts-ui.test.tsx); the EmersonEIMS approver acts through the service
 * functions on the same database. TEST data only.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { PGlite } from '@electric-sql/pglite';
import { fromPglite, setAccountsDbForTests } from '@/lib/accounts/db';
import { MemoryMailer, setMailerForTests } from '@/lib/accounts/mailer';
import { proposalRevisionHash } from '@/lib/solar/design/proposalApproval';
import { totpCode } from '@/lib/accounts/crypto';
import { companyDecide, companyQueue, registerReviewer, verifyReviewer } from '@/lib/accounts/reviewers';
import { createOrg } from '@/lib/accounts/orgs';
import type { Ctx } from '@/lib/accounts/context';
import { lib, makeUser, freshCode, TEST_PASSWORD, TEST_SECRET, TEST_SIGNING_KEY, type TestEnv } from '../helpers/accountsTestDb';
import ToolAccountPanel from '@/components/accounts/ToolAccountPanel';
import AccountLink from '@/components/accounts/AccountLink';

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 });

const ORIGIN = 'https://preview.test';
let pg: PGlite;
let mailer: MemoryMailer;
let session = '';

beforeAll(async () => {
  pg = new PGlite();
  await lib.applyMigrations(pg);
  await pg.query("INSERT INTO acct_database_identity (role) VALUES ('preview')");
  setAccountsDbForTests(fromPglite(pg));
  mailer = new MemoryMailer();
  setMailerForTests(mailer);
  vi.stubEnv('ACCOUNTS_ENABLED', 'true');
  vi.stubEnv('VERCEL_ENV', 'preview');
  vi.stubEnv('ACCOUNTS_SECRET_KEY', TEST_SECRET);
  vi.stubEnv('ACCOUNTS_PUBLIC_ORIGIN', ORIGIN);
  vi.stubEnv('PROPOSAL_APPROVAL_SIGNING_KEY', TEST_SIGNING_KEY);
  const route = await import('@/app/api/accounts/[...path]/route');
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const method = (init.method ?? 'GET').toUpperCase();
    const h = new Headers(init.headers);
    h.set('origin', ORIGIN);
    if (session) h.set('cookie', `__Host-eims_session=${session}`);
    const u = new URL(url, ORIGIN);
    const path = u.pathname.replace(/^\/api\/accounts\//, '').split('/');
    const req = new NextRequest(u.toString(), { method, headers: h, body: init.body as BodyInit | undefined });
    const fn = (route as unknown as Record<string, (r: NextRequest, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[method];
    const res = await fn(req, { params: Promise.resolve({ path }) });
    for (const c of (res.headers as Headers & { getSetCookie(): string[] }).getSetCookie()) {
      const [kv] = c.split(';'); const [k, v] = kv.split('=');
      if (k === '__Host-eims_session') session = v;
      if (k === '__Host-eims_csrf') document.cookie = `__Host-eims_csrf=${v}; Secure; Path=/`;
    }
    return res;
  });
});
afterAll(() => { cleanup(); setAccountsDbForTests(null); setMailerForTests(null); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const post = (p: string, body: object) => fetch(`/api/accounts/${p}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': decodeURIComponent((document.cookie.match(/__Host-eims_csrf=([^;]+)/) ?? [])[1] ?? '') }, body: JSON.stringify(body) });

const CONTENT = { pvKwp: 5, note: 'TEST client proposal' };
const EDITOR = { form: { ref: 'TEST-REF-1' }, bom: [], production: { kind: 'none', label: '' } };
const panel = (onOpen = vi.fn()) => <ToolAccountPanel tool="solar" documentType="proposal" content={CONTENT} revision={proposalRevisionHash(CONTENT)} editor={EDITOR} defaultName="TEST client proposal" onOpen={onOpen} returnPath="/solar-genius-pro/design-studio#/proposal" />;

describe('tool account panel', () => {
  it('accounts off: the panel and the account link render nothing', async () => {
    vi.stubEnv('ACCOUNTS_ENABLED', 'false');
    const { container } = render(<div>{panel()}<AccountLink /></div>);
    await new Promise((r) => setTimeout(r, 300));
    expect(container.textContent).toBe('');
    cleanup();
    vi.stubEnv('ACCOUNTS_ENABLED', 'true');
  });

  it('signed out: a sign-in link that returns to the tool', async () => {
    render(<div>{panel()}<AccountLink /></div>);
    const link = await screen.findByRole('link', { name: /Sign in or create an account/ });
    expect(link.getAttribute('href')).toBe(`/accounts?next=${encodeURIComponent('/solar-genius-pro/design-studio#/proposal')}`);
    expect((await screen.findByRole('link', { name: 'Sign in' })).getAttribute('href')).toMatch(/^\/accounts\?next=/);
    cleanup();
  });

  it('signed in: save → submit → EmersonEIMS approves → the panel shows APPROVED FOR ISSUE BY EMERSONEIMS; reopen gives the editor snapshot', async () => {
    const email = 'panel-client@test.example';
    await post('signup', { email, password: TEST_PASSWORD, displayName: 'TEST client' });
    await post('verify-email', { token: mailer.lastToken(email, 'verify_email') });
    expect((await post('login', { email, password: TEST_PASSWORD })).status).toBe(200);
    expect((await post('orgs', { name: 'TEST client org' })).status).toBe(200);

    // An owner without the second factor is told how to set it up (the server refuses the save).
    render(panel());
    fireEvent.click(await screen.findByRole('button', { name: 'Save to my account' }));
    await screen.findByText(/Your role needs the second factor/);
    expect(screen.getByRole('link', { name: 'Open your account page' })).toBeTruthy();
    cleanup();

    // Set up the authenticator and sign in with it, as the account page does.
    const setup = await (await post('totp/setup', {})).json();
    const t0 = Date.now();
    expect((await post('totp/enable', { code: totpCode(setup.secret, t0) })).status).toBe(200);
    await post('logout', {});
    expect((await (await post('login', { email, password: TEST_PASSWORD, totp: totpCode(setup.secret, t0 + 30e3) })).json()).mfa).toBe(true);

    const onOpen = vi.fn();
    render(panel(onOpen));
    fireEvent.click(await screen.findByRole('button', { name: 'Save to my account' }));
    await screen.findByText('Saved to your account as version 1.');
    await screen.findByText(/Saved, not submitted/);
    fireEvent.click(await screen.findByRole('button', { name: 'Submit version 1 to EmersonEIMS for approval' }));
    await screen.findByText(/Submitted to EmersonEIMS\. You will be emailed/);
    await screen.findByText(/awaiting approval/);

    // EmersonEIMS: a registry administrator verifies a company approver, who approves the submission.
    const env: TestEnv = { pg, db: fromPglite(pg), mailer, clock: { t: Date.now() }, ctx: null as unknown as Ctx };
    env.ctx = { db: env.db, secret: TEST_SECRET, mailer, now: () => new Date(env.clock.t), env: { PROPOSAL_APPROVAL_SIGNING_KEY: TEST_SIGNING_KEY }, origin: ORIGIN };
    const admin = await makeUser(env, 'panel-registry@test.example', { totp: true, registryAdmin: true });
    const staff = await makeUser(env, 'panel-staff@test.example', { totp: true });
    const company = (await createOrg(env.ctx, staff.actor, 'TEST company')).id;
    const r = await registerReviewer(env.ctx, staff.actor, company, { legalName: 'TEST Approver', professionalBody: 'EMERSONEIMS', registrationNumber: 'TEST-S1', scope: [{ tool: 'solar', documentType: 'proposal' }] });
    await verifyReviewer(env.ctx, admin.actor, r.id, { identityCheckStatus: 'checked', evidenceRef: 'TEST', validFrom: '2026-01-01', validUntil: '2027-12-31', totp: freshCode(env, admin) });
    const [item] = await companyQueue(env.ctx, staff.actor);
    expect(item.revisionHash).toBe(proposalRevisionHash(CONTENT));
    await companyDecide(env.ctx, staff.actor, item.id, { decision: 'approve', revisionHash: item.revisionHash, totp: freshCode(env, staff) });

    fireEvent.click(screen.getByRole('button', { name: 'Reload saved' }));
    await screen.findByText('APPROVED FOR ISSUE BY EMERSONEIMS');
    await screen.findByText(/approved by TEST Approver on/);
    expect(screen.queryByRole('button', { name: /Submit version/ })).toBeNull();

    vi.stubGlobal('confirm', () => true);
    fireEvent.click(screen.getByRole('button', { name: 'Open saved version in the form' }));
    expect(onOpen).toHaveBeenCalledWith(EDITOR);
    cleanup();
  });
});
