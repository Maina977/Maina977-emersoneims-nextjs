/**
 * r48 (owner decision 2026-12-17): production account mail is carried by the company's own mail
 * server settings (SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD, as the contact form uses)
 * when no ACCOUNTS_SMTP_URL is set; it is still shown as from ACCOUNTS_MAIL_FROM (noreply@).
 * If the server refuses that sender, the message is sent once from the login's own address.
 * Previews never use the site's mail settings. nodemailer is mocked: nothing is sent.
 * TEST data only.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sent: Record<string, unknown>[] = [];
const created: unknown[] = [];
let refuseFirst: Error | null = null;
vi.mock('nodemailer', () => {
  const createTransport = (o: unknown) => {
    created.push(o);
    return {
      sendMail: async (m: Record<string, unknown>) => {
        if (refuseFirst) { const e = refuseFirst; refuseFirst = null; throw e; }
        sent.push(m);
        return { messageId: 'x' };
      },
    };
  };
  return { default: { createTransport }, createTransport };
});

import { liveMail, resolveMailer, smtpSettings } from '@/lib/accounts/testMail';
import { nullMailer } from '@/lib/accounts/mailer';
import type { AccountsDb } from '@/lib/accounts/db';

const db = {} as AccountsDb; // the live mailer never touches the database
const SITE = { SMTP_HOST: 'mail.test.example', SMTP_PORT: '465', SMTP_USER: 'info@test.example', SMTP_PASSWORD: 'TEST-pass' };
const LIVE = { VERCEL_ENV: 'production', ACCOUNTS_MAIL_MODE: 'smtp', ACCOUNTS_MAIL_FROM: 'EmersonEIMS <noreply@test.example>' };
const mail = { to: 'client@customer.example', kind: 'verify_email' as const, subject: 'Verify your email', text: 'TEST body' };

beforeEach(() => { sent.length = 0; created.length = 0; refuseFirst = null; });

describe('production account mail through the company mail server settings', () => {
  it('settings: ACCOUNTS_SMTP_URL wins; else the site settings in production only; incomplete settings send nothing', () => {
    expect(smtpSettings({ ...SITE, ACCOUNTS_SMTP_URL: 'smtps://u:p@acc.test.example:465' }, true)).toEqual({ options: 'smtps://u:p@acc.test.example:465', authUser: null, source: 'accounts' });
    expect(smtpSettings(SITE, true)).toEqual({ options: { host: 'mail.test.example', port: 465, secure: true, auth: { user: 'info@test.example', pass: 'TEST-pass' } }, authUser: 'info@test.example', source: 'site' });
    expect(smtpSettings({ ...SITE, SMTP_PORT: '587' }, true)?.options).toMatchObject({ port: 587, secure: false });
    expect(smtpSettings({ ...SITE, SMTP_PORT: '' }, true)?.options).toMatchObject({ port: 465, secure: true });
    expect(smtpSettings(SITE, false)).toBeNull(); // previews: never the site's mail
    expect(smtpSettings({ ...SITE, SMTP_PASSWORD: '' }, true)).toBeNull();
    expect(liveMail({ ...LIVE, ...SITE })).toBe(true);
    expect(resolveMailer({ ...LIVE }, db)).toBe(nullMailer); // no sender at all
    expect(resolveMailer({ ...LIVE, ...SITE, ACCOUNTS_MAIL_FROM: '' }, db)).toBe(nullMailer); // no From
    expect(resolveMailer({ ...SITE, VERCEL_ENV: 'preview', ACCOUNTS_MAIL_MODE: 'smtp', ACCOUNTS_MAIL_FROM: 'x <n@test.example>', ACCOUNTS_TEST_EMAIL_DOMAINS: 'test.example' }, db)).toBe(nullMailer);
  });

  it('sends as noreply@, logged in as the mailbox, envelope from the mailbox, replies to info@, no [TEST]', async () => {
    await resolveMailer({ ...LIVE, ...SITE }, db).send(mail);
    expect(created).toEqual([{ host: 'mail.test.example', port: 465, secure: true, auth: { user: 'info@test.example', pass: 'TEST-pass' } }]);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ from: 'EmersonEIMS <noreply@test.example>', to: mail.to, subject: 'Verify your email', replyTo: 'info@emersoneims.com', envelope: { from: 'info@test.example', to: mail.to } });
    expect(String(sent[0].subject)).not.toMatch(/TEST\]/);
    expect(String(sent[0].text)).toMatch(/does not receive replies; write to info@emersoneims\.com/);
  });

  it('a sender refusal is retried once from the mailbox address; any other failure is not retried', async () => {
    refuseFirst = Object.assign(new Error('Message failed: 550 Sender address not owned by user'), { responseCode: 550, response: '550 Sender address not owned by user' });
    await resolveMailer({ ...LIVE, ...SITE }, db).send(mail);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ from: 'EmersonEIMS <info@test.example>', to: mail.to });

    sent.length = 0;
    refuseFirst = Object.assign(new Error('Invalid login: 535 Incorrect authentication data'), { responseCode: 535, response: '535 Incorrect authentication data' });
    await expect(resolveMailer({ ...LIVE, ...SITE }, db).send(mail)).rejects.toThrow(/535/);
    expect(sent).toHaveLength(0);
  });

  it('with ACCOUNTS_SMTP_URL the URL transport is used and no envelope override is added', async () => {
    await resolveMailer({ ...LIVE, ...SITE, ACCOUNTS_SMTP_URL: 'smtps://u:p@acc.test.example:465' }, db).send(mail);
    expect(created).toEqual(['smtps://u:p@acc.test.example:465']);
    expect(sent[0]).toMatchObject({ from: 'EmersonEIMS <noreply@test.example>' });
    expect(sent[0]).not.toHaveProperty('envelope');
  });
});
