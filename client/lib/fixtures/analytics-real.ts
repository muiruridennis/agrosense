// lib/fixtures/analytics-real.ts
//
// DEV ONLY. A faithful copy of a real GET /dashboard/analytics?range=mtd
// response from the dev database (29 Nov 2026): the same totals, the same
// reported days and values, the same gaps. Days not listed had no approved
// record and are null, exactly as the API returns them.
//
// Load with /dashboard?fixture=real. Never imported in production: the hooks
// load it with a dynamic import behind a NODE_ENV check.

import type {
  AnalyticsDay,
  DashboardAnalytics,
} from "@/types/portfolio-analytics";

type Reported = Record<string, [eggs: number, mortality: number, feedKg: number]>;

function days(from: string, to: string): string[] {
  const out: string[] = [];
  const end = Date.parse(`${to}T00:00:00Z`);
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= end; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

function series(from: string, to: string, reported: Reported): AnalyticsDay[] {
  return days(from, to).map((date) => {
    const row = reported[date];
    return {
      date,
      eggs: row ? row[0] : null,
      mortality: row ? row[1] : null,
      feedKg: row ? row[2] : null,
      flocksReporting: row ? 1 : 0,
      flocksExpected: 3,
      eggFlocksReporting: row ? 1 : 0,
      eggFlocksExpected: 2,
    };
  });
}

const CURRENT: Reported = {
  "2026-11-01": [0, 2, 120],
  "2026-11-02": [1120, 5, 147],
  "2026-11-03": [1050, 6, 143],
  "2026-11-04": [1000, 7, 140],
  "2026-11-05": [940, 8, 135],
  "2026-11-06": [1150, 4, 150],
  "2026-11-07": [870, 9, 132],
  "2026-11-08": [810, 10, 128],
  "2026-11-09": [770, 11, 124],
};

const PREVIOUS: Reported = {
  "2026-10-02": [1388, 7, 170],
  "2026-10-03": [1367, 1, 168.5],
  "2026-10-05": [3063, 1, 389.5],
  "2026-10-06": [3176, 0, 391.2],
  "2026-10-07": [3270, 0, 394],
  "2026-10-08": [3362, 0, 396.5],
  "2026-10-22": [1395, 0, 172],
  "2026-10-23": [1370, 4, 171],
  "2026-10-24": [1365, 6, 171],
  "2026-10-25": [1345, 8, 169],
  "2026-10-26": [1330, 10, 168],
  "2026-10-27": [1315, 6, 166],
  "2026-10-28": [1295, 5, 163],
};

const FARM = "48f5d0dc-0172-41f6-be84-a44cbbab6828";
const NONE = {
  eggs: null,
  mortality: null,
  mortalityRatePct: null,
  feedKg: null,
  feedGramsPerBirdDay: null,
  daysReporting: 0,
};

export function realAnalytics(farmId: string | null = null): DashboardAnalytics {
  const all = build();
  if (!farmId) return all;

  const byFlock = all.byFlock.filter((flock) => flock.farmId === farmId);
  return {
    ...all,
    scope: { kind: "farm", farmId, farmName: byFlock[0]?.farmName ?? null },
    byFlock,
  };
}

function build(): DashboardAnalytics {
  return {
    generatedAt: "2026-11-29T17:39:45.055Z",
    scope: { kind: "portfolio", farmId: null, farmName: null },
    filters: { flockId: null },
    period: { from: "2026-11-01", to: "2026-11-28", days: 28, preset: "mtd", includesToday: false },
    comparison: { from: "2026-10-01", to: "2026-10-28", days: 28, rule: "same_days_previous_month" },
    eggsPerTray: 30,
    totals: {
      eggs: { current: 7710, previous: 25041, changePct: -55.5 },
      mortality: { current: 62, previous: 48, changePct: 86.6, ratePct: 4.32 },
      feedKg: { current: 1219, previous: 3089.7, changePct: -43 },
    },
    series: {
      current: series("2026-11-01", "2026-11-28", CURRENT),
      previous: series("2026-10-01", "2026-10-28", PREVIOUS),
    },
    byFlock: [
      { flockId: "88736ec4-da3c-4a8b-9988-f10a6b71150b", flockName: "Layer Batch 001", flockType: "layers", farmId: FARM, farmName: "Jomaa Farm", status: "active", birds: 1373, eggs: 7710, mortality: 62, mortalityRatePct: 4.32, feedKg: 1219, feedGramsPerBirdDay: 98.6, daysReporting: 9 },
      { flockId: "bf5cbeab-a14d-4683-9984-8b913d1fda25", flockName: null, flockType: "layers", farmId: "b7d387ef-1c74-4252-a38d-9fa51ee448c8", farmName: "Heho farm", status: "active", birds: 2000, ...NONE },
      { flockId: "90bf9532-dcd2-4069-877b-02d957adae45", flockName: "Broiler Batch 001", flockType: "broilers", farmId: FARM, farmName: "Jomaa Farm", status: "active", birds: 2000, ...NONE },
    ],
    unavailable: [],
  };
}