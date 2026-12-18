"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { useFlocks } from "@/lib/hooks/useFlocks";
import { useHealthTreatments } from "@/lib/hooks/health/use-health-treatments";
import { healthKeys } from "@/lib/query-keys";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  TreatmentsFilters,
  type TreatmentFilterState,
} from "./components/treatments-filters";
import { TreatmentsTable } from "./components/treatments-table";
import { TreatmentsEmptyState } from "./components/empty-state";
import {
  NewTreatmentDialog,
  toTreatmentPayload,
  type TreatmentFormValues,
} from "./components/new-treatment-dialog";
import type { TreatmentStatus } from "@/types/health";

export default function TreatmentsListPage() {
  const { farmId } = useScope();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [newOpen, setNewOpen] = useState(false);

  const status =
    (searchParams.get("status") as TreatmentStatus | null) ?? undefined;
  const flockId = searchParams.get("flockId") ?? undefined;
  const search = searchParams.get("search") ?? "";
  const page = Number(searchParams.get("page") ?? "1");

  const filters: TreatmentFilterState = { status, flockId, search };

  const { data, isLoading, isFetching, refetch } = useHealthTreatments({
    status,
    flockId,
    page,
    limit: 25,
  });

  const { data: flocks } = useFlocks();

  const createMutation = useMutation({
    mutationFn: async (values: TreatmentFormValues) => {
      const payload = toTreatmentPayload(values);
      const response = await apiClient.post<{ id: string }>(
        `/farms/${farmId}/health/treatments`,
        payload,
      );
      return response.data;
    },
    onSuccess: (created: any) => {
      toast.success("Treatment created");
      setNewOpen(false);
      queryClient.invalidateQueries({
        queryKey: healthKeys.all(farmId ?? ""),
      });
      router.push(
        `/dashboard/farms/${farmId}/health/treatments/${created.id}`,
      );
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not create treatment");
    },
  });

  const filteredTreatments = useMemo(() => {
    if (!data?.data) return [];
    if (!search) return data.data;
    const q = search.toLowerCase();
    return data.data.filter(
      (t) =>
        t.productName.toLowerCase().includes(q) ||
        (t.activeIngredient ?? "").toLowerCase().includes(q) ||
        (t.prescriberName ?? "").toLowerCase().includes(q),
    );
  }, [data?.data, search]);

  const flockOptions = useMemo(
    () =>
      (flocks ?? [])
        .filter((f) => (f as any).status === "active")
        .map((f) => ({
          id: f.id,
          displayName: (f as any).displayName ?? f.name ?? f.id.slice(0, 8),
        })),
    [flocks],
  );

  function patchQuery(
    patch: Partial<TreatmentFilterState> & { page?: number },
  ) {
    const next = new URLSearchParams(searchParams.toString());
    const clean: Record<string, string | undefined> = {
      status: patch.status,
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
          Select a farm to view treatments.
        </p>
      </div>
    );
  }

  const hasFilters =
    status !== undefined || flockId !== undefined || search !== "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Treatments</h1>
          <p className="text-sm text-muted-foreground">
            Every treatment and its withdrawal period, farm-wide.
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
            New treatment
          </Button>
        </div>
      </div>

      <TreatmentsFilters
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
      ) : filteredTreatments.length === 0 ? (
        <TreatmentsEmptyState farmId={farmId} hasFilters={hasFilters} />
      ) : (
        <TreatmentsTable treatments={filteredTreatments} farmId={farmId} />
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
          <span>
            Showing {(data.meta.page - 1) * data.meta.limit + 1}–
            {Math.min(data.meta.page * data.meta.limit, data.meta.total)} of{" "}
            {data.meta.total} treatments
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

      <NewTreatmentDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        flocks={flockOptions}
        onConfirm={(values) => createMutation.mutate(values)}
        isPending={createMutation.isPending}
      />
    </div>
  );
}