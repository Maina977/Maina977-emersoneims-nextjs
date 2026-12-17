/**
 * Browser client for /api/accounts/* (Report B), shared by the accounts page
 * and the account panels inside the engineering tools. Changes send the
 * session's CSRF token (the readable __Host-eims_csrf cookie) in
 * x-csrf-token. The server decides every permission; this only carries requests.
 */
export type Json = Record<string, unknown>;
export type ApiReply = Json & { ok: boolean; httpStatus: number };

export function csrfToken(): string {
  const m = typeof document === 'undefined' ? null : document.cookie.match(/(?:^|;\s*)__Host-eims_csrf=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

export async function api(method: string, path: string, body?: Json): Promise<ApiReply> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (method !== 'GET') headers['x-csrf-token'] = csrfToken();
  try {
    const r = await fetch(`/api/accounts/${path}`, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
    const j = (await r.json().catch(() => ({}))) as Json;
    return { ...j, ok: r.ok && j.success !== false, httpStatus: r.status }; // not 'status': replies carry their own 'status' field (approval status)
  } catch {
    return { ok: false, httpStatus: 0, error: 'The connection failed. Check your network and try again.' };
  }
}

export const errorOf = (r: Json) => String(r.error ?? 'Something went wrong.');

/** A same-site path to return to after signing in ("/..." only, never "//host" or a full URL). */
export function safeNext(v: string | null | undefined): string | null {
  if (!v || !v.startsWith('/') || v.startsWith('//') || v.includes('\\') || v.length > 300) return null;
  return v;
}

export interface Me { id: string; email: string; mfa: boolean; totpEnabled: boolean; isRegistryAdmin: boolean; isCompanyApprover?: boolean }
export interface ApprovalStatusView {
  approved: boolean; label: string; reason: string;
  reviewer?: { name: string; registration: string; approvedAt: string };
  rejection?: { name: string; registration: string; rejectedAt: string; reason: string };
}
export const COMPANY_APPROVAL = 'EmersonEIMS company approval';
