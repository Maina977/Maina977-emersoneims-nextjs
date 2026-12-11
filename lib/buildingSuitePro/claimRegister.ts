/**
 * Building Suite Pro: register of the regulations and standards the tools rely on (Stage 8 follow-up,
 * 2026-12-11; directive row 10 "Regulation").
 *
 * One row per instrument actually used in the code, with the issuing authority, the edition used,
 * what was checked and when, whether it binds (a regulation) or advises (a guideline, or a design
 * standard that applies only where the contract or the approving authority adopts it), and where the
 * tool uses it. Rows are taken from the modules that cite them (lib/flood/riparianLaw.ts,
 * lib/qs/rebar.ts); nothing here is cited that the tools do not use.
 */
export type Binding = 'Mandatory (regulation)' | 'Advisory (planning guideline)' | 'Design standard (binding where the contract or approval adopts it)';

export interface RegisterRow {
  instrument: string;
  authority: string;
  edition: string;
  verified: string;
  binding: Binding;
  usedFor: string;
  module: string;
}

export const CLAIM_REGISTER_VERSION = 'claim-register 1.0.0 (2026-12-11)';

export const CLAIM_REGISTER: readonly RegisterRow[] = [
  {
    instrument: 'Water (Resources) Regulations, 2025',
    authority: 'Made under the Water Act, 2016; administered by the Water Resources Authority',
    edition: 'Legal Notice 58 of 2025, Kenya Gazette Supplement No. 34, 7 March 2025 (revokes the 2021 Regulations, reg. 138)',
    verified: 'Regulations 91–93 and the Fifth Schedule, Part 1, read from the primary text on 2026-12-11',
    binding: 'Mandatory (regulation)',
    usedFor: 'Riparian reserve next to watercourses, lakes, springs and the ocean, and the activities proscribed on it',
    module: 'Flood and riparian check',
  },
  {
    instrument: 'Survey Regulations, 1994',
    authority: 'Made under the Survey Act (Cap. 299); Director of Surveys',
    edition: 'L.N. 168/1994, revised 2010 text; the 2024 amendment (L.N. 71/2024) changes fees only',
    verified: 'Regulations 110–112 read from the primary text on 2026-12-11',
    binding: 'Mandatory (regulation)',
    usedFor: 'Government reservations along the coast, tidal rivers and lakes when land is surveyed',
    module: 'Flood and riparian check',
  },
  {
    instrument: 'Environmental Management and Co-ordination (Wetlands, River Banks, Lake Shores and Sea Shore Management) Regulations, 2009',
    authority: 'Made under the Environmental Management and Co-ordination Act; NEMA',
    edition: 'L.N. 19/2009, revised 2012',
    verified: 'Regulations 2, 17(b) and 21 read from the primary text on 2026-12-11. They define a river bank but set no reserve width',
    binding: 'Mandatory (regulation)',
    usedFor: 'Definition of a river bank; the tool does not take a reserve width from these Regulations',
    module: 'Flood and riparian check',
  },
  {
    instrument: 'Physical and Land Use Planning Handbook',
    authority: 'State Department for Lands and Physical Planning',
    edition: 'Final, December 2025',
    verified: 'Section 5.3.1 read on 2026-12-11',
    binding: 'Advisory (planning guideline)',
    usedFor: 'Planning guideline reserves for rivers, lakes and the ocean, shown beside the regulation and never in place of it',
    module: 'Flood and riparian check',
  },
  {
    instrument: 'EN 1992-1-1 (Eurocode 2: Design of concrete structures, general rules)',
    authority: 'CEN (European Committee for Standardization)',
    edition: 'EN 1992-1-1:2004',
    verified: 'Table 8.1N minimum mandrel diameters and Figure 8.5 link-hook tails, pinned by hand-checked tests',
    binding: 'Design standard (binding where the contract or approval adopts it)',
    usedFor: 'Default minimum bend radius and the hook-tail warning in the bar schedule; lap lengths are taken from the drawings, not from the standard',
    module: 'Reinforcement (bar schedule)',
  },
  {
    instrument: 'BS 8666 (Scheduling, dimensioning, cutting and bending of steel reinforcement)',
    authority: 'BSI',
    edition: 'BS 8666:2020',
    verified: 'Shape-code cut-length expressions used by the schedule, pinned by hand-checked tests',
    binding: 'Design standard (binding where the contract or approval adopts it)',
    usedFor: 'Cut lengths by shape; the fabricator’s own BS 8666 schedule governs the cut list',
    module: 'Reinforcement (bar schedule)',
  },
  {
    instrument: 'BS 4449 and EN 10080 (steel for the reinforcement of concrete)',
    authority: 'BSI; CEN',
    edition: 'Edition not pinned: the tool uses only the preferred bar sizes and the nominal steel density',
    verified: 'Nominal density 7,850 kg/m³ (0.00785 kg/mm² per metre) checked against d²/162 in tests',
    binding: 'Design standard (binding where the contract or approval adopts it)',
    usedFor: 'Bar sizes offered and mass per metre',
    module: 'Reinforcement (bar schedule)',
  },
];
