// .../vaccinations/FlockVaccinationsTab.tsx
"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Syringe,
  Trash2,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import {
  useVaccinationRecords,
  useVaccinationSchedules,
  useMarkScheduleMissed,
  useCancelSchedule,
  useDeleteVaccinationRecord,
  type VaccinationRecord,
  type VaccinationSchedule,
} from "@/lib/hooks/useVaccinations";
import { useFarmRole } from "@/providers/FarmRoleContext";

import { VaccinationScheduleDialog } from "./VaccinationScheduleDialog";
import { VaccinationRecordDialog } from "./VaccinationRecordDialog";
import {
  ROUTE_LABEL,
  STATUS_LABEL,
  STATUS_STYLE,
  isPast,
  relativeDayLabel,
} from "./VaccinationLabels";

interface Props {
  farmId: string;
  flockId: string;
  flock: any;
}

export function FlockVaccinationsTab({ farmId, flockId, flock }: Props) {
  const { role } = useFarmRole();
  const isManager = role === "manager" || role === "owner";
  const isActive = flock.status === "active";

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] =
    useState<VaccinationSchedule | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [prefillFrom, setPrefillFrom] =
    useState<VaccinationSchedule | null>(null);
  const [editingRecord, setEditingRecord] =
    useState<VaccinationRecord | null>(null);

  const { data: records = [], isLoading: recordsLoading } =
    useVaccinationRecords(farmId, flockId);
  const { data: schedules = [], isLoading: schedulesLoading } =
    useVaccinationSchedules(farmId, flockId);

  const markMissed = useMarkScheduleMissed(farmId, flockId);
  const cancelSchedule = useCancelSchedule(farmId, flockId);
  const deleteRecord = useDeleteVaccinationRecord(farmId, flockId);

  const isLoading = recordsLoading || schedulesLoading;

  /* ── Split schedules into buckets ─────────────────────────── */

  const { upcoming, overdue, historySchedules } = useMemo(() => {
    const pending = schedules.filter((s) => s.status === "pending");

    const upcoming = pending
      .filter((s) => !isPast(s.scheduledDate))
      .sort(
        (a, b) =>
          new Date(a.scheduledDate).getTime() -
          new Date(b.scheduledDate).getTime(),
      );

    const overdue = pending
      .filter((s) => isPast(s.scheduledDate))
      .sort(
        (a, b) =>
          new Date(a.scheduledDate).getTime() -
          new Date(b.scheduledDate).getTime(),
      );

    const historySchedules = schedules
      .filter((s) => s.status === "missed" || s.status === "cancelled")
      .sort(
        (a, b) =>
          new Date(b.scheduledDate).getTime() -
          new Date(a.scheduledDate).getTime(),
      );

    return { upcoming, overdue, historySchedules };
  }, [schedules]);

  /* ── Coverage counts ─────────────────────────────────────── */

  const stats = useMemo(
    () => ({
      upcoming: upcoming.length,
      overdue: overdue.length,
      administered: records.length,
    }),
    [upcoming, overdue, records],
  );

  /* ── Actions ─────────────────────────────────────────────── */

  const handleOpenRecordFor = (schedule: VaccinationSchedule) => {
    setPrefillFrom(schedule);
    setEditingRecord(null);
    setRecordOpen(true);
  };

  const handleOpenRecordBlank = () => {
    setPrefillFrom(null);
    setEditingRecord(null);
    setRecordOpen(true);
  };

  const handleEditSchedule = (schedule: VaccinationSchedule) => {
    setEditingSchedule(schedule);
    setScheduleOpen(true);
  };

  const handleOpenNewSchedule = () => {
    setEditingSchedule(null);
    setScheduleOpen(true);
  };

  /* ── Loading ─────────────────────────────────────────────── */

  if (isLoading) {
    return <VaccinationsSkeleton />;
  }

  const totalSchedules = upcoming.length + overdue.length + records.length;
  const isEmpty = totalSchedules === 0;

  return (
    <div className="space-y-5">
      {/* ── Summary + actions ─────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-3 gap-3 sm:flex sm:gap-5">
          <Stat label="Upcoming" value={stats.upcoming} tone="info" />
          <Stat
            label="Overdue"
            value={stats.overdue}
            tone={stats.overdue > 0 ? "danger" : "muted"}
          />
          <Stat label="Given" value={stats.administered} tone="success" />
        </div>

        {isActive && (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenRecordBlank}
              className="h-9 gap-1.5"
            >
              <Syringe className="h-3.5 w-3.5" />
              Record given
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleOpenNewSchedule}
              className="h-9 gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule
            </Button>
          </div>
        )}
      </div>

      {/* ── Empty state ───────────────────────────────────── */}
      {isEmpty && (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-background-subtle">
            <Syringe className="h-5 w-5 text-foreground-subtle" />
          </div>
          <p className="mt-4 text-[13px] font-semibold text-foreground">
            No vaccinations tracked yet
          </p>
          <p className="mx-auto mt-1 max-w-xs text-[11.5px] text-foreground-subtle">
            Schedule the first one to start building a health record for this
            flock.
          </p>
          {isActive && (
            <Button
              type="button"
              size="sm"
              onClick={handleOpenNewSchedule}
              className="mt-4 h-8 gap-1.5 text-[11.5px]"
            >
              <Plus className="h-3 w-3" />
              Schedule first vaccination
            </Button>
          )}
        </div>
      )}

      {/* ── Overdue ───────────────────────────────────────── */}
      {overdue.length > 0 && (
        <section>
          <SectionHeader
            icon={AlertTriangle}
            iconBg="bg-danger-bg/70"
            iconText="text-danger"
            title="Overdue"
            count={overdue.length}
            tone="danger"
          />
          <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-danger/25 bg-card">
            {overdue.map((schedule) => (
              <ScheduleRow
                key={schedule.id}
                schedule={schedule}
                isActive={isActive}
                isManager={isManager}
                onRecord={() => handleOpenRecordFor(schedule)}
                onEdit={() => handleEditSchedule(schedule)}
                onMarkMissed={() => markMissed.mutate(schedule.id)}
                onCancel={() => cancelSchedule.mutate(schedule.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── Upcoming ──────────────────────────────────────── */}
      {upcoming.length > 0 && (
        <section>
          <SectionHeader
            icon={CalendarClock}
            iconBg="bg-info-bg/70"
            iconText="text-info"
            title="Upcoming"
            count={upcoming.length}
          />
          <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {upcoming.map((schedule) => (
              <ScheduleRow
                key={schedule.id}
                schedule={schedule}
                isActive={isActive}
                isManager={isManager}
                onRecord={() => handleOpenRecordFor(schedule)}
                onEdit={() => handleEditSchedule(schedule)}
                onMarkMissed={() => markMissed.mutate(schedule.id)}
                onCancel={() => cancelSchedule.mutate(schedule.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── History ──────────────────────────────────────── */}
      {records.length > 0 && (
        <section>
          <SectionHeader
            icon={CheckCircle2}
            iconBg="bg-success-bg/70"
            iconText="text-success"
            title="History"
            count={records.length}
          />
          <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {records.map((record) => (
              <HistoryRow
                key={record.id}
                record={record}
                isManager={isManager}
                onDelete={() => deleteRecord.mutate(record.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── Cancelled / missed (collapsed under "History" elsewhere) ── */}
      {historySchedules.length > 0 && (
        <section>
          <SectionHeader
            icon={XCircle}
            iconBg="bg-background-subtle"
            iconText="text-foreground-subtle"
            title="Not administered"
            count={historySchedules.length}
          />
          <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {historySchedules.map((schedule) => (
              <FinalizedScheduleRow
                key={schedule.id}
                schedule={schedule}
              />
            ))}
          </div>
        </section>
      )}

      {/* ── Dialogs ──────────────────────────────────────── */}
      <VaccinationScheduleDialog
        open={scheduleOpen}
        onOpenChange={(open) => {
          setScheduleOpen(open);
          if (!open) setEditingSchedule(null);
        }}
        farmId={farmId}
        flockId={flockId}
        editingSchedule={editingSchedule}
      />

      <VaccinationRecordDialog
        open={recordOpen}
        onOpenChange={(open) => {
          setRecordOpen(open);
          if (!open) {
            setPrefillFrom(null);
            setEditingRecord(null);
          }
        }}
        farmId={farmId}
        flockId={flockId}
        flockCurrentCount={flock.currentCount ?? 0}
        prefillFromSchedule={prefillFrom}
        editingRecord={editingRecord}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "info" | "success" | "danger" | "muted";
}) {
  const valueColor =
    tone === "danger"
      ? "text-danger"
      : tone === "success"
        ? "text-success"
        : tone === "info"
          ? "text-info"
          : "text-foreground";

  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 text-[20px] font-bold leading-none tabular-nums tracking-[-0.02em]",
          valueColor,
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  iconBg,
  iconText,
  title,
  count,
  tone,
}: {
  icon: React.ElementType;
  iconBg: string;
  iconText: string;
  title: string;
  count: number;
  tone?: "danger";
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-md",
          iconBg,
          iconText,
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
      </div>
      <h3
        className={cn(
          "text-[12px] font-bold uppercase tracking-[0.1em]",
          tone === "danger" ? "text-danger" : "text-foreground",
        )}
      >
        {title}
      </h3>
      <span className="rounded-full bg-background-subtle px-2 py-0.5 text-[10px] font-bold tabular-nums text-foreground-subtle">
        {count}
      </span>
    </div>
  );
}

function ScheduleRow({
  schedule,
  isActive,
  isManager,
  onRecord,
  onEdit,
  onMarkMissed,
  onCancel,
}: {
  schedule: VaccinationSchedule;
  isActive: boolean;
  isManager: boolean;
  onRecord: () => void;
  onEdit: () => void;
  onMarkMissed: () => void;
  onCancel: () => void;
}) {
  const statusStyle = STATUS_STYLE[schedule.status];
  const overdue = isPast(schedule.scheduledDate);

  const coverage =
    schedule.targetBirds > 0
      ? Math.round((schedule.vaccinatedBirds / schedule.targetBirds) * 100)
      : 0;

  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <p className="text-[13px] font-semibold text-foreground">
            {schedule.vaccineName}
          </p>
          {schedule.targetDisease && (
            <p className="text-[11.5px] text-foreground-subtle">
              {schedule.targetDisease}
            </p>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-foreground-subtle">
          <span
            className={cn(
              "font-medium",
              overdue ? "text-danger" : "text-foreground-muted",
            )}
          >
            {relativeDayLabel(schedule.scheduledDate)}
          </span>
          <Sep />
          <span>
            {new Date(schedule.scheduledDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            })}
          </span>
          {schedule.recommendedAgeWeeks != null && (
            <>
              <Sep />
              <span>Week {schedule.recommendedAgeWeeks}</span>
            </>
          )}
          {schedule.vaccinatedBirds > 0 && (
            <>
              <Sep />
              <span>
                {schedule.vaccinatedBirds}/{schedule.targetBirds} vaccinated (
                {coverage}%)
              </span>
            </>
          )}
        </div>

        {schedule.notes && (
          <p className="mt-1.5 line-clamp-2 text-[11.5px] text-foreground-muted">
            {schedule.notes}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em]",
            statusStyle.bg,
            statusStyle.text,
            statusStyle.border,
          )}
        >
          {STATUS_LABEL[schedule.status]}
        </span>

        {isActive && (
          <>
            <Button
              type="button"
              size="sm"
              onClick={onRecord}
              className="h-7 gap-1 text-[11px]"
            >
              <CheckCircle2 className="h-3 w-3" />
              Mark given
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Schedule actions"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-foreground-subtle transition-colors hover:bg-background-subtle hover:text-foreground"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {isManager && (
                  <DropdownMenuItem onClick={onEdit} className="gap-2 text-xs">
                    Edit schedule
                  </DropdownMenuItem>
                )}
                {overdue && (
                  <DropdownMenuItem
                    onClick={onMarkMissed}
                    className="gap-2 text-xs text-warning focus:text-warning"
                  >
                    Mark as missed
                  </DropdownMenuItem>
                )}
                {isManager && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={onCancel}
                      className="gap-2 text-xs text-danger focus:text-danger"
                    >
                      Cancel schedule
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
    </div>
  );
}

function HistoryRow({
  record,
  isManager,
  onDelete,
}: {
  record: VaccinationRecord;
  isManager: boolean;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-bg/50 text-success">
        <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <p className="text-[13px] font-semibold text-foreground">
            {record.vaccineName}
          </p>
          {record.targetDisease && (
            <p className="text-[11.5px] text-foreground-subtle">
              {record.targetDisease}
            </p>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-foreground-subtle">
          <span>
            {new Date(record.vaccinationDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
          <Sep />
          <span>{record.birdsVaccinated.toLocaleString()} birds</span>
          <Sep />
          <span>{ROUTE_LABEL[record.route]}</span>
          {record.dose && (
            <>
              <Sep />
              <span>{record.dose}</span>
            </>
          )}
          {record.administeredBy && (
            <>
              <Sep />
              <span>by {record.administeredBy}</span>
            </>
          )}
        </div>

        {record.notes && (
          <p className="mt-1.5 line-clamp-2 text-[11.5px] text-foreground-muted">
            {record.notes}
          </p>
        )}
      </div>

      {isManager && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Record actions"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-foreground-subtle transition-colors hover:bg-background-subtle hover:text-foreground"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem
              onClick={onDelete}
              className="gap-2 text-xs text-danger focus:text-danger"
            >
              <Trash2 className="h-3 w-3" />
              Delete record
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

function FinalizedScheduleRow({
  schedule,
}: {
  schedule: VaccinationSchedule;
}) {
  const statusStyle = STATUS_STYLE[schedule.status];

  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-medium text-foreground">
          {schedule.vaccineName}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground-subtle">
          <span>
            {new Date(schedule.scheduledDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      <span
        className={cn(
          "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em]",
          statusStyle.bg,
          statusStyle.text,
          statusStyle.border,
        )}
      >
        {STATUS_LABEL[schedule.status]}
      </span>
    </div>
  );
}

function Sep() {
  return <span className="text-foreground-subtle/40">·</span>;
}

function VaccinationsSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-2.5 w-16 animate-pulse rounded bg-background-subtle" />
              <div className="h-6 w-10 animate-pulse rounded bg-background-subtle" />
            </div>
          ))}
        </div>
        <div className="h-9 w-32 animate-pulse rounded-lg bg-background-subtle" />
      </div>

      <div className="space-y-2">
        <div className="h-3 w-24 animate-pulse rounded bg-background-subtle" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-background-subtle" />
      </div>
    </div>
  );
}