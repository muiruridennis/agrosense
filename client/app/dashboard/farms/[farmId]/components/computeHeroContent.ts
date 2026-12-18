// app/dashboard/farms/[farmId]/components/computeHeroContent.ts

import type { FarmState } from "./FarmStatusHero";

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

export type Lifecycle =
  | "SETUP_NO_HOUSES"
  | "SETUP_NO_FLOCKS"
  | "STARTING_UP"
  | "RUNNING";

export interface OperationalStatus {
  todayIncomplete: boolean;
  hasAttention: boolean;
  hasCritical: boolean;
  actionableCount: number;
  criticalCount: number;
  missingRecordCount: number;
  /** When exactly one flock is missing a record, its ID and name.
   *  Used to navigate directly rather than open a chooser. */
  soleMissingFlock: { id: string; name: string } | null;
}

export interface DataMaturity {
  recordDays: number;
  sufficient: boolean;
}

export interface HeroInput {
  lifecycle: Lifecycle;
  operational: OperationalStatus;
  maturity: DataMaturity;
  firstEmptyHouse: { id: string; name: string } | null;
  emptyHouseCount: number;
  topInsight: { title: string; flockName?: string | null } | null;
  informationalInsightCount: number;
}

/* ── Actions the hero can trigger ──────────────────────────── */

export type HeroAction =
  | { kind: "navigate"; href: string }
  | { kind: "openCreateHouse" }
  | { kind: "openCreateFlock"; houseId: string }
  | { kind: "openRecordChooser" };

export interface HeroCta {
  label: string;
  action: HeroAction;
}

export interface HeroContent {
  statusChip: { label: string; tone: FarmState };
  headline: string;
  subline: string;
  primaryCta?: HeroCta;
  secondaryLink?: { label: string; href: string };
}

/* ═══════════════════════════════════════════════════════════════
   PRIORITY FUNCTION
   ═══════════════════════════════════════════════════════════════ */

export function computeHeroContent(input: HeroInput): HeroContent {
  const {
    lifecycle,
    operational,
    maturity,
    firstEmptyHouse,
    emptyHouseCount,
    topInsight,
    informationalInsightCount,
  } = input;

  /* ── 1. No houses ────────────────────────────────────────── */
  if (lifecycle === "SETUP_NO_HOUSES") {
    return {
      statusChip: { label: "Setup", tone: "setup" },
      headline: "Set up your farm",
      subline:
        "A farm needs houses before it can hold flocks. Create your first house to get started.",
      primaryCta: {
        label: "Create your first house",
        action: { kind: "openCreateHouse" },
      },
    };
  }

  /* ── 2. Houses but no flocks ─────────────────────────────── */
  if (lifecycle === "SETUP_NO_FLOCKS") {
    const headline =
      emptyHouseCount === 1
        ? "Add a flock to your house"
        : "Add flocks to your houses";

    const subline =
      emptyHouseCount === 1
        ? "1 house is ready. Add a flock to start tracking production."
        : `${emptyHouseCount} houses are ready. Add a flock to start tracking production.`;

    return {
      statusChip: { label: "Setup", tone: "setup" },
      headline,
      subline,
      primaryCta: firstEmptyHouse
        ? {
            label: `Add flock to ${firstEmptyHouse.name}`,
            action: {
              kind: "openCreateFlock",
              houseId: firstEmptyHouse.id,
            },
          }
        : undefined,
    };
  }

  /* ── 3. Critical ─────────────────────────────────────────── */
  if (operational.hasCritical) {
    const n = operational.criticalCount;
    const headline =
      n === 1
        ? "1 critical issue needs attention"
        : `${n} critical issues need attention`;

    return {
      statusChip: { label: "Critical", tone: "critical" },
      headline,
      subline: buildInsightSubline(topInsight, "Immediate review required."),
      primaryCta: {
        label: "Review issues",
        action: { kind: "navigate", href: "/insights" },
      },
    };
  }

  /* ── 4. Attention ────────────────────────────────────────── */
  if (operational.hasAttention) {
    const n = operational.actionableCount;
    const headline =
      n === 1 ? "1 item needs your review" : `${n} items need your review`;

    return {
      statusChip: { label: "Attention", tone: "attention" },
      headline,
      subline: buildInsightSubline(
        topInsight,
        "Some operational items need attention.",
      ),
      primaryCta: {
        label: "Review",
        action: { kind: "navigate", href: "/insights" },
      },
    };
  }

  /* ── 5. Today's records incomplete ───────────────────────── */
  if (operational.todayIncomplete) {
    const n = operational.missingRecordCount;
    const headline = "Record today's activity";
    const subline =
      n === 1
        ? "1 flock still needs today's record."
        : `${n} flocks still need today's records.`;

    // One flock missing → navigate directly. Multiple → open chooser.
    const cta: HeroCta =
      n === 1 && operational.soleMissingFlock
        ? {
            label: "Record today",
            action: {
              kind: "navigate",
              href: `/flocks/${operational.soleMissingFlock.id}/records/new`, // ← /records/new
            },
          }
        : {
            label: n === 1 ? "Record today" : `Record for ${n} flocks`,
            action: { kind: "openRecordChooser" },
          };

    return {
      statusChip: { label: "Today", tone: "starting" },
      headline,
      subline,
      primaryCta: cta,
    };
  }

  /* ── 6. Starting up ──────────────────────────────────────── */
  if (lifecycle === "STARTING_UP" || !maturity.sufficient) {
    const days = maturity.recordDays;
    const subline =
      days === 0
        ? "Log your first records to unlock insights and trends."
        : days === 1
          ? "1 day of records. Insights will appear once enough data is available."
          : `${days} days of records. Insights will appear once enough data is available.`;

    return {
      statusChip: { label: "Starting up", tone: "starting" },
      headline: "Farm is starting up",
      subline,
    };
  }

  /* ── 7. Running ──────────────────────────────────────────── */
  const informational = informationalInsightCount;
  const subline =
    informational > 0
      ? informational === 1
        ? "1 insight reviewed, no action needed."
        : `${informational} insights reviewed, no action needed.`
      : "All key indicators are within normal range.";

  return {
    statusChip: { label: "Healthy", tone: "healthy" },
    headline: "Farm is performing well",
    subline,
    secondaryLink:
      informational > 0
        ? { label: "View all insights", href: "/insights" }
        : undefined,
  };
}

/* ── Subline helper ──────────────────────────────────────── */

function buildInsightSubline(
  topInsight: HeroInput["topInsight"],
  fallback: string,
): string {
  if (!topInsight) return fallback;
  if (topInsight.flockName) {
    return `${topInsight.title} — ${topInsight.flockName}`;
  }
  return topInsight.title;
}
