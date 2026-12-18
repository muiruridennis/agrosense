// app/dashboard/farms/[farmId]/flocks/capabilities.ts

/* ═══════════════════════════════════════════════════════════════
   FLOCK CAPABILITIES — frontend mirror of the backend enum.

   The backend rejects records that don't match a flock's
   capabilities. This file mirrors that contract so the UI can
   hide invalid options instead of letting the user hit a 400.

   If the backend's FLOCK_CAPABILITIES map changes, this file
   must change with it. It is the single source of truth on the
   frontend.
   ═══════════════════════════════════════════════════════════════ */

export type FlockType = "layers" | "broilers" | "kienyeji" | "breeders";

export type FlockStatus = "active" | "closed" | "suspended";

export type FlockStage =
  | "placed"
  | "brooding"
  | "growing"
  | "laying_peak"
  | "laying_decline"
  | "harvest_ready"
  | "depleted"
  | "closed";

export type FlockCapability =
  | "egg_production"
  | "growth_tracking"
  | "feed_efficiency"
  | "reproductive_tracking";

/* ── Capabilities per flock type ──────────────────────────── */

const FLOCK_CAPABILITIES: Record<FlockType, FlockCapability[]> = {
  layers: ["egg_production", "growth_tracking"],
  broilers: ["growth_tracking"],
  kienyeji: ["egg_production", "growth_tracking"],
  breeders: [],
};

/* ── Public helpers ───────────────────────────────────────── */

export function getCapabilities(
  type: string | undefined | null,
): FlockCapability[] {
  if (!type) return [];
  return FLOCK_CAPABILITIES[type as FlockType] ?? [];
}

export function hasCapability(
  type: string | undefined | null,
  capability: FlockCapability,
): boolean {
  return getCapabilities(type).includes(capability);
}

/* ── Stages per flock type ─────────────────────────────────
   Every flock shares: placed, brooding, growing, closed.
   Layers/kienyeji also get laying_peak/laying_decline/depleted.
   Broilers also get harvest_ready. */

const COMMON_STAGES: FlockStage[] = ["placed", "brooding", "growing"];

const CLOSED_STAGE: FlockStage = "closed";

const TYPE_STAGES: Record<FlockType, FlockStage[]> = {
  layers: [
    ...COMMON_STAGES,
    "laying_peak",
    "laying_decline",
    "depleted",
    CLOSED_STAGE,
  ],
  kienyeji: [
    ...COMMON_STAGES,
    "laying_peak",
    "laying_decline",
    "depleted",
    CLOSED_STAGE,
  ],
  broilers: [...COMMON_STAGES, "harvest_ready", CLOSED_STAGE],
  breeders: [...COMMON_STAGES, CLOSED_STAGE],
};

export function getStagesForFlockType(
  type: string | undefined | null,
): FlockStage[] {
  if (!type) return [...COMMON_STAGES, CLOSED_STAGE];
  return TYPE_STAGES[type as FlockType] ?? [...COMMON_STAGES, CLOSED_STAGE];
}

/* ── Display labels ──────────────────────────────────────── */

export const STAGE_LABEL: Record<FlockStage, string> = {
  placed: "Placed",
  brooding: "Brooding",
  growing: "Growing",
  laying_peak: "Peak lay",
  laying_decline: "Declining lay",
  harvest_ready: "Harvest ready",
  depleted: "Depleted",
  closed: "Closed",
};

export const TYPE_LABEL: Record<FlockType, string> = {
  layers: "Layers",
  broilers: "Broilers",
  kienyeji: "Kienyeji",
  breeders: "Breeders",
};

export const STATUS_LABEL: Record<FlockStatus, string> = {
  active: "Active",
  closed: "Closed",
  suspended: "Suspended",
};
