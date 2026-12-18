"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  RefreshCw,
  Calendar,
  Layers,
  AlertCircle,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";
import { useHealthIncident } from "@/lib/hooks/health/use-health-incident";
import { healthKeys } from "@/lib/query-keys";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IncidentSeverityBadge } from "../components/incident-severity-badge";
import { IncidentStatusBadge } from "../components/incident-status-badge";
import { DiagnosisPanel } from "./components/diagnosis-panel";
import { StatusTransitionPanel } from "./components/status-transition-panel";
import { IncidentTabs } from "./components/incident-tabs";
import { TimelineTab } from "./components/timeline-tab";
import { TasksTab } from "./components/tasks-tab";
import { TreatmentsTab } from "./components/treatments-tab";
import { AddNoteForm } from "./components/add-note-form";
import type {
  DiagnosisSourceType,
  IncidentStatus,
  TaskStatus,
} from "@/types/health";

interface PageProps {
  params: Promise<{ farmId: string; incidentId: string }>;
}

export default function IncidentDetailPage({ params }: PageProps) {
  const { incidentId } = use(params);
  const { farmId } = useScope();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [closeOpen, setCloseOpen] = useState(false);
  const [closeOutcome, setCloseOutcome] = useState("");
  const [closeCancelTasks, setCloseCancelTasks] = useState(false);

  const {
    data: incident,
    isLoading,
    isFetching,
    refetch,
  } = useHealthIncident(incidentId);

  const invalidateAll = () => {
    queryClient.invalidateQueries({
      queryKey: healthKeys.incident(farmId ?? "", incidentId),
    });
    queryClient.invalidateQueries({
      queryKey: healthKeys.all(farmId ?? ""),
    });
  };

  const transitionMutation = useMutation({
    mutationFn: async (data: { to: IncidentStatus; note?: string }) => {
      const response = await apiClient.patch(
        `/farms/${farmId}/health/incidents/${incidentId}/status`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Status updated");
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not update status");
    },
  });

  const diagnosisMutation = useMutation({
    mutationFn: async (data: {
      diagnosis: string;
      sourceType: DiagnosisSourceType;
      sourceName: string;
      note?: string;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/health/incidents/${incidentId}/diagnosis`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Diagnosis recorded");
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not record diagnosis");
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      dueDate?: string;
      assignedToId?: string;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/health/incidents/${incidentId}/tasks`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Task added");
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not add task");
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({
      taskId,
      patch,
    }: {
      taskId: string;
      patch: { status?: TaskStatus };
    }) => {
      const response = await apiClient.patch(
        `/farms/${farmId}/health/incidents/${incidentId}/tasks/${taskId}`,
        patch,
      );
      return response.data;
    },
    onSuccess: () => {
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not update task");
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async (data: { message: string; vetContacted: boolean }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/health/incidents/${incidentId}/notes`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Note added");
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not add note");
    },
  });

  const closeMutation = useMutation({
    mutationFn: async (data: {
      outcome: string;
      cancelOpenTasks?: boolean;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/health/incidents/${incidentId}/close`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Incident closed");
      setCloseOpen(false);
      setCloseOutcome("");
      setCloseCancelTasks(false);
      invalidateAll();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not close incident");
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

  if (!incident) {
    return (
      <div className="space-y-4 rounded-xl border border-dashed p-12 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">Incident not found</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            router.push(`/dashboard/farms/${farmId}/health/incidents`)
          }
        >
          Back to incidents
        </Button>
      </div>
    );
  }

  const isClosed = incident.status === "closed";
  const openTasks = incident.tasks.filter((t) => t.status === "open").length;
  const activeTreatments = incident.treatments.filter(
    (t) => t.status === "active",
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/farms/${farmId}/health/incidents`)
            }
            className="-ml-2 text-muted-foreground"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            All incidents
          </Button>
          <div className="flex items-center gap-2">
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
            {!isClosed && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCloseOpen(true)}
              >
                <Lock className="mr-1.5 h-4 w-4" />
                Close incident
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <IncidentSeverityBadge severity={incident.severity} />
          <IncidentStatusBadge status={incident.status} />
        </div>

        <h1 className="text-2xl font-semibold leading-tight">
          {incident.title}
        </h1>
        {incident.description && (
          <p className="text-sm text-muted-foreground">{incident.description}</p>
        )}
      </div>

      {/* Meta strip */}
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 text-sm">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="font-medium">
              {new Date(incident.createdAt).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
            <p className="text-xs text-muted-foreground">Opened</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="font-medium">
              {incident.flocks.length}{" "}
              {incident.flocks.length === 1 ? "flock" : "flocks"}
            </p>
            <p className="text-xs text-muted-foreground">
              {incident.flocks.map((f) => f.displayName).join(", ")}
            </p>
          </div>
        </div>
        {openTasks > 0 && (
          <div>
            <p className="font-medium">{openTasks} open tasks</p>
            <p className="text-xs text-muted-foreground">
              {incident.tasks.length} total
            </p>
          </div>
        )}
        {activeTreatments > 0 && (
          <div>
            <p className="font-medium">{activeTreatments} active treatments</p>
            <p className="text-xs text-muted-foreground">
              {incident.treatments.length} total
            </p>
          </div>
        )}
      </Card>

      {/* Diagnosis + transitions */}
      <div className="grid gap-4 lg:grid-cols-2">
        <DiagnosisPanel
          diagnosis={incident.diagnosis}
          isClosed={isClosed}
          onRecord={(data) => diagnosisMutation.mutate(data)}
          isPending={diagnosisMutation.isPending}
        />
        {!isClosed && (
          <StatusTransitionPanel
            currentStatus={incident.status}
            onTransition={(to, note) =>
              transitionMutation.mutate({ to, note })
            }
            isPending={transitionMutation.isPending}
          />
        )}
      </div>

      {/* Tabs */}
      <IncidentTabs
        counts={{
          timeline: incident.timeline.length,
          tasks: { open: openTasks, total: incident.tasks.length },
          treatments: {
            active: activeTreatments,
            total: incident.treatments.length,
          },
        }}
      >
        {{
          timeline: <TimelineTab events={incident.timeline} />,
          tasks: (
            <TasksTab
              tasks={incident.tasks}
              isClosed={isClosed}
              onCreateTask={(data) => createTaskMutation.mutate(data)}
              onUpdateTask={(taskId, patch) =>
                updateTaskMutation.mutate({ taskId, patch })
              }
              isCreating={createTaskMutation.isPending}
              isUpdating={updateTaskMutation.isPending}
            />
          ),
          treatments: <TreatmentsTab treatments={incident.treatments} />,
          notes: (
            <AddNoteForm
              isClosed={isClosed}
              onSubmit={(data) => addNoteMutation.mutate(data)}
              isPending={addNoteMutation.isPending}
            />
          ),
        }}
      </IncidentTabs>

      {/* Close dialog */}
      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close incident</DialogTitle>
            <DialogDescription>
              Closing marks this incident as resolved. You can reopen it later if
              the problem returns.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="close-outcome" className="text-xs">
                Outcome (required)
              </Label>
              <Textarea
                id="close-outcome"
                value={closeOutcome}
                onChange={(e) => setCloseOutcome(e.target.value)}
                placeholder="What was the final outcome? e.g. Treated with amprolium, full recovery, 45 birds lost."
                rows={3}
                className="resize-none"
              />
            </div>

            {openTasks > 0 && (
              <div className="flex items-start gap-2 rounded border border-amber-200 bg-amber-50 p-3">
                <Checkbox
                  id="cancel-tasks"
                  checked={closeCancelTasks}
                  onCheckedChange={(v) => setCloseCancelTasks(v === true)}
                  className="mt-0.5"
                />
                <Label
                  htmlFor="cancel-tasks"
                  className="cursor-pointer text-xs leading-relaxed"
                >
                  <span className="font-medium">
                    Cancel {openTasks} open task{openTasks === 1 ? "" : "s"}
                  </span>{" "}
                  — you can't close an incident with open tasks unless you check
                  this.
                </Label>
              </div>
            )}

            {activeTreatments > 0 && (
              <div className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                ⚠ {activeTreatments} treatment
                {activeTreatments === 1 ? " is" : "s are"} still active. Complete
                or stop them before closing.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCloseOpen(false)}
              disabled={closeMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                closeMutation.mutate({
                  outcome: closeOutcome.trim(),
                  cancelOpenTasks: closeCancelTasks,
                })
              }
              disabled={
                closeOutcome.trim().length < 5 ||
                closeMutation.isPending ||
                activeTreatments > 0 ||
                (openTasks > 0 && !closeCancelTasks)
              }
            >
              {closeMutation.isPending ? "Closing…" : "Close incident"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}