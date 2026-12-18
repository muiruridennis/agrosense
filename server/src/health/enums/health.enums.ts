// health/enums/health.enums.ts

// ─── ALERTS ─────────────────────────────────────────────────────────────

/** Urgency of CHECKING — never a statement about disease likelihood. */
export enum AlertSeverity {
  INFO = 'info', // worth a look
  WARNING = 'warning', // check today
  URGENT = 'urgent', // contact a vet today
}

export enum AlertStatus {
  ACTIVE = 'active',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved', // condition cleared (auto) or closed out manually
  DISMISSED = 'dismissed', // human decided it's noise — reason required
  CONVERTED = 'converted', // became a HealthIncident
}

export const OPEN_ALERT_STATUSES = [
  AlertStatus.ACTIVE,
  AlertStatus.ACKNOWLEDGED,
] as const;

export enum AlertRuleKey {
  MORTALITY_SPIKE = 'mortality_spike',
  MORTALITY_TREND = 'mortality_trend',
  FEED_DROP = 'feed_drop',
  WATER_DROP = 'water_drop',
  EGG_DROP = 'egg_drop',
  SICK_RATIO = 'sick_ratio',
  COMPOUND_SIGNALS = 'compound_signals',
  MISSING_RECORDS = 'missing_records',
}

// ─── INCIDENTS ──────────────────────────────────────────────────────────

export enum IncidentStatus {
  SUSPECTED = 'suspected',
  INVESTIGATING = 'investigating',
  CONFIRMED = 'confirmed',
  RULED_OUT = 'ruled_out',
  TREATING = 'treating',
  RECOVERING = 'recovering',
  CLOSED = 'closed',
}

export enum IncidentSeverity {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
}

/** What the farmer SUSPECTS the problem looks like. Not a diagnosis. */
export enum SuspectedCategory {
  RESPIRATORY = 'respiratory',
  DIGESTIVE = 'digestive',
  NEUROLOGICAL = 'neurological',
  SUDDEN_DEATHS = 'sudden_deaths',
  PRODUCTION_DROP = 'production_drop',
  SKIN_OR_FEATHERS = 'skin_or_feathers',
  MANAGEMENT_OR_ENVIRONMENT = 'management_or_environment',
  UNKNOWN = 'unknown',
}

/** A confirmed diagnosis must come from someone accountable. */
export enum DiagnosisSourceType {
  VETERINARIAN = 'veterinarian',
  LABORATORY = 'laboratory',
  PARAPROFESSIONAL = 'paraprofessional',
}

export enum IncidentEventType {
  OPENED = 'opened',
  NOTE = 'note',
  VET_CONTACTED = 'vet_contacted',
  STATUS_CHANGED = 'status_changed',
  SCOPE_ADDED = 'scope_added',
  ALERT_LINKED = 'alert_linked',
  DIAGNOSIS_RECORDED = 'diagnosis_recorded',
  TASK_CREATED = 'task_created',
  TASK_UPDATED = 'task_updated',
  TREATMENT_STARTED = 'treatment_started',
  TREATMENT_ENDED = 'treatment_ended',
  CLOSED = 'closed',
  REOPENED = 'reopened',
}

export enum TaskStatus {
  OPEN = 'open',
  DONE = 'done',
  CANCELLED = 'cancelled',
}

// ─── OBSERVATIONS ───────────────────────────────────────────────────────

export enum MortalityCause {
  SUSPECTED_DISEASE = 'suspected_disease',
  HEAT_STRESS = 'heat_stress',
  PREDATOR = 'predator',
  INJURY_OR_ACCIDENT = 'injury_or_accident',
  WEAK_CHICKS = 'weak_chicks',
  FEED_OR_WATER_FAILURE = 'feed_or_water_failure',
  OTHER = 'other',

  // "unknown" is deliberately not a value: it is whatever part of
  // mortalityCount is NOT broken down. Fewer taps for a busy worker.
}

/** Observed SIGNS — what a worker can see — never disease names. */
export enum SymptomTag {
  LETHARGY = 'lethargy',
  HUDDLING = 'huddling',
  REDUCED_APPETITE = 'reduced_appetite',
  REDUCED_WATER_INTAKE = 'reduced_water_intake',
  COUGHING_OR_SNEEZING = 'coughing_or_sneezing',
  GASPING = 'gasping',
  NASAL_OR_EYE_DISCHARGE = 'nasal_or_eye_discharge',
  SWOLLEN_HEAD_OR_FACE = 'swollen_head_or_face',
  ABNORMAL_DROPPINGS = 'abnormal_droppings',
  BLOODY_DROPPINGS = 'bloody_droppings',
  TREMORS_OR_TWISTED_NECK = 'tremors_or_twisted_neck',
  LAMENESS_OR_PARALYSIS = 'lameness_or_paralysis',
  RUFFLED_FEATHERS = 'ruffled_feathers',
  SKIN_LESIONS = 'skin_lesions',
  SOFT_OR_MISSHAPEN_EGGS = 'soft_or_misshapen_eggs',
}

// ─── TREATMENTS ─────────────────────────────────────────────────────────

export enum TreatmentStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  STOPPED = 'stopped',
}

export enum TreatmentRoute {
  DRINKING_WATER = 'drinking_water',
  FEED = 'feed',
  INJECTION = 'injection',
  SPRAY = 'spray',
  ORAL = 'oral',
  TOPICAL = 'topical',
  OTHER = 'other',
}

export enum PrescriberType {
  VETERINARIAN = 'veterinarian',
  PARAPROFESSIONAL = 'paraprofessional',
  AGROVET_ADVICE = 'agrovet_advice',
  SELF_UNVERIFIED = 'self_unverified',
}

/** Prescriber types that count as a professional decision. */
export const PROFESSIONAL_PRESCRIBERS: readonly PrescriberType[] = [
  PrescriberType.VETERINARIAN,
  PrescriberType.PARAPROFESSIONAL,
];

// ─── NOTIFICATIONS ──────────────────────────────────────────────────────

export enum HealthNotificationType {
  ALERT = 'HEALTH_ALERT',
  INCIDENT_OPENED = 'HEALTH_INCIDENT_OPENED',
  TASK_ASSIGNED = 'HEALTH_TASK_ASSIGNED',
}

export const HEALTH_ALERT_REFERENCE_TYPE = 'health_alert';
export const HEALTH_INCIDENT_REFERENCE_TYPE = 'health_incident';
export const HEALTH_TASK_REFERENCE_TYPE = 'health_task';