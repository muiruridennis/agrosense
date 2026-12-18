"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

import { useScope } from "@/lib/hooks/useScope";
import { useFlocks } from "@/lib/hooks/useFlocks";
import { useHealthAlerts } from "@/lib/hooks/health/use-health-alerts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AlertsFilters, type AlertFilterState } from "./components/alerts-filters";
import { AlertsTable } from "./components/alerts-table";
import { AlertsEmptyState } from "./components/empty-state";
import type { AlertSeverity, AlertStatus } from "@/types/health";

export default function AlertsListPage() {
  const { farmId } = useScope();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read filters from URL
  const status = (searchParams.get("status") as AlertStatus | "open" | null) ?? "open";
  const severity = (searchParams.get("severity") as AlertSeverity | null) ?? undefined;
  const flockId = searchParams.get("flockId") ?? undefined;
  const includeShadow = searchParams.get("includeShadow") === "true";
  const search = searchParams.get("search") ?? "";
  const page = Number(searchParams.get("page") ?? "1");

  const filters: AlertFilterState = {
    status,
    severity,
    flockId,
    includeShadow,
    search,
  };

  const { data, isLoading, isFetching, refetch } = useHealthAlerts({
    status,
    severity,
    flockId,
    includeShadow,
    page,
    limit: 25,
  });

  const { data: flocks } = useFlocks();

  // Simple client-side search over title/summary (backend doesn't support it yet).
  const filteredAlerts = useMemo(() => {
    if (!data?.data) return [];
    if (!search) return data.data;
    const q = search.toLowerCase();
    return data.data.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        (a.flock?.displayName ?? "").toLowerCase().includes(q),
    );
  }, [data?.data, search]);

  const flockOptions = useMemo(
    () =>
      (flocks ?? []).map((f) => ({
        id: f.id,
        displayName: (f as any).displayName ?? f.name ?? f.id.slice(0, 8),
      })),
    [flocks],
  );

  // NOTE: replace this with a real permission check once you expose
  // `useFarmRole()` (or equivalent). For now we assume managers can
  // toggle shadow, workers cannot.
  const canSeeShadow = true;

  function patchQuery(patch: Partial<AlertFilterState> & { page?: number }) {
    const next = new URLSearchParams(searchParams.toString());
    const clean: Record<string, string | undefined> = {
      status:
        patch.status === undefined
          ? undefined
          : patch.status === "open"
            ? undefined
            : patch.status,
      severity: patch.severity,
      flockId: patch.flockId,
      includeShadow: patch.includeShadow ? "true" : undefined,
      search: patch.search,
    };

    Object.entries(clean).forEach(([k, v]) => {
      if (v === undefined || v === "") next.delete(k);
      else next.set(k, v);
    });

    // Reset page on filter change unless the patch explicitly sets one.
    if (patch.page !== undefined) next.set("page", String(patch.page));
    else next.delete("page");

    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  function clearFilters() {
    router.replace(pathname);
  }

  if (!farmId) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">
          Select a farm to view alerts.
        </p>
      </div>
    );
  }

  const hasFilters =
    status !== "open" ||
    severity !== undefined ||
    flockId !== undefined ||
    includeShadow ||
    search !== "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Health alerts</h1>
          <p className="text-sm text-muted-foreground">
            {includeShadow
              ? "Showing live and shadow alerts (validation mode)."
              : "Alerts currently open on this farm."}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw
            className={`mr-1.5 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <AlertsFilters
        filters={filters}
        flocks={flockOptions}
        canSeeShadow={canSeeShadow}
        onChange={patchQuery}
        onClear={clearFilters}
      />

      {/* Content */}
      {isLoading ? (
        <Card className="p-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="mt-2 h-12 w-full" />
          <Skeleton className="mt-2 h-12 w-full" />
        </Card>
      ) : filteredAlerts.length === 0 ? (
        <AlertsEmptyState farmId={farmId} hasFilters={hasFilters} />
      ) : (
        <AlertsTable alerts={filteredAlerts} farmId={farmId} />
      )}

      {/* Pagination */}
      {data && data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
          <span>
            Showing {(data.meta.page - 1) * data.meta.limit + 1}–
            {Math.min(data.meta.page * data.meta.limit, data.meta.total)} of{" "}
            {data.meta.total} alerts
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => patchQuery({ page: Math.max(1, page - 1) })}
              disabled={page <= 1}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-xs">
              Page {data.meta.page} of {data.meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                patchQuery({ page: Math.min(data.meta.totalPages, page + 1) })
              }
              disabled={page >= data.meta.totalPages}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}