"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { useFlocks } from "@/lib/hooks/useFlocks";
import { useHealthIncidents } from "@/lib/hooks/health/use-health-incidents";
import { healthKeys } from "@/lib/query-keys";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  IncidentsFilters,
  type IncidentFilterState,
} from "./components/incidents-filters";
import { IncidentsTable } from "./components/incidents-table";
import { IncidentsEmptyState } from "./components/empty-state";
import { NewIncidentDialog } from "./components/new-incident-dialog";
import type {
  IncidentSeverity,
  IncidentStatus,
  SuspectedCategory,
} from "@/types/health";

export default function IncidentsListPage() {
  const { farmId } = useScope();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [newOpen, setNewOpen] = useState(false);

  const openOnly = searchParams.get("openOnly") !== "false";
  const status =
    (searchParams.get("status") as IncidentStatus | null) ?? undefined;
  const severity =
    (searchParams.get("severity") as IncidentSeverity | null) ?? undefined;
  const flockId = searchParams.get("flockId") ?? undefined;
  const search = searchParams.get("search") ?? "";
  const page = Number(searchParams.get("page") ?? "1");

  const filters: IncidentFilterState = {
    status,
    severity,
    flockId,
    openOnly,
    search,
  };

  const { data, isLoading, isFetching, refetch } = useHealthIncidents({
    status,
    severity,
    flockId,
    openOnly,
    page,
    limit: 25,
  });

  const { data: flocks } = useFlocks();

  const createMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      severity: IncidentSeverity;
      suspectedCategory: SuspectedCategory;
      flockIds: string[];
    }) => {
      const response = await apiClient.post<{ id: string }>(
        `/farms/${farmId}/health/incidents`,
        data,
      );
      return response.data;
    },

    onSuccess: (incident: any) => {
      toast.success("Incident created");
      setNewOpen(false);
      queryClient.invalidateQueries({
        queryKey: healthKeys.all(farmId ?? ""),
      });
      router.push(`/dashboard/farms/${farmId}/health/incidents/${incident.id}`);
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not create incident");
    },
  });

  const filteredIncidents = useMemo(() => {
    if (!data?.data) return [];
    if (!search) return data.data;
    const q = search.toLowerCase();
    return data.data.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.flocks.some((f) => f.displayName.toLowerCase().includes(q)),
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

  function patchQuery(patch: Partial<IncidentFilterState> & { page?: number }) {
    const next = new URLSearchParams(searchParams.toString());

    if (patch.openOnly !== undefined) {
      if (patch.openOnly) next.delete("openOnly");
      else next.set("openOnly", "false");
    }

    const clean: Record<string, string | undefined> = {
      status: patch.status,
      severity: patch.severity,
      flockId: patch.flockId,
      search: patch.search,
    };
    Object.entries(clean).forEach(([k, v]) => {
      if (v === undefined || v === "") next.delete(k);
      else next.set(k, v);
    });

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
          Select a farm to view incidents.
        </p>
      </div>
    );
  }

  const hasFilters =
    status !== undefined ||
    severity !== undefined ||
    flockId !== undefined ||
    !openOnly ||
    search !== "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Health incidents</h1>
          <p className="text-sm text-muted-foreground">
            Case files created from alerts or opened manually.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New incident
          </Button>
        </div>
      </div>

      <IncidentsFilters
        filters={filters}
        flocks={flockOptions}
        onChange={patchQuery}
        onClear={clearFilters}
      />

      {isLoading ? (
        <Card className="p-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="mt-2 h-12 w-full" />
          <Skeleton className="mt-2 h-12 w-full" />
        </Card>
      ) : filteredIncidents.length === 0 ? (
        <IncidentsEmptyState farmId={farmId} hasFilters={hasFilters} />
      ) : (
        <IncidentsTable incidents={filteredIncidents} farmId={farmId} />
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
          <span>
            Showing {(data.meta.page - 1) * data.meta.limit + 1}–
            {Math.min(data.meta.page * data.meta.limit, data.meta.total)} of{" "}
            {data.meta.total} incidents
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

      <NewIncidentDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        flocks={flockOptions}
        onConfirm={(data) => createMutation.mutate(data)}
        isPending={createMutation.isPending}
      />
    </div>
  );
}
