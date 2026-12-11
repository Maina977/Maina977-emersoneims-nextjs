/**
 * Appointed-reviewer register for Building Suite Pro professional review (Stage 7, 2026-12-11).
 *
 * EMPTY BY MANAGEMENT DECISION: professional review stays disabled until management
 * appoints a reviewer. While this list has no active entry, every review record is
 * refused and every export remains a draft.
 *
 * To appoint (management only):
 *   1. Check the reviewer's identity and registration with their professional body.
 *   2. The reviewer creates a key pair in their own browser (Professional review panel,
 *      "Set up reviewer key", shown only once the register is active, or with
 *      lib/qs/review newReviewerKeys) and sends the PUBLIC key only.
 *   3. Add an entry here in a reviewed commit, with the appointment date. Releases follow
 *      the normal gate.
 * To withdraw: set status 'withdrawn' and the date. Every seal by that reviewer is then
 * refused, so a withdrawn reviewer cannot backdate a seal.
 */
import type { Reviewer } from './review';

export const APPOINTED_REVIEWERS: Reviewer[] = [];
