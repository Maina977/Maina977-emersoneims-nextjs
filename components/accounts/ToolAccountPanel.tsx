'use client';
/**
 * EmersonEIMS account panel inside an engineering tool (r48, owner 2026-12-17:
 * "A CLIENT CAN NOW SIGN IN USING HIS / HER LOGINS TO USE OR WORK ON OUR
 * ENGINEERING TOOLS").
 *
 * Signed in, the user can save the tool's current document to an
 * organisation project (each save is a new immutable revision), reopen it,
 * submit the exact saved revision to EmersonEIMS for approval, and see the
 * decision. Everything is decided by the server (/api/accounts/*): this panel
 * shows what it answers. With accounts off (404) the panel renders nothing,
 * so the tool works exactly as before.
 *
 * `content` is what is approved (its SHA-256 is the revision hash);
 * `editor` is the tool's own form state to reopen it (not hashed, never
 * approved: an approval applies only when the recomputed inputs hash to the
 * approved revision).
 */
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { api, errorOf, COMPANY_APPROVAL, type ApprovalStatusView, type Me } from './accountsClient';

interface Org { id: string; name: string; role: string }
interface Link { orgId: string; projectId: string }
interface Saved { version: number; revisionId: string; contentSha256: string; name: string }

export interface ToolAccountPanelProps {
  tool: 'solar' | 'oracle' | 'building';
  documentType: string;
  /** The document's inputs (null while incomplete: nothing can be saved). */
  content: object | null;
  /** SHA-256 of `content` as the tool computes it (canonical JSON), '' while incomplete. */
  revision: string;
  /** The tool's form state, to reopen the project in the tool. */
  editor: object | null;
  defaultName: string;
  /** Called with the saved editor snapshot when the user reopens a project. */
  onOpen: (editor: unknown) => void;
  /** Where /accounts should send the user back to after signing in. */
  returnPath: string;
}

const box: CSSProperties = { border: '1px solid #334155', borderRadius: 10, padding: 12, background: 'rgba(15,23,42,0.6)' };
const btn: CSSProperties = { background: '#1e293b', color: '#e2e8f0', border: '1px solid #475569', borderRadius: 8, padding: '6px 12px', fontSize: 13, cursor: 'pointer' };
const primary: CSSProperties = { ...btn, background: '#f59e0b', color: '#0f172a', border: '1px solid #f59e0b', fontWeight: 700 };
const field: CSSProperties = { background: '#0f172a', color: '#e2e8f0', border: '1px solid #475569', borderRadius: 6, padding: '5px 8px', fontSize: 13 };
const storeKey = (tool: string) => `eims-account-project:${tool}`;

function readLink(tool: string): Link | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(storeKey(tool)) ?? 'null') as Link | null;
    return v && typeof v.orgId === 'string' && typeof v.projectId === 'string' ? v : null;
  } catch { return null; }
}
function writeLink(tool: string, l: Link | null) {
  try { if (l) window.localStorage.setItem(storeKey(tool), JSON.stringify(l)); else window.localStorage.removeItem(storeKey(tool)); } catch { /* storage blocked: the link lasts for this page only */ }
}

export default function ToolAccountPanel(props: ToolAccountPanelProps) {
  const { tool, documentType, content, revision, editor, defaultName, onOpen, returnPath } = props;
  const [me, setMe] = useState<Me | null | 'off' | undefined>(undefined);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgId, setOrgId] = useState('');
  const [link, setLink] = useState<Link | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [savedEditor, setSavedEditor] = useState<unknown>(null);
  const [status, setStatus] = useState<ApprovalStatusView | null>(null);
  const [submission, setSubmission] = useState<{ id: string; submittedAt: string | null } | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; needMfa?: boolean } | null>(null);

  useEffect(() => {
    void api('GET', 'me').then((r) => {
      if (r.httpStatus === 404) { setMe('off'); return; }
      setMe(r.ok ? (r.user as Me) : null);
    });
    setLink(readLink(tool));
  }, [tool]);

  useEffect(() => {
    if (!me || me === 'off') return;
    void api('GET', 'orgs').then((r) => {
      if (!r.ok) return;
      const l = r.orgs as Org[];
      setOrgs(l);
      setOrgId((cur) => cur || link?.orgId || l[0]?.id || '');
    });
  }, [me, link?.orgId]);

  const refresh = useCallback(async (l: Link) => {
    const r = await api('GET', `orgs/${l.orgId}/projects/${l.projectId}`);
    if (!r.ok) {
      if (r.httpStatus === 404) { writeLink(tool, null); setLink(null); setSaved(null); }
      setMsg({ ok: false, text: errorOf(r) });
      return;
    }
    const p = r.project as { name: string; currentVersion: number; currentRevisionId: string };
    const rev = r.revision as { id: string; contentSha256: string; editor?: unknown } | null;
    if (!rev) return;
    setSaved({ version: p.currentVersion, revisionId: rev.id, contentSha256: rev.contentSha256, name: p.name });
    setSavedEditor(rev.editor ?? null);
    const [s, sub] = await Promise.all([
      api('GET', `orgs/${l.orgId}/projects/${l.projectId}/revisions/${rev.id}/approval?documentType=${documentType}`),
      api('GET', `orgs/${l.orgId}/revisions/${rev.id}/submission?documentType=${documentType}`),
    ]);
    setStatus(s.ok ? (s.status as ApprovalStatusView) : null);
    setSubmission(sub.ok ? ((sub.submission as never) ?? null) : null);
  }, [tool, documentType]);

  useEffect(() => { if (me && me !== 'off' && link) void refresh(link); }, [me, link, refresh]);

  if (me === undefined || me === 'off') return null;

  const signIn = `/accounts?next=${encodeURIComponent(returnPath)}`;
  if (me === null) {
    return <section style={box} aria-label="EmersonEIMS account">
      <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 6px' }}>EmersonEIMS account</h2>
      <p style={{ fontSize: 13, color: '#cbd5e1', margin: 0 }}>
        <a href={signIn} style={{ color: '#fbbf24' }}>Sign in or create an account</a> to save this document to your account and submit it to EmersonEIMS for approval. An approved document downloads as <strong>APPROVED FOR ISSUE BY EMERSONEIMS</strong>.
      </p>
    </section>;
  }

  const run = async (fn: () => Promise<void>) => { setBusy(true); setMsg(null); try { await fn(); } finally { setBusy(false); } };
  const org = orgs.find((o) => o.id === (link?.orgId ?? orgId));
  const matches = !!saved && !!revision && saved.contentSha256 === revision;
  const approved = !!status?.approved && matches;
  const company = status?.reviewer?.registration === COMPANY_APPROVAL;

  const save = () => run(async () => {
    if (!content) return;
    if (!link) {
      const target = orgId;
      if (!target) { setMsg({ ok: false, text: 'Create an organisation on your account page first.' }); return; }
      const r = await api('POST', `orgs/${target}/projects`, { tool, name: (name || defaultName || 'Untitled').slice(0, 200), content, editor });
      if (!r.ok) { setMsg({ ok: false, text: errorOf(r), needMfa: r.needMfa === true }); return; }
      const l = { orgId: target, projectId: String(r.id) };
      writeLink(tool, l); setLink(l);
      setMsg({ ok: true, text: 'Saved to your account as version 1.' });
      await refresh(l);
      return;
    }
    const r = await api('POST', `orgs/${link.orgId}/projects/${link.projectId}/autosave`, { baseVersion: saved?.version ?? 1, content, editor, note: 'Saved from the tool' });
    if (!r.ok) {
      setMsg({ ok: false, text: r.httpStatus === 409 ? `${errorOf(r)} Use "Reload saved" to see the latest version.` : errorOf(r), needMfa: r.needMfa === true });
      return;
    }
    setMsg({ ok: true, text: r.unchanged ? 'Nothing changed since the last saved version.' : `Saved as version ${Number(r.version)}.` });
    await refresh(link);
  });

  const submit = () => run(async () => {
    if (!link || !saved) return;
    const r = await api('POST', `orgs/${link.orgId}/projects/${link.projectId}/revisions/${saved.revisionId}/submit`, { documentType, revisionHash: saved.contentSha256 });
    setMsg(r.ok ? { ok: true, text: 'Submitted to EmersonEIMS. You will be emailed when it is decided.' } : { ok: false, text: errorOf(r), needMfa: r.needMfa === true });
    if (r.ok) await refresh(link);
  });

  return <section style={box} aria-label="EmersonEIMS account">
    <h2 style={{ fontSize: 16, fontWeight: 600, color: '#fbbf24', margin: '0 0 6px' }}>EmersonEIMS account</h2>
    <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 8px' }}>Signed in as {me.email} · <a href="/accounts" style={{ color: '#fbbf24' }}>your account</a></p>
    {orgs.length === 0 ? <p style={{ fontSize: 13, color: '#fde68a', margin: 0 }}>To save, first create an organisation (your company or yourself) on <a href={signIn} style={{ color: '#fbbf24' }}>your account page</a>.</p> : <>
      {!link ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ fontSize: 13 }}>Organisation <select style={field} value={orgId} onChange={(e) => setOrgId(e.target.value)}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <label style={{ fontSize: 13 }}>Project name <input style={field} value={name} placeholder={defaultName} maxLength={200} onChange={(e) => setName(e.target.value)} /></label>
        <button type="button" style={{ ...primary, opacity: content ? 1 : 0.5 }} disabled={!content || busy} onClick={save}>Save to my account</button>
      </div> : <div style={{ fontSize: 13 }}>
        <div>Project <strong>{saved?.name ?? '…'}</strong>{org ? ` · ${org.name}` : ''}{saved ? ` · saved version ${saved.version}` : ''}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
          <button type="button" style={{ ...primary, opacity: content ? 1 : 0.5 }} disabled={!content || busy || org?.role === 'viewer'} onClick={save}>{matches ? 'Saved' : 'Save a new version'}</button>
          <button type="button" style={btn} disabled={busy} onClick={() => run(() => refresh(link))}>Reload saved</button>
          <button type="button" style={btn} disabled={busy || savedEditor === null} onClick={() => { if (window.confirm('Replace the form with the saved version? Unsaved changes on this page are lost.')) onOpen(savedEditor); }}>Open saved version in the form</button>
          <button type="button" style={{ ...btn, background: 'transparent', color: '#94a3b8' }} disabled={busy} onClick={() => { writeLink(tool, null); setLink(null); setSaved(null); setStatus(null); setSubmission(null); setMsg(null); }}>Save as a new project instead</button>
        </div>
        {saved && !matches ? <p style={{ fontSize: 12, color: '#fbbf24', margin: '6px 0 0' }}>{revision ? 'The form differs from the saved version: save it before submitting.' : 'Complete the inputs to compare them with the saved version.'}</p> : null}
        {saved && status ? <div role="status" style={{ marginTop: 8, padding: 8, borderRadius: 8, border: `1px solid ${approved ? '#22c55e' : status.rejection ? '#ef4444' : '#475569'}` }}>
          {status.approved ? <div style={{ color: '#4ade80', fontWeight: 700 }}>{status.label}{status.reviewer ? <span style={{ fontWeight: 400, color: '#cbd5e1' }}>{company ? ` · approved by ${status.reviewer.name} on ${status.reviewer.approvedAt.slice(0, 10)}` : ` · ${status.reviewer.name} (${status.reviewer.registration}), ${status.reviewer.approvedAt.slice(0, 10)}`}</span> : null}
            <div style={{ fontWeight: 400, fontSize: 12, color: '#cbd5e1' }}>{matches ? 'Download the PDF or Excel now: it prints this approval for this exact version.' : 'The approval is for the saved version only; the form now differs from it.'}</div></div>
            : status.rejection ? <div style={{ color: '#fca5a5' }}>Not approved by {status.rejection.name} ({status.rejection.registration}): {status.rejection.reason}<div style={{ fontSize: 12, color: '#cbd5e1' }}>Revise the inputs, save a new version and submit it again.</div></div>
            : submission ? <div style={{ color: '#7dd3fc' }}>Submitted to EmersonEIMS on {submission.submittedAt?.slice(0, 16).replace('T', ' ')}: awaiting approval.</div>
            : <div style={{ color: '#cbd5e1' }}>Saved, not submitted. The document stays DRAFT until EmersonEIMS approves this exact version.</div>}
          {!status.approved && (!submission || status.rejection) && matches && org?.role !== 'viewer' ? <button type="button" style={{ ...primary, marginTop: 8 }} disabled={busy} onClick={submit}>Submit version {saved.version} to EmersonEIMS for approval</button> : null}
        </div> : null}
      </div>}
    </>}
    {msg ? <p role={msg.ok ? 'status' : 'alert'} style={{ fontSize: 13, margin: '8px 0 0', color: msg.ok ? '#86efac' : '#fca5a5' }}>{msg.text}{msg.needMfa ? <> <a href={signIn} style={{ color: '#fbbf24' }}>Open your account page</a> to set up the authenticator app, then sign in again with a code.</> : null}</p> : null}
  </section>;
}
