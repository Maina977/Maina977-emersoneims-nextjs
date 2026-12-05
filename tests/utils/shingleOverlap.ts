/**
 * 5-word-shingle Jaccard overlap between two rendered pages.
 *
 * Used by the compliance gate (rule 2: no near-duplicate blocks): render the
 * page body as static HTML, drop <script>/<style> (JSON-LD is not visible
 * text), strip tags, lower-case, keep word characters, then compare the sets
 * of consecutive 5-word sequences. Jaccard = |A and B| / |A or B|.
 */
export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

export function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9–'+.-]+/g) ?? [];
}

export function shingles(text: string, n = 5): Set<string> {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const s of a) if (b.has(s)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}
