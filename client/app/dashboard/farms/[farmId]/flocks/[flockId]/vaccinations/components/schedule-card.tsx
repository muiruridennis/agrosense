"use client";

import { Button } from "@/components/ui/button";
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
  VaccinationSchedule,
  VaccinationStatus,
} from "@/lib/hooks/vaccinations/use-vaccination-schedules";

const STATUS_CONFIG: Record<
  VaccinationStatus,
  { label: string; icon: typeof Calendar; text: string }
> = {
  pending: { label: "Pending", icon: Clock, text: "text-amber-700" },
  completed: { label: "Completed", icon: CheckCircle2, text: "text-emerald-700" },
  missed: { label: "Missed", icon: AlertTriangle, text: "text-rose-700" },
  cancelled: { label: "Cancelled", icon: XCircle, text: "text-slate-500" },
};

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function daysFromToday(iso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round(
    (new Date(`${iso}T00:00:00`).getTime() - today.getTime()) / 86_400_000,
  );
}

function relativeDayLabel(iso: string): string {
  const d = daysFromToday(iso);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  if (d > 1) return `in ${d}d`;
  return `${Math.abs(d)}d overdue`;
}

interface ScheduleCardProps {
  schedule: VaccinationSchedule;
  onReschedule: (schedule: VaccinationSchedule) => void;
  onCancel: (schedule: VaccinationSchedule) => void;
  onMarkMissed: (schedule: VaccinationSchedule) => void;
  onRecordVaccination: (schedule: VaccinationSchedule) => void;
  canManage: boolean;
}

export function ScheduleCard({
  schedule,
  onReschedule,
  onCancel,
  onMarkMissed,
  onRecordVaccination,
  canManage,
}: ScheduleCardProps) {
  const config = STATUS_CONFIG[schedule.status];
  const Icon = config.icon;
  const isOverdue =
    schedule.status === "pending" && daysFromToday(schedule.scheduledDate) < 0;
  const isDueToday =
    schedule.status === "pending" && daysFromToday(schedule.scheduledDate) === 0;
  const isPending = schedule.status === "pending";
  const isMissed = schedule.status === "missed";
  const isCancelled = schedule.status === "cancelled";

  const coverage = `${schedule.vaccinatedBirds.toLocaleString()}/${schedule.targetBirds.toLocaleString()}`;

  return (
    <div
      className={`group flex items-center gap-3 border-b px-4 py-2.5 last:border-b-0 hover:bg-muted/40 ${
        isOverdue ? "bg-rose-50/40" : ""
      }`}
    >
      {/* Status icon */}
      <Icon className={`h-4 w-4 shrink-0 ${config.text}`} strokeWidth={2.4} />

      {/* Main info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate text-sm font-medium leading-tight">
            {schedule.vaccineName}
          </p>
          {schedule.autoCreated && (
            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
              Auto
            </span>
          )}
          {schedule.completedLate && (
            <span className="shrink-0 rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-purple-700">
              Late
            </span>
          )}
          {isDueToday && (
            <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-amber-700">
              Due today
            </span>
          )}
          {isOverdue && (
            <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-rose-700">
              Overdue
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {formatDate(schedule.scheduledDate)} · {relativeDayLabel(schedule.scheduledDate)}
          <span className="mx-1.5">·</span>
          <span className="tabular-nums">{coverage} birds</span>
          {schedule.targetDisease && (
            <>
              <span className="mx-1.5">·</span>
              {schedule.targetDisease}
            </>
          )}
        </p>
      </div>

      {/* Actions */}
      {canManage && !isCancelled && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isPending && (
              <>
                <DropdownMenuItem onClick={() => onRecordVaccination(schedule)}>
                  Log vaccination
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReschedule(schedule)}>
                  Reschedule
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onMarkMissed(schedule)}>
                  Mark missed
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onCancel(schedule)}
                  className="text-destructive"
                >
                  Cancel
                </DropdownMenuItem>
              </>
            )}
            {isMissed && (
              <>
                <DropdownMenuItem onClick={() => onRecordVaccination(schedule)}>
                  Log late vaccination
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReschedule(schedule)}>
                  Reschedule
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onCancel(schedule)}
                  className="text-destructive"
                >
                  Cancel
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}