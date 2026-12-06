'use client';

import * as React from 'react';
import { statusPalette, type StatusKey } from '@/components/charts/dataviz';

/**
 * Small form and result primitives shared by the rewritten hub calculators (2026-12-06):
 * text inputs that keep what the user typed (a blank field is never read as 0; parsing is done
 * by lib/hub/num.parseNumber in the caller), labelled selects and a findings list.
 */

const inputCls = 'w-full rounded-md border bg-surface-base px-2 py-1.5 text-sm tabular-nums';
const inputStyle = { borderColor: 'var(--color-border-subtle)' } as const;

export function NumField({
  label, unit, value, onChange, hint, id,
}: { label: string; unit?: string; value: string; onChange: (v: string) => void; hint?: string; id?: string }) {
  return (
    <label className="grid min-w-0 gap-0.5">
      <span className="text-xs text-ink-secondary">{label}{unit ? ` (${unit})` : ''}</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        placeholder={hint ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
        style={inputStyle}
      />
    </label>
  );
}

export function TextField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label className="grid min-w-0 gap-0.5">
      <span className="text-xs text-ink-secondary">{label}</span>
      <input type="text" value={value} placeholder={hint ?? ''} onChange={(e) => onChange(e.target.value)} className={inputCls} style={inputStyle} />
    </label>
  );
}

export function SelectField<T extends string>({
  label, value, onChange, options,
}: { label: string; value: T; onChange: (v: T) => void; options: ReadonlyArray<readonly [T, string]> }) {
  return (
    <label className="grid min-w-0 gap-0.5">
      <span className="text-xs text-ink-secondary">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={inputCls} style={inputStyle}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export type FindingSeverity = 'danger' | 'warning' | 'info' | 'success';

const SEVERITY_LABEL: Record<FindingSeverity, string> = { danger: 'Problem', warning: 'Check', info: 'Note', success: 'OK' };

export function FindingList({ items }: { items: Array<{ severity: FindingSeverity; title: string; detail: string; ref?: string }> }) {
  if (items.length === 0) return <p className="text-sm text-ink-secondary">No findings.</p>;
  return (
    <ul className="space-y-2">
      {items.map((f, i) => {
        const p = statusPalette(f.severity as StatusKey);
        return (
          <li key={`${f.title}-${i}`} className="rounded-md border p-3 text-sm" style={{ borderColor: p.border, background: p.bg }}>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: p.fg }}>{SEVERITY_LABEL[f.severity]}</span>
              {f.ref ? <span className="text-xs text-ink-muted">{f.ref}</span> : null}
              <span className="font-semibold">{f.title}</span>
            </div>
            <p className="mt-1 text-ink-secondary">{f.detail}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function Readout({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-md border p-3" style={inputStyle}>
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div>
      {note ? <div className="mt-0.5 text-xs text-ink-muted">{note}</div> : null}
    </div>
  );
}

export function MethodList({ lines }: { lines: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-xs text-ink-secondary">
      {lines.map((l) => <li key={l}>{l}</li>)}
    </ul>
  );
}
