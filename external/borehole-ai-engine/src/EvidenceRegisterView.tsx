/**
 * AquaScan Pro results view (Phase 1, 2026-12-03): "What this means for you",
 * the evidence classification of every finding, and the three depths kept
 * apart. Display only: the wording lives in evidenceRegister.ts, which the
 * reports use too, so the screen and every export say the same thing.
 */
import React from 'react';
import type { AnalysisResult } from './types';
import { evidenceRegister, threeDepths, customerGuidance, EVIDENCE_STATUS_MEANING, EVIDENCE_STATUSES, type EvidenceStatus } from './evidenceRegister';
import { tabStatus } from './sectionStatus';

const box: React.CSSProperties = { background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border, rgba(255,255,255,0.12))', borderRadius: 12, padding: '14px 18px', marginBottom: 16 };
const title: React.CSSProperties = { fontSize: 14, fontWeight: 700, marginBottom: 4 };
const note: React.CSSProperties = { fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 };
const cell: React.CSSProperties = { padding: '4px 8px', borderBottom: '1px solid rgba(255,255,255,0.06)', textAlign: 'left', verticalAlign: 'top' };

const STATUS_COLOUR: Record<EvidenceStatus, string> = {
  Measured: '#16a34a',
  'Professionally assessed': '#0891b2',
  'Regional estimate': '#7c3aed',
  Indicative: '#d97706',
  Unknown: '#64748b',
};

export function StatusBadge({ status }: { status: EvidenceStatus }) {
  return (
    <span title={EVIDENCE_STATUS_MEANING[status]} data-status={status}
      style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 6, color: '#fff', background: STATUS_COLOUR[status], whiteSpace: 'nowrap' }}>
      {status}
    </span>
  );
}

function Guidance({ result }: { result: AnalysisResult }) {
  const c = customerGuidance(result);
  const part = (h: string, lines: string[]) => (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 700 }}>{h}</div>
      <ul style={{ margin: '2px 0 0 18px', padding: 0, fontSize: 12, lineHeight: 1.5 }}>{lines.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  );
  return (
    <div className="cred-dashboard" role="note" style={{ ...box, borderColor: 'rgba(56,189,248,0.35)' }} data-testid="what-this-means">
      <div style={title}>{'\u{1F9ED}'} What this means for you</div>
      {part('What we found', c.found)}
      {part('The evidence behind it', c.evidence)}
      {part('What is still unknown', c.unknown)}
      {part('Should you try another location?', [c.tryAnotherLocation])}
      {part('Next tests and documents', c.nextSteps)}
      <div style={{ marginTop: 10, fontSize: 12 }}>{c.request}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
        {c.links.map((l) => (
          <a key={l.label} className={l.href.startsWith('/booking') ? 'btn btn-primary' : 'btn btn-secondary'} href={l.href}
            {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} style={{ textDecoration: 'none' }}>
            {l.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function Register({ result }: { result: AnalysisResult }) {
  const rows = evidenceRegister(result);
  return (
    <div style={box} data-testid="evidence-register">
      <div style={title}>Evidence classification</div>
      <div style={note}>Each finding below carries one status. {EVIDENCE_STATUSES.map((s) => `${s}: ${EVIDENCE_STATUS_MEANING[s]}`).join(' ')}</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginTop: 6 }}>
        <thead><tr><th style={cell}>Finding</th><th style={cell}>Status</th><th style={cell}>Value</th></tr></thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.topic}>
              <td style={{ ...cell, color: 'var(--text-secondary)' }}>{f.topic}</td>
              <td style={cell}><StatusBadge status={f.status} /></td>
              <td style={cell}>
                {f.finding}
                <details style={{ marginTop: 2 }}>
                  <summary style={{ fontSize: 10, cursor: 'pointer', color: 'var(--text-secondary)' }}>Source, coverage, date, assumptions</summary>
                  <div style={{ ...note, fontSize: 10 }}>
                    <div><strong>Source:</strong> {f.source}</div>
                    <div><strong>Coverage:</strong> {f.coverage}</div>
                    <div><strong>Date:</strong> {f.date}</div>
                    <div><strong>Assumptions and uncertainty:</strong> {f.assumptions}</div>
                  </div>
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Depths({ result }: { result: AnalysisResult }) {
  const t = threeDepths(result);
  return (
    <div style={box} data-testid="three-depths">
      <div style={title}>Three depths, kept apart</div>
      <div style={note}>Depth to water, drilling depth and depth to the productive formation are different things. A is regional guidance from other boreholes, B the professional target after a survey, C what the drilled borehole actually showed.</div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginTop: 6 }}>
        <thead><tr><th style={cell}>Depth</th><th style={cell}>A. Regional guidance</th><th style={cell}>B. Professional target</th><th style={cell}>C. Actual completion</th></tr></thead>
        <tbody>
          {t.map((d) => (
            <tr key={d.quantity}>
              <td style={{ ...cell, color: 'var(--text-secondary)' }}>{d.quantity}</td>
              {d.slots.map((s) => (
                <td key={s.slot} style={cell} title={s.basis}>
                  <StatusBadge status={s.status} /> <span>{s.value}</span>
                  {s.slot !== 'A' && <div style={{ ...note, fontSize: 10 }}>{s.basis}</div>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One status line at the top of every result tab (2026-12-03). */
export function TabStatusLine({ tab, result }: { tab: string; result: AnalysisResult }) {
  const s = tabStatus(tab, result);
  if (!s) return null;
  return (
    <div role="note" data-testid="tab-status" data-tab={tab} data-status={s.status}
      style={{ ...note, display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap', padding: '6px 10px', marginBottom: 10, borderRadius: 8, border: '1px dashed var(--border, rgba(255,255,255,0.15))' }}>
      <strong>Evidence status:</strong>
      {s.status === 'Mixed' ? <span style={{ fontWeight: 700 }}>Mixed</span> : <StatusBadge status={s.status} />}
      <span>{s.basis}</span>
    </div>
  );
}

export default function EvidenceRegisterView({ result }: { result: AnalysisResult }) {
  return (
    <>
      <Guidance result={result} />
      <Register result={result} />
      <Depths result={result} />
    </>
  );
}
