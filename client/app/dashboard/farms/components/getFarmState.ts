// app/dashboard/farms/components/getFarmState.ts

export type FarmState = "not-evaluated" | "healthy" | "attention" | "critical";

export interface FarmStateInput {
  houseTotal: number;
  birdsActive: number;
  flockActive: number;
  /** Count of insights the backend produced for this farm. */
  insightCount: number;
  /** Count of insights flagged actionable. */
  actionable: number;
  /** Count of critical/high severity insights. */
  criticalInsights: number;
  /** Raw health string from backend ("healthy" | "watch" | "critical" | …). */
  health: string;
}
export interface FarmStateResult {
  state: FarmState;
  label: string;
  description: string;
}

/**
 * Classify a farm for the FarmCard.
 *
 * Rules (in priority order):
 *
 *   1. No active flock           → not-evaluated  (no production unit)
 *   2. Critical insight present  → critical
 *   3. Actionable insight present→ attention
 *   4. Backend says "watch"      → attention
 *   5. No insights produced yet  → not-evaluated  (can't claim healthy)
 *   6. Otherwise                 → healthy        (insights exist, none flagged)
 *
 * Note: rule 1 uses flockActive, not birdsActive. A farm with birds
 * but zero active flocks has no production unit — it should not be
 * called "healthy" even if the backend hasn't flagged anything.
 */
export function getFarmState(input: FarmStateInput): FarmStateResult {
  const { flockActive, insightCount, actionable, criticalInsights, health } =
    input;

  // 1. No active flock — no production unit to evaluate
  if (flockActive === 0) {
    return {
      state: "not-evaluated",
      label: "Not set up",
      description: "No active flock. Add a flock to start receiving insights.",
    };
  }

  // 2. Critical
  if (criticalInsights > 0 || health === "critical") {
    return {
      state: "critical",
      label: "Critical",
      description: "Critical issues require immediate review.",
    };
  }

  // 3. Attention — actionable insights exist
  if (actionable > 0 || health === "watch") {
    return {
      state: "attention",
      label: "Attention",
      description: "Some items need your attention.",
    };
  }

  // 4. Has an active flock but backend hasn't produced insights yet
  if (insightCount === 0) {
    return {
      state: "not-evaluated",
      label: "Not evaluated",
      description: "Add daily records to start receiving insights.",
    };
  }

  // 5. Healthy — earned
  return {
    state: "healthy",
    label: "Healthy",
    description: "All systems running normally.",
  };
}

export function getFarmStateDescription(state: FarmState): string {
  switch (state) {
    case "not-evaluated":
      return "No active flock. Add a flock to start receiving insights.";
    case "healthy":
      return "All indicators within normal range.";
    case "attention":
      return "Some items need your attention.";
    case "critical":
      return "Critical issues require immediate review.";
  }
}