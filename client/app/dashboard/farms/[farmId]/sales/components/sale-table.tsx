// …/sales/components/sale-table.tsx
//
// The sales list. One row model rendered as a table (md+) and as cards
// (mobile). Search, category chips, a status filter and sorting; pagination is
// the shared component. Row actions are role-aware and don't require opening
// the sale first.
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Banknote,
  Download,
  MoreHorizontal,
  Plus,
  Receipt,
  Search,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  countSalesByCategory,
  filterSalesBySearchAndStatus,
  sortSales,
  type SortKey,
  type StatusFilter,
} from "@/lib/sales/list";
import { downloadReceipt } from "@/lib/hooks/useSales";
import { cn } from "@/lib/utils";
import { SaleCategory, SaleStatus, type SaleView } from "@/types/sales";
import {
  CATEGORY_LABEL,
  TERMS_LABEL,
  formatDate,
  formatMoney,
  formatMoneyShort,
  fulfilmentOf,
  fulfilmentTone,
  FULFILMENT_LABEL,
  outstandingOf,
  // settlementStatusOf,
  settlementTone,
  SETTLEMENT_LABEL,
} from "@/utils/sales.utils";
import { DEFAULT_PAGE_SIZE, TablePagination } from "@/app/dashboard/components/table-pagination";
import { settlementStatusOf } from "@/lib/sales/insights";

interface Props {
  sales: SaleView[];
  farmId: string;
  canManage: boolean;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  includeVoided: boolean;
  onIncludeVoidedChange: (value: boolean) => void;
  onOpen: (sale: SaleView) => void;
  onCreate: () => void;
}

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All sales" },
  { value: "attention", label: "Needs attention" },
  { value: "credit", label: "On credit" },
  { value: "delivered", label: "Delivered" },
  { value: "voided", label: "Voided" },
];

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "date", label: "Newest first" },
  { value: "amount", label: "Highest value" },
  { value: "buyer", label: "Buyer name" },
];

export function SaleTable(props: Props) {
  const { sales, canManage, statusFilter, onStatusFilterChange } = props;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<SaleCategory | "all">("all");
  const [sort, setSort] = useState<SortKey>("date");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const narrowed = useMemo(
    () => filterSalesBySearchAndStatus(sales, { search, status: statusFilter }),
    [sales, search, statusFilter],
  );
  const categoryCounts = useMemo(
    () => countSalesByCategory(narrowed),
    [narrowed],
  );
  const filtered = useMemo(
    () =>
      sortSales(
        category === "all"
          ? narrowed
          : narrowed.filter((s) => s.category === category),
        sort,
      ),
    [narrowed, category, sort],
  );

  useEffect(() => {
    if (category !== "all" && !categoryCounts.has(category)) setCategory("all");
  }, [category, categoryCounts]);
  useEffect(
    () => setPage(1),
    [search, category, statusFilter, sort, pageSize, props.includeVoided],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const hasFilters =
    search.trim() !== "" || category !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    onStatusFilterChange("all");
  };

  if (sales.length === 0 && !hasFilters) {
    return <FirstSale canCreate={canManage} onCreate={props.onCreate} />;
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt or buyer…"
            aria-label="Search sales"
            className="h-10 pl-9 pr-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-foreground-subtle hover:bg-background-subtle"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter}
            onValueChange={(v) => onStatusFilterChange(v as StatusFilter)}
          >
            <SelectTrigger
              className="h-10 w-[170px]"
              aria-label="Filter by status"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="h-10 w-[160px]" aria-label="Sort sales">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <label className="flex items-center gap-2 text-xs text-foreground-muted">
            <input
              type="checkbox"
              checked={props.includeVoided}
              onChange={(e) => props.onIncludeVoidedChange(e.target.checked)}
              className="size-4 accent-primary"
            />
            Show voided
          </label>
        </div>
      </div>

      {/* Category chips */}
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filter by category"
      >
        <Chip selected={category === "all"} onClick={() => setCategory("all")}>
          All <span className="tabular-nums opacity-70">{narrowed.length}</span>
        </Chip>
        {[...categoryCounts.entries()].map(([c, n]) => (
          <Chip
            key={c}
            selected={category === c}
            onClick={() => setCategory(c)}
          >
            {CATEGORY_LABEL[c]}{" "}
            <span className="tabular-nums opacity-70">{n}</span>
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 border-dashed p-10 text-center shadow-none">
          <p className="text-sm font-medium">No sales match</p>
          <p className="text-xs text-foreground-subtle">
            Try a different search or filter.
          </p>
          {hasFilters && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          )}
        </Card>
      ) : (
        <>
          {/* Desktop */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                  <tr>
                    <th className="px-4 py-2.5">Sale</th>
                    <th className="px-3 py-2.5">Buyer</th>
                    <th className="px-3 py-2.5 text-right">Total</th>
                    <th className="px-3 py-2.5 text-right">Outstanding</th>
                    <th className="px-3 py-2.5">Payment</th>
                    <th className="px-3 py-2.5">Delivery</th>
                    <th className="w-12 px-3 py-2.5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map((sale) => {
                    const voided = sale.status === SaleStatus.VOIDED;
                    const settlement = settlementStatusOf(sale);
                    const owed = outstandingOf(sale);
                    return (
                      <tr
                        key={sale.id}
                        onClick={() => props.onOpen(sale)}
                        className={cn(
                          "cursor-pointer hover:bg-table-hover",
                          voided && "opacity-60",
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {sale.receiptNumber ?? "—"}
                            </span>
                            {voided && (
                              <Badge variant="outline" className="text-[10px]">
                                Voided
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-foreground-subtle">
                            {formatDate(sale.saleDate)} ·{" "}
                            {CATEGORY_LABEL[sale.category]}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-foreground-muted">
                          {sale.buyerName ?? "Walk-in customer"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums">
                          {formatMoney(sale.totalAmount)}
                        </td>
                        <td
                          className={cn(
                            "whitespace-nowrap px-3 py-3 text-right tabular-nums",
                            owed > 0.001
                              ? "text-warning"
                              : "text-foreground-subtle",
                          )}
                        >
                          {owed > 0.001 ? formatMoney(owed) : "—"}
                        </td>
                        <td className="px-3 py-3">
                          <Badge
                            variant="outline"
                            className={BADGE[settlementTone(settlement)]}
                          >
                            {SETTLEMENT_LABEL[settlement]}
                          </Badge>
                        </td>
                        <td className="px-3 py-3">
                          <Badge
                            variant="outline"
                            className={BADGE[fulfilmentTone(sale.fulfilment)]}
                          >
                            {FULFILMENT_LABEL[fulfilmentOf(sale)]}
                          </Badge>
                        </td>
                        <td
                          className="px-3 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <RowMenu
                            sale={sale}
                            farmId={props.farmId}
                            canManage={canManage}
                            onOpen={props.onOpen}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile */}
          <ul className="space-y-2.5 md:hidden">
            {visible.map((sale) => {
              const voided = sale.status === SaleStatus.VOIDED;
              const settlement = settlementStatusOf(sale);
              const owed = outstandingOf(sale);
              return (
                <li key={sale.id}>
                  <Card
                    onClick={() => props.onOpen(sale)}
                    className={cn("cursor-pointer p-4", voided && "opacity-60")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {sale.receiptNumber ?? "Sale"}
                        </p>
                        <p className="mt-0.5 text-xs text-foreground-subtle">
                          {sale.buyerName ?? "Walk-in customer"} ·{" "}
                          {formatDate(sale.saleDate)}
                        </p>
                      </div>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RowMenu
                          sale={sale}
                          farmId={props.farmId}
                          canManage={canManage}
                          onOpen={props.onOpen}
                        />
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                      <Stat
                        label="Total"
                        value={formatMoneyShort(sale.totalAmount)}
                      />
                      <Stat
                        label="Outstanding"
                        value={owed > 0.001 ? formatMoneyShort(owed) : "—"}
                        className={owed > 0.001 ? "text-warning" : undefined}
                      />
                      <Stat
                        label="Delivery"
                        value={FULFILMENT_LABEL[fulfilmentOf(sale)]}
                      />
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <TablePagination
            total={filtered.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            noun="sales"
          />
        </>
      )}
    </div>
  );
}

/* ── Parts ─────────────────────────────────────────────────────────── */

const BADGE = {
  neutral: "bg-muted text-foreground-muted border-transparent",
  success: "bg-success-bg text-success border-transparent",
  warning: "bg-warning-bg text-warning border-transparent",
  danger: "bg-danger-bg text-danger border-transparent",
  info: "bg-info-bg text-info border-transparent",
} as const;

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        selected
          ? "border-primary bg-selected text-selected-foreground"
          : "border-border text-foreground-muted hover:bg-background-subtle",
      )}
    >
      {children}
    </button>
  );
}

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div>
      <p className="text-foreground-subtle">{label}</p>
      <p className={cn("mt-0.5 font-medium tabular-nums", className)}>
        {value}
      </p>
    </div>
  );
}

function RowMenu({
  sale,
  farmId,
  canManage,
  onOpen,
}: {
  sale: SaleView;
  farmId: string;
  canManage: boolean;
  onOpen: (sale: SaleView) => void;
}) {
  const owed = outstandingOf(sale);
  const voided = sale.status === SaleStatus.VOIDED;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={`Actions for ${sale.receiptNumber ?? "sale"}`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={() => onOpen(sale)}>
          <ArrowUpRight className="mr-2 size-4" />
          Open sale
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => downloadReceipt(farmId, sale.id, sale.receiptNumber)}
        >
          <Download className="mr-2 size-4" />
          Download receipt
        </DropdownMenuItem>
        {canManage && !voided && owed > 0.001 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onOpen(sale)}>
              <Banknote className="mr-2 size-4" />
              Record payment
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FirstSale({
  canCreate,
  onCreate,
}: {
  canCreate: boolean;
  onCreate: () => void;
}) {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed p-12 text-center shadow-none">
      <Receipt className="size-10 text-foreground-subtle" />
      <div>
        <p className="font-medium">Record your first sale</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-foreground-muted">
          Note what was sold, to whom, and what was paid. Deliveries are then
          tracked from Dispatch against each sale line.
        </p>
      </div>
      {canCreate ? (
        <Button onClick={onCreate}>
          <Plus className="mr-1.5 size-4" />
          Record sale
        </Button>
      ) : (
        <p className="text-xs text-foreground-subtle">
          Ask a manager or owner to record sales.
        </p>
      )}
    </Card>
  );
}
