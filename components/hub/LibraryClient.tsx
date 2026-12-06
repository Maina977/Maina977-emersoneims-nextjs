'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, SectionHeading, HubConnectStrip } from '@/components/hub/HubShell';
import { KPICard } from '@/components/charts/dataviz';

/**
 * Repair & troubleshooting library (rewritten 2026-12-06, audit M1).
 *
 * Withdrawn: the ten built-in "resources" — four manuals ("Rev 4.2 · 38 pages"), three training
 * tracks ("4 hours · certificate") and three case studies (a Nairobi hospital, a 600 kWp Mombasa
 * plant with "payback 4.6 years", a data centre). None could be opened (the cards rendered no
 * link) and none exists as a published document, so the case figures were unsupported claims.
 *
 * The list now comes from the server page (app/hub/library/page.tsx), built from the repair-centre
 * registry: every card is a link to a guide that is published on this site, and the date shown
 * is the guide's own last-review date.
 */

export interface LibraryItem {
  title: string;
  href: string;
  summary: string;
  tags: string[];
  /** YYYY-MM-DD */
  lastReviewed: string;
}

export default function LibraryClient({ items }: { items: LibraryItem[] }) {
  const [query, setQuery] = React.useState('');
  const [activeTag, setActiveTag] = React.useState<string | null>(null);

  const allTags = React.useMemo(() => Array.from(new Set(items.flatMap((r) => r.tags))), [items]);
  const filtered = items.filter((r) => {
    if (activeTag && !r.tags.includes(activeTag)) return false;
    if (query) {
      const q = query.toLowerCase();
      if (![r.title, r.summary, ...r.tags].some((s) => s.toLowerCase().includes(q))) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-2">
        <KPICard label="Published guides" value={items.length} unit="" caption="Each opens the full guide" />
        <KPICard label="Topics" value={allTags.length} unit="" />
      </div>

      <Card>
        <SectionHeading eyebrow="Library" title="Search and filter" caption="Every card opens a published guide on this site." />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by fault, equipment or topic…"
            aria-label="Search the guides"
            className="w-full max-w-xs rounded-md border bg-surface-base px-3 py-2 text-sm focus:outline-none focus:ring-2 md:w-72"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          />
        </div>

        <div className="mb-4 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            aria-pressed={activeTag === null}
            className={`rounded-full px-3 py-1 text-xs ${activeTag === null ? 'bg-surface-sunken' : 'text-ink-muted hover:bg-surface-sunken/60'}`}
          >
            All topics
          </button>
          {allTags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTag(t === activeTag ? null : t)}
              aria-pressed={activeTag === t}
              className={`rounded-full px-3 py-1 text-xs ${activeTag === t ? 'bg-surface-sunken text-ink-primary' : 'text-ink-muted hover:bg-surface-sunken/60'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="flex h-full flex-col rounded-lg border bg-surface-base p-4 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                <div className="mb-1 flex flex-wrap items-center gap-1">
                  {r.tags.map((t) => (
                    <span key={t} className="rounded-full bg-surface-sunken px-2 py-0.5 text-xs text-ink-secondary">{t}</span>
                  ))}
                </div>
                <h3 className="text-base font-semibold tracking-tight">{r.title}</h3>
                <p className="mt-1 flex-1 text-sm text-ink-muted">{r.summary}</p>
                <div className="mt-3 flex items-baseline justify-between text-xs">
                  <span className="text-ink-muted">Last reviewed {r.lastReviewed}</span>
                  <span className="font-semibold text-ink-link">Open guide →</span>
                </div>
              </Link>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="rounded-md border bg-surface-base p-6 text-center text-ink-muted md:col-span-2 xl:col-span-3" style={{ borderColor: 'var(--color-border-subtle)' }}>
              No guide matches the filter.
            </li>
          )}
        </ol>
      </Card>

      <HubConnectStrip active="/hub/library" />
    </div>
  );
}
