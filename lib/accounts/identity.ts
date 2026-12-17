/**
 * DATABASE IDENTITY (Report B database setup approval, safeguards 2, 4 and 8).
 *
 * Accounts run ONLY against a database the owner has marked 'preview'
 * (acct_database_identity, migration 005), and never when ACCOUNTS_DATABASE_URL
 * equals the production DATABASE_URL / POSTGRES_URL. The recovery drill needs
 * its source marked 'preview' and its target marked 'dr-test'. A production
 * database has no such table, so it can never qualify, even if a setting were
 * pointed at it by mistake. Fails closed: any error = not confirmed.
 */
import 'server-only';
import { accountsDatabaseUrl, requiredDatabaseRole } from './config';
import type { AccountsDb, Queryable } from './db';

// r48 (2026-12-17): 'production' added. A production deployment runs accounts only against a
// database the owner marked 'production'; a preview only against one marked 'preview'. Neither
// can ever use the website's own DATABASE_URL / POSTGRES_URL.
export type DatabaseRole = 'preview' | 'dr-test' | 'production';

/** The owner-set role of this database, or null (no table, no row, or any error). */
export async function databaseRole(q: Queryable): Promise<DatabaseRole | null> {
  try {
    const r = (await q.query<{ role: string }>('SELECT role FROM acct_database_identity WHERE singleton = TRUE')).rows[0];
    return r?.role === 'preview' || r?.role === 'dr-test' || r?.role === 'production' ? r.role : null;
  } catch {
    return null;
  }
}

export function productionDatabaseUrl(env: Record<string, string | undefined>): string {
  return (env.DATABASE_URL ?? env.POSTGRES_URL ?? '').trim();
}

// Only a confirmed role is remembered (one minute per connection pool and role); a refusal is re-checked every request.
const confirmedAt = new WeakMap<AccountsDb, { role: DatabaseRole; at: number }>();
const CACHE_MS = 60_000;

/**
 * Is this the owner-marked accounts database for THIS deployment ('production' on
 * production, 'preview' elsewhere), and not the website's own database URL?
 */
export async function accountsDatabaseConfirmed(db: AccountsDb, env: Record<string, string | undefined>): Promise<{ ok: true } | { ok: false; reason: string }> {
  const url = accountsDatabaseUrl(env);
  const site = productionDatabaseUrl(env);
  if (url && site && url === site) return { ok: false, reason: 'Accounts are not available: the accounts database is the website database. Refused.' };
  const want = requiredDatabaseRole(env);
  const c = confirmedAt.get(db);
  if (c && c.role === want && Date.now() - c.at < CACHE_MS) return { ok: true };
  if ((await databaseRole(db)) !== want) {
    confirmedAt.delete(db);
    return { ok: false, reason: `Accounts are not available: this database is not marked as the ${want} accounts database (acct_database_identity).` };
  }
  confirmedAt.set(db, { role: want, at: Date.now() });
  return { ok: true };
}

/** Earlier name (preview only); kept so existing callers and tests read the same. */
export const previewDatabaseConfirmed = accountsDatabaseConfirmed;
