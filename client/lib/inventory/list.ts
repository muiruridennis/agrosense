// lib/inventory/list.ts — filtering and ordering for the stock list (pure).
import {
  StockStatus,
  type CurrentStock,
  type StockCategory,
} from "@/types/inventory";

export type StatusFilter = "all" | "attention" | StockStatus;
export type SortKey = "status" | "name" | "supply" | "value";

/** Worst first, so what needs action floats to the top. */
const STATUS_RANK: Record<StockStatus, number> = {
  [StockStatus.CRITICAL]: 0,
  [StockStatus.LOW]: 1,
  [StockStatus.UNKNOWN]: 2,
  [StockStatus.ADEQUATE]: 3,
  [StockStatus.EXCESS]: 4,
};

export interface ListFilter {
  search: string;
  category: StockCategory | "all";
  status: StatusFilter;
}

const matchesStatus = (item: CurrentStock, status: StatusFilter) =>
  status === "all"
    ? true
    : status === "attention"
      ? item.status === StockStatus.CRITICAL || item.status === StockStatus.LOW
      : item.status === status;

/** Search + status only; category is applied separately so the chips can count. */
export function filterBySearchAndStatus(
  items: CurrentStock[],
  { search, status }: Pick<ListFilter, "search" | "status">,
): CurrentStock[] {
  const q = search.trim().toLowerCase();
  return items.filter(
    (i) =>
      (!q || i.itemName.toLowerCase().includes(q)) && matchesStatus(i, status),
  );
}

export function countByCategory(
  items: CurrentStock[],
): Map<StockCategory, number> {
  const counts = new Map<StockCategory, number>();
  for (const i of items)
    counts.set(i.category, (counts.get(i.category) ?? 0) + 1);
  return counts;
}

export function sortItems(items: CurrentStock[], key: SortKey): CurrentStock[] {
  const byName = (a: CurrentStock, b: CurrentStock) =>
    a.itemName.localeCompare(b.itemName);
  const copy = [...items];
  switch (key) {
    case "name":
      return copy.sort(byName);
    case "value":
      return copy.sort((a, b) => b.stockValue - a.stockValue || byName(a, b));
    case "supply":
      // Least days left first; unknown supply (no usage history) last.
      return copy.sort((a, b) => {
        const da = a.daysSupply ?? Number.POSITIVE_INFINITY;
        const db = b.daysSupply ?? Number.POSITIVE_INFINITY;
        return da - db || byName(a, b);
      });
    case "status":
    default:
      return copy.sort(
        (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || byName(a, b),
      );
  }
}
