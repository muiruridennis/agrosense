// flock-records/enums/record-status.enum.ts

/**
 * draft      → submit()        → submitted
 * submitted  → review(approve) → approved   (terminal — population applied here)
 * submitted  → review(flag)    → flagged
 * flagged    → edit()          → draft      (automatic — an edited record needs review again)
 */
export enum RecordStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  APPROVED = 'approved',
  FLAGGED = 'flagged',
}
