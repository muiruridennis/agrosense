// lib/fixtures/portfolio-populated.ts
//
// DEV ONLY. A fully populated dataset for visual QA: reporting flocks, a real
// comparison, a partial-reporting day, a no-report day, approvals pending,
// costs recorded, three farms (so the donut renders) and one of each signal
// kind. Load with /dashboard?fixture=populated. Never imported in production:
// useDashboard loads it with a dynamic import behind a NODE_ENV check.
//
// These numbers are invented. They exist to exercise the UI, not to describe
// any real farm.

import type {
  FlockBreakdownResponse,
  FlockBreakdownRow,
  PortfolioFarmRow,
  PortfolioResponse,
  PortfolioSignal,
} from "@/types/portfolio";

const NOW = "2026-11-26T17:48:51.338Z";
const DAYS = [
  "2026-11-19",
  "2026-11-20",
  "2026-11-21",
  "2026-11-22",
  "2026-11-23",
  "2026-11-24",
  "2026-11-25",
];

const FARM = {
  jomaa: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
  heho: "b7d387ef-1c74-4252-a38d-9fa51ee448c8",
  river: "c1a2b3d4-0000-4000-8000-000000000003",
};

const tray = (total: number) => ({
  totalEggs: total,
  fullTrays: Math.floor(total / 30),
  looseEggs: total % 30,
  display: total === 0 ? "0 eggs" : `${Math.floor(total / 30)} trays ${total % 30} eggs`,
});

const EGGS = [1210, 1245, 1190, 0, 1260, 640, 1280];
const REPORTING = [2, 2, 2, 0, 2, 1, 2];
const MORTALITY = [4, 5, 3, 0, 6, 2, 5];

const signal = (
  partial: Pick<PortfolioSignal, "key" | "lane" | "source" | "farmId" | "farmName" | "severity" | "reason" | "title" | "description"> &
    Partial<PortfolioSignal>,
): PortfolioSignal => ({
  sources: [partial.source],
  flockId: null,
  flockName: null,
  detectedAt: NOW,
  dataThrough: null,
  deepLink: { farmId: partial.farmId, flockId: partial.flockId ?? null },
  ...partial,
});

const farms: PortfolioFarmRow[] = [
  { farmId: FARM.jomaa, name: "Jomaa Farm", state: "critical", openFlocks: 2, liveBirds: 3373, unassessableFlocks: 0, needsActionCount: 3, dataGapCount: 1, topSignal: { title: "Suspected respiratory disease — Layer Batch 001", severity: "critical", source: "health", reason: "verification_needed" }, sourcesUnavailable: [], lastRecordDate: "2026-11-25", activeWithdrawalCount: 1, operatingProfit: 214500 },
  { farmId: FARM.heho, name: "Heho farm", state: "attention", openFlocks: 1, liveBirds: 2000, unassessableFlocks: 0, needsActionCount: 1, dataGapCount: 0, topSignal: { title: "Critical stock needs attention", severity: "high", source: "inventory", reason: "threshold" }, sourcesUnavailable: [], lastRecordDate: "2026-11-25", activeWithdrawalCount: 0, operatingProfit: 88200 },
  { farmId: FARM.river, name: "Riverside Layers", state: "data_incomplete", openFlocks: 1, liveBirds: 1200, unassessableFlocks: 1, needsActionCount: 0, dataGapCount: 1, topSignal: { title: "Flock has never logged a record", severity: "medium", source: "records", reason: "missing_data" }, sourcesUnavailable: [], lastRecordDate: null, activeWithdrawalCount: 0, operatingProfit: null },
];

const needsAction: PortfolioSignal[] = [
  signal({ key: "jomaa:l1:health", lane: "needs_action", source: "health", farmId: FARM.jomaa, farmName: "Jomaa Farm", flockId: "f-l1", flockName: "Layer Batch 001", severity: "critical", reason: "verification_needed", title: "Suspected respiratory disease — Layer Batch 001", description: "A health incident (suspected) was opened 2 days ago. Coughing and reduced feed intake were recorded.", detectedAt: "2026-11-24T08:10:00.000Z" }),
  signal({ key: "heho:stock", lane: "needs_action", source: "inventory", farmId: FARM.heho, farmName: "Heho farm", severity: "high", reason: "threshold", title: "Critical stock needs attention", description: "Layer mash is below the reorder level. About 2 days of feed remain." }),
  signal({ key: "jomaa:receivables", lane: "needs_action", source: "finance", farmId: FARM.jomaa, farmName: "Jomaa Farm", severity: "medium", reason: "financial_exposure", title: "Overdue customer receipts need attention", description: "KES 28,500 is overdue, the oldest for 12 days.", dataThrough: "2026-11-26" }),
];

const dataGaps: PortfolioSignal[] = [
  signal({ key: "river:f1:records", lane: "data_gap", source: "records", farmId: FARM.river, farmName: "Riverside Layers", flockId: "f-r1", flockName: null, severity: "medium", reason: "missing_data", title: "Flock has never logged a record", description: "This flock has no daily records yet, so AgroSense cannot assess it." }),
];

const base: PortfolioResponse = {
  generatedAt: NOW,
  scope: { kind: "portfolio", farmId: null, farmName: null },
  unavailable: [],
  needsAction: { totalCount: needsAction.length, items: needsAction },
  dataGaps: { totalCount: dataGaps.length, items: dataGaps, asOfDate: "2026-11-25" },
  money: {
    currency: "KES",
    basis: "accrual",
    period: { from: "2026-11-01", to: "2026-11-26", days: 26 },
    revenue: 412000,
    costs: 109300,
    operatingProfit: 302700,
    profitReason: null,
    receivablesOutstanding: 61500,
    overdueReceivables: 28500,
    overdueBuyerCount: 3,
    oldestOverdueDays: 12,
    topDebtors: [
      { buyerName: "Highway Butchery", amount: 10000, oldestOverdueDays: 12 },
      { buyerName: "Mama Njeri Grocers", amount: 9500, oldestOverdueDays: 9 },
      { buyerName: "Local market", amount: 9000, oldestOverdueDays: 7 },
    ],
    farmsIncluded: 3,
    farmsTotal: 3,
    costsQuality: { coverage: 92, status: "complete", reason: null },
    previous: { revenue: 389000, costs: 112000, operatingProfit: 277000 },
    change: { revenuePct: 5.9, costsPct: -2.4, operatingProfitChange: 25700 },
  },
  production: {
    period: { from: "2026-11-19", to: "2026-11-25" },
    previousPeriod: { from: "2026-11-12", to: "2026-11-18" },
    eggs: {
      current: tray(EGGS.reduce((a, b) => a + b, 0)),
      previous: tray(6540),
      changePct: 6.4,
      awaitingApproval: tray(120),
      flocksWithPendingApproval: 1,
      perDay: DAYS.map((date, i) => ({ date, totalEggs: EGGS[i], fullTrays: Math.floor(EGGS[i] / 30), looseEggs: EGGS[i] % 30, flocksReporting: REPORTING[i], flocksExpected: 2 })),
    },
    mortality: {
      current: MORTALITY.reduce((a, b) => a + b, 0),
      previous: 18,
      changePct: 38.9,
      perDay: DAYS.map((date, i) => ({ date, mortality: MORTALITY[i], flocksReporting: REPORTING[i], flocksExpected: 2 })),
    },
    productionRate: { currentAvgPercent: 82.4, flocksWithRate: 2 },
    layerFlocksTotal: 2,
    layerFlocksReporting: 2,
  },
  farms,
  notes: [],
};

export function populatedPortfolio(farmId: string | null): PortfolioResponse {
  if (!farmId) return base;

  const farm = farms.find((f) => f.farmId === farmId);
  if (!farm) return { ...base, farms: [], scope: { kind: "farm", farmId, farmName: null } };

  return {
    ...base,
    scope: { kind: "farm", farmId, farmName: farm.name },
    farms: [farm],
    needsAction: (() => {
      const items = needsAction.filter((s) => s.farmId === farmId);
      return { totalCount: items.length, items };
    })(),
    dataGaps: (() => {
      const items = dataGaps.filter((s) => s.farmId === farmId);
      return { totalCount: items.length, items, asOfDate: "2026-11-25" };
    })(),
  };
}

const flockRows: Record<string, FlockBreakdownRow[]> = {
  [FARM.jomaa]: [
    { flockId: "f-l1", flockName: "Layer Batch 001", flockType: "layers", currentCount: 1373, placementDate: "2026-07-15", ageDays: 134, status: "active", latestRecordDate: "2026-11-25", latestEggs: 770, latestMortality: 1, recordsLogged: 118, assessable: true, attentionCount: 1, dataGapCount: 0, state: "critical" },
    { flockId: "f-b1", flockName: "Broiler Batch 001", flockType: "broilers", currentCount: 2000, placementDate: "2026-10-20", ageDays: 37, status: "active", latestRecordDate: "2026-11-25", latestEggs: null, latestMortality: 3, recordsLogged: 36, assessable: true, attentionCount: 0, dataGapCount: 0, state: "healthy" },
  ],
  [FARM.heho]: [
    { flockId: "f-h1", flockName: "Layer Batch A", flockType: "layers", currentCount: 2000, placementDate: "2026-06-01", ageDays: 178, status: "active", latestRecordDate: "2026-11-25", latestEggs: 1480, latestMortality: 0, recordsLogged: 160, assessable: true, attentionCount: 0, dataGapCount: 0, state: "healthy" },
  ],
  [FARM.river]: [
    { flockId: "f-r1", flockName: null, flockType: "layers", currentCount: 1200, placementDate: "2026-11-10", ageDays: 16, status: "active", latestRecordDate: null, latestEggs: null, latestMortality: null, recordsLogged: 0, assessable: false, attentionCount: 0, dataGapCount: 1, state: "unassessable" },
  ],
};

export function populatedFlocks(farmId: string): FlockBreakdownResponse {
  const farm = farms.find((f) => f.farmId === farmId);
  return {
    generatedAt: NOW,
    scope: { kind: "farm", farmId, farmName: farm?.name ?? null },
    flocks: flockRows[farmId] ?? [],
  };
}