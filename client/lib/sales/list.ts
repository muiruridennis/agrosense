// lib/sales/list.ts — filtering and ordering for the sales list (pure).
import {
  PaymentTerms,
  SaleCategory,
  SaleStatus,
  type SaleView,
} from "@/types/sales";
import { outstandingOf } from "@/utils/sales.utils";

export type StatusFilter = "all" | "credit" | "voided" | "delivered" | "attention";
export type SortKey = "date" | "amount" | "buyer";

export interface SaleListFilter {
  search: string;
  category: SaleCategory | "all";
  status: StatusFilter;
}

const matchesStatus = (sale: SaleView, status: StatusFilter): boolean => {
  switch (status) {
    case "all":
      return true;
    case "voided":
      return sale.status === SaleStatus.VOIDED;
    case "credit":
      return (
        sale.status !== SaleStatus.VOIDED &&
        (sale.terms === PaymentTerms.CREDIT || outstandingOf(sale) > 0.001)
      );
    case "delivered":
      return (
        sale.status !== SaleStatus.VOIDED &&
        (sale.fulfilment?.status === "complete" || sale.fulfilment?.status === "over")
      );
    case "attention":
      return (
        sale.status !== SaleStatus.VOIDED &&
        (outstandingOf(sale) > 0.001 ||
          sale.fulfilment?.status === "partial" ||
          sale.fulfilment?.status === "over")
      );
    default:
      return true;
  }
};

/** Search + status only; category is applied separately so the chips can count. */
export function filterSalesBySearchAndStatus(
  sales: SaleView[],
  { search, status }: Pick<SaleListFilter, "search" | "status">,
): SaleView[] {
  const q = search.trim().toLowerCase();
  return sales.filter(
    (s) =>
      (!q ||
        (s.receiptNumber ?? "").toLowerCase().includes(q) ||
        (s.buyerName ?? "").toLowerCase().includes(q)) &&
      matchesStatus(s, status),
  );
}

export function countSalesByCategory(
  sales: SaleView[],
): Map<SaleCategory, number> {
  const counts = new Map<SaleCategory, number>();
  for (const s of sales) {
    counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
  }
  return counts;
}

export function sortSales(sales: SaleView[], key: SortKey): SaleView[] {
  const byDate = (a: SaleView, b: SaleView) =>
    b.saleDate.localeCompare(a.saleDate) || b.createdAt.localeCompare(a.createdAt);
  const byBuyer = (a: SaleView, b: SaleView) =>
    (a.buyerName ?? "").localeCompare(b.buyerName ?? "");
  const copy = [...sales];
  switch (key) {
    case "amount":
      return copy.sort((a, b) => b.totalAmount - a.totalAmount || byDate(a, b));
    case "buyer":
      return copy.sort((a, b) => byBuyer(a, b) || byDate(a, b));
    case "date":
    default:
      return copy.sort(byDate);
  }
}