"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Plus, RefreshCw, Syringe } from "lucide-react";

import { useScope } from "@/lib/hooks/useScope";
import { useFlocks } from "@/lib/hooks/useFlocks";
import {
  useVaccinationSchedules,
  type VaccinationSchedule,
} from "@/lib/hooks/vaccinations/use-vaccination-schedules";
import { useVaccinationRecords } from "@/lib/hooks/vaccinations/use-vaccination-records";
import {
  useCreateSchedule,
  useCreateRecord,
  useRescheduleSchedule,
  useCancelSchedule,
  useMarkMissed,
  useVoidRecord,
} from "@/lib/hooks/vaccinations/use-vaccination-mutations";
import { Button } from "@/components/ui/button";
import { VaccinationTabs } from "./components/vaccination-tabs";
import { SchedulesTab } from "./components/schedules-tab";
import { RecordsTab } from "./components/records-tab";
import { NewScheduleDialog } from "./components/new-schedule-dialog";
import { NewRecordDialog } from "./components/new-record-dialog";
import { RescheduleDialog } from "./components/reschedule-dialog";
import { CancelScheduleDialog } from "./components/cancel-schedule-dialog";
import { VoidRecordDialog } from "./components/void-record-dialog";
import type { VaccinationRecord } from "@/lib/hooks/vaccinations/use-vaccination-schedules";

interface PageProps {
  params: Promise<{ farmId: string; flockId: string }>;
}

export default function VaccinationsPage({ params }: PageProps) {
  const { flockId } = use(params);
  const { farmId } = useScope();
  const router = useRouter();

  const { data: flocks } = useFlocks();
  const flock = (flocks ?? []).find((f) => f.id === flockId);
  const flockCurrentCount = flock?.currentCount ?? 0;

  const schedulesQuery = useVaccinationSchedules(flockId);
  const recordsQuery = useVaccinationRecords(flockId);

  // Dialog state
  const [newScheduleOpen, setNewScheduleOpen] = useState(false);
  const [newRecordOpen, setNewRecordOpen] = useState(false);
  const [recordSchedule, setRecordSchedule] = useState<VaccinationSchedule | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<VaccinationSchedule | null>(null);
  const [cancelTarget, setCancelTarget] = useState<VaccinationSchedule | null>(null);
  const [voidTarget, setVoidTarget] = useState<VaccinationRecord | null>(null);

  // Mutations
  const createSchedule = useCreateSchedule(flockId, () => setNewScheduleOpen(false));
  const createRecord = useCreateRecord(flockId, () => {
    setNewRecordOpen(false);
    setRecordSchedule(null);
  });
  const reschedule = useRescheduleSchedule(flockId, () => setRescheduleTarget(null));
  const cancel = useCancelSchedule(flockId, () => setCancelTarget(null));
  const markMissed = useMarkMissed(flockId);
  const voidRecord = useVoidRecord(flockId, () => setVoidTarget(null));

  const canManage = true; // wire to useFarmRole()
  const currentUserId: string | null = null; // wire to useAuth()

  const handleRefresh = () => {
    schedulesQuery.refetch();
    recordsQuery.refetch();
  };

  const isFetching = schedulesQuery.isFetching || recordsQuery.isFetching;
  const flockLabel = flock?.name ?? (flock as any)?.displayName ?? "Flock";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/dashboard/farms/${farmId}/flocks/${flockId}`)}
            className="-ml-2 text-muted-foreground"
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to flock
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isFetching}>
              <RefreshCw className={`mr-1.5 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            {canManage && (
              <Button size="sm" onClick={() => setNewScheduleOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                New schedule
              </Button>
            )}
          </div>
        </div>

        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <Syringe className="h-6 w-6 text-primary" />
            Vaccinations
          </h1>
          <p className="text-sm text-muted-foreground">
            {flockLabel}
            {flock?.currentCount != null && (
              <span className="ml-2">· {flock.currentCount.toLocaleString()} birds</span>
            )}
          </p>
        </div>
      </div>

      <VaccinationTabs
        schedulesCount={schedulesQuery.data?.length ?? 0}
        recordsCount={recordsQuery.data?.length ?? 0}
      >
        {{
          schedules: (
            <SchedulesTab
              schedules={schedulesQuery.data}
              isLoading={schedulesQuery.isLoading}
              canManage={canManage}
              onReschedule={setRescheduleTarget}
              onCancel={setCancelTarget}
              onMarkMissed={(s) => markMissed.mutate({ scheduleId: s.id })}
              onRecordVaccination={(s) => {
                setRecordSchedule(s);
                setNewRecordOpen(true);
              }}
            />
          ),
          records: (
            <RecordsTab
              records={recordsQuery.data}
              isLoading={recordsQuery.isLoading}
              canManage={canManage}
              currentUserId={currentUserId}
              onVoid={setVoidTarget}
            />
          ),
        }}
      </VaccinationTabs>

      {/* Dialogs */}
      <NewScheduleDialog
        open={newScheduleOpen}
        onOpenChange={setNewScheduleOpen}
        onSubmit={(values) => createSchedule.mutate(values)}
        isPending={createSchedule.isPending}
      />

      <NewRecordDialog
        open={newRecordOpen}
        onOpenChange={(open) => {
          setNewRecordOpen(open);
          if (!open) setRecordSchedule(null);
        }}
        schedule={recordSchedule}
        flockCurrentCount={flockCurrentCount}
        onSubmit={(values, scheduleId) =>
          createRecord.mutate({
            ...values,
            scheduleId: scheduleId ?? undefined,
            clientRequestId: `vax-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          })
        }
        isPending={createRecord.isPending}
      />

      <RescheduleDialog
        open={!!rescheduleTarget}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        currentDate={rescheduleTarget?.scheduledDate}
        onSubmit={(values) => {
          if (!rescheduleTarget) return;
          reschedule.mutate({
            scheduleId: rescheduleTarget.id,
            ...values,
          });
        }}
        isPending={reschedule.isPending}
      />

      <CancelScheduleDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        onSubmit={(values) => {
          if (!cancelTarget) return;
          cancel.mutate({ scheduleId: cancelTarget.id, ...values });
        }}
        isPending={cancel.isPending}
      />

      <VoidRecordDialog
        open={!!voidTarget}
        onOpenChange={(open) => !open && setVoidTarget(null)}
        onSubmit={(values) => {
          if (!voidTarget) return;
          voidRecord.mutate({ recordId: voidTarget.id, reason: values.reason });
        }}
        isPending={voidRecord.isPending}
      />
    </div>
  );
}