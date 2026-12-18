"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, RefreshCw, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { useHealthTreatment } from "@/lib/hooks/health/use-health-treatment";
import { healthKeys } from "@/lib/query-keys";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TreatmentStatusBadge } from "../components/treatment-status-badge";
import { TreatmentDetailsCard } from "./components/treatment-details-card";
import { WithdrawalCard } from "./components/withdrawal-card";
import { WithdrawalHistoryCard } from "./components/withdrawal-history-card";
import { TreatmentActionsBar } from "./components/treatment-actions-bar";
import { CompleteTreatmentDialog } from "./components/complete-treatment-dialog";
import { StopTreatmentDialog } from "./components/stop-treatment-dialog";

interface PageProps {
  params: Promise<{ farmId: string; treatmentId: string }>;
}

export default function TreatmentDetailPage({ params }: PageProps) {
  const { treatmentId } = use(params);
  const { farmId } = useScope();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [completeOpen, setCompleteOpen] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);

  const {
    data: treatment,
    isLoading,
    isFetching,
    refetch,
  } = useHealthTreatment(treatmentId);

  const invalidateAll = () => {
    queryClient.invalidateQueries({
      queryKey: [...healthKeys.treatments(farmId ?? ""), treatmentId],
    });
    queryClient.invalidateQueries({
      queryKey: healthKeys.all(farmId ?? ""),
    });
  };

  const completeMutation = useMutation({
    mutationFn: async (data: { endDate?: string; outcome?: string }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/health/treatments/${treatmentId}/complete`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Treatment completed");
      setCompleteOpen(false);
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not complete treatment");
    },
  });

  const stopMutation = useMutation({
    mutationFn: async (reason: string) => {
      const response = await apiClient.post(
        `/farms/${farmId}/health/treatments/${treatmentId}/stop`,
        { reason },
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Treatment stopped");
      setStopOpen(false);
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not stop treatment");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!treatment) {
    return (
      <div className="space-y-4 rounded-xl border border-dashed p-12 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">Treatment not found</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            router.push(`/dashboard/farms/${farmId}/health/treatments`)
          }
        >
          Back to treatments
        </Button>
      </div>
    );
  }

  const flockLabel =
    treatment.flock?.displayName ??
    treatment.flock?.name ??
    treatment.flockId.slice(0, 8);
  const houseName = treatment.flock?.house?.name;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/farms/${farmId}/health/treatments`)
            }
            className="-ml-2 text-muted-foreground"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            All treatments
          </Button>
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

        <div className="flex flex-wrap items-center gap-2">
          <TreatmentStatusBadge status={treatment.status} />
          {treatment.isVerified && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              ✓ Verified prescriber
            </span>
          )}
        </div>

        <h1 className="text-2xl font-semibold leading-tight">
          {treatment.productName}
        </h1>
        <p className="text-sm text-muted-foreground">
          {flockLabel}
          {houseName && ` · ${houseName}`}
        </p>
      </div>

      {/* Actions */}
      <TreatmentActionsBar
        treatment={treatment}
        onComplete={() => setCompleteOpen(true)}
        onStop={() => setStopOpen(true)}
        isCompleting={completeMutation.isPending}
        isStopping={stopMutation.isPending}
      />

      {/* Withdrawal — the safety-critical block, shown first */}
      <WithdrawalCard treatment={treatment} />

      {/* Two-column details + history */}
      <div className="grid gap-4 lg:grid-cols-2">
        <TreatmentDetailsCard treatment={treatment} />
        <WithdrawalHistoryCard
          changes={(treatment as any).withdrawalChanges ?? []}
        />
      </div>

      {/* Dialogs */}
      <CompleteTreatmentDialog
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        defaultEndDate={treatment.endDate ?? undefined}
        onConfirm={(data) => completeMutation.mutate(data)}
        isPending={completeMutation.isPending}
      />

      <StopTreatmentDialog
        open={stopOpen}
        onOpenChange={setStopOpen}
        onConfirm={(reason) => stopMutation.mutate(reason)}
        isPending={stopMutation.isPending}
      />
    </div>
  );
}