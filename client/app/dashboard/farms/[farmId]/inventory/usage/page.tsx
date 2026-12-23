// app/dashboard/farms/[farmId]/inventory/usage/page.tsx
//
// Usage & cost: where stock went across every item and flock, and what it cost.
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { todayInFarmTz } from "@/lib/flock-records/dates";
import {
  fetchAllUsage,
  useUsageList,
  useUsageSummary,
} from "@/lib/hooks/useInventoryUsage";
import { useStockItems } from "@/lib/hooks/useInventory";
import { useScope } from "@/lib/hooks/useScope";
import { useFlockLabels } from "@/lib/inventory/flock-label";
import { resolveRange, toQuery, usageToCsv } from "@/lib/inventory/usage";
import type { StockItem } from "@/types/inventory";

// import { EmptyState } from "../components/empty-state";
import { UsageFilterBar } from "./components/usage-filters";
import { UsageSummary } from "./components/usage-summary";
import { UsageTable } from "./components/usage-table";
import { useUsageFilters } from "./use-usage-filters";
import { EmptyState } from "../components/empty-state";

export default function UsagePage() {
  const { farmId } = useScope();
  const id = farmId ?? "";
  const { filters, update, reset } = useUsageFilters();
  const [exporting, setExporting] = useState(false);

  const today = useMemo(() => todayInFarmTz(), []);
  const query = useMemo(() => toQuery(filters, today), [filters, today]);
  const { from, to } = resolveRange(filters, today);

  const summaryQuery = useUsageSummary(id, query);
  const listQuery = useUsageList(id, query, {
    page: filters.page,
    size: filters.size,
    includeVoided: filters.includeVoided,
  });

  // Names for the filters, the table and the export. Include inactive items:
  // old usage still points at them.
  const itemsQuery = useStockItems(id, undefined, true);
  const stockItems = useMemo<StockItem[]>(
    () => itemsQuery.data ?? [],
    [itemsQuery.data],
  );
  const itemsById = useMemo(
    () =>
      new Map(
        stockItems.map((i) => [i.id, { name: i.name, unit: i.unit as string }]),
      ),
    [stockItems],
  );
  const { labels: flockLabels } = useFlockLabels(id);
  const flockOptions = useMemo(
    () =>
      [...flockLabels.entries()]
        .map(([fid, label]) => ({ id: fid, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [flockLabels],
  );
  const itemOptions = useMemo(
    () =>
      stockItems
        .map((i) => ({ id: i.id, name: i.name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [stockItems],
  );

  if (!farmId) return <EmptyState />;

  const summary = summaryQuery.data;
  // Pagination needs the total; the summary counts live and voided separately.
  const total = summary
    ? summary.records + (filters.includeVoided ? summary.voidedRecords : 0)
    : 0;

  const download = async () => {
    setExporting(true);
    try {
      const { rows, truncated } = await fetchAllUsage(
        id,
        query,
        filters.includeVoided,
      );
      const csv = usageToCsv(rows, {
        item: (iid) => itemsById.get(iid),
        flock: (fid) => flockLabels.get(fid),
      });
      const url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `stock-usage_${from}_to_${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      if (truncated)
        toast.warning(
          "The file holds the first 5,000 records. Narrow the dates to get the rest.",
        );
      else toast.success(`Downloaded ${rows.length.toLocaleString()} records`);
    } catch {
      toast.error("Couldn't prepare the download. Try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/dashboard/farms/${farmId}/inventory`}
          className="inline-flex items-center gap-1.5 text-sm text-foreground-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to inventory
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Usage &amp; cost</h1>
          <p className="text-sm text-foreground-muted">
            Where stock went and what it cost, {from} to {to}. Cost is what
            Finance expenses.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={
            exporting ||
            !summary ||
            summary.records + summary.voidedRecords === 0
          }
          onClick={download}
        >
          <Download className="mr-1.5 size-4" />
          {exporting ? "Preparing…" : "Download CSV"}
        </Button>
      </div>

      <UsageFilterBar
        filters={filters}
        onChange={update}
        onReset={reset}
        flocks={flockOptions}
        items={itemOptions}
      />

      <UsageSummary
        summary={summary}
        loading={summaryQuery.isLoading}
        flockLabels={flockLabels}
        onPickItem={(itemId) => update({ itemId })}
        onPickFlock={(flockId) => update({ flockId })}
      />

      <UsageTable
        rows={listQuery.data ?? []}
        loading={listQuery.isLoading}
        farmId={farmId}
        items={itemsById}
        flockLabels={flockLabels}
        total={total}
        page={filters.page}
        pageSize={filters.size}
        onPageChange={(page) => update({ page }, { push: true })}
        onPageSizeChange={(size) => update({ size })}
      />
    </div>
  );
}
