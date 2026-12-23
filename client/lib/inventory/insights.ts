// lib/inventory/insights.ts
//
// Pure decision logic for the Inventory screens — no React, no fetching — so
// the rules ("what needs attention", "what to reorder", "can this be voided")
// live in one tested place instead of being re-derived in each component.

import {
  StockAlertSeverity,
  StockAlertStatus,
  StockAlertType,
  StockConsumptionSource,
  StockStatus,
  type CurrentStock,
  type StockAlert,
  type StockConsumption,
  type StockLot,
  type StockPurchase,
  type PendingStockItem,
  type StockStatusSummary,
} from "@/types/inventory";

const EPS = 0.0005;
const round3 = (n: number) => Math.round((n + Number.EPSILON) * 1000) / 1000;

/* ═══════════════════════════════════════════════════════════════════════
   REORDER SUGGESTION
   ═══════════════════════════════════════════════════════════════════════ */

export interface ReorderSuggestion {
  /** In the unit the PURCHASE dialog asks for (bags if bought in bags). */
  purchaseQuantity: number;
  /** The same quantity in the item's tracking unit (kg). */
  baseQuantity: number;
  /** Whole bags/vials etc. were rounded up to. */
  roundedToPurchaseUnits: boolean;
  /** Days of supply on hand after the order arrives, at recent usage. */
  daysCovered: number;
}

type ReorderInput = Pick<
  CurrentStock,
  | "quantityOnHand"
  | "optimalStockDays"
  | "avgDailyConsumption"
  | "avgDailyConsumption30Days"
  | "purchaseUnit"
  | "unitsPerPurchaseUnit"
>;

/**
 * Enough to reach the item's optimal days of supply at recent usage, rounded
 * UP to whole purchase units. Uses the 30-day average (steadier than the
 * 7-day one), falling back to the 7-day figure. Returns null when there is no
 * usage history or nothing is needed.
 *
 * `committed` is stock that submitted flock records will deduct once approved
 * (it is still "on hand" until then). It is taken off what's available, so
 * the suggestion isn't too small by exactly what's already spoken for.
 */
export function suggestReorder(
  item: ReorderInput,
  committed = 0,
): ReorderSuggestion | null {
  const daily = item.avgDailyConsumption30Days ?? item.avgDailyConsumption;
  if (daily === null || daily === undefined || daily <= EPS) return null;
  if (item.optimalStockDays <= 0) return null;

  const available = Math.max(0, item.quantityOnHand - Math.max(0, committed));
  const need = daily * item.optimalStockDays - available;
  if (need <= EPS) return null;

  const perPack = item.purchaseUnit ? item.unitsPerPurchaseUnit : 1;
  const packs = perPack > 1 ? Math.ceil(need / perPack - EPS) : null;
  const baseQuantity = packs !== null ? round3(packs * perPack) : round3(need);

  return {
    purchaseQuantity: packs ?? baseQuantity,
    baseQuantity,
    roundedToPurchaseUnits: packs !== null,
    daysCovered: (available + baseQuantity) / daily,
  };
}

/* ═══════════════════════════════════════════════════════════════════════
   "NEEDS ATTENTION" — one row per item, not three separate panels
   ═══════════════════════════════════════════════════════════════════════ */

export type ReasonTone = "danger" | "warning";

export interface AttentionReason {
  kind: "stock" | "expiry";
  tone: ReasonTone;
  text: string;
  /** Present for expiry reasons: the batch concerned. */
  lotId?: string;
  expired?: boolean;
}

export interface AttentionRow {
  itemId: string;
  itemName: string;
  unit: string;
  severity: "critical" | "warning" | "info";
  reasons: AttentionReason[];
  /** Open alerts on this item (acknowledge / resolve live here). */
  alerts: StockAlert[];
  needsPurchase: boolean;
  hasExpiredLot: boolean;
}

const SEVERITY_RANK = { critical: 0, warning: 1, info: 2 } as const;

const fmtQty = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 3 });

/**
 * Merges what used to be three panels (alerts, reorder list, expiry list)
 * into a single prioritised list with ONE row per item:
 *  - stock reasons come from the item's computed status,
 *  - expiry reasons from the summary's batch list,
 *  - the server's alerts attach to their item so they can still be
 *    acknowledged or resolved.
 * Inactive items and resolved alerts are ignored.
 *
 * `pending` (stock that submitted flock records will deduct on approval) adds
 * the most actionable reason of all: when that is MORE than is in stock,
 * approving those records will be refused until stock is recorded.
 */
export function buildAttention(
  items: CurrentStock[],
  alerts: StockAlert[],
  summary: StockStatusSummary | undefined,
  pending?: ReadonlyMap<string, PendingStockItem>,
): AttentionRow[] {
  const byId = new Map<string, AttentionRow>();
  const names = new Map(items.map((i) => [i.itemId, i]));

  const row = (itemId: string, fallbackName: string, unit: string) => {
    let r = byId.get(itemId);
    if (!r) {
      r = {
        itemId,
        itemName: names.get(itemId)?.itemName ?? fallbackName,
        unit: names.get(itemId)?.unit ?? unit,
        severity: "info",
        reasons: [],
        alerts: [],
        needsPurchase: false,
        hasExpiredLot: false,
      };
      byId.set(itemId, r);
    }
    return r;
  };

  for (const item of items) {
    if (!item.isActive) continue;
    if (item.status === StockStatus.CRITICAL) {
      const r = row(item.itemId, item.itemName, item.unit);
      const out = item.quantityOnHand <= EPS;
      r.reasons.push({
        kind: "stock",
        tone: "danger",
        text: out
          ? "Out of stock"
          : item.daysSupply !== null
            ? `Only ${Math.max(0, Math.round(item.daysSupply))} days of supply left`
            : "Critically low",
      });
      r.needsPurchase = true;
    } else if (item.status === StockStatus.LOW) {
      const r = row(item.itemId, item.itemName, item.unit);
      r.reasons.push({
        kind: "stock",
        tone: "warning",
        text: `Below the reorder level (${fmtQty(item.minStockLevel)} ${item.unit})`,
      });
      r.needsPurchase = true;
    }
  }

  for (const item of items) {
    if (!item.isActive) continue;
    const awaiting = pending?.get(item.itemId)?.submitted;
    if (awaiting && awaiting.quantity > item.quantityOnHand + EPS) {
      const r = row(item.itemId, item.itemName, item.unit);
      r.reasons.push({
        kind: "stock",
        tone: "danger",
        text: `Records awaiting approval need ${fmtQty(awaiting.quantity)} ${item.unit}, but only ${fmtQty(item.quantityOnHand)} ${item.unit} is in stock — approving them will be refused`,
      });
      r.needsPurchase = true;
    }
  }

  for (const lot of summary?.itemsNearingExpiry ?? []) {
    const info = names.get(lot.itemId);
    if (info && !info.isActive) continue;
    const r = row(lot.itemId, lot.itemName, lot.unit);
    const expired = lot.daysUntilExpiry < 0;
    const batch = lot.batchNumber ? `Batch ${lot.batchNumber}` : "A batch";
    r.reasons.push({
      kind: "expiry",
      tone: expired ? "danger" : "warning",
      lotId: lot.lotId,
      expired,
      text: expired
        ? `${batch} expired ${Math.abs(lot.daysUntilExpiry)}d ago · ${fmtQty(lot.quantityRemaining)} ${lot.unit} left`
        : `${batch} expires in ${lot.daysUntilExpiry}d · ${fmtQty(lot.quantityRemaining)} ${lot.unit}`,
    });
    if (expired) r.hasExpiredLot = true;
  }

  for (const alert of alerts) {
    if (alert.alertStatus === StockAlertStatus.RESOLVED) continue;
    const r = row(
      alert.itemId,
      alert.itemName,
      names.get(alert.itemId)?.unit ?? "",
    );
    r.alerts.push(alert);
  }

  for (const r of byId.values()) {
    const dangerous =
      r.reasons.some((x) => x.tone === "danger") ||
      r.alerts.some(
        (a) =>
          a.alertStatus === StockAlertStatus.ACTIVE &&
          a.severity === StockAlertSeverity.CRITICAL,
      );
    const warns =
      r.reasons.length > 0 ||
      r.alerts.some((a) => a.alertStatus === StockAlertStatus.ACTIVE);
    r.severity = dangerous ? "critical" : warns ? "warning" : "info";
  }

  return [...byId.values()].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      a.itemName.localeCompare(b.itemName),
  );
}

/** Active alert types that Acknowledge/Resolve belong to (for a count badge). */
export const countActiveAlerts = (alerts: StockAlert[]) =>
  alerts.filter((a) => a.alertStatus === StockAlertStatus.ACTIVE).length;

export const isQualityAlert = (a: StockAlert) =>
  a.alertType === StockAlertType.QUALITY_ISSUE;

/* ═══════════════════════════════════════════════════════════════════════
   CONSUMPTION LEDGER
   ═══════════════════════════════════════════════════════════════════════ */

/**
 * A consumption created by another module (a flock record, a vaccination, a
 * health event) belongs to that record. Voiding it here would restore stock
 * and reverse the cost while the record still says the stock was used, so
 * the UI sends people to the record instead.
 */
export const isSystemSource = (source: StockConsumptionSource): boolean =>
  source !== StockConsumptionSource.MANUAL;

/** Where the originating record can be opened, when there is such a page. */
export function consumptionSourceHref(
  c: Pick<StockConsumption, "sourceType" | "sourceId" | "flockId">,
  farmId: string,
): string | null {
  if (
    c.sourceType === StockConsumptionSource.FLOCK_RECORD &&
    c.flockId &&
    c.sourceId
  ) {
    return `/dashboard/farms/${farmId}/flocks/${c.flockId}?tab=records&record=${c.sourceId}`;
  }
  return null;
}

export type FinanceState =
  | "not-applicable"
  | "pending"
  | "posted"
  | "reversal-pending"
  | "reversed";

export const FINANCE_STATE_LABEL: Record<FinanceState, string> = {
  "not-applicable": "No cost",
  pending: "Awaiting Finance",
  posted: "Cost booked",
  "reversal-pending": "Reversal pending",
  reversed: "Cost reversed",
};

/**
 * Where a usage record stands in Finance. Inventory marks a consumption as
 * posted/reversed when Finance acknowledges it; anything unacknowledged is
 * replayed by a background sweep, so "pending" is normally brief.
 */
export function consumptionFinanceState(
  c: Pick<
    StockConsumption,
    "totalCost" | "voidedAt" | "financePostedAt" | "financeReversedAt"
  >,
): FinanceState {
  if (c.voidedAt) {
    if (c.financeReversedAt) return "reversed";
    return c.financePostedAt ? "reversal-pending" : "not-applicable";
  }
  if (c.financePostedAt) return "posted";
  return c.totalCost > EPS ? "pending" : "not-applicable";
}

/* ═══════════════════════════════════════════════════════════════════════
   PURCHASES & LOTS
   ═══════════════════════════════════════════════════════════════════════ */

/**
 * The API refuses to void a purchase once any of its stock has been used.
 * Check the purchase's lot up front and say so, instead of letting the
 * person fill in a reason and then get a 409. With no lot information the
 * server decides.
 */
export function purchaseVoidability(
  purchase: Pick<StockPurchase, "id" | "voidedAt">,
  lots: StockLot[] | undefined,
): { canVoid: boolean; reason?: string } {
  if (purchase.voidedAt) return { canVoid: false, reason: "Already voided" };
  if (!lots) return { canVoid: true };
  const lot = lots.find((l) => l.purchaseId === purchase.id);
  if (!lot) return { canVoid: true };
  if (lot.quantityRemaining < lot.quantityReceived - EPS) {
    return {
      canVoid: false,
      reason:
        "Part of this delivery has already been used. Record an adjustment for any shortfall instead.",
    };
  }
  return { canVoid: true };
}

export type LotState = "available" | "expiring" | "expired" | "depleted";

export interface LotView {
  state: LotState;
  /** Whole days to expiry; negative once expired; null = no expiry date. */
  daysUntilExpiry: number | null;
}

const EXPIRING_WITHIN_DAYS = 14;

function daysBetween(fromDay: string, toDay: string): number {
  return Math.round(
    (Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) /
      86_400_000,
  );
}

/** `today` is YYYY-MM-DD on the farm's calendar. Prefers the server's own figures. */
export function lotView(lot: StockLot, today: string): LotView {
  const days =
    typeof lot.daysUntilExpiry === "number"
      ? lot.daysUntilExpiry
      : lot.expiryDate
        ? daysBetween(today, lot.expiryDate.slice(0, 10))
        : null;

  if (lot.quantityRemaining <= EPS)
    return { state: "depleted", daysUntilExpiry: days };
  const expired = lot.isExpired ?? (days !== null && days < 0);
  if (expired) return { state: "expired", daysUntilExpiry: days };
  if (days !== null && days <= EXPIRING_WITHIN_DAYS)
    return { state: "expiring", daysUntilExpiry: days };
  return { state: "available", daysUntilExpiry: days };
}

/**
 * Lots in the order stock will actually be used: earliest expiry first, then
 * oldest received (the same rule the API allocates by). Depleted and expired
 * lots sort after usable ones.
 */
export function sortLotsByUseOrder(
  lots: StockLot[],
  today: string,
): StockLot[] {
  const rank = (l: StockLot) => {
    const s = lotView(l, today).state;
    return s === "depleted" ? 2 : s === "expired" ? 1 : 0;
  };
  return [...lots].sort((a, b) => {
    const r = rank(a) - rank(b);
    if (r !== 0) return r;
    const ea = a.expiryDate ?? "9999-12-31";
    const eb = b.expiryDate ?? "9999-12-31";
    if (ea !== eb) return ea < eb ? -1 : 1;
    return a.receivedDate < b.receivedDate
      ? -1
      : a.receivedDate > b.receivedDate
        ? 1
        : 0;
  });
}
