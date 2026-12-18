// lib/fixtures/portfolio/golden-path.ts
//
// Fixture: a fully healthy dataset with populated production, money, and
// change values. Every panel renders with real data.
//
// What it exercises:
//   - Production: 14 days of approved records on two layer flocks
//     (2,842 eggs total). Current and previous periods both populated.
//     changePct = +9.6 (positive trend). Per-day array with non-zero values.
//     flocksReporting = 2 on every day.
//   - Production rate: 72.4% across 2 flocks
//   - Awaiting approval: 210 eggs pending on one flock
//   - Money: full P&L — revenue 68,250, costs 41,300, profit 26,950
//   - Money change: +31.3% revenue, +19.7% costs, +9,450 profit delta
//   - Costs quality: 100% coverage — all recorded feed was costed
//   - Receivables: KES 5,000 outstanding, NONE overdue (happy path)
//   - Farms: one healthy (Kisumu), one attention (Nakuru — medium feed signal)
//   - needsAction: 1 medium health signal on a broiler flock
//   - dataGaps: empty — everyone is logging
//   - notes: empty — nothing wrong
//
// What it does NOT exercise (see sibling fixtures):
//   - Degraded states (see degraded-current.ts)
//   - Critical severity, idle farms, worker role, truncation
//
// Design intent: this is what the dashboard looks like on a good day.
// Every component should be visually verified against BOTH this fixture
// and degraded-current.ts. A component that only looks good here is
// wrong — a component that only looks good in degraded state is
// incomplete.

import type { PortfolioResponse } from "@/types/portfolio";

export const goldenPath: PortfolioResponse = {
  generatedAt: "2026-11-26T17:48:51.338Z",
  scope: {
    kind: "portfolio",
    farmId: null,
    farmName: null,
  },
  unavailable: [],
  needsAction: {
    totalCount: 1,
    items: [
      {
        key: "c3a9e7a1-0000-0000-0000-nakuru0002:-:b2b2b2b2-0000-0000-0000-broiler002:-:feed_intake",
        lane: "needs_action",
        source: "health",
        sources: ["health", "insight"],
        farmId: "c3a9e7a1-0000-0000-0000-nakuru0002",
        farmName: "Nakuru Layers",
        flockId: "b2b2b2b2-0000-0000-0000-broiler002",
        flockName: "Broiler Batch 002",
        severity: "medium",
        reason: "threshold",
        title: "Feed intake trending up on Broiler Batch 002",
        description:
          "Feed consumption has risen 12% over the last 5 days, faster than expected for this flock's age. Watch for feed wastage or early signs of illness.",
        detectedAt: "2026-11-26T06:14:22.000Z",
        dataThrough: "2026-11-25",
        deepLink: {
          farmId: "c3a9e7a1-0000-0000-0000-nakuru0002",
          flockId: "b2b2b2b2-0000-0000-0000-broiler002",
        },
      },
    ],
  },
  dataGaps: {
    totalCount: 0,
    items: [],
    asOfDate: "2026-11-26",
  },
  money: {
    currency: "KES",
    basis: "accrual",
    period: {
      from: "2026-11-01",
      to: "2026-11-26",
      days: 26,
    },
    revenue: 68250,
    costs: 41300,
    operatingProfit: 26950,
    profitReason: null,
    receivablesOutstanding: 5000,
    overdueReceivables: 0,
    overdueBuyerCount: 0,
    oldestOverdueDays: null,
    topDebtors: [],
    farmsIncluded: 2,
    farmsTotal: 2,
    costsQuality: {
      coverage: 100,
      status: "complete",
      reason: null,
    },
    previous: {
      revenue: 52000,
      costs: 34500,
      operatingProfit: 17500,
    },
    change: {
      revenuePct: 31.3,
      costsPct: 19.7,
      operatingProfitChange: 9450,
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
        totalEggs: 1842,
        fullTrays: 61,
        looseEggs: 12,
        display: "1,842 eggs = 61 trays + 12 loose eggs",
      },
      previous: {
        totalEggs: 1680,
        fullTrays: 56,
        looseEggs: 0,
        display: "1,680 eggs = 56 trays",
      },
      changePct: 9.6,
      awaitingApproval: {
        totalEggs: 210,
        fullTrays: 7,
        looseEggs: 0,
        display: "210 eggs = 7 trays",
      },
      flocksWithPendingApproval: 1,
      perDay: [
        {
          date: "2026-11-19",
          totalEggs: 252,
          fullTrays: 8,
          looseEggs: 12,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-20",
          totalEggs: 258,
          fullTrays: 8,
          looseEggs: 18,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-21",
          totalEggs: 268,
          fullTrays: 8,
          looseEggs: 28,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-22",
          totalEggs: 262,
          fullTrays: 8,
          looseEggs: 22,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-23",
          totalEggs: 265,
          fullTrays: 8,
          looseEggs: 25,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-24",
          totalEggs: 272,
          fullTrays: 9,
          looseEggs: 2,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-25",
          totalEggs: 265,
          fullTrays: 8,
          looseEggs: 25,
          flocksReporting: 2,
          flocksExpected: 2,
        },
      ],
    },
    mortality: {
      current: 8,
      previous: 12,
      changePct: -33.3,
      perDay: [
        {
          date: "2026-11-19",
          mortality: 1,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-20",
          mortality: 2,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-21",
          mortality: 0,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-22",
          mortality: 1,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-23",
          mortality: 2,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-24",
          mortality: 1,
          flocksReporting: 2,
          flocksExpected: 2,
        },
        {
          date: "2026-11-25",
          mortality: 1,
          flocksReporting: 2,
          flocksExpected: 2,
        },
      ],
    },
    productionRate: {
      currentAvgPercent: 72.4,
      flocksWithRate: 2,
    },
    layerFlocksTotal: 2,
    layerFlocksReporting: 2,
  },
  farms: [
    {
      farmId: "a1a1a1a1-0000-0000-0000-kisumu0001",
      name: "Kisumu Poultry",
      state: "healthy",
      openFlocks: 1,
      liveBirds: 850,
      unassessableFlocks: 0,
      needsActionCount: 0,
      dataGapCount: 0,
      topSignal: null,
      sourcesUnavailable: [],
      lastRecordDate: "2026-11-25",
      activeWithdrawalCount: 0,
      operatingProfit: 26950,
    },
    {
      farmId: "c3a9e7a1-0000-0000-0000-nakuru0002",
      name: "Nakuru Layers",
      state: "attention",
      openFlocks: 2,
      liveBirds: 2400,
      unassessableFlocks: 0,
      needsActionCount: 1,
      dataGapCount: 0,
      topSignal: {
        title: "Feed intake trending up on Broiler Batch 002",
        severity: "medium",
        source: "health",
        reason: "threshold",
      },
      sourcesUnavailable: [],
      lastRecordDate: "2026-11-26",
      activeWithdrawalCount: 0,
      operatingProfit: null,
    },
  ],
  notes: [],
};