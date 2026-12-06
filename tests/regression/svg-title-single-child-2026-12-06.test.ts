/**
 * React #418 on every repair-centre hub and guide (found 2026-12-06): an SVG <title> whose children
 * were several text nodes ("{title}. {n} of {m} ...") hydrated differently from the server HTML.
 * Every <title> in the repair-centre components must have exactly one child: a single {`template`}.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const dir = path.join(process.cwd(), 'components/repair-centre');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'));

describe('SVG <title> has a single string child', () => {
  for (const f of files) {
    // Ignore comments: RepairCentreMap explains the earlier fix in a comment that mentions "<title>".
    const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const titles = [...src.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/g)].map((m) => m[1]);
    if (!titles.length) continue;
    it(f, () => {
      for (const body of titles) {
        const inner = body.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim();
        expect(inner, `${f}: <title>${body.trim().slice(0, 80)}`).toMatch(/^\{`[\s\S]*`\}$/);
      }
    });
  }
});
