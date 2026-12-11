'use client';

/**
 * Building Suite Pro Stage 7: professional review (2026-12-11). BUILT BUT DISABLED.
 * With no appointed reviewer (lib/qs/reviewers.ts is empty) this panel only says so.
 * When management appoints one:
 *   - the preparer submits the open project and downloads a review record;
 *   - the reviewer opens the project and the record, adds comments, returns it or
 *     accepts and seals it with a key kept in their own browser;
 *   - anyone can open a record to see whether it is valid for the open project.
 * See lib/qs/review.ts for the safeguards.
 */
import { useState } from 'react';
import { addEvent, newRecord, newReviewerKeys, parseRecord, seal, verify, ReviewError, type ReviewCheck, type Reviewer, type ReviewRecord } from '@/lib/qs/review';
import { APPOINTED_REVIEWERS } from '@/lib/qs/reviewers';
import type { ProjectFile } from '@/lib/qs/project';

const DB = 'qs-review-keys', STORE = 'keys';
function idb<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new ReviewError('This browser cannot store a reviewer key')); return; }
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(new ReviewError('The reviewer key store could not be opened'));
    open.onsuccess = () => {
      const req = f(open.result.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(new ReviewError('The reviewer key store failed'));
    };
  });
}
/** File text through FileReader, which every browser (and test DOM) has. */
function readText(f: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ''));
    r.onerror = () => reject(new ReviewError('The review record could not be read'));
    r.readAsText(f);
  });
}
const STATE_CLASS: Record<ReviewCheck['state'], string> = {
  valid: 'text-emerald-300', unsealed: 'text-slate-300', 'not active': 'text-slate-300', 'changed after review': 'text-amber-300',
  'other project': 'text-red-300', 'unknown reviewer': 'text-red-300', 'withdrawn reviewer': 'text-red-300', 'broken trail': 'text-red-300', 'bad seal': 'text-red-300', 'not a review record': 'text-red-300',
};
const btn = 'rounded border border-slate-600 px-2 py-1 text-xs disabled:opacity-40';

function download(r: ReviewRecord, p: ProjectFile) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = `${p.drawing.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 50)}-rev-${p.revision}-review-record.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReviewPanel({ current, register = APPOINTED_REVIEWERS }: { current: () => ProjectFile | null; register?: Reviewer[] }) {
  const active = register.filter((r) => r.status === 'active');
  const [rec, setRec] = useState<ReviewRecord | null>(null);
  const [check, setCheck] = useState<ReviewCheck | null>(null);
  const [note, setNote] = useState('');
  const [who, setWho] = useState(active[0]?.id ?? '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pub, setPub] = useState('');
  const [newId, setNewId] = useState('');

  if (!active.length) {
    return (
      <div className="rounded border border-slate-700 p-3 text-xs text-slate-300">
        <div className="text-sm font-semibold">Professional review</div>
        <p>Not active: no reviewer has been appointed. Nothing in this workbench is reviewed or approved, and every export is a draft.</p>
      </div>
    );
  }
  const run = async (f: () => Promise<string>) => { setErr(''); setMsg(''); try { setMsg(await f()); } catch (e) { setErr((e as Error).message); } };
  const project = () => { const p = current(); if (!p) throw new ReviewError('Open a drawing first'); return p; };
  const recheck = async (r: ReviewRecord, p: ProjectFile) => { const c = await verify(r, p, register); setCheck(c); return c; };
  const reviewer = () => { const r = active.find((x) => x.id === who); if (!r) throw new ReviewError('Choose the appointed reviewer'); return r; };

  const submit = () => run(async () => {
    const p = project();
    const r = await addEvent(newRecord(p), p, 'preparer', 'submitted', note.trim(), new Date().toISOString());
    setRec(r); setNote(''); await recheck(r, p); download(r, p);
    return 'Submitted: send the downloaded review record to the reviewer with the project file.';
  });
  const open = async (f: File) => run(async () => {
    const p = project();
    const r = parseRecord(await readText(f));
    setRec(r);
    const c = await recheck(r, p);
    return c.message;
  });
  const act = (action: 'comment' | 'returned' | 'accepted') => run(async () => {
    const p = project(), rv = reviewer();
    if (!rec) throw new ReviewError('Open the review record first');
    let r = await addEvent(rec, p, `reviewer:${rv.id}`, action, note.trim(), new Date().toISOString());
    if (action === 'accepted') {
      const key = await idb<CryptoKey | undefined>('readonly', (s) => s.get(rv.id));
      if (!key) throw new ReviewError('This browser has no reviewer key for you: set one up and give the public key to management');
      r = await seal(r, p, rv, key, new Date().toISOString());
    }
    setRec(r); setNote(''); await recheck(r, p); download(r, p);
    return action === 'accepted' ? 'Accepted and sealed. The downloaded record goes with the project file.' : `Recorded "${action}". Send the downloaded record back to the preparer.`;
  });
  const setupKey = () => run(async () => {
    const id = newId.trim();
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new ReviewError('Enter the reviewer id management gave you (letters, digits, - or _)');
    const k = await newReviewerKeys();
    await idb('readwrite', (s) => s.put(k.privateKey, id));
    setPub(JSON.stringify(k.publicKeyJwk));
    return 'A key was made in this browser. Send the public key below to management; the private key never leaves this browser.';
  });

  return (
    <div className="rounded border border-slate-700 p-3 space-y-2 text-xs">
      <div className="text-sm font-semibold">Professional review</div>
      <p className="text-slate-400">Appointed reviewer{active.length > 1 ? 's' : ''}: {active.map((r) => `${r.name} (${r.registration.body} ${r.registration.number})`).join('; ')}.</p>
      <label className="block">Note <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={2} className="w-full rounded border border-slate-600 bg-slate-900 p-1" /></label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={submit}>Submit for review</button>
        <label>Open a review record <input type="file" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f); }} className="max-w-full" /></label>
      </div>
      <fieldset className="rounded border border-slate-700 p-2">
        <legend className="px-1">Reviewer</legend>
        <label>Reviewer <select value={who} onChange={(e) => setWho(e.target.value)} className="rounded border border-slate-600 bg-slate-900 px-1">{active.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <div className="mt-1 flex flex-wrap gap-2">
          <button type="button" className={btn} disabled={!rec || !!rec.seal} onClick={() => act('comment')}>Add comment</button>
          <button type="button" className={btn} disabled={!rec || !!rec.seal} onClick={() => act('returned')}>Return to preparer</button>
          <button type="button" className={btn} disabled={!rec || !!rec.seal} onClick={() => act('accepted')}>Accept and seal</button>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label>Your reviewer id (from management) <input value={newId} onChange={(e) => setNewId(e.target.value)} className="w-28 rounded border border-slate-600 bg-slate-900 px-1" /></label>
          <button type="button" className={btn} onClick={setupKey}>Set up reviewer key</button>
        </div>
        {pub && <label className="mt-1 block">Public key for management <textarea readOnly value={pub} rows={3} className="w-full rounded border border-slate-600 bg-slate-900 p-1 font-mono" /></label>}
      </fieldset>
      {check && <p className={STATE_CLASS[check.state]} role="status">{check.message}</p>}
      {rec && rec.trail.length > 0 && (
        <ol className="list-decimal pl-5 text-slate-300">
          {rec.trail.map((e) => <li key={e.seq}>{e.at.slice(0, 16).replace('T', ' ')} · {e.actor === 'preparer' ? 'preparer' : e.actor.slice(9)} · {e.action}{e.note ? `: ${e.note}` : ''}</li>)}
        </ol>
      )}
      <p className="text-emerald-300" role="status">{msg}</p>
      <p className="text-red-300" role="alert">{err}</p>
    </div>
  );
}
