/**
 * TEST-EMAIL WORKFLOW FOR THE PROTECTED PREVIEW (Report B preview authorisation,
 * items 5 and 6).
 *
 * Testers must go through the REAL email-verification workflow (token issued
 * → message delivered → link opened → token consumed by the real endpoint),
 * never a direct database shortcut, and no message may reach a real customer.
 *
 * ACCOUNTS_MAIL_MODE (exact values; anything else = "none"):
 *   none    messages are withheld (the default)
 *   outbox  messages are stored in acct_test_outbox and read on the preview's
 *           "Test email outbox" screen; nothing leaves the system
 *   smtp    messages are sent through a DEDICATED TEST SENDER
 *           (ACCOUNTS_SMTP_URL, ACCOUNTS_MAIL_FROM), never the site's own mail
 *
 * ACCOUNTS_TEST_EMAIL_DOMAINS (required for outbox and smtp): comma-separated
 * domains of fictitious test addresses (for example "test.example"). In those
 * modes:
 *   - sign-up and invitations to any other address are REFUSED, so no real
 *     customer address can be registered or emailed;
 *   - the mailer refuses (never stores, never sends) any other recipient, as
 *     a second line of defence.
 *
 * PRODUCTION (r48, owner instruction 2026-12-17): on a production deployment
 * (VERCEL_ENV=production) only mode "smtp" sends, through the company sender
 * (shown as noreply@emersoneims.com; carried by ACCOUNTS_SMTP_URL if set, else by the
 * company mail server settings SMTP_HOST/SMTP_USER/SMTP_PASSWORD), to any address, with no
 * [TEST] prefix and no test-domain allow-list. The outbox never runs in
 * production (it would expose messages), so "outbox" there withholds mail.
 */
import 'server-only';
import { randomUUID } from 'node:crypto';
import { AcctError, type Ctx } from './context';
import type { AccountsDb } from './db';
import { getMailer, mailerOverriddenForTests, nullMailer, type AccountMail, type AccountMailer } from './mailer';

export type MailMode = 'none' | 'outbox' | 'smtp';
export function mailMode(env: Record<string, string | undefined> = process.env): MailMode {
  const m = env.ACCOUNTS_MAIL_MODE;
  return m === 'outbox' || m === 'smtp' ? m : 'none';
}
export function testDomains(env: Record<string, string | undefined> = process.env): string[] {
  return (env.ACCOUNTS_TEST_EMAIL_DOMAINS ?? '').split(',').map((d) => d.trim().toLowerCase()).filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d));
}
/** Production deployment sending real mail through the company sender. */
export function liveMail(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV === 'production' && mailMode(env) === 'smtp';
}
export function isTestAddress(email: string, env: Record<string, string | undefined> = process.env): boolean {
  const domain = email.toLowerCase().split('@')[1] ?? '';
  return testDomains(env).includes(domain);
}

/** In outbox/smtp mode only allow-listed test addresses may sign up or be invited. */
export function assertTestRecipient(ctx: Ctx, email: string): void {
  const mode = mailMode(ctx.env);
  if (mode === 'none' || liveMail(ctx.env)) return;
  const domains = testDomains(ctx.env);
  if (!domains.length) throw new AcctError(503, 'The preview test email is not configured (ACCOUNTS_TEST_EMAIL_DOMAINS).');
  if (!isTestAddress(email, ctx.env)) throw new AcctError(400, `In this preview only test addresses can be used (@${domains.join(', @')}).`);
}

function outboxMailer(db: AccountsDb, env: Record<string, string | undefined>): AccountMailer {
  return {
    async send(m: AccountMail) {
      if (!isTestAddress(m.to, env)) { console.warn(`[accounts] test outbox refused a non-test recipient (${m.kind})`); return; }
      await db.query('INSERT INTO acct_test_outbox (id, to_addr, kind, subject, body, created_at) VALUES ($1, $2, $3, $4, $5, $6)', [randomUUID(), m.to.toLowerCase(), m.kind, m.subject, m.text, new Date().toISOString()]);
    },
  };
}

type SmtpTransport = { sendMail: (o: Record<string, unknown>) => Promise<unknown> };
type SmtpOptions = string | { host: string; port: number; secure: boolean; auth: { user: string; pass: string } };

/**
 * Where a live (production) message is sent from. ACCOUNTS_SMTP_URL wins when set. Otherwise
 * (owner decision 2026-12-17) the company's own mail server settings that the contact form
 * already uses (SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD, the info@ mailbox) carry
 * the message, still shown as from ACCOUNTS_MAIL_FROM (noreply@emersoneims.com). Previews never
 * use the site's mail settings: their sender is the dedicated test sender only.
 */
export function smtpSettings(env: Record<string, string | undefined>, live: boolean): { options: SmtpOptions; authUser: string | null; source: 'accounts' | 'site' } | null {
  const url = (env.ACCOUNTS_SMTP_URL ?? '').trim();
  if (/^smtps?:\/\//.test(url)) return { options: url, authUser: null, source: 'accounts' };
  if (!live) return null;
  const host = (env.SMTP_HOST ?? '').trim(), user = (env.SMTP_USER ?? '').trim(), pass = env.SMTP_PASSWORD ?? '';
  if (!host || !user || !pass) return null;
  const port = Number.parseInt((env.SMTP_PORT ?? '').trim() || '465', 10) || 465;
  return { options: { host, port, secure: port === 465, auth: { user, pass } }, authUser: user, source: 'site' };
}

/** A 5xx refusal of the sender address (the server will not let this login send as From). */
function senderRefused(e: unknown): boolean {
  const x = e as { responseCode?: number; response?: string; message?: string } | null;
  const code = typeof x?.responseCode === 'number' ? x.responseCode : 0;
  const text = `${x?.response ?? ''} ${x?.message ?? ''}`.toLowerCase();
  return code >= 500 && code < 600 && /sender|from|not owned|not permitted|not allowed|relay|spoof/.test(text);
}

function smtpMailer(env: Record<string, string | undefined>): AccountMailer {
  const live = liveMail(env);
  const from = (env.ACCOUNTS_MAIL_FROM ?? '').trim();
  const settings = smtpSettings(env, live);
  if (!settings || !from) return nullMailer;
  let transport: SmtpTransport | null = null;
  return {
    async send(m: AccountMail) {
      if (!live && !isTestAddress(m.to, env)) { console.warn(`[accounts] test sender refused a non-test recipient (${m.kind})`); return; }
      if (!transport) {
        const nodemailer = (await import('nodemailer')) as unknown as { createTransport: (o: SmtpOptions) => SmtpTransport };
        transport = nodemailer.createTransport(settings.options);
      }
      if (!live) { await transport.sendMail({ from, to: m.to, subject: `[TEST] ${m.subject}`, text: `${m.text}\n\nThis is a test message from the EmersonEIMS preview.` }); return; }
      const text = `${m.text}\n\nEmersonEIMS · this mailbox does not receive replies; write to info@emersoneims.com.`;
      const base = { to: m.to, subject: m.subject, text, replyTo: 'info@emersoneims.com', ...(settings.authUser ? { envelope: { from: settings.authUser, to: m.to } } : {}) };
      try {
        await transport.sendMail({ ...base, from });
      } catch (e) {
        if (!settings.authUser || !senderRefused(e)) throw e;
        // The mail server will not let the info@ login send as noreply@: send once from the login's own address.
        console.warn(`[accounts] sender ${from.replace(/^.*</, '<')} refused by the mail server; sent from the mailbox address instead (${m.kind})`);
        await transport.sendMail({ ...base, from: `EmersonEIMS <${settings.authUser}>` });
      }
    },
  };
}

/** The mailer for this request: a test override first, else by ACCOUNTS_MAIL_MODE. */
export function resolveMailer(env: Record<string, string | undefined>, db: AccountsDb): AccountMailer {
  if (mailerOverriddenForTests()) return getMailer();
  const mode = mailMode(env);
  if (liveMail(env)) return smtpMailer(env);
  if (env.VERCEL_ENV === 'production') return nullMailer; // never the outbox in production
  if (mode !== 'none' && !testDomains(env).length) return nullMailer;
  if (mode === 'outbox') return outboxMailer(db, env);
  if (mode === 'smtp') return smtpMailer(env);
  return nullMailer;
}

/** The test outbox for one test address (outbox mode only), newest first. */
export async function readTestOutbox(ctx: Ctx, emailIn: unknown): Promise<{ messages: { kind: string; subject: string; text: string; createdAt: string }[] }> {
  if (mailMode(ctx.env) !== 'outbox' || ctx.env.VERCEL_ENV === 'production') throw new AcctError(404, 'Not found');
  const email = typeof emailIn === 'string' ? emailIn.trim().toLowerCase() : '';
  if (!isTestAddress(email, ctx.env)) throw new AcctError(400, 'Only test addresses have an outbox.');
  const r = await ctx.db.query<{ kind: string; subject: string; body: string; created_at: unknown }>(
    'SELECT kind, subject, body, created_at FROM acct_test_outbox WHERE to_addr = $1 ORDER BY created_at DESC LIMIT 20', [email]);
  return { messages: r.rows.map((x) => ({ kind: x.kind, subject: x.subject, text: x.body, createdAt: (x.created_at instanceof Date ? x.created_at : new Date(String(x.created_at))).toISOString() })) };
}

/** Public, non-secret: which mode the preview is in (the screens show the outbox link only in outbox mode). */
export function mailInfo(env: Record<string, string | undefined>): { mode: MailMode; testDomains: string[]; live: boolean } {
  if (liveMail(env)) return { mode: 'smtp', testDomains: [], live: true };
  const mode = env.VERCEL_ENV === 'production' ? 'none' : mailMode(env);
  return { mode, testDomains: mode === 'none' ? [] : testDomains(env), live: false };
}
