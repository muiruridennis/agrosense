// lib/fixtures/portfolio/degraded-current.ts
//
// Fixture: the current dev dataset as returned by GET /dashboard/summary
// on 2026-11-26.
//
// What it exercises:
//   - Two farms in different degraded states (attention, data_incomplete)
//   - Three needs-action signals (finance, inventory, health) at high/high/medium
//   - Three data gaps, including a flock that has never logged
//   - Production: zero approved records in the window (all perDay = 0)
//   - Production rate: null (no in-window data)
//   - Money: costs = 0 → operatingProfit null → costsQuality unavailable
//   - Money previous period populated, change.revenuePct = -51
//   - Notes: no_costs_recorded AND feed_not_costed (two distinct cost issues)
//   - Null flockName on Heho's flock (never logged, no name)
//   - lastRecordDate: "2026-11-09" on Jomaa, null on Heho
//
// What it does NOT exercise (see sibling fixtures):
//   - Populated production (see golden-path.ts)
//   - money: null (worker role) (see worker-role.ts)
//   - 5 farms with different states (see mixed-farms.ts)
//   - Truncation, partial failure (see edge-cases/)
//
// This is the fixture most frontend components should be developed against
// first. If a component renders correctly here — with "0 eggs / no records",
// "profit —", "3 gaps" — it will render correctly in production because
// these are the hardest states to get right and the easiest to break.

import type { PortfolioResponse } from "@/lib/types/portfolio";

export const degradedCurrent: PortfolioResponse = {
  generatedAt: "2026-11-26T17:48:51.338Z",
  scope: {
    kind: "portfolio",
    farmId: null,
    farmName: null,
  },
  unavailable: [],
  needsAction: {
    totalCount: 3,
    items: [
      {
        key: "48f5d0dc-0172-41f6-be84-a44cbbab6828:-:-:receivables",
        lane: "needs_action",
        source: "finance",
        sources: ["finance"],
        farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
        farmName: "Jomaa Farm",
        flockId: null,
        flockName: null,
        severity: "high",
        reason: "financial_exposure",
        title: "Overdue customer receipts need attention",
        description: "KES 28,500 is overdue, the oldest for 41 days.",
        detectedAt: "2026-11-26T17:48:50.408Z",
        dataThrough: "2026-11-26",
        deepLink: {
          farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
          flockId: null,
        },
      },
      {
        key: "48f5d0dc-0172-41f6-be84-a44cbbab6828:-:16856609-1d88-448c-9f02-558243c12cf8:stock",
        lane: "needs_action",
        source: "inventory",
        sources: ["inventory"],
        farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
        farmName: "Jomaa Farm",
        flockId: null,
        flockName: null,
        severity: "high",
        reason: "threshold",
        title: "Critical stock needs attention",
        description: "Amprolium 20% is out of stock. Reorder now.",
        detectedAt: "2026-11-26T17:48:50.424Z",
        dataThrough: null,
        deepLink: {
          farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
          flockId: null,
        },
      },
      {
        key: "48f5d0dc-0172-41f6-be84-a44cbbab6828:88736ec4-da3c-4a8b-9988-f10a6b71150b:-:egg_production",
        lane: "needs_action",
        source: "health",
        sources: ["health"],
        farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
        farmName: "Jomaa Farm",
        flockId: "88736ec4-da3c-4a8b-9988-f10a6b71150b",
        flockName: "Layer Batch 001",
        severity: "medium",
        reason: "real_event",
        title: "Egg production is lower than usual — Layer Batch 001",
        description:
          "Health incident (suspected), open for 18 days on Layer Batch 001.",
        detectedAt: "2026-11-08T07:15:44.534Z",
        dataThrough: "2026-11-25",
        deepLink: {
          farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
          flockId: "88736ec4-da3c-4a8b-9988-f10a6b71150b",
        },
      },
    ],
  },
  dataGaps: {
    totalCount: 3,
    items: [
      {
        key: "48f5d0dc-0172-41f6-be84-a44cbbab6828:88736ec4-da3c-4a8b-9988-f10a6b71150b:-:records",
        lane: "data_gap",
        source: "records",
        sources: ["records", "insight", "health"],
        farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
        farmName: "Jomaa Farm",
        flockId: "88736ec4-da3c-4a8b-9988-f10a6b71150b",
        flockName: "Layer Batch 001",
        severity: "high",
        reason: "stale_records",
        title: "No submitted records for 17 days",
        description:
          "Layer Batch 001 has daily records that need updating. Egg production: last recorded 9 November 2026 (17 days ago); Feed consumption: last recorded 9 November 2026 (17 days ago). Until these records are updated, AgroSense may not be able to assess the flock's recent performance reliably. Records saved up to 2026-11-11 are not yet submitted or approved.",
        detectedAt: "2026-11-26T17:48:51.337Z",
        dataThrough: "2026-11-09",
        deepLink: {
          farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
          flockId: "88736ec4-da3c-4a8b-9988-f10a6b71150b",
        },
      },
      {
        key: "b7d387ef-1c74-4252-a38d-9fa51ee448c8:bf5cbeab-a14d-4683-9984-8b913d1fda25:-:records",
        lane: "data_gap",
        source: "records",
        sources: ["records"],
        farmId: "b7d387ef-1c74-4252-a38d-9fa51ee448c8",
        farmName: "Heho farm",
        flockId: "bf5cbeab-a14d-4683-9984-8b913d1fda25",
        flockName: null,
        severity: "medium",
        reason: "missing_data",
        title: "Flock has never logged a record",
        description:
          "This flock has no daily records yet, so AgroSense cannot assess it.",
        detectedAt: "2026-11-26T17:48:51.336Z",
        dataThrough: null,
        deepLink: {
          farmId: "b7d387ef-1c74-4252-a38d-9fa51ee448c8",
          flockId: "bf5cbeab-a14d-4683-9984-8b913d1fda25",
        },
      },
      {
        key: "48f5d0dc-0172-41f6-be84-a44cbbab6828:90bf9532-dcd2-4069-877b-02d957adae45:-:records",
        lane: "data_gap",
        source: "records",
        sources: ["records"],
        farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
        farmName: "Jomaa Farm",
        flockId: "90bf9532-dcd2-4069-877b-02d957adae45",
        flockName: "Broiler Batch 001",
        severity: "medium",
        reason: "missing_data",
        title: "Flock has never logged a record",
        description:
          "This flock has no daily records yet, so AgroSense cannot assess it.",
        detectedAt: "2026-11-26T17:48:51.337Z",
        dataThrough: null,
        deepLink: {
          farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
          flockId: "90bf9532-dcd2-4069-877b-02d957adae45",
        },
      },
    ],
    asOfDate: "2026-11-25",
  },
  money: {
    currency: "KES",
    basis: "accrual",
    period: {
      from: "2026-11-01",
      to: "2026-11-26",
      days: 26,
    },
    revenue: 23750,
    costs: 0,
    operatingProfit: null,
    profitReason: "no_costs_recorded",
    receivablesOutstanding: 33000,
    overdueReceivables: 28500,
    overdueBuyerCount: 3,
    oldestOverdueDays: 41,
    topDebtors: [
      {
        buyerName: "Highway Butchery",
        amount: 10000,
        oldestOverdueDays: 41,
      },
      {
        buyerName: "Mama Njeri Grocers",
        amount: 9500,
        oldestOverdueDays: 41,
      },
      {
        buyerName: "Local market",
        amount: 9000,
        oldestOverdueDays: 41,
      },
    ],
    farmsIncluded: 2,
    farmsTotal: 2,
    costsQuality: {
      coverage: 0,
      status: "unavailable",
      reason: "Feed was consumed but never costed through inventory",
    },
    previous: {
      revenue: 48500,
      costs: 36000,
      operatingProfit: 12500,
    },
    change: {
      revenuePct: -51,
      costsPct: null,
      operatingProfitChange: null,
    },
  },
  production: {
    period: {
      from: "2026-11-19",
      to: "2026-11-25",
    },
    previousPeriod: {
      from: "2026-11-12",
      to: "2026-11-18",
    },
    eggs: {
      current: {
        totalEggs: 0,
        fullTrays: 0,
        looseEggs: 0,
        display: "0 eggs",
      },
      previous: {
        totalEggs: 0,
        fullTrays: 0,
        looseEggs: 0,
        display: "0 eggs",
      },
      changePct: null,
      awaitingApproval: {
        totalEggs: 0,
        fullTrays: 0,
        looseEggs: 0,
        display: "0 eggs",
      },
      flocksWithPendingApproval: 0,
      perDay: [
        {
          date: "2026-11-19",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-20",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-21",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-22",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-23",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-24",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-25",
          totalEggs: 0,
          fullTrays: 0,
          looseEggs: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
      ],
    },
    mortality: {
      current: 0,
      previous: 0,
      changePct: null,
      perDay: [
        {
          date: "2026-11-19",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-20",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-21",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-22",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-23",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-24",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
        {
          date: "2026-11-25",
          mortality: 0,
          flocksReporting: 0,
          flocksExpected: 2,
        },
      ],
    },
    productionRate: null,
    layerFlocksTotal: 2,
    layerFlocksReporting: 0,
  },
  farms: [
    {
      farmId: "48f5d0dc-0172-41f6-be84-a44cbbab6828",
      name: "Jomaa Farm",
      state: "attention",
      openFlocks: 2,
      liveBirds: 3373,
      unassessableFlocks: 1,
      needsActionCount: 3,
      dataGapCount: 2,
      topSignal: {
        title: "Overdue customer receipts need attention",
        severity: "high",
        source: "finance",
        reason: "financial_exposure",
      },
      sourcesUnavailable: [],
      lastRecordDate: "2026-11-09",
      activeWithdrawalCount: 0,
      operatingProfit: null,
    },
    {
      farmId: "b7d387ef-1c74-4252-a38d-9fa51ee448c8",
      name: "Heho farm",
      state: "data_incomplete",
      openFlocks: 1,
      liveBirds: 2000,
      unassessableFlocks: 1,
      needsActionCount: 0,
      dataGapCount: 1,
      topSignal: {
        title: "Flock has never logged a record",
        severity: "medium",
        source: "records",
        reason: "missing_data",
      },
      sourcesUnavailable: [],
      lastRecordDate: null,
      activeWithdrawalCount: 0,
      operatingProfit: null,
    },
  ],
  notes: ["no_costs_recorded", "feed_not_costed"],
};