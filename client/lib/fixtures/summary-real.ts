// lib/fixtures/summary-real.ts
//
// DEV ONLY. A faithful copy of a real GET /dashboard/summary response from the
// dev database (26 Nov 2026) and the matching flock breakdown, so the whole
// dashboard can be seen without a backend: /dashboard?fixture=real
// (paired with analytics-real.ts). Never imported in production: the hooks
// load it with a dynamic import behind a NODE_ENV check.

import type {
  FlockBreakdownResponse,
  PortfolioResponse,
  PortfolioSignal,
} from "@/types/portfolio";

const NOW = "2026-11-26T17:48:51.338Z";
const JOMAA = "48f5d0dc-0172-41f6-be84-a44cbbab6828";
const HEHO = "b7d387ef-1c74-4252-a38d-9fa51ee448c8";
const LAYER = "88736ec4-da3c-4a8b-9988-f10a6b71150b";
const BROILER = "90bf9532-dcd2-4069-877b-02d957adae45";
const HEHO_FLOCK = "bf5cbeab-a14d-4683-9984-8b913d1fda25";

const link = (farmId: string, flockId: string | null = null) => ({ farmId, flockId });

const needsAction: PortfolioSignal[] = [
  { key: `${JOMAA}:-:-:receivables`, lane: "needs_action", source: "finance", sources: ["finance"], farmId: JOMAA, farmName: "Jomaa Farm", flockId: null, flockName: null, severity: "high", reason: "financial_exposure", title: "Overdue customer receipts need attention", description: "KES 28,500 is overdue, the oldest for 41 days.", detectedAt: "2026-11-26T17:48:50.408Z", dataThrough: "2026-11-26", deepLink: link(JOMAA) },
  { key: `${JOMAA}:-:16856609:stock`, lane: "needs_action", source: "inventory", sources: ["inventory"], farmId: JOMAA, farmName: "Jomaa Farm", flockId: null, flockName: null, severity: "high", reason: "threshold", title: "Critical stock needs attention", description: "Amprolium 20% is out of stock. Reorder now.", detectedAt: "2026-11-26T17:48:50.424Z", dataThrough: null, deepLink: link(JOMAA) },
  { key: `${JOMAA}:${LAYER}:-:egg_production`, lane: "needs_action", source: "health", sources: ["health"], farmId: JOMAA, farmName: "Jomaa Farm", flockId: LAYER, flockName: "Layer Batch 001", severity: "medium", reason: "real_event", title: "Egg production is lower than usual — Layer Batch 001", description: "Health incident (suspected), open for 18 days on Layer Batch 001.", detectedAt: "2026-11-08T07:15:44.534Z", dataThrough: "2026-11-25", deepLink: link(JOMAA, LAYER) },
];

const dataGaps: PortfolioSignal[] = [
  { key: `${JOMAA}:${LAYER}:-:records`, lane: "data_gap", source: "records", sources: ["records", "insight", "health"], farmId: JOMAA, farmName: "Jomaa Farm", flockId: LAYER, flockName: "Layer Batch 001", severity: "high", reason: "stale_records", title: "No submitted records for 17 days", description: "Layer Batch 001 has daily records that need updating. Egg production: last recorded 9 November 2026 (17 days ago); Feed consumption: last recorded 9 November 2026 (17 days ago).", detectedAt: NOW, dataThrough: "2026-11-09", deepLink: link(JOMAA, LAYER) },
  { key: `${HEHO}:${HEHO_FLOCK}:-:records`, lane: "data_gap", source: "records", sources: ["records"], farmId: HEHO, farmName: "Heho farm", flockId: HEHO_FLOCK, flockName: null, severity: "medium", reason: "missing_data", title: "Flock has never logged a record", description: "This flock has no daily records yet, so AgroSense cannot assess it.", detectedAt: NOW, dataThrough: null, deepLink: link(HEHO, HEHO_FLOCK) },
  { key: `${JOMAA}:${BROILER}:-:records`, lane: "data_gap", source: "records", sources: ["records"], farmId: JOMAA, farmName: "Jomaa Farm", flockId: BROILER, flockName: "Broiler Batch 001", severity: "medium", reason: "missing_data", title: "Flock has never logged a record", description: "This flock has no daily records yet, so AgroSense cannot assess it.", detectedAt: NOW, dataThrough: null, deepLink: link(JOMAA, BROILER) },
];

const zero = { totalEggs: 0, fullTrays: 0, looseEggs: 0, display: "0 eggs" };
const week = ["2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23", "2026-11-24", "2026-11-25"];

const summary: PortfolioResponse = {
  generatedAt: NOW,
  scope: { kind: "portfolio", farmId: null, farmName: null },
  unavailable: [],
  needsAction: { totalCount: needsAction.length, items: needsAction },
  dataGaps: { totalCount: dataGaps.length, items: dataGaps, asOfDate: "2026-11-25" },
  money: {
    currency: "KES", basis: "accrual",
    period: { from: "2026-11-01", to: "2026-11-26", days: 26 },
    revenue: 23750, costs: 0, operatingProfit: null, profitReason: "no_costs_recorded",
    receivablesOutstanding: 33000, overdueReceivables: 28500, overdueBuyerCount: 3, oldestOverdueDays: 41,
    topDebtors: [
      { buyerName: "Highway Butchery", amount: 10000, oldestOverdueDays: 41 },
      { buyerName: "Mama Njeri Grocers", amount: 9500, oldestOverdueDays: 41 },
      { buyerName: "Local market", amount: 9000, oldestOverdueDays: 41 },
    ],
    farmsIncluded: 2, farmsTotal: 2,
    costsQuality: { coverage: 0, status: "unavailable", reason: "Feed was consumed but never costed through inventory" },
    previous: { revenue: 48500, costs: 36000, operatingProfit: 12500 },
    change: { revenuePct: -51, costsPct: null, operatingProfitChange: null },
  },
  production: {
    period: { from: "2026-11-19", to: "2026-11-25" },
    previousPeriod: { from: "2026-11-12", to: "2026-11-18" },
    eggs: { current: zero, previous: zero, changePct: null, awaitingApproval: zero, flocksWithPendingApproval: 0, perDay: week.map((date) => ({ date, ...zero, flocksReporting: 0, flocksExpected: 2 })) },
    mortality: { current: 0, previous: 0, changePct: null, perDay: week.map((date) => ({ date, mortality: 0, flocksReporting: 0, flocksExpected: 2 })) },
    productionRate: null, layerFlocksTotal: 2, layerFlocksReporting: 0,
  },
  farms: [
    { farmId: JOMAA, name: "Jomaa Farm", state: "attention", openFlocks: 2, liveBirds: 3373, unassessableFlocks: 1, needsActionCount: 3, dataGapCount: 2, topSignal: { title: "Overdue customer receipts need attention", severity: "high", source: "finance", reason: "financial_exposure" }, sourcesUnavailable: [], lastRecordDate: "2026-11-09", activeWithdrawalCount: 0, operatingProfit: null },
    { farmId: HEHO, name: "Heho farm", state: "data_incomplete", openFlocks: 1, liveBirds: 2000, unassessableFlocks: 1, needsActionCount: 0, dataGapCount: 1, topSignal: { title: "Flock has never logged a record", severity: "medium", source: "records", reason: "missing_data" }, sourcesUnavailable: [], lastRecordDate: null, activeWithdrawalCount: 0, operatingProfit: null },
  ],
  notes: ["no_costs_recorded", "feed_not_costed"],
};

export function realSummary(farmId: string | null): PortfolioResponse {
  if (!farmId) return summary;

  const farm = summary.farms.find((f) => f.farmId === farmId);
  if (!farm) return { ...summary, farms: [], scope: { kind: "farm", farmId, farmName: null } };

  const mine = (items: PortfolioSignal[]) => items.filter((s) => s.farmId === farmId);
  return {
    ...summary,
    scope: { kind: "farm", farmId, farmName: farm.name },
    farms: [farm],
    needsAction: { totalCount: mine(needsAction).length, items: mine(needsAction) },
    dataGaps: { totalCount: mine(dataGaps).length, items: mine(dataGaps), asOfDate: "2026-11-25" },
  };
}

const flocks: Record<string, FlockBreakdownResponse["flocks"]> = {
  [JOMAA]: [
    { flockId: LAYER, flockName: "Layer Batch 001", flockType: "layers", currentCount: 1373, placementDate: "2026-07-15", ageDays: 137, status: "active", latestRecordDate: "2026-11-09", latestEggs: 770, latestMortality: 11, recordsLogged: 27, assessable: true, attentionCount: 1, dataGapCount: 1, state: "attention" },
    { flockId: BROILER, flockName: "Broiler Batch 001", flockType: "broilers", currentCount: 2000, placementDate: "2026-08-01", ageDays: 120, status: "active", latestRecordDate: null, latestEggs: null, latestMortality: null, recordsLogged: 0, assessable: false, attentionCount: 0, dataGapCount: 1, state: "unassessable" },
  ],
  [HEHO]: [
    { flockId: HEHO_FLOCK, flockName: null, flockType: "layers", currentCount: 2000, placementDate: "2026-11-01", ageDays: 28, status: "active", latestRecordDate: null, latestEggs: null, latestMortality: null, recordsLogged: 0, assessable: false, attentionCount: 0, dataGapCount: 1, state: "unassessable" },
  ],
};

export function realFlocks(farmId: string): FlockBreakdownResponse {
  const farm = summary.farms.find((f) => f.farmId === farmId);
  return {
    generatedAt: NOW,
    scope: { kind: "farm", farmId, farmName: farm?.name ?? null },
    flocks: flocks[farmId] ?? [],
  };
}