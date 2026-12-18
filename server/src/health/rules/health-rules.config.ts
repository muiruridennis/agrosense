// health/rules/health-rules.config.ts
//
// ╔══════════════════════════════════════════════════════════════════════╗
// ║  THESE NUMBERS ARE STILL UNVALIDATED STARTING POINTS.                ║
// ║  What changed in v2 is the SHAPE of the mortality and sick rules     ║
// ║  (see below) — chosen by simulation, not by clinical evidence.       ║
// ║  Nothing here has been reviewed by a vet or tuned on real Kenyan     ║
// ║  flocks. Keep HEALTH_ALERTS_MODE=shadow until both have happened.    ║
// ╚══════════════════════════════════════════════════════════════════════╝
//
// HOW THE MORTALITY RULE DECIDES (v2)
//   "usual" = this flock's own average deaths per day over the last 7 days,
//             never below a small floor (so a flock with a perfect week isn't
//             treated as "any death is a shock").
//   It fires only when ALL THREE are true:
//      1. at least `minDeaths` birds died,
//      2. that is at least `minRatio` × usual,
//      3. the chance of that happening by luck is below `alpha`.
//   It looks at today AND at the last 3 days together (a small flock can
//   lose birds steadily and never have one dramatic day).
//
// THE ONE DIAL THAT MATTERS: `alpha`.
//   Simulated healthy flocks of ~1,500 birds, alpha = 0.5%  →  about 2–6 false
//   alerts a year per flock (≈ one a quarter). alpha = 1% catches a little
//   more, with a few more false alerts. Tune it from SHADOW data, not by feel.
//
// THE ONE ASSUMPTION TO MEASURE: `dispersion` (how noisy daily counts are).
//   4 is a cautious guess. If real counts are steadier, raise it and the rule
//   becomes more sensitive; if noisier, lower it. Estimate it from real flocks.

/** Bump when any rule's logic or thresholds change; stored on each alert. */
export const RULESET_VERSION = 2;

export interface RuleConfig {
  /** Days of history that form a flock's own baseline. */
  baselineDays: number;
  /** Fewer prior days than this = baseline is "insufficient". */
  minBaselineDays: number;
  /** Latest record older than this (days before asOf) = stale, skip signal rules. */
  staleAfterDays: number;
  /** Consecutive fully-elapsed days with no record before MISSING_RECORDS fires. */
  missingDaysThreshold: number;
  /** Clear for this many days before an open alert auto-resolves. */
  autoResolveClearDays: number;
  mortality: {
    /** Fewer deaths than this in a window never fire, however unusual. */
    minDeaths: number;
    /** …and it must be at least this many TIMES the flock's usual. */
    minRatio: number;
    /** Fire only if the chance of this by luck is below this (0.005 = 1 in 200). */
    alpha: number;
    /** URGENT also needs this multiple of usual… */
    urgentRatio: number;
    /** …and a chance by luck below this. */
    urgentAlpha: number;
    /** Usual deaths never counted as below this share of the flock per day. */
    floorRatePerDay: number;
    /** Day-to-day noise in counts. Higher = steadier = more sensitive. */
    dispersion: number;
    /**
     * A flock with too little history has no "usual". Only an unmistakably
     * large single day fires: this share of the flock dead in one day.
     */
    newFlockCatastropheRate: number;
  };
  feed: { dropFraction: number; minBaselineGramsPerBird: number };
  water: { dropFraction: number };
  eggs: { dropFraction: number; minBaselineHenDay: number };
  sick: {
    /** Absolute minimum sick birds to consider (tiny flocks)… */
    minSick: number;
    /** …and at least this share of the flock (so big flocks aren't paged for 3 birds). */
    minSickRate: number;
    warningRatio: number;
    urgentRatio: number;
    /** Must be at least this multiple of the flock's usual sick count: a jump, not a steady level. */
    jumpRatio: number;
  };
  compound: {
    /** Independent signal families needed for a compound alert (needs one strong one). */
    minFamilies: number;
    /** At this many families the compound alert is URGENT. */
    urgentFamilies: number;
  };
}

export const DEFAULT_RULE_CONFIG: RuleConfig = {
  baselineDays: 7,
  minBaselineDays: 5,
  staleAfterDays: 2,
  missingDaysThreshold: 2,
  autoResolveClearDays: 2,
  mortality: {
    minDeaths: 2,
    minRatio: 2,
    alpha: 0.005,
    urgentRatio: 4,
    urgentAlpha: 0.0001,
    floorRatePerDay: 0.0002,
    dispersion: 4,
    newFlockCatastropheRate: 0.01,
  },
  // Feed and water alone are weak evidence (delivery, weather, feeders…), so
  // on their own they raise INFO only — which never notifies anyone. That is
  // what makes it cheap to keep these thresholds sensitive.
  feed: { dropFraction: 0.1, minBaselineGramsPerBird: 5 },
  water: { dropFraction: 0.15 },
  // 0.4: only a flock genuinely in lay has a "drop" worth reporting.
  eggs: { dropFraction: 0.1, minBaselineHenDay: 0.4 },
  sick: {
    minSick: 2,
    minSickRate: 0.005,
    warningRatio: 0.02,
    urgentRatio: 0.05,
    jumpRatio: 1.5,
  },
  compound: { minFamilies: 2, urgentFamilies: 3 },
};

export type AlertsMode = 'shadow' | 'live';

/** Shadow unless explicitly switched on. */
export function getAlertsMode(): AlertsMode {
  return process.env.HEALTH_ALERTS_MODE === 'live' ? 'live' : 'shadow';
}

/** Placeholder until timezone is a per-farm setting. */
export function getFarmTimezone(): string {
  return process.env.FARM_TIMEZONE || 'Africa/Nairobi';
}