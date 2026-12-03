/**
 * The professional reviewer workflow (management approval item 2) does not exist yet.
 * Review finding 2 (2026-12-03): until it does, no customer-side data (browser storage,
 * a project file, a form) can produce a verified or "Professionally assessed" review,
 * whatever flag it carries. Switching this on needs the authenticated reviewer path,
 * credential verification and a separate management decision.
 */
export const REVIEWER_WORKFLOW_AVAILABLE = false as const;

/** A review flag from customer-side data counts only once the reviewer workflow exists. */
export function reviewCounts(flag: unknown): boolean {
  return REVIEWER_WORKFLOW_AVAILABLE && flag === true;
}
