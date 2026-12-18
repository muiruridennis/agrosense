"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, RefreshCw, Calendar, Layers, Repeat } from "lucide-react";
import { toast } from "sonner";

import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { useHealthAlert } from "@/lib/hooks/health/use-health-alert";
import { healthKeys } from "@/lib/query-keys";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AlertEvidencePanel } from "./components/alert-evidence-panel";
import { AlertExplanationPanel } from "./components/alert-explanation-panel";
import { AlertActionsBar } from "./components/alert-actions-bar";
import { SeverityBadge } from "../components/severity-badge";
import { StatusBadge } from "../components/status-badge";
import { ConvertToIncidentDialog } from "./components/convert-to-incident-dialog";
import { DismissAlertDialog } from "./components/dismiss-alert-dialog";
import type { IncidentSeverity, SuspectedCategory } from "@/types/health";


interface PageProps {
  params: Promise<{ farmId: string; alertId: string }>;
}

export default function AlertDetailPage({ params }: PageProps) {
  const { alertId } = use(params);
  const { farmId } = useScope();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [dismissOpen, setDismissOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);

  const { data: alert, isLoading, isFetching, refetch } = useHealthAlert(alertId);

  const invalidateAll = () => {
    queryClient.invalidateQueries({
      queryKey: healthKeys.alert(farmId ?? "", alertId),
    });
    // Invalidate the overview so counts refresh on the dashboard.
    queryClient.invalidateQueries({
      queryKey: healthKeys.all(farmId ?? ""),
    });
  };

  const acknowledgeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.patch(
        `/farms/${farmId}/health/alerts/${alertId}/acknowledge`,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Alert acknowledged");
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not acknowledge alert");
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (reason: string) => {
      const response = await apiClient.patch(
        `/farms/${farmId}/health/alerts/${alertId}/dismiss`,
        { reason },
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Alert dismissed");
      setDismissOpen(false);
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not dismiss alert");
    },
  });

  const convertMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      severity: IncidentSeverity;
      suspectedCategory: SuspectedCategory;
      description?: string;
    }) => {
      const response = await apiClient.post<{ id: string }>(
        `/farms/${farmId}/health/incidents`,
        {
          title: data.title,
          severity: data.severity,
          suspectedCategory: data.suspectedCategory,
          description: data.description,
          fromAlertId: alertId,
        },
      );
      return response.data;
    },
    onSuccess: (incident: any) => {
      toast.success("Incident created");
      setConvertOpen(false);
      invalidateAll();
      // Navigate to the incident detail (404 for now — incidents pages
      // come next).
      router.push(
        `/dashboard/farms/${farmId}/health/incidents/${incident.id}`,
      );
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not create incident");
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

  if (!alert) {
    return (
      <div className="space-y-4 rounded-xl border border-dashed p-12 text-center">
        <p className="text-sm font-medium">Alert not found</p>
        <p className="text-xs text-muted-foreground">
          It may have been deleted, or you may not have permission to view it.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/dashboard/farms/${farmId}/health/alerts`)}
        >
          Back to alerts
        </Button>
      </div>
    );
  }

  const flockLabel =
    alert.flock?.displayName ?? alert.flock?.name ?? "Unknown flock";
  const houseName = alert.flock?.house?.name ?? "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/farms/${farmId}/health/alerts`)
            }
            className="-ml-2 text-muted-foreground"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            All alerts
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
          <SeverityBadge severity={alert.severity} />
          <StatusBadge status={alert.status} />
          {alert.isShadow && (
            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
              Shadow
            </span>
          )}
        </div>

        <h1 className="text-2xl font-semibold leading-tight">{alert.title}</h1>
        <p className="text-sm text-muted-foreground">{alert.summary}</p>
      </div>

      {/* Meta strip */}
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 text-sm">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="font-medium">{flockLabel}</p>
            {houseName && (
              <p className="text-xs text-muted-foreground">{houseName}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="font-medium">{alert.firstSeenOn}</p>
            <p className="text-xs text-muted-foreground">
              {alert.occurrences > 1
                ? `Seen ${alert.occurrences} times, last on ${alert.lastSeenOn}`
                : "First detected"}
            </p>
          </div>
        </div>
        {alert.occurrences > 1 && (
          <div className="flex items-center gap-2">
            <Repeat className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="font-medium">{alert.occurrences}×</p>
              <p className="text-xs text-muted-foreground">Occurrences</p>
            </div>
          </div>
        )}
      </Card>

      {/* Two-column body */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <AlertEvidencePanel ruleKey={alert.ruleKey} evidence={alert.evidence} />
        </div>
        <div className="lg:col-span-3">
          <AlertExplanationPanel explanation={alert.explanation} />
        </div>
      </div>

      {/* Actions */}
      <AlertActionsBar
        alert={alert}
        farmId={farmId ?? ""}
        onAcknowledge={() => acknowledgeMutation.mutate()}
        isAcknowledging={acknowledgeMutation.isPending}
        onDismiss={() => setDismissOpen(true)}
        onConvert={() => setConvertOpen(true)}
      />

      {/* Record link */}
      {alert.firstSeenOn && (
        <div className="rounded-lg border border-dashed bg-muted/20 p-4 text-sm">
          <p className="text-muted-foreground">
            This alert was triggered by the{" "}
            <button
              type="button"
              onClick={() =>
                router.push(
                  `/dashboard/farms/${farmId}/flock-records?flockId=${alert.flockId}&from=${alert.firstSeenOn}&to=${alert.firstSeenOn}`,
                )
              }
              className="font-medium text-primary hover:underline"
            >
              {flockLabel} record from {alert.firstSeenOn}
            </button>
            .
          </p>
        </div>
      )}

      {/* Dialogs */}
      <DismissAlertDialog
        open={dismissOpen}
        onOpenChange={setDismissOpen}
        onConfirm={(reason) => dismissMutation.mutate(reason)}
        isPending={dismissMutation.isPending}
      />

      <ConvertToIncidentDialog
        open={convertOpen}
        onOpenChange={setConvertOpen}
        alert={alert}
        onConfirm={(data) => convertMutation.mutate(data)}
        isPending={convertMutation.isPending}
      />
    </div>
  );
}