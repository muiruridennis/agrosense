// health/rules/health-rules.ts   (ruleset v2)
//
// PURE rule evaluation: no Nest, no DB, no clock. Given a flock's daily
// points it says which rules fire and why. Everything stateful (dedupe,
// lifecycle, notification) lives in HealthAlertsService.

import { AlertRuleKey, AlertSeverity } from '../enums/health.enums';
import { addDays, daysBetween } from '../utils/dates';
import { DEFAULT_RULE_CONFIG, RuleConfig } from './health-rules.config';
import { negativeBinomialSurvival } from './health-stats';

/** One flock-day, built from SUBMITTED/APPROVED records only. */
export interface DailyPoint {
  date: string; // YYYY-MM-DD
  mortality: number;
  culling: number;
  sick: number;
  feedKg: number;
  waterLitres: number | null;
  eggs: number | null; // null = no egg collection recorded
  /** Estimated birds at the START of the day (see FlockSignalReader). */
  population: number;
  /** true when the record is SUBMITTED but not yet APPROVED. */
  unreviewed: boolean;
}

export interface RuleContext {
  flockId: string;
  flockType: string;
  placementDate: string; // YYYY-MM-DD
  asOf: string; // the farm's "today"
}

export type BaselineStrength = 'insufficient' | 'adequate';

export interface RuleResult {
  ruleKey: AlertRuleKey;
  severity: AlertSeverity;
  /** The date of the record that triggered (or `asOf` for missing-records). */
  triggerDate: string;
  observed: Record<string, number | string | null>;
  baseline: Record<string, number | string | null>;
  thresholds: Record<string, number>;
  dataQuality: {
    baselineDaysUsed: number;
    baselineStrength: BaselineStrength;
    triggerRecordUnreviewed: boolean;
  };
}

// ─── small stats helpers ────────────────────────────────────────────────
const mean = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const round = (n: number, dp = 4) => Number(n.toFixed(dp));

/** "1 in N" for display; capped so a vanishing chance reads as "over a million". */
const ONE_IN_CAP = 1_000_000;
const oneIn = (chance: number) =>
  chance <= 0 ? ONE_IN_CAP : Math.min(ONE_IN_CAP, Math.max(1, Math.round(1 / chance)));

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  [AlertSeverity.INFO]: 0,
  [AlertSeverity.WARNING]: 1,
  [AlertSeverity.URGENT]: 2,
};
export const severityRank = (s: AlertSeverity) => SEVERITY_RANK[s];

/** Signal "families": two rules in one family are one piece of evidence. */
const FAMILY: Partial<Record<AlertRuleKey, string>> = {
  [AlertRuleKey.MORTALITY_SPIKE]: 'mortality',
  [AlertRuleKey.MORTALITY_TREND]: 'mortality',
  [AlertRuleKey.FEED_DROP]: 'feed',
  [AlertRuleKey.WATER_DROP]: 'water',
  [AlertRuleKey.EGG_DROP]: 'eggs',
  [AlertRuleKey.SICK_RATIO]: 'sick',
};

/**
 * Feed and water move for many harmless reasons (a late delivery, a hot day,
 * a blocked drinker). Alone they are a nudge, never a page. Mortality, egg
 * production and sick birds are the direct signs, so they count as strong.
 */
const WEAK_FAMILIES = new Set(['feed', 'water']);

// ─── entry point ────────────────────────────────────────────────────────
export interface EvaluationOutcome {
  results: RuleResult[];
  /**
   * false when the flock's data was too old (or absent) for the signal
   * rules to say anything. The reconciler MUST NOT auto-resolve open
   * alerts in that case: "rule didn't fire" is not "condition cleared"
   * when the rule couldn't see.
   */
  signalRulesEvaluated: boolean;
  /** Date of the newest usable record, if any. */
  latestRecordDate: string | null;
}

export function evaluateRules(
  points: DailyPoint[],
  ctx: RuleContext,
  cfg: RuleConfig = DEFAULT_RULE_CONFIG,
): RuleResult[] {
  return evaluateRulesDetailed(points, ctx, cfg).results;
}

export function evaluateRulesDetailed(
  points: DailyPoint[],
  ctx: RuleContext,
  cfg: RuleConfig = DEFAULT_RULE_CONFIG,
): EvaluationOutcome {
  const results: RuleResult[] = [];

  const missing = evaluateMissingRecords(points, ctx, cfg);
  if (missing) results.push(missing);

  const sorted = [...points]
    .filter((p) => p.population > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  if (!latest) {
    return { results, signalRulesEvaluated: false, latestRecordDate: null };
  }

  // Stale data: don't pretend last week's numbers say anything about now.
  if (daysBetween(latest.date, ctx.asOf) > cfg.staleAfterDays) {
    return {
      results,
      signalRulesEvaluated: false,
      latestRecordDate: latest.date,
    };
  }

  const prior = sorted.filter(
    (p) =>
      p.date < latest.date &&
      daysBetween(p.date, latest.date) <= cfg.baselineDays,
  );

  const raw = [
    mortalityRule(sorted, latest, cfg),
    feedDrop(latest, prior, cfg),
    waterDrop(latest, prior, cfg),
    eggDrop(latest, prior, ctx, cfg),
    sickRatio(latest, prior, cfg),
  ].filter((r): r is RuleResult => r !== null);

  // Weak evidence on its own is INFO; with a strong sign beside it, it stands.
  const strongPresent = raw.some((s) => !WEAK_FAMILIES.has(FAMILY[s.ruleKey] ?? ''));
  const signals = strongPresent
    ? raw
    : raw.map((s) => ({ ...s, severity: AlertSeverity.INFO }));

  results.push(...signals);

  const compound = compoundSignals(signals, strongPresent, latest, prior, cfg);
  if (compound) results.push(compound);

  return { results, signalRulesEvaluated: true, latestRecordDate: latest.date };
}

// ─── rules ──────────────────────────────────────────────────────────────
function strength(priorCount: number, cfg: RuleConfig): BaselineStrength {
  return priorCount >= cfg.minBaselineDays ? 'adequate' : 'insufficient';
}

function base(
  ruleKey: AlertRuleKey,
  severity: AlertSeverity,
  latest: DailyPoint,
  priorCount: number,
  cfg: RuleConfig,
): Pick<RuleResult, 'ruleKey' | 'severity' | 'triggerDate' | 'dataQuality'> {
  return {
    ruleKey,
    severity,
    triggerDate: latest.date,
    dataQuality: {
      baselineDaysUsed: priorCount,
      baselineStrength: strength(priorCount, cfg),
      triggerRecordUnreviewed: latest.unreviewed,
    },
  };
}

interface WindowTest {
  fires: boolean;
  urgent: boolean;
  /** What this flock normally loses per day (never below the floor). */
  usualPerDay: number;
  /** What it would normally lose over the whole window. */
  expected: number;
  timesUsual: number;
  /** Chance of this many or more by luck alone. */
  chance: number;
  meanRatePct: number;
}

/**
 * "How surprising is this many deaths in this many days, for THIS flock?"
 * The mathematics are in health-stats.ts; the decision is the three-part
 * test documented in the config.
 */
function testMortalityWindow(
  observed: number,
  days: number,
  baseline: DailyPoint[],
  population: number,
  cfg: RuleConfig,
): WindowTest {
  const m = cfg.mortality;
  const meanRate = mean(baseline.map((p) => p.mortality / p.population));
  const usualPerDay = Math.max(meanRate * population, m.floorRatePerDay * population);
  const expected = usualPerDay * days;
  const chance = negativeBinomialSurvival(observed, expected, m.dispersion);
  const timesUsual = observed / expected;

  const fires =
    observed >= m.minDeaths && timesUsual >= m.minRatio && chance < m.alpha;
  const urgent = fires && timesUsual >= m.urgentRatio && chance < m.urgentAlpha;
  return {
    fires,
    urgent,
    usualPerDay,
    expected,
    timesUsual,
    chance,
    meanRatePct: meanRate * 100,
  };
}

function mortalityRule(
  sorted: DailyPoint[],
  latest: DailyPoint,
  cfg: RuleConfig,
): RuleResult | null {
  const m = cfg.mortality;
  const thresholds = {
    alpha: m.alpha,
    minRatio: m.minRatio,
    minDeaths: m.minDeaths,
    urgentRatio: m.urgentRatio,
    urgentAlpha: m.urgentAlpha,
  };

  const baselineOne = sorted.filter(
    (p) => p.date < latest.date && daysBetween(p.date, latest.date) <= cfg.baselineDays,
  );

  // No usable "usual" yet (new flock, patchy records): don't guess. Only an
  // unmistakably large single day speaks, and it says there's no history.
  if (baselineOne.length < cfg.minBaselineDays) {
    const rate = latest.mortality / latest.population;
    if (latest.mortality >= m.minDeaths && rate >= m.newFlockCatastropheRate) {
      return {
        ...base(AlertRuleKey.MORTALITY_SPIKE, AlertSeverity.WARNING, latest, baselineOne.length, cfg),
        observed: {
          deaths: latest.mortality,
          ratePct: round(rate * 100, 2),
          population: latest.population,
          usualKnown: 'no',
        },
        baseline: {},
        thresholds: { newFlockCatastropheRatePct: round(m.newFlockCatastropheRate * 100, 2) },
      };
    }
    return null;
  }

  // 1) today on its own
  const one = testMortalityWindow(latest.mortality, 1, baselineOne, latest.population, cfg);
  if (one.fires) {
    return {
      ...base(
        AlertRuleKey.MORTALITY_SPIKE,
        one.urgent ? AlertSeverity.URGENT : AlertSeverity.WARNING,
        latest,
        baselineOne.length,
        cfg,
      ),
      observed: {
        deaths: latest.mortality,
        ratePct: round((latest.mortality / latest.population) * 100, 2),
        population: latest.population,
        usualKnown: 'yes',
        usualDeathsPerDay: round(one.usualPerDay, 2),
        timesUsual: round(one.timesUsual, 1),
        chanceOneIn: oneIn(one.chance),
      },
      baseline: {
        usualDeathsPerDay: round(one.usualPerDay, 2),
        meanRatePct: round(one.meanRatePct, 3),
      },
      thresholds,
    };
  }

  // 2) the last 3 days together — the way a small flock bleeds birds. Its
  // baseline is the week BEFORE the window, so the window can't hide itself.
  const window = [2, 1, 0].map((i) => sorted.find((p) => p.date === addDays(latest.date, -i)));
  if (window.every((p): p is DailyPoint => !!p)) {
    const windowStart = addDays(latest.date, -2);
    const baselineWin = sorted.filter(
      (p) => p.date < windowStart && daysBetween(p.date, windowStart) <= cfg.baselineDays,
    );
    if (baselineWin.length >= cfg.minBaselineDays) {
      const total = window.reduce((a, p) => a + p.mortality, 0);
      const w = testMortalityWindow(total, 3, baselineWin, latest.population, cfg);
      if (w.fires) {
        return {
          ...base(
            AlertRuleKey.MORTALITY_TREND,
            w.urgent ? AlertSeverity.URGENT : AlertSeverity.WARNING,
            latest,
            baselineWin.length,
            cfg,
          ),
          observed: {
            deathsByDay: window.map((p) => p.mortality).join(' → '),
            windowTotal: total,
            windowDays: 3,
            usualDeathsPerDay: round(w.usualPerDay, 2),
            timesUsual: round(w.timesUsual, 1),
            chanceOneIn: oneIn(w.chance),
          },
          baseline: { usualDeathsPerDay: round(w.usualPerDay, 2) },
          thresholds,
        };
      }
    }
  }
  return null;
}

function feedDrop(
  latest: DailyPoint,
  prior: DailyPoint[],
  cfg: RuleConfig,
): RuleResult | null {
  const usable = prior.filter((p) => p.feedKg > 0);
  if (usable.length < cfg.minBaselineDays) return null;

  const gPerBird = (p: DailyPoint) => (p.feedKg * 1000) / p.population;
  const baseline = median(usable.map(gPerBird));
  if (baseline < cfg.feed.minBaselineGramsPerBird) return null;

  const today = gPerBird(latest);
  const threshold = baseline * (1 - cfg.feed.dropFraction);
  if (today >= threshold) return null;

  return {
    ...base(AlertRuleKey.FEED_DROP, AlertSeverity.WARNING, latest, usable.length, cfg),
    observed: {
      gramsPerBird: round(today, 1),
      feedKg: latest.feedKg,
      dropPct: round((1 - today / baseline) * 100, 1),
      recordedAsZero: latest.feedKg === 0 ? 'yes' : 'no',
    },
    baseline: { medianGramsPerBird: round(baseline, 1) },
    thresholds: { gramsPerBirdThreshold: round(threshold, 1) },
  };
}

function waterDrop(
  latest: DailyPoint,
  prior: DailyPoint[],
  cfg: RuleConfig,
): RuleResult | null {
  if (latest.waterLitres === null) return null;
  const usable = prior.filter((p) => p.waterLitres !== null && p.waterLitres > 0);
  if (usable.length < cfg.minBaselineDays) return null;

  const mlPerBird = (p: DailyPoint) => ((p.waterLitres as number) * 1000) / p.population;
  const baseline = median(usable.map(mlPerBird));
  const today = mlPerBird(latest);
  const threshold = baseline * (1 - cfg.water.dropFraction);
  if (baseline <= 0 || today >= threshold) return null;

  return {
    ...base(AlertRuleKey.WATER_DROP, AlertSeverity.WARNING, latest, usable.length, cfg),
    observed: {
      mlPerBird: round(today, 1),
      litres: latest.waterLitres,
      dropPct: round((1 - today / baseline) * 100, 1),
    },
    baseline: { medianMlPerBird: round(baseline, 1) },
    thresholds: { mlPerBirdThreshold: round(threshold, 1) },
  };
}

function eggDrop(
  latest: DailyPoint,
  prior: DailyPoint[],
  ctx: RuleContext,
  cfg: RuleConfig,
): RuleResult | null {
  if (latest.eggs === null) return null;
  const usable = prior.filter((p) => p.eggs !== null);
  if (usable.length < cfg.minBaselineDays) return null;

  const henDay = (p: DailyPoint) => (p.eggs as number) / p.population;
  const baseline = median(usable.map(henDay));
  // Only meaningful for a flock that is actually laying at scale.
  if (baseline < cfg.eggs.minBaselineHenDay) return null;

  const today = henDay(latest);
  const threshold = baseline * (1 - cfg.eggs.dropFraction);
  if (today >= threshold) return null;

  return {
    ...base(AlertRuleKey.EGG_DROP, AlertSeverity.WARNING, latest, usable.length, cfg),
    observed: {
      eggs: latest.eggs,
      henDayPct: round(today * 100, 1),
      dropPct: round((1 - today / baseline) * 100, 1),
      flockType: ctx.flockType,
    },
    baseline: { medianHenDayPct: round(baseline * 100, 1) },
    thresholds: { henDayPctThreshold: round(threshold * 100, 1) },
  };
}

/**
 * Sick birds: a JUMP, not a level. A flock that sits at 5% sick every day
 * is a chronic problem for the benchmark rules in Insights; paging someone
 * about it every evening teaches them to ignore the pager. So today's count
 * must be both high for the flock AND clearly above this flock's own usual.
 */
function sickRatio(
  latest: DailyPoint,
  prior: DailyPoint[],
  cfg: RuleConfig,
): RuleResult | null {
  const s = cfg.sick;
  const minSick = Math.max(s.minSick, Math.ceil(s.minSickRate * latest.population));
  if (latest.sick < minSick) return null;

  const ratio = latest.sick / latest.population;
  if (ratio < s.warningRatio) return null;

  const adequate = prior.length >= cfg.minBaselineDays;
  const usual = mean(prior.map((p) => p.sick));

  if (adequate) {
    if (latest.sick < s.jumpRatio * usual) return null; // steady level, not a jump
  } else if (ratio < s.urgentRatio) {
    return null; // no history to call it a jump: only an unmistakably high share speaks
  }

  return {
    ...base(
      AlertRuleKey.SICK_RATIO,
      adequate && ratio >= s.urgentRatio ? AlertSeverity.URGENT : AlertSeverity.WARNING,
      latest,
      prior.length,
      cfg,
    ),
    observed: {
      sickBirds: latest.sick,
      ratioPct: round(ratio * 100, 2),
      population: latest.population,
      timesUsual: adequate && usual > 0 ? round(latest.sick / usual, 1) : null,
    },
    baseline: { usualSickPerDay: adequate ? round(usual, 1) : null },
    thresholds: {
      warningRatioPct: round(s.warningRatio * 100, 2),
      urgentRatioPct: round(s.urgentRatio * 100, 2),
      jumpRatio: s.jumpRatio,
    },
  };
}

function compoundSignals(
  signals: RuleResult[],
  strongPresent: boolean,
  latest: DailyPoint,
  prior: DailyPoint[],
  cfg: RuleConfig,
): RuleResult | null {
  // Feed + water alone are two views of the same thing, not corroboration.
  if (!strongPresent) return null;

  const families = new Set(
    signals.map((s) => FAMILY[s.ruleKey]).filter((f): f is string => !!f),
  );
  if (families.size < cfg.compound.minFamilies) return null;

  const urgent =
    families.size >= cfg.compound.urgentFamilies ||
    signals.some((s) => s.severity === AlertSeverity.URGENT);

  return {
    ...base(
      AlertRuleKey.COMPOUND_SIGNALS,
      urgent ? AlertSeverity.URGENT : AlertSeverity.WARNING,
      latest,
      prior.length,
      cfg,
    ),
    observed: {
      signalFamilies: [...families].sort().join(', '),
      contributingRules: signals.map((s) => s.ruleKey).join(', '),
    },
    baseline: {},
    thresholds: {
      minFamilies: cfg.compound.minFamilies,
      urgentFamilies: cfg.compound.urgentFamilies,
    },
  };
}

/**
 * Not a clinical signal — a data-quality one. "No record for N fully
 * elapsed days" means every other rule is blind for this flock.
 * Counts only days BEFORE asOf, so a nightly sweep never flags "today".
 */
export function evaluateMissingRecords(
  points: DailyPoint[],
  ctx: RuleContext,
  cfg: RuleConfig = DEFAULT_RULE_CONFIG,
): RuleResult | null {
  const n = cfg.missingDaysThreshold;
  // A flock placed a moment ago hasn't "missed" days it didn't exist for.
  if (daysBetween(ctx.placementDate, ctx.asOf) <= n) return null;

  const have = new Set(points.map((p) => p.date));
  for (let i = 1; i <= n; i++) {
    if (have.has(addDays(ctx.asOf, -i))) return null;
  }

  const last = points.map((p) => p.date).sort().pop() ?? null;
  return {
    ruleKey: AlertRuleKey.MISSING_RECORDS,
    severity: AlertSeverity.INFO,
    triggerDate: ctx.asOf,
    observed: {
      missingDays: n,
      lastRecordDate: last,
    },
    baseline: {},
    thresholds: { missingDaysThreshold: n },
    dataQuality: {
      baselineDaysUsed: 0,
      baselineStrength: 'insufficient',
      triggerRecordUnreviewed: false,
    },
  };
}