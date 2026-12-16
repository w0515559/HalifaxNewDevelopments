/** Team-verified stage. Kept separate from HRM's verbatim status wording. */
export type Classification = "proposal" | "active";

/** A record as the app displays it, after loading and filtering. */
export interface DevelopmentRecord {
  id: string;
  coordinates: { lat: number; lng: number };
  /** Human-readable site location (FR-004). */
  location: string;
  /** Status wording exactly as reported by HRM (FR-005). Never rewritten or inferred. */
  reportedStatus: string;
  /** ISO date (YYYY-MM-DD) of the team's last completed check (FR-006). Null for sample records. */
  lastChecked: string | null;
  /** URL of the original HRM record for this development (FR-007). Null for sample records. */
  sourceUrl: string | null;
  /** Optional, source-supported details (FR-008). Absent keys are hidden in the panel. */
  name?: string;
  address?: string;
  description?: string;
  /** Team-verified classification from HRM evidence; drives the proposal notice (FR-009). */
  classification?: Classification;
  /** True only for fictional demo records. */
  isSample: boolean;
}

export interface PilotBoundary {
  name: string;
  south: number;
  west: number;
  north: number;
  east: number;
}

export type DataMode = "demo" | "verified";

export interface ExcludedRecord {
  id: string;
  reason: string;
}
