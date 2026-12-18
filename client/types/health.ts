// types/health.ts
//
// Frontend types for the health module. These mirror the WIRE shape
// returned by the backend (not the entity shape). Fields like `evidence`
// are intentionally loosely typed because they vary by ruleKey and the
// frontend never needs them at compile time — only at render time inside
// the alert detail page.

// ─── Enums (mirror backend enums) ─────────────────────────────────────

export type AlertSeverity = "info" | "warning" | "urgent";

export type AlertStatus =
  | "active"
  | "acknowledged"
  | "resolved"
  | "dismissed"
  | "converted";

export type AlertRuleKey =
  | "mortality_spike"
  | "mortality_trend"
  | "feed_drop"
  | "water_drop"
  | "egg_drop"
  | "sick_ratio"
  | "compound_signals"
  | "missing_records";

export type IncidentStatus =
  | "suspected"
  | "investigating"
  | "confirmed"
  | "ruled_out"
  | "treating"
  | "recovering"
  | "closed";

export type IncidentSeverity = "low" | "moderate" | "high";

export type SuspectedCategory =
  | "respiratory"
  | "digestive"
  | "neurological"
  | "sudden_deaths"
  | "production_drop"
  | "skin_or_feathers"
  | "management_or_environment"
  | "unknown";

export type TaskStatus = "open" | "done" | "cancelled";

export type TreatmentStatus = "active" | "completed" | "stopped";

export type TreatmentRoute =
  | "drinking_water"
  | "feed"
  | "injection"
  | "spray"
  | "oral"
  | "topical"
  | "other";

export type PrescriberType =
  | "veterinarian"
  | "paraprofessional"
  | "agrovet_advice"
  | "self_unverified";

export type DiagnosisSourceType =
  | "veterinarian"
  | "laboratory"
  | "paraprofessional";

export type MortalityCause =
  | "suspected_disease"
  | "heat_stress"
  | "predator"
  | "injury_or_accident"
  | "weak_chicks"
  | "feed_or_water_failure"
  | "other";

export type SymptomTag =
  | "lethargy"
  | "huddling"
  | "reduced_appetite"
  | "reduced_water_intake"
  | "coughing_or_sneezing"
  | "gasping"
  | "nasal_or_eye_discharge"
  | "swollen_head_or_face"
  | "abnormal_droppings"
  | "bloody_droppings"
  | "tremors_or_twisted_neck"
  | "lameness_or_paralysis"
  | "ruffled_feathers"
  | "skin_lesions"
  | "soft_or_misshapen_eggs";

// ─── Nested shapes ────────────────────────────────────────────────────

export interface HealthFlockRef {
  id: string;
  name: string | null;
  displayName: string;
  type: string;
  house: { id: string; name: string } | null;
}

export interface AlertExplanation {
  otherCauses: string[];
  suggestedChecks: string[];
  vetPrompt: string;
  reviewStatus: "DRAFT_NOT_VET_REVIEWED" | "VET_REVIEWED";
  notifiableDiseaseNotice: string | null;
}

// ─── Alerts ───────────────────────────────────────────────────────────

export interface HealthAlert {
  id: string;
  flockId: string;
  flock: HealthFlockRef | null;
  ruleKey: AlertRuleKey;
  ruleVersion: number;
  severity: AlertSeverity;
  status: AlertStatus;
  isShadow: boolean;
  title: string;
  summary: string;
  firstSeenOn: string;
  lastSeenOn: string;
  occurrences: number;
  evidence: Record<string, unknown>;
  lastEvidence: Record<string, unknown> | null;
  explanation: AlertExplanation;
  acknowledgedAt: string | null;
  acknowledgedById: string | null;
  acknowledgedBy?: UserReference | null;
  resolvedAt: string | null;
  resolutionType: string | null;
  dismissedAt: string | null;
  dismissReason: string | null;
  incidentId: string | null;
  createdAt: string;
}

export interface AlertListPayload {
  data: HealthAlert[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AlertSeverityCounts {
  urgent: number;
  warning: number;
  info: number;
  total: number;
}

// ─── Incidents ────────────────────────────────────────────────────────

export interface IncidentFlockRef {
  id: string;
  name: string | null;
  displayName: string;
  type: string;
  house: { id: string; name: string } | null;
}

export interface IncidentTask {
  id: string;
  incidentId: string;
  farmId: string;
  title: string;
  description: string | null;
  assignedToId: string | null;
  dueDate: string | null;
  status: TaskStatus;
  completedAt: string | null;
  completedById: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentDiagnosis {
  name: string;
  sourceType: DiagnosisSourceType;
  sourceName: string;
  recordedAt: string;
}

/**
 * List row shape — lighter than the full detail. `GET /health/incidents`.
 */
export interface HealthIncident {
  id: string;
  title: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  suspectedCategory: SuspectedCategory;
  createdAt: string;
  updatedAt: string;
  flocks: IncidentFlockRef[];
}

/**
 * Detail shape — what `GET /health/incidents/:id` returns. Includes the
 * timeline, tasks, treatments, and diagnosis if recorded.
 */
export interface HealthIncidentDetail extends HealthIncident {
  description: string | null;
  originAlertId: string | null;
  openedById: string;
  diagnosis: IncidentDiagnosis | null;
  closedAt: string | null;
  closeOutcome: string | null;
  tasks: IncidentTask[];
  treatments: TreatmentCourse[];
  timeline: IncidentEvent[];
}

export interface IncidentEvent {
  id: string;
  incidentId: string;
  farmId: string;
  type:
    | "opened"
    | "note"
    | "vet_contacted"
    | "status_changed"
    | "scope_added"
    | "alert_linked"
    | "diagnosis_recorded"
    | "task_created"
    | "task_updated"
    | "treatment_started"
    | "treatment_ended"
    | "closed"
    | "reopened";
  message: string | null;
  data: Record<string, unknown> | null;
  actorId: string | null;
  actorName: string;
  createdAt: string;
}

export interface IncidentListPayload {
  data: HealthIncident[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Treatments ───────────────────────────────────────────────────────

export interface TreatmentCourse {
  id: string;
  farmId: string;
  flockId: string;
  incidentId: string | null;
  status: TreatmentStatus;
  productName: string;
  activeIngredient: string | null;
  dose: string | null;
  route: TreatmentRoute;
  startDate: string;
  endDate: string | null;
  birdsTreated: number | null;
  prescriberType: PrescriberType;
  prescriberName: string | null;
  isVerified: boolean;
  eggWithdrawalEndsOn: string | null;
  meatWithdrawalEndsOn: string | null;
  withdrawalUnknown: boolean;
  noWithdrawalPeriod: boolean;
  withdrawalSource: string | null;
  outcome: string | null;
  stoppedReason: string | null;
  notes: string | null;
  recordedById: string;
  createdAt: string;
  updatedAt: string;
  flock?: {
    id: string;
    name: string | null;
    displayName: string;
    type: string;
    house?: { id: string; name: string } | null;
  } | null;
}

export interface TreatmentListPayload {
  data: TreatmentCourse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ─── Withdrawals (dashboard sidebar) ──────────────────────────────────

export interface FlockWithdrawalStatus {
  flockId: string;
  flockName: string;
  houseName: string | null;
  eggsBlockedUntil: string | null;
  meatBlockedUntil: string | null;
  hasUnknownWithdrawal: boolean;
  treatments: Array<{
    id: string;
    productName: string;
    eggWithdrawalEndsOn: string | null;
    meatWithdrawalEndsOn: string | null;
    withdrawalUnknown: boolean;
  }>;
}

// ─── Observations (on daily records) ──────────────────────────────────

export interface MortalityBreakdownItem {
  cause: MortalityCause;
  count: number;
}

export interface HealthObservation {
  exists: boolean;
  id: string | null;
  flockId: string;
  flockRecordId: string;
  symptomTags: SymptomTag[];
  behaviourNotes: string | null;
  photoUrls: string[];
  mortalityBreakdown: MortalityBreakdownItem[];
  unknownCauseCount: number;
  consistent: boolean;
  updatedAt: string | null;
}

// ─── Overview (dashboard) ─────────────────────────────────────────────

export interface MissingFlockRef {
  flockId: string;
  displayName: string;
  house: { id: string; name: string };
}

export interface HealthOverview {
  date: string;
  alerts: {
    counts: AlertSeverityCounts;
    shadowCount: AlertSeverityCounts;
    top: HealthAlert[];
  };
  incidents: {
    counts: {
      open: number;
      byStatus: Partial<Record<IncidentStatus, number>>;
    };
    recent: HealthIncident[];
  };
  withdrawals: FlockWithdrawalStatus[];
  missingRecords: {
    activeFlocks: number;
    loggedCount: number;
    missing: MissingFlockRef[];
  };
}

export interface UserReference {
  id: string;
  name: string;
}
