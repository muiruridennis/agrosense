// …/inventory/components/item-table.tsx
//
// The stock list. One row model rendered as a table (md+) and as cards
// (mobile), replacing ~900 lines of near-duplicate markup. Search, category
// chips, a status filter and sorting; pagination is the shared component.
// Row actions are role-aware and don't require opening the item first.
"use client";

import { useEffect, useMemo, useState } from "react";
import { MoreHorizontal, PackagePlus, Plus, Search, ShoppingCart, FlaskConical, History, ArrowUpRight, X } from "lucide-react";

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
import type { InventoryAccess } from "@/lib/inventory/access";
import {
  countByCategory,
  filterBySearchAndStatus,
  sortItems,
  type SortKey,
  type StatusFilter,
} from "@/lib/inventory/list";
import { cn } from "@/lib/utils";
import { StockCategory, StockStatus, type CurrentStock } from "@/types/inventory";
import {
  CATEGORY_LABEL,
  formatDaysSupply,
  formatMoneyShort,
  formatPurchaseUnits,
  formatQty,
  statusVisual,
} from "@/utils/inventory.utils";

import { DEFAULT_PAGE_SIZE, TablePagination } from "./table-pagination";

interface Props {
  items: CurrentStock[];
  access: InventoryAccess;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  showInactive: boolean;
  onShowInactiveChange: (value: boolean) => void;
  onOpen: (item: CurrentStock) => void;
  onCreate: () => void;
  onRecordPurchase: (item: CurrentStock) => void;
  onRecordUsage: (item: CurrentStock) => void;
  onRecordAdjustment: (item: CurrentStock) => void;
}

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "attention", label: "Needs reordering" },
  { value: StockStatus.ADEQUATE, label: "Adequate" },
  { value: StockStatus.EXCESS, label: "Excess" },
  { value: StockStatus.UNKNOWN, label: "No usage data" },
];

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "status", label: "Most urgent first" },
  { value: "supply", label: "Days of supply" },
  { value: "name", label: "Name" },
  { value: "value", label: "Stock value" },
];

export function ItemTable(props: Props) {
  const { items, access, statusFilter, onStatusFilterChange } = props;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<StockCategory | "all">("all");
  const [sort, setSort] = useState<SortKey>("status");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  // Search + status narrow the list; the category chips then count what's left.
  const narrowed = useMemo(
    () => filterBySearchAndStatus(items, { search, status: statusFilter }),
    [items, search, statusFilter],
  );
  const categoryCounts = useMemo(() => countByCategory(narrowed), [narrowed]);
  const filtered = useMemo(
    () =>
      sortItems(
        category === "all" ? narrowed : narrowed.filter((i) => i.category === category),
        sort,
      ),
    [narrowed, category, sort],
  );

  // A category that stops having matches shouldn't leave an empty list behind.
  useEffect(() => {
    if (category !== "all" && !categoryCounts.has(category)) setCategory("all");
  }, [category, categoryCounts]);
  useEffect(() => setPage(1), [search, category, statusFilter, sort, pageSize, props.showInactive]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters = search.trim() !== "" || category !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    onStatusFilterChange("all");
  };

  if (items.length === 0 && !hasFilters) {
    return <FirstItem canCreate={access.canManage} onCreate={props.onCreate} />;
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
            placeholder="Search items…"
            aria-label="Search items"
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
          <Select value={statusFilter} onValueChange={(v) => onStatusFilterChange(v as StatusFilter)}>
            <SelectTrigger className="h-10 w-[170px]" aria-label="Filter by status">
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
            <SelectTrigger className="h-10 w-[170px]" aria-label="Sort items">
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
              checked={props.showInactive}
              onChange={(e) => props.onShowInactiveChange(e.target.checked)}
              className="size-4 accent-primary"
            />
            Show inactive
          </label>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        <Chip selected={category === "all"} onClick={() => setCategory("all")}>
          All <span className="tabular-nums opacity-70">{narrowed.length}</span>
        </Chip>
        {[...categoryCounts.entries()].map(([c, n]) => (
          <Chip key={c} selected={category === c} onClick={() => setCategory(c)}>
            {CATEGORY_LABEL[c]} <span className="tabular-nums opacity-70">{n}</span>
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 border-dashed p-10 text-center shadow-none">
          <p className="text-sm font-medium">No items match</p>
          <p className="text-xs text-foreground-subtle">Try a different search or filter.</p>
          {hasFilters && (
            <Button size="sm" variant="outline" className="mt-2" onClick={clearFilters}>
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
                    <th className="px-4 py-2.5">Item</th>
                    <th className="px-3 py-2.5 text-right">On hand</th>
                    <th className="px-3 py-2.5 text-right">Days left</th>
                    <th className="px-3 py-2.5 text-right">Value</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="w-12 px-3 py-2.5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map((item) => {
                    const s = statusVisual(item.status);
                    const packs = formatPurchaseUnits(
                      item.quantityOnHand,
                      item.purchaseUnit,
                      item.unitsPerPurchaseUnit,
                    );
                    return (
                      <tr
                        key={item.itemId}
                        onClick={() => props.onOpen(item)}
                        className={cn(
                          "cursor-pointer hover:bg-table-hover",
                          !item.isActive && "opacity-60",
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className={s.dotClass} aria-hidden />
                            <span className="font-medium">{item.itemName}</span>
                            {!item.isActive && (
                              <Badge variant="outline" className="text-[10px]">
                                Inactive
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 pl-4 text-xs text-foreground-subtle">
                            {CATEGORY_LABEL[item.category]}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                          <span className="font-medium">{formatQty(item.quantityOnHand, item.unit)}</span>
                          {packs && <p className="text-xs text-foreground-subtle">≈ {packs}</p>}
                        </td>
                        <td className={cn("whitespace-nowrap px-3 py-3 text-right tabular-nums", s.textClass)}>
                          {formatDaysSupply(item.daysSupply)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-foreground-muted">
                          {formatMoneyShort(item.stockValue)}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="outline" className={s.badgeClass}>
                            {s.label}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <RowMenu item={item} access={access} {...props} />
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
            {visible.map((item) => {
              const s = statusVisual(item.status);
              return (
                <li key={item.itemId}>
                  <Card
                    onClick={() => props.onOpen(item)}
                    className={cn("cursor-pointer p-4", !item.isActive && "opacity-60")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={s.dotClass} aria-hidden />
                          <p className="truncate font-medium">{item.itemName}</p>
                        </div>
                        <p className="mt-0.5 pl-4 text-xs text-foreground-subtle">
                          {CATEGORY_LABEL[item.category]}
                          {!item.isActive && " · Inactive"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Badge variant="outline" className={s.badgeClass}>
                          {s.label}
                        </Badge>
                        <RowMenu item={item} access={access} {...props} />
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                      <Stat label="On hand" value={formatQty(item.quantityOnHand, item.unit)} />
                      <Stat label="Days left" value={formatDaysSupply(item.daysSupply)} className={s.textClass} />
                      <Stat label="Value" value={formatMoneyShort(item.stockValue)} />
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
            noun="items"
          />
        </>
      )}
    </div>
  );
}

/* ── Parts ─────────────────────────────────────────────────────────── */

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

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <p className="text-foreground-subtle">{label}</p>
      <p className={cn("mt-0.5 font-medium tabular-nums", className)}>{value}</p>
    </div>
  );
}

function RowMenu({
  item,
  access,
  onOpen,
  onRecordPurchase,
  onRecordUsage,
  onRecordAdjustment,
}: { item: CurrentStock; access: InventoryAccess } & Pick<
  Props,
  "onOpen" | "onRecordPurchase" | "onRecordUsage" | "onRecordAdjustment"
>) {
  const canBuy = access.canManage && item.isActive;
  const canUse = access.canRecordUsage && item.isActive && item.quantityOnHand > 0;
  const canAdjust = access.canManage && item.isActive;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${item.itemName}`}>
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={() => onOpen(item)}>
          <ArrowUpRight className="mr-2 size-4" />
          Open item
        </DropdownMenuItem>
        {(canBuy || canUse || canAdjust) && <DropdownMenuSeparator />}
        {canBuy && (
          <DropdownMenuItem onSelect={() => onRecordPurchase(item)}>
            <ShoppingCart className="mr-2 size-4" />
            Record purchase
          </DropdownMenuItem>
        )}
        {canUse && (
          <DropdownMenuItem onSelect={() => onRecordUsage(item)}>
            <FlaskConical className="mr-2 size-4" />
            Record usage
          </DropdownMenuItem>
        )}
        {canAdjust && (
          <DropdownMenuItem onSelect={() => onRecordAdjustment(item)}>
            <History className="mr-2 size-4" />
            Record adjustment
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FirstItem({ canCreate, onCreate }: { canCreate: boolean; onCreate: () => void }) {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed p-12 text-center shadow-none">
      <PackagePlus className="size-10 text-foreground-subtle" />
      <div>
        <p className="font-medium">Track your first stock item</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-foreground-muted">
          Add feed, vaccines or supplies, then record a purchase. Stock used in daily flock
          records is deducted automatically once the record is approved.
        </p>
      </div>
      {canCreate ? (
        <Button onClick={onCreate}>
          <Plus className="mr-1.5 size-4" />
          Add item
        </Button>
      ) : (
        <p className="text-xs text-foreground-subtle">Ask a manager or owner to add items.</p>
      )}
    </Card>
  );
}