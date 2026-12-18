// lib/utils/flockLifecycle.ts

import type { Flock } from "@/app/dashboard/farms/[farmId]/lib/types";

export type FlockPhase =
  | "brooding"
  | "growing"
  | "finishing"
  | "pre-lay"
  | "peak-lay"
  | "post-peak"
  | "unknown";

export interface FlockLifecycle {
  /** Total age in days (placement age + time since placement). */
  ageDays: number;
  /** Age in weeks (for layers this is what farmers use). */
  ageWeeks: number;
  /** Day of cycle (ageDays for broilers; ageWeeks for layers). */
  displayAge: string;
  /** Phase label. */
  phase: FlockPhase;
  /** Human-readable phase label. */
  phaseLabel: string;
  /** Optional progress bar data. Only present when a cycle standard exists. */
  progress: { current: number; total: number; percent: number } | null;
  /** Human-readable next milestone (if derivable). */
  nextMilestone: string | null;
}

/** Standard cycle lengths by flock type (days). */
const BROILER_CYCLE_DAYS = 47;
const LAYER_CYCLE_DAYS = 500; // ~72 weeks

/** Cycle length in days for a flock type. */
function cycleLength(type: string): number | null {
  const t = type?.toLowerCase();
  if (t === "broiler") return BROILER_CYCLE_DAYS;
  if (t === "layer") return LAYER_CYCLE_DAYS;
  return null;
}

/** Compute the age in days for a flock. */
export function computeAgeDays(flock: Flock, now = new Date()): number {
  if (!flock.placementDate) return 0;
  const placed = new Date(flock.placementDate);
  const placedAtAge = (flock.ageAtPlacementWeeks ?? 0) * 7;
  const daysSincePlacement = Math.floor(
    (now.getTime() - placed.getTime()) / 86_400_000,
  );
  return Math.max(0, placedAtAge + daysSincePlacement);
}

/** Determine the phase for a flock based on its type and age. */
function computePhase(type: string, ageDays: number): FlockPhase {
  const t = type?.toLowerCase();

  if (t === "broiler") {
    if (ageDays <= 10) return "brooding";
    if (ageDays <= 30) return "growing";
    return "finishing";
  }

  if (t === "layer") {
    const weeks = ageDays / 7;
    if (weeks < 18) return "growing";
    if (weeks < 22) return "pre-lay";
    if (weeks < 40) return "peak-lay";
    return "post-peak";
  }

  return "unknown";
}

const PHASE_LABEL: Record<FlockPhase, string> = {
  brooding: "Brooding",
  growing: "Growing",
  finishing: "Finishing",
  "pre-lay": "Pre-lay",
  "peak-lay": "Peak lay",
  "post-peak": "Post-peak",
  unknown: "—",
};

const PHASE_BLURB: Record<FlockPhase, string> = {
  brooding: "Under brooder — maintaining warmth and starter feed.",
  growing: "Rapid growth phase — monitoring feed conversion.",
  finishing: "Approaching harvest weight.",
  "pre-lay": "Point of lay approaching. Prepare nests and layer feed.",
  "peak-lay": "Peak production window. Monitor egg quality.",
  "post-peak": "Production gradually declining. Review economics.",
  unknown: "—",
};

export function computeLifecycle(
  flock: Flock,
  now = new Date(),
): FlockLifecycle {
  const ageDays = computeAgeDays(flock, now);
  const ageWeeks = Math.floor(ageDays / 7);
  const type = flock.type ?? "unknown";
  const phase = computePhase(type, ageDays);
  const total = cycleLength(type);

  const isBroiler = type.toLowerCase() === "broiler";
  const displayAge = isBroiler ? `Day ${ageDays}` : `Week ${ageWeeks}`;

  const progress = total
    ? {
        current: ageDays,
        total,
        percent: Math.min(100, Math.round((ageDays / total) * 100)),
      }
    : null;

  return {
    ageDays,
    ageWeeks,
    displayAge,
    phase,
    phaseLabel: PHASE_LABEL[phase],
    progress,
    nextMilestone: isBroiler
      ? total
        ? `Harvest in ${Math.max(0, total - ageDays)} days`
        : null
      : null,
  };
}

export function phaseBlurb(phase: FlockPhase): string {
  return PHASE_BLURB[phase];
}
