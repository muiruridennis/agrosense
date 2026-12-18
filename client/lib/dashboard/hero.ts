// lib/dashboard/hero.ts
//
// The key-figures band: which figures, in what order, with what comparison.
// Pure: summary + analytics in, view model out.
//
// Where each number comes from, and why:
//   eggs, mortality, feed   the period-aware analytics response, so they follow
//                           the period selector and agree with the chart below
//   revenue                 the summary's finance block. Finance cannot follow
//                           the period selector yet, so it is labelled as a
//                           fixed month-to-date figure instead of pretending
//   records up to date,     the summary: a snapshot, not a period figure
//   live birds
//
// Order depends on who is looking, because their first question differs:
//   finance access   Records, Revenue, Eggs, Mortality   "Can I trust this page?"
//   no finance       Records, Eggs, Mortality, Feed      "What do I do next?"
// ("has finance access" is `money !== null`, the proxy available today.)
//
// Honesty rules, as everywhere: no approved record is "No approved records",
// never zero; a section that failed says so; a change is the backend's
// like-for-like figure, coloured by what it means.

import type { PortfolioResponse } from "@/types/portfolio";
import type { DashboardAnalytics } from "@/types/portfolio-analytics";

import { formatDay, formatRange } from "./dates";
import { formatInt, formatKes, plural } from "./format";
import {
  compare,
  hasEnoughCoverage,
  showMoneyDelta,
  type Comparison,
  type Coverage,
} from "./metrics";

export type HeroKey = "revenue" | "eggs" | "mortality" | "coverage" | "feed";

export interface HeroNote {
  text: string;
  tone: "warning" | "muted";
}

export interface HeroColumn {
  key: HeroKey;
  label: string;
  /** loading: analytics still on its way. unavailable: it failed. */
  state: "value" | "empty" | "loading" | "unavailable";
  value: string;
  unit?: string;
  comparison?: Comparison;
  caption?: string;
  note?: HeroNote;
  /** Small tag under the figure, e.g. "Fixed period". */
  tag?: string;
  /** One bar per day; null = nobody reported, 0 = a real zero. */
  spark?: Array<number | null>;
  /** Appended to /dashboard/farms/:farmId when the farm is known. */
  hrefPath?: string;
}

export interface QuietStat {
  label: string;
  value: string;
}

export interface HeroModel {
  columns: HeroColumn[];
  stats: QuietStat[];
}

export interface HeroInput {
  summary: PortfolioResponse;
  analytics: DashboardAnalytics | undefined;
  /** True when the analytics request failed (and there is no older data). */
  analyticsFailed: boolean;
}

const oneDecimal = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 1 });

/** Days with a record for this metric, out of the days in the period. */
function dayCoverage(
  analytics: DashboardAnalytics,
  key: "eggs" | "mortality" | "feedKg",
): Coverage {
  const days = analytics.series.current;
  return {
    logged: days.filter((day) => day[key] !== null).length,
    total: days.length,
  };
}

const placeholder = (
  key: HeroKey,
  label: string,
  state: "loading" | "unavailable",
): HeroColumn => ({
  key,
  label,
  state,
  value: state === "loading" ? "" : "Could not load",
  caption: state === "unavailable" ? "Try refreshing" : undefined,
});

// ─── Columns ─────────────────────────────────────────────────────────────

function eggsColumn(input: HeroInput): HeroColumn {
  const { analytics, analyticsFailed } = input;
  if (!analytics) {
    return placeholder(
      "eggs",
      "Egg production",
      analyticsFailed ? "unavailable" : "loading",
    );
  }

  const { current, previous, changePct } = analytics.totals.eggs;
  const days = analytics.series.current;
  const reported = days.filter((day) => day.eggs !== null).length;

  if (current === null) {
    return {
      key: "eggs",
      label: "Egg production",
      state: "empty",
      value: "No approved records",
      caption: "Nothing logged in this period",
      hrefPath: "/records",
    };
  }

  return {
    key: "eggs",
    label: "Egg production",
    state: "value",
    value: oneDecimal.format(current / analytics.eggsPerTray),
    unit: "trays",
    comparison: compare("eggs", {
      coverage: dayCoverage(analytics, "eggs"),
      pct: changePct,
      current,
      previous: previous ?? undefined,
      basis: "vs previous period",
    }),
    caption: hasEnoughCoverage(dayCoverage(analytics, "eggs"))
      ? `${reported} of ${days.length} days logged · change is per logged day`
      : `${reported} of ${days.length} days logged`,
    spark: days.map((day) =>
      day.eggs === null ? null : day.eggs / analytics.eggsPerTray,
    ),
    hrefPath: "/records",
  };
}

function mortalityColumn(input: HeroInput): HeroColumn {
  const { analytics, analyticsFailed } = input;
  if (!analytics) {
    return placeholder(
      "mortality",
      "Mortality",
      analyticsFailed ? "unavailable" : "loading",
    );
  }

  const { current, previous, changePct, ratePct } = analytics.totals.mortality;

  if (current === null) {
    return {
      key: "mortality",
      label: "Mortality",
      state: "empty",
      value: "No approved records",
      caption: "Nothing logged in this period",
      hrefPath: "/records",
    };
  }

  return {
    key: "mortality",
    label: "Mortality",
    state: "value",
    value: formatInt(current),
    unit: current === 1 ? "bird" : "birds",
    comparison: compare("mortality", {
      coverage: dayCoverage(analytics, "mortality"),
      pct: changePct,
      current,
      previous: previous ?? undefined,
      basis: "vs previous period",
    }),
    caption:
      ratePct === null
        ? "Across all flocks"
        : `About ${oneDecimal.format(ratePct)}% of the flock (estimate)`,
    spark: analytics.series.current.map((day) => day.mortality),
    hrefPath: "/records",
  };
}

function feedColumn(input: HeroInput): HeroColumn {
  const { analytics, analyticsFailed } = input;
  if (!analytics) {
    return placeholder(
      "feed",
      "Feed used",
      analyticsFailed ? "unavailable" : "loading",
    );
  }

  if (analytics.unavailable.includes("feed")) {
    return placeholder("feed", "Feed used", "unavailable");
  }

  const { current, previous, changePct } = analytics.totals.feedKg;

  if (current === null) {
    return {
      key: "feed",
      label: "Feed used",
      state: "empty",
      value: "No approved records",
      caption: "No feed logged in this period",
      hrefPath: "/records",
    };
  }

  return {
    key: "feed",
    label: "Feed used",
    state: "value",
    value: formatInt(Math.round(current)),
    unit: "kg",
    comparison: compare("feed", {
      coverage: dayCoverage(analytics, "feedKg"),
      pct: changePct,
      current,
      previous: previous ?? undefined,
      basis: "vs previous period",
    }),
    caption: "Approved records only",
    spark: analytics.series.current.map((day) => day.feedKg),
    hrefPath: "/records",
  };
}

function revenueColumn(summary: PortfolioResponse): HeroColumn | null {
  const failed = summary.unavailable.includes("finance");
  const { money } = summary;

  if (money === null) {
    return failed ? placeholder("revenue", "Revenue", "unavailable") : null;
  }

  const overdue =
    money.overdueReceivables > 0
      ? `${formatKes(money.overdueReceivables)} overdue` +
        (money.oldestOverdueDays !== null
          ? ` · oldest ${money.oldestOverdueDays} days`
          : "")
      : undefined;

  return {
    key: "revenue",
    label: "Revenue",
    state: "value",
    value: formatKes(money.revenue),
    comparison:
      showMoneyDelta(money) && money.change
        ? compare("revenue", {
            pct: money.change.revenuePct,
            basis: "vs previous period",
          })
        : undefined,
    caption:
      money.periodMode === "selected"
        ? formatRange(money.period.from, money.period.to)
        : `Month to date · ${formatRange(money.period.from, money.period.to)}`,
    note: overdue ? { text: overdue, tone: "warning" } : undefined,
    tag: money.periodMode === "selected" ? "Overdue is as of today" : "Always month to date",
    hrefPath: "/finance",
  };
}

function coverageColumn(summary: PortfolioResponse): HeroColumn | null {
  const open = summary.farms.reduce((sum, farm) => sum + farm.openFlocks, 0);
  if (open === 0) return null;

  // Flocks, not signals: one flock can raise several gap signals.
  const gaps = summary.dataGaps.flocksAffected ?? summary.dataGaps.totalCount;

  return {
    key: "coverage",
    label: "Records up to date",
    state: "value",
    value: `${formatInt(Math.max(0, open - gaps))} of ${formatInt(open)}`,
    unit: open === 1 ? "flock" : "flocks",
    caption: `As of ${formatDay(summary.dataGaps.asOfDate)}`,
    note:
      gaps > 0
        ? { text: `${plural(gaps, "flock")} need records`, tone: "warning" }
        : undefined,
    hrefPath: "/records",
  };
}

// ─── Quiet stats ─────────────────────────────────────────────────────────

/** Grams per bird per day across flocks, weighted by head count. */
function weightedFeedPerBird(analytics: DashboardAnalytics): number | null {
  let weighted = 0;
  let birds = 0;

  for (const flock of analytics.byFlock) {
    if (flock.feedGramsPerBirdDay === null || flock.birds <= 0) continue;
    weighted += flock.feedGramsPerBirdDay * flock.birds;
    birds += flock.birds;
  }

  return birds > 0 ? weighted / birds : null;
}

function quietStats(input: HeroInput, withFeedUsed: boolean): QuietStat[] {
  const { summary, analytics } = input;
  const stats: QuietStat[] = [
    {
      label: "Live birds",
      value: formatInt(
        summary.farms.reduce((sum, farm) => sum + farm.liveBirds, 0),
      ),
    },
  ];

  if (analytics && !analytics.unavailable.includes("feed")) {
    const perBird = weightedFeedPerBird(analytics);
    if (perBird !== null) {
      stats.push({
        label: "Feed per bird",
        value: `${oneDecimal.format(perBird)} g/day`,
      });
    }
    if (withFeedUsed && analytics.totals.feedKg.current !== null) {
      stats.push({
        label: "Feed used",
        value: `${formatInt(Math.round(analytics.totals.feedKg.current))} kg`,
      });
    }
  }

  const openWithdrawals = summary.farms.reduce(
    (sum, farm) => sum + farm.activeWithdrawalCount,
    0,
  );
  if (openWithdrawals > 0) {
    stats.push({
      label: "Active withdrawals",
      value: formatInt(openWithdrawals),
    });
  }

  return stats;
}

// ─── Model ───────────────────────────────────────────────────────────────

export function buildHero(input: HeroInput): HeroModel {
  const revenue = revenueColumn(input.summary);
  const hasFinance = revenue !== null;

  const ordered = hasFinance
    ? [
        coverageColumn(input.summary),
        revenue,
        eggsColumn(input),
        mortalityColumn(input),
      ]
    : [
        coverageColumn(input.summary),
        eggsColumn(input),
        mortalityColumn(input),
        feedColumn(input),
      ];

  return {
    columns: ordered.filter((column): column is HeroColumn => column !== null),
    // Finance users do not see feed in the band, so it moves to the quiet row.
    stats: quietStats(input, hasFinance),
  };
}