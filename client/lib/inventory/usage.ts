// lib/inventory/usage.ts
//
// The usage report's rules, as pure functions: what the URL means, what is
// sent to the API, and how rows become a spreadsheet. No React.

import { addDays, isStrictDay } from "@/lib/flock-records/dates";
import { consumptionFinanceState, FINANCE_STATE_LABEL } from "@/lib/inventory/insights";
import { StockConsumptionSource, type StockConsumption, type StockUnit } from "@/types/inventory";

export type UsageRange = "7d" | "30d" | "90d" | "custom";

export interface UsageFilters {
  range: UsageRange;
  /** Only used when range = "custom" (inclusive YYYY-MM-DD). */
  from: string | null;
  to: string | null;
  flockId: string | null;
  itemId: string | null;
  source: StockConsumptionSource | null;
  includeVoided: boolean;
  page: number;
  size: number;
}

export const USAGE_DEFAULTS: UsageFilters = {
  range: "30d",
  from: null,
  to: null,
  flockId: null,
  itemId: null,
  source: null,
  includeVoided: false,
  page: 1,
  size: 25,
};

/** The API returns at most this many rows per request. */
export const API_PAGE_LIMIT = 200;
export const PAGE_SIZES = [10, 25, 50, 100] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RANGES: readonly UsageRange[] = ["7d", "30d", "90d", "custom"];
const SOURCES = Object.values(StockConsumptionSource) as string[];

/** Reads filters from a query string; anything invalid falls back to the default. */
export function parseUsageFilters(search: URLSearchParams): UsageFilters {
  const range = search.get("range") as UsageRange | null;
  const from = search.get("from");
  const to = search.get("to");
  const flock = search.get("flock");
  const item = search.get("item");
  const source = search.get("source");
  const page = Number(search.get("page"));
  const size = Number(search.get("size"));

  const customOk = !!from && !!to && isStrictDay(from) && isStrictDay(to) && from <= to;
  const wanted = range && RANGES.includes(range) ? range : null;

  return {
    // A "custom" range without two valid dates is meaningless: use the default.
    range: wanted === "custom" ? (customOk ? "custom" : USAGE_DEFAULTS.range) : (wanted ?? (customOk ? "custom" : USAGE_DEFAULTS.range)),
    from: customOk ? from : null,
    to: customOk ? to : null,
    flockId: flock && UUID.test(flock) ? flock : null,
    itemId: item && UUID.test(item) ? item : null,
    source: source && SOURCES.includes(source) ? (source as StockConsumptionSource) : null,
    includeVoided: search.get("voided") === "1",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : USAGE_DEFAULTS.size,
  };
}

/** Writes only what differs from the defaults, so URLs stay short. */
export function serializeUsageFilters(f: UsageFilters): string {
  const p = new URLSearchParams();
  if (f.range !== USAGE_DEFAULTS.range) p.set("range", f.range);
  if (f.range === "custom" && f.from && f.to) {
    p.set("from", f.from);
    p.set("to", f.to);
  }
  if (f.flockId) p.set("flock", f.flockId);
  if (f.itemId) p.set("item", f.itemId);
  if (f.source) p.set("source", f.source);
  if (f.includeVoided) p.set("voided", "1");
  if (f.page !== 1) p.set("page", String(f.page));
  if (f.size !== USAGE_DEFAULTS.size) p.set("size", String(f.size));
  return p.toString();
}

/** The concrete dates the filter means today (`today` = farm calendar day). */
export function resolveRange(f: Pick<UsageFilters, "range" | "from" | "to">, today: string) {
  if (f.range === "custom" && f.from && f.to) return { from: f.from, to: f.to };
  const days = f.range === "7d" ? 7 : f.range === "90d" ? 90 : 30;
  return { from: addDays(today, -(days - 1)), to: today };
}

/** What the API filters on (the same for the list and the summary). */
export function toQuery(f: UsageFilters, today: string) {
  const { from, to } = resolveRange(f, today);
  return {
    from,
    to,
    ...(f.flockId ? { flockId: f.flockId } : {}),
    ...(f.itemId ? { itemId: f.itemId } : {}),
    ...(f.source ? { source: f.source } : {}),
  };
}

/** Changing what is listed returns to page 1 (unless the page is what changed). */
export function applyFilterPatch(f: UsageFilters, patch: Partial<UsageFilters>): UsageFilters {
  const next = { ...f, ...patch };
  const refiltered = (Object.keys(patch) as Array<keyof UsageFilters>).some((k) => k !== "page");
  if (refiltered && !("page" in patch)) next.page = 1;
  if (patch.range && patch.range !== "custom") {
    next.from = null;
    next.to = null;
  }
  return next;
}

export const hasActiveFilters = (f: UsageFilters) =>
  !!(f.flockId || f.itemId || f.source || f.includeVoided);

/** Share of the total, 0–100, safe against an empty total. */
export const shareOf = (part: number, total: number) =>
  total > 0 ? Math.max(0, Math.min(100, (part / total) * 100)) : 0;

/* ═══════════════════════════════════════════════════════════════════════
   CSV
   ═══════════════════════════════════════════════════════════════════════ */

/** RFC-4180 escaping, plus a guard against spreadsheet formula injection. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  // A cell starting with = + - @ would be executed as a formula by Excel/Sheets.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export interface UsageCsvLookups {
  item: (id: string) => { name: string; unit: StockUnit | string } | undefined;
  flock: (id: string) => string | undefined;
}

const SOURCE_LABEL: Record<StockConsumptionSource, string> = {
  [StockConsumptionSource.MANUAL]: "Manual",
  [StockConsumptionSource.FLOCK_RECORD]: "Flock record",
  [StockConsumptionSource.HEALTH_EVENT]: "Health event",
  [StockConsumptionSource.VACCINATION]: "Vaccination",
};
export const sourceLabel = (s: StockConsumptionSource) => SOURCE_LABEL[s] ?? s;

export function usageToCsv(rows: StockConsumption[], lookups: UsageCsvLookups): string {
  const header = ["Date", "Item", "Quantity", "Unit", "Cost (KES)", "Flock", "Source", "Reason", "Finance", "Status"];
  const lines = rows.map((r) => {
    const item = lookups.item(r.itemId);
    return [
      r.consumptionDate.slice(0, 10),
      item?.name ?? r.itemId,
      r.quantity,
      item?.unit ?? "",
      r.totalCost.toFixed(2),
      r.flockId ? (lookups.flock(r.flockId) ?? r.flockId) : "General use",
      sourceLabel(r.sourceType),
      r.consumptionReason ?? "",
      FINANCE_STATE_LABEL[consumptionFinanceState(r)],
      r.voidedAt ? "Voided" : "",
    ]
      .map(csvCell)
      .join(",");
  });
  // CRLF + a BOM so Excel reads UTF-8 (item names with accents) correctly.
  return "\uFEFF" + [header.map(csvCell).join(","), ...lines].join("\r\n") + "\r\n";
}