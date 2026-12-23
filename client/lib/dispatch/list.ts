// lib/dispatch/list.ts — filtering and ordering for the dispatch list (pure).
import {
  DispatchPurpose,
  DispatchReceiptStatus,
  DispatchStatus,
  type DispatchView,
} from "@/types/dispatch";
import { buildDispatchAttention, canAuthorize, canRelease } from "./insights";

export type StageFilter = "needs_auth" | "to_release" | "awaiting_receipt" | "disputed";
export type StatusFilter = "all" | "attention" | StageFilter | DispatchStatus;
export type SortKey = "date" | "number" | "recipient";

export interface DispatchListFilter {
  search: string;
  purpose: DispatchPurpose | "all";
  status: StatusFilter;
}

export const matchesStatus = (d: DispatchView, status: StatusFilter): boolean => {
  const sent = d.status === DispatchStatus.DISPATCHED;
  switch (status) {
    case "all":
      return true;
    case "attention": // same rules as the attention panel
      return buildDispatchAttention([d]).length > 0;
    case "needs_auth":
      return canAuthorize(d).allowed;
    case "to_release":
      return canRelease(d).allowed;
    case "awaiting_receipt":
      return sent && d.receiptStatus === DispatchReceiptStatus.PENDING;
    case "disputed":
      return sent && d.receiptStatus === DispatchReceiptStatus.DISPUTED;
    default:
      return d.status === status;
  }
};

export function filterDispatchesBySearchAndStatus(
  dispatches: DispatchView[],
  { search, status }: Pick<DispatchListFilter, "search" | "status">,
): DispatchView[] {
  const q = search.trim().toLowerCase();
  return dispatches.filter(
    (d) =>
      (!q ||
        d.dispatchNumber.toLowerCase().includes(q) ||
        (d.recipientName ?? "").toLowerCase().includes(q) ||
        (d.saleReceiptNumber ?? "").toLowerCase().includes(q)) &&
      matchesStatus(d, status),
  );
}

export function countDispatchesByPurpose(
  dispatches: DispatchView[],
): Map<DispatchPurpose, number> {
  const counts = new Map<DispatchPurpose, number>();
  for (const d of dispatches) {
    counts.set(d.purpose, (counts.get(d.purpose) ?? 0) + 1);
  }
  return counts;
}

export function sortDispatches(dispatches: DispatchView[], key: SortKey): DispatchView[] {
  const byDate = (a: DispatchView, b: DispatchView) =>
    b.dispatchDate.localeCompare(a.dispatchDate) ||
    b.createdAt.localeCompare(a.createdAt);
  const copy = [...dispatches];
  switch (key) {
    case "number":
      return copy.sort((a, b) => a.dispatchNumber.localeCompare(b.dispatchNumber));
    case "recipient":
      return copy.sort(
        (a, b) =>
          (a.recipientName ?? "").localeCompare(b.recipientName ?? "") ||
          byDate(a, b),
      );
    case "date":
    default:
      return copy.sort(byDate);
  }
}