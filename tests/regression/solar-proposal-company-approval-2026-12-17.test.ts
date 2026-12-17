// r48 (owner 2026-12-17): a proposal approved by an EmersonEIMS company approver prints
// "APPROVED FOR ISSUE BY EMERSONEIMS" and the approver's name and date, never "certified"
// and never a staff or registration number. A professional reviewer's approval is unchanged.
import { describe, it, expect, beforeAll } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ExcelJS from 'exceljs';
import { buildProposal, type ProposalInput } from '@/lib/solar/design/proposal';
import { formToProposalInput, WORKED_EXAMPLE_FORM, WORKED_EXAMPLE_BOM, WORKED_EXAMPLE_PRODUCTION } from '@/lib/solar/design/proposalForm';
import { proposalRevisionHash, signApproval, type ApprovalVerifier, type AuthorisedReviewer } from '@/lib/solar/design/proposalApproval';
import { proposalToPdf, proposalToXlsx } from '@/lib/solar/design/proposalExport';
import { COMPANY_APPROVAL } from '@/lib/accounts/config';

type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let pdfjs: Pdfjs;
beforeAll(async () => {
  pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
});

const KEY = 'TEST-ONLY-signing-key-not-a-secret-0123456789';
const NOW = Date.parse('2026-11-21T12:00:00Z');
const COMPANY: AuthorisedReviewer = { reviewerId: 'test-company-approver', name: 'TEST APPROVER', registration: COMPANY_APPROVAL };
const ENGINEER: AuthorisedReviewer = { reviewerId: 'test-reviewer-1', name: 'TEST REVIEWER', registration: 'TEST-REG-0001' };
const input = (): ProposalInput => {
  const r = formToProposalInput(WORKED_EXAMPLE_FORM, WORKED_EXAMPLE_BOM, WORKED_EXAMPLE_PRODUCTION, null);
  if (!r.input) throw new Error(r.errors.join('; '));
  return r.input;
};
const approved = (who: AuthorisedReviewer) => {
  const i = input();
  const a = signApproval({ reviewerId: who.reviewerId, reviewerName: who.name, registration: who.registration, approvedAt: '2026-11-21T09:00:00Z', revisionHash: proposalRevisionHash(i) }, KEY);
  const verifier: ApprovalVerifier = { signingKey: KEY, registry: [who], now: NOW };
  return buildProposal({ ...i, verifiedApproval: a }, verifier);
};
async function pageText(bytes: Uint8Array, k: number): Promise<string> {
  const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  const items = (await (await doc.getPage(k)).getTextContent()).items as Array<{ str?: string }>;
  return items.map((i) => i.str ?? '').join(' ');
}

describe('Solar proposal: EmersonEIMS company approval printing', () => {
  it('PDF and workbook print APPROVED FOR ISSUE BY EMERSONEIMS with name and date, no certification wording, no number', async () => {
    const p = approved(COMPANY);
    expect(p.status).toBe('FOR ISSUE');
    const pdf = proposalToPdf(p);
    const t1 = await pageText(pdf, 1);
    expect(t1).toContain('APPROVED FOR ISSUE BY EMERSONEIMS');
    expect(t1).toContain('approved by TEST APPROVER on 2026-11-21');
    expect(t1).toMatch(/not a registered engineer's certification/);
    expect(t1).not.toMatch(/\bcertified\b/i);
    const doc = await pdfjs.getDocument({ data: pdf.slice() }).promise;
    for (let k = 2; k <= doc.numPages; k++) expect(await pageText(pdf, k), `page ${k} banner`).toContain('APPROVED FOR ISSUE BY EMERSONEIMS');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await proposalToXlsx(p)) as unknown as ArrayBuffer);
    const sum = wb.worksheets[0];
    expect(String(sum.getRow(2).getCell(1).value)).toBe('APPROVED FOR ISSUE BY EMERSONEIMS');
  });

  it('a professional reviewer approval still prints FOR ISSUE with the registration; unapproved stays DRAFT', async () => {
    const t = await pageText(proposalToPdf(approved(ENGINEER)), 1);
    expect(t).toContain('FOR ISSUE');
    expect(t).not.toContain('EMERSONEIMS');
    expect(t).toContain('TEST-REG-0001');
    const draft = await pageText(proposalToPdf(buildProposal(input(), null)), 1);
    expect(draft).toContain('DRAFT: NOT FOR ISSUE');
  });
});
