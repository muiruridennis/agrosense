// …/dispatch/components/dispatch-table.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Truck, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_PAGE_SIZE,
  TablePagination,
} from "@/app/dashboard/components/table-pagination";
import {
  countDispatchesByPurpose,
  filterDispatchesBySearchAndStatus,
  sortDispatches,
  type SortKey,
  type StatusFilter,
} from "@/lib/dispatch/list";
import type { DispatchAccess } from "@/lib/dispatch/access";
import { canAuthorize, canRelease } from "@/lib/dispatch/insights";
import { cn } from "@/lib/utils";
import {
  DispatchPurpose,
  DispatchStatus,
  type DispatchView,
} from "@/types/dispatch";
import {
  BADGE_TONE_CLASS,
  PURPOSE_LABEL,
  RECEIPT_LABEL,
  STATUS_LABEL,
  formatDate,
  formatQty,
  receiptTone,
  statusTone,
} from "@/utils/dispatch.utils";

interface Props {
  dispatches: DispatchView[];
  farmId: string;
  access: DispatchAccess;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  onOpen: (d: DispatchView) => void;
  onCreate: () => void;
}

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "attention", label: "Needs attention" },
  { value: DispatchStatus.DRAFT, label: "Draft" },
  { value: "needs_auth", label: "Needs authorization" },
  { value: "to_release", label: "Ready to release" },
  { value: "awaiting_receipt", label: "Awaiting receipt" },
  { value: "disputed", label: "Disputed" },
  { value: DispatchStatus.READY, label: "Ready" },
  { value: DispatchStatus.DISPATCHED, label: "Dispatched" },
  { value: DispatchStatus.CANCELLED, label: "Cancelled" },
  { value: DispatchStatus.VOIDED, label: "Voided" },
];

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "date", label: "Newest first" },
  { value: "number", label: "Number" },
  { value: "recipient", label: "Recipient" },
];

export function DispatchTable(props: Props) {
  const { dispatches, access, statusFilter, onStatusFilterChange } = props;
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState<DispatchPurpose | "all">("all");
  const [sort, setSort] = useState<SortKey>("date");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const [expanded, setExpanded] = useState<string | null>(null);

  const narrowed = useMemo(
    () =>
      filterDispatchesBySearchAndStatus(dispatches, {
        search,
        status: statusFilter,
      }),
    [dispatches, search, statusFilter],
  );
  const purposeCounts = useMemo(
    () => countDispatchesByPurpose(narrowed),
    [narrowed],
  );
  const filtered = useMemo(
    () =>
      sortDispatches(
        purpose === "all"
          ? narrowed
          : narrowed.filter((d) => d.purpose === purpose),
        sort,
      ),
    [narrowed, purpose, sort],
  );

  useEffect(() => {
    if (purpose !== "all" && !purposeCounts.has(purpose)) setPurpose("all");
  }, [purpose, purposeCounts]);
  useEffect(
    () => setPage(1),
    [search, purpose, statusFilter, sort, pageSize],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters =
    search.trim() !== "" || purpose !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setSearch("");
    setPurpose("all");
    onStatusFilterChange("all");
  };

  if (dispatches.length === 0 && !hasFilters) {
    return <FirstDispatch canCreate={access.canOperate} onCreate={props.onCreate} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search number, recipient or sale…"
            aria-label="Search dispatches"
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
            <SelectTrigger className="h-10 w-[150px]" aria-label="Sort dispatches">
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
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by purpose">
        <Chip selected={purpose === "all"} onClick={() => setPurpose("all")}>
          All <span className="tabular-nums opacity-70">{narrowed.length}</span>
        </Chip>
        {[...purposeCounts.entries()].map(([p, n]) => (
          <Chip key={p} selected={purpose === p} onClick={() => setPurpose(p)}>
            {PURPOSE_LABEL[p]} <span className="tabular-nums opacity-70">{n}</span>
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 border-dashed p-10 text-center shadow-none">
          <p className="text-sm font-medium">No dispatches match</p>
          <p className="text-xs text-foreground-subtle">
            Try a different search or filter.
          </p>
          {hasFilters && (
            <Button size="sm" variant="outline" className="mt-2" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </Card>
      ) : (
        <>
          <div className="card overflow-hidden">
            <Table>
              <TableHeader className="bg-table-header">
                <TableRow>
                  <TableHead className="hidden px-4 py-3 md:table-cell">Dispatch</TableHead>
                  <TableHead className="px-3 py-3 md:px-4">Recipient</TableHead>
                  <TableHead className="px-3 py-3">Items</TableHead>
                  <TableHead className="px-3 py-3 text-right">Quantity</TableHead>
                  <TableHead className="hidden px-3 py-3 lg:table-cell">Purpose</TableHead>
                  <TableHead className="px-3 py-3">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((d) => {
                  const closed = d.status === DispatchStatus.CANCELLED || d.status === DispatchStatus.VOIDED;
                  const needsAuth = d.status === DispatchStatus.READY && d.authorizationRequired && !d.authorizedAt;
                  const next =
                    access.canAuthorize && canAuthorize(d).allowed
                      ? "Review to authorize"
                      : access.canOperate && canRelease(d).allowed
                        ? "Review to release"
                        : null;
                  const lines = d.lines ?? [];
                  const all = expanded === d.id;
                  const shown = all ? lines : lines.slice(0, 2);
                  return (
                    <TableRow key={d.id} onClick={() => props.onOpen(d)} className={cn("cursor-pointer align-top hover:bg-table-hover", closed && "opacity-60")}>
                      <TableCell className="hidden whitespace-nowrap px-4 py-3 md:table-cell">
                        <p className="font-medium">{d.dispatchNumber}</p>
                        <p className="text-caption text-foreground-subtle">{formatDate(d.dispatchDate)}</p>
                      </TableCell>
                      <TableCell className="whitespace-normal px-3 py-3 md:px-4">
                        <button type="button" onClick={(e) => { e.stopPropagation(); props.onOpen(d); }} className="text-left font-semibold hover:underline">
                          {d.recipientName ?? "No recipient"}
                        </button>
                        <p className="text-caption text-foreground-subtle md:hidden">{d.dispatchNumber} · {formatDate(d.dispatchDate)}</p>
                        {d.saleReceiptNumber && <p className="text-caption text-foreground-subtle">Sale {d.saleReceiptNumber}</p>}
                      </TableCell>
                      <TableCell className="px-3 py-3">
                        {/* One fixed-height row per line keeps names level with quantities. */}
                        <ul>
                          {shown.map((line, i) => {
                            const name = line.productNameSnapshot;
                            return <li key={line.id} title={name} className="h-6 max-w-40 truncate md:max-w-64">{name}</li>;
                          })}
                        </ul>
                        {lines.length === 0 && <span className="text-foreground-subtle">No items</span>}
                        {lines.length > 2 && (
                          <button type="button" aria-expanded={all} onClick={(e) => { e.stopPropagation(); setExpanded(all ? null : d.id); }} className="mt-1 text-caption font-medium text-primary-text hover:underline">
                            {all ? "Show fewer" : `+${lines.length - 2} more`}
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="px-3 py-3 text-right">
                        <ul>
                          {shown.map((line, i) => {
                            // Keep each quantity with its own unit: sale units (trays) differ from stock units.
                            const sold = line.saleQuantity != null && line.saleUnitSnapshot;
                            const qty = sold ? line.saleQuantity : line.quantity;
                            const unit = sold ? line.saleUnitSnapshot : line.unitSnapshot;
                            return (
                              <li key={line.id} className="h-6 font-semibold tabular-nums">
                                {Number(qty).toLocaleString()} {unit}
                              </li>
                            );
                          })}
                        </ul>
                      </TableCell>
                      <TableCell className="whitespace-normal hidden px-3 py-3 text-foreground-muted lg:table-cell">{PURPOSE_LABEL[d.purpose]}</TableCell>
                      <TableCell className="whitespace-normal px-3 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          <Badge variant="outline" className={BADGE_TONE_CLASS[needsAuth ? "warning" : statusTone(d.status)]}>
                            {needsAuth ? "Needs authorization" : STATUS_LABEL[d.status]}
                          </Badge>
                          {d.receiptStatus && (
                            <Badge variant="outline" className={BADGE_TONE_CLASS[receiptTone(d.receiptStatus)]}>
                              {RECEIPT_LABEL[d.receiptStatus]}
                            </Badge>
                          )}
                          {next && (
                            <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); props.onOpen(d); }}>{next}</Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <TablePagination
            total={filtered.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            noun="dispatches"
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

function FirstDispatch({
  canCreate,
  onCreate,
}: {
  canCreate: boolean;
  onCreate: () => void;
}) {
  return (
    <Card className="flex flex-col items-center gap-3 border-dashed p-12 text-center shadow-none">
      <Truck className="size-10 text-foreground-subtle" />
      <div>
        <p className="font-medium">No dispatches yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-foreground-muted">
          A dispatch records goods leaving the farm. Releasing it takes the
          stock out of inventory in the same step.
        </p>
      </div>
      {canCreate ? (
        <Button onClick={onCreate}>
          <Plus className="mr-1.5 size-4" />
          New dispatch
        </Button>
      ) : (
        <p className="text-xs text-foreground-subtle">
          Ask a manager or owner to prepare dispatches.
        </p>
      )}
    </Card>
  );
}