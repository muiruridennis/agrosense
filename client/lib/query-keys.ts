// lib/query-keys.ts

import { FarmRecordsFilters } from "@/types/flock-records";

/**
 * ============================================================================
 * FARM QUERY KEYS
 * ============================================================================
 *
 * Resources that belong to one specific farm.
 *
 * Example:
 *   GET /farms/:farmId
 *   GET /farms/:farmId/poultry/houses
 *   GET /farms/:farmId/flocks
 */
export const farmKeys = {
  all: ["farms"] as const,

  detail: (farmId: string) => [...farmKeys.all, farmId] as const,

  houses: (farmId: string) => [...farmKeys.all, farmId, "houses"] as const,

  flocks: (farmId: string) => [...farmKeys.all, farmId, "flocks"] as const,

  production: (farmId: string) =>
    [...farmKeys.all, farmId, "production"] as const,

  finance: (farmId: string) => [...farmKeys.all, farmId, "finance"] as const,

  inventory: (farmId: string) =>
    [...farmKeys.all, farmId, "inventory"] as const,

  alerts: (farmId: string) => [...farmKeys.all, farmId, "alerts"] as const,
  flockRecords: (farmId: string, filters: FarmRecordsFilters) =>
    [...farmKeys.all, farmId, "flock-records", filters] as const,

  missingRecords: (farmId: string, date: string) =>
    [...farmKeys.all, farmId, "flock-records", "missing", date] as const,
};

/**
 * ============================================================================
 * HOUSE QUERY KEYS
 * ============================================================================
 *
 * Resources belonging to a specific poultry house.
 *
 * Example:
 *   GET /farms/:farmId/poultry/houses/:houseId
 *
 * The farmId is intentionally not part of the key because houseId is already
 * globally unique in the application.
 */
export const houseKeys = {
  all: ["houses"] as const,

  detail: (houseId: string) => [...houseKeys.all, houseId] as const,

  flocks: (houseId: string) => [...houseKeys.all, houseId, "flocks"] as const,
};

/**
 * ============================================================================
 * FLOCK QUERY KEYS
 * ============================================================================
 *
 * Resources belonging to a specific flock.
 *
 * Example:
 *   GET /farms/:farmId/flocks/:flockId
 *   GET /farms/:farmId/flocks/:flockId/records
 *
 * The flockId is globally unique, so these keys don't require farmId.
 */
export const flockKeys = {
  all: ["flocks"] as const,

  detail: (flockId: string) => [...flockKeys.all, flockId] as const,

  records: (flockId: string) => [...flockKeys.all, flockId, "records"] as const,

  summary: (flockId: string) => [...flockKeys.all, flockId, "summary"] as const,

  performance: (flockId: string) =>
    [...flockKeys.all, flockId, "performance"] as const,

  forecast: (flockId: string) =>
    [...flockKeys.all, flockId, "forecast"] as const,

  todayRecord: (flockId: string) =>
    [...flockKeys.all, flockId, "today-record"] as const,

  pendingReview: (flockId: string) =>
    [...flockKeys.all, flockId, "pending-review"] as const,
};

/**
 * ============================================================================
 * FLOCK RECORD QUERY KEYS
 * ============================================================================
 *
 * A record has its own globally unique ID.
 */
export const recordKeys = {
  all: ["records"] as const,

  detail: (recordId: string) => [...recordKeys.all, recordId] as const,
};

/**
 * ============================================================================
 * FLOCK ANALYTICS QUERY KEYS
 * ============================================================================
 *
 * Analytics endpoints require BOTH farmId and flockId at the API level:
 *
 *   /farms/:farmId/flocks/:flockId/summary
 *   /farms/:farmId/flocks/:flockId/feed-efficiency
 *   /farms/:farmId/flocks/:flockId/egg-production-trend
 *   etc.
 *
 * Therefore both IDs are deliberately represented in these cache keys.
 *
 * This is different from flockKeys because these endpoints are a distinct
 * analytics resource.
 */
export const flockAnalyticsKeys = {
  all: ["flock-analytics"] as const,

  flock: (farmId: string, flockId: string) =>
    [...flockAnalyticsKeys.all, farmId, flockId] as const,

  summary: (farmId: string, flockId: string) =>
    [...flockAnalyticsKeys.flock(farmId, flockId), "summary"] as const,

  mortalityBreakdown: (farmId: string, flockId: string) =>
    [
      ...flockAnalyticsKeys.flock(farmId, flockId),
      "mortality-breakdown",
    ] as const,

  feedEfficiency: (farmId: string, flockId: string) =>
    [...flockAnalyticsKeys.flock(farmId, flockId), "feed-efficiency"] as const,

  eggProductionTrend: (farmId: string, flockId: string, days: number) =>
    [
      ...flockAnalyticsKeys.flock(farmId, flockId),
      "egg-production-trend",
      days,
    ] as const,

  growthTrend: (farmId: string, flockId: string, days: number) =>
    [
      ...flockAnalyticsKeys.flock(farmId, flockId),
      "growth-trend",
      days,
    ] as const,

  forecast: (farmId: string, flockId: string, targetWeightKg: number) =>
    [
      ...flockAnalyticsKeys.flock(farmId, flockId),
      "forecast",
      targetWeightKg,
    ] as const,
};

/**
 * ============================================================================
 * PORTFOLIO QUERY KEYS
 * ============================================================================
 *
 * These represent TRUE portfolio-level data.
 *
 * The important architectural rule:
 *
 *   Portfolio scope
 *        ↓
 *   Backend computes/aggregates
 *        ↓
 *   Frontend receives portfolio data
 *
 * We do NOT use:
 *
 *   portfolioKeys.flocks(farmIds)
 *
 * because that would imply the frontend is responsible for identifying all
 * farms and constructing a portfolio from farm-level responses.
 *
 * Once portfolio endpoints exist, the portfolio itself is the resource.
 */
export const portfolioKeys = {
  all: ["portfolio"] as const,
  farm: (farmId: string) => [...portfolioKeys.all, "farms", farmId] as const,

  summary: () => [...portfolioKeys.all, "summary"] as const,

  houses: () => [...portfolioKeys.all, "houses"] as const,

  flocks: () => [...portfolioKeys.all, "flocks"] as const,

  production: () => [...portfolioKeys.all, "production"] as const,

  finance: () => [...portfolioKeys.all, "finance"] as const,

  inventory: () => [...portfolioKeys.all, "inventory"] as const,

  alerts: () => [...portfolioKeys.all, "alerts"] as const,
};

/**
 * ============================================================================
 * VACCINATION QUERY KEYS
 * ============================================================================
 *
 * Vaccinations are attached to a flock, but the API also requires farmId.
 *
 * Keeping these separate gives us clean invalidation when vaccination data
 * changes without unnecessarily invalidating all flock queries.
 */
export const vaccinationKeys = {
  all: ["vaccinations"] as const,

  records: (farmId: string, flockId: string) =>
    [...vaccinationKeys.all, farmId, flockId, "records"] as const,

  schedules: (farmId: string, flockId: string) =>
    [...vaccinationKeys.all, farmId, flockId, "schedules"] as const,

  upcomingSchedules: (farmId: string, flockId: string) =>
    [...vaccinationKeys.schedules(farmId, flockId), "upcoming"] as const,

  overdueSchedules: (farmId: string, flockId: string) =>
    [...vaccinationKeys.schedules(farmId, flockId), "overdue"] as const,

  scheduleDetail: (farmId: string, flockId: string, scheduleId: string) =>
    [...vaccinationKeys.schedules(farmId, flockId), scheduleId] as const,
};

/**
 * ============================================================================
 * INVENTORY QUERY KEYS
 * ============================================================================
 */
export const inventoryKeys = {
  all: ["inventory"] as const,

  items: (farmId: string) => [...inventoryKeys.all, farmId, "items"] as const,

  current: (farmId: string) =>
    [...inventoryKeys.all, farmId, "current"] as const,

  currentItem: (farmId: string, itemId: string) =>
    [...inventoryKeys.current(farmId), itemId] as const,

  purchases: (farmId: string, itemId: string) =>
    [...inventoryKeys.all, farmId, "purchases", itemId] as const,

  alerts: (farmId: string) => [...inventoryKeys.all, farmId, "alerts"] as const,

  summary: (farmId: string) =>
    [...inventoryKeys.all, farmId, "summary"] as const,
};

/**
 * ============================================================================
 * FINANCE QUERY KEYS
 * ============================================================================
 */
export const financeKeys = {
  all: ["finance"] as const,

  costs: (farmId: string) => [...financeKeys.all, farmId, "costs"] as const,

  revenue: (farmId: string) => [...financeKeys.all, farmId, "revenue"] as const,

  summary: (farmId: string, period: string) =>
    [...financeKeys.all, farmId, "summary", period] as const,

  compare: (farmId: string) => [...financeKeys.all, farmId, "compare"] as const,

  profitLoss: (farmId: string, period: string) =>
    [...financeKeys.all, farmId, "pl", period] as const,

  health: (farmId: string) => [...financeKeys.all, farmId, "health"] as const,

  cashflowSummary: (farmId: string) =>
    [...financeKeys.all, farmId, "cashflow", "summary"] as const,

  budget: (farmId: string, period: string) =>
    [...financeKeys.all, farmId, "budget", period] as const,
};

/**
 * ============================================================================
 * PRICING QUERY KEYS
 * ============================================================================
 */
export const pricingKeys = {
  all: ["pricing"] as const,

  current: (farmId: string) => [...pricingKeys.all, farmId, "current"] as const,

  versions: (farmId: string) =>
    [...pricingKeys.all, farmId, "versions"] as const,

  history: (farmId: string) => [...pricingKeys.all, farmId, "history"] as const,

  scheduled: (farmId: string) =>
    [...pricingKeys.all, farmId, "scheduled"] as const,
};

/**
 * ============================================================================
 * NOTIFICATION QUERY KEYS
 * ============================================================================
 */
export const notificationKeys = {
  all: ["notifications"] as const,

  user: () => [...notificationKeys.all, "user"] as const,

  detail: (notificationId: string) =>
    [...notificationKeys.all, notificationId] as const,

  status: (notificationId: string) =>
    [...notificationKeys.all, notificationId, "status"] as const,
};

/**
 * ============================================================================
 * FARM MEMBER QUERY KEYS
 * ============================================================================
 */
export const farmMemberKeys = {
  all: ["farm-members"] as const,

  list: (farmId: string) => [...farmMemberKeys.all, farmId] as const,

  summary: (farmId: string) =>
    [...farmMemberKeys.all, farmId, "summary"] as const,

  detail: (farmId: string, memberId: string) =>
    [...farmMemberKeys.all, farmId, memberId] as const,

  invitations: (farmId: string) =>
    [...farmMemberKeys.all, farmId, "invitations"] as const,

  invitationDetail: (farmId: string, invitationId: string) =>
    [...farmMemberKeys.invitations(farmId), invitationId] as const,
};

/**
 * ============================================================================
 * INSIGHT QUERY KEYS
 * ============================================================================
 */
export const insightKeys = {
  all: ["insights"] as const,

  /** Fan-out list for one farm — one entry per flock under the hood. */
  farm: (farmId: string) => [...insightKeys.all, "farm", farmId] as const,

  /** A single flock's raw insight response. */
  flock: (farmId: string, flockId: string) =>
    [...insightKeys.all, "flock", farmId, flockId] as const,
};

// Add to the bottom of lib/query-keys.ts
export const healthKeys = {
  all: (farmId: string) => ["health", farmId] as const,

  overview: (farmId: string, date: string) =>
    [...healthKeys.all(farmId), "overview", date] as const,

  alerts: (farmId: string, filters?: Record<string, unknown>) =>
    [...healthKeys.all(farmId), "alerts", filters ?? {}] as const,

  alert: (farmId: string, alertId: string) =>
    [...healthKeys.all(farmId), "alert", alertId] as const,

  incidents: (farmId: string, filters?: Record<string, unknown>) =>
    [...healthKeys.all(farmId), "incidents", filters ?? {}] as const,

  incident: (farmId: string, incidentId: string) =>
    [...healthKeys.all(farmId), "incident", incidentId] as const,

  treatments: (farmId: string, filters?: Record<string, unknown>) =>
    [...healthKeys.all(farmId), "treatments", filters ?? {}] as const,

  withdrawals: (farmId: string, date: string) =>
    [...healthKeys.all(farmId), "withdrawals", date] as const,
};

// ── Sales ─────────────────────────────────────────────────────────────────
export const salesKeys = {
  all: ["sales"] as const,
  lists: (farmId: string) => [...salesKeys.all, farmId, "list"] as const,
  list: (farmId: string, filters?: unknown) =>
    filters === undefined
      ? ([...salesKeys.lists(farmId)] as const)
      : ([...salesKeys.lists(farmId), filters] as const),
  listFiltered: (farmId: string, filters: unknown) =>
    [...salesKeys.lists(farmId), filters] as const,
  details: (farmId: string) => [...salesKeys.all, farmId, "detail"] as const,
  detail: (farmId: string, saleId: string) =>
    [...salesKeys.details(farmId), saleId] as const,
  payments: (farmId: string, saleId: string, includeVoided?: boolean) =>
    includeVoided === undefined
      ? ([...salesKeys.detail(farmId, saleId), "payments"] as const)
      : ([
          ...salesKeys.detail(farmId, saleId),
          "payments",
          includeVoided,
        ] as const),
  acknowledgement: (farmId: string, saleId: string) =>
    [...salesKeys.detail(farmId, saleId), "ack"] as const,
  buyers: (farmId: string) => [...salesKeys.all, farmId, "buyers"] as const,
  buyerList: (farmId: string, filters?: unknown) =>
    filters === undefined
      ? ([...salesKeys.buyers(farmId)] as const)
      : ([...salesKeys.buyers(farmId), filters] as const),
  buyersFiltered: (farmId: string, filters: unknown) =>
    [...salesKeys.buyers(farmId), filters] as const,
  buyer: (farmId: string, buyerId: string) =>
    [...salesKeys.buyers(farmId), "detail", buyerId] as const,
};

export const dispatchKeys = {
  all: ["dispatch"] as const,
  list: (farmId: string) => [...dispatchKeys.all, farmId, "list"] as const,
  listFiltered: (farmId: string, filters: Record<string, unknown>) =>
    [...dispatchKeys.list(farmId), filters] as const,
  detail: (farmId: string, dispatchId: string) =>
    [...dispatchKeys.all, farmId, "detail", dispatchId] as const,
  history: (farmId: string, dispatchId: string) =>
    [...dispatchKeys.detail(farmId, dispatchId), "history"] as const,
};
