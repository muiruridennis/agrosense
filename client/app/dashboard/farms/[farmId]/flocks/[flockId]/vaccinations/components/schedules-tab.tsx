"use client";

import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScheduleCard } from "./schedule-card";
import type { VaccinationSchedule } from "@/lib/hooks/vaccinations/use-vaccination-schedules";

interface SchedulesTabProps {
  schedules: VaccinationSchedule[] | undefined;
  isLoading: boolean;
  canManage: boolean;
  onReschedule: (schedule: VaccinationSchedule) => void;
  onCancel: (schedule: VaccinationSchedule) => void;
  onMarkMissed: (schedule: VaccinationSchedule) => void;
  onRecordVaccination: (schedule: VaccinationSchedule) => void;
}

type Section = {
  key: string;
  label: string;
  schedules: VaccinationSchedule[];
};

export function SchedulesTab({
  schedules,
  isLoading,
  canManage,
  onReschedule,
  onCancel,
  onMarkMissed,
  onRecordVaccination,
}: SchedulesTabProps) {
  const sections = useMemo<Section[]>(() => {
    if (!schedules) return [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString().slice(0, 10);

    const overdue: VaccinationSchedule[] = [];
    const dueToday: VaccinationSchedule[] = [];
    const upcoming: VaccinationSchedule[] = [];
    const missed: VaccinationSchedule[] = [];
    const completed: VaccinationSchedule[] = [];
    const cancelled: VaccinationSchedule[] = [];

    for (const s of schedules) {
      if (s.status === "pending") {
        if (s.scheduledDate < todayIso) overdue.push(s);
        else if (s.scheduledDate === todayIso) dueToday.push(s);
        else upcoming.push(s);
      } else if (s.status === "missed") missed.push(s);
      else if (s.status === "completed") completed.push(s);
      else if (s.status === "cancelled") cancelled.push(s);
    }

    const byDate = (a: VaccinationSchedule, b: VaccinationSchedule) =>
      a.scheduledDate.localeCompare(b.scheduledDate);

    overdue.sort(byDate);
    dueToday.sort(byDate);
    upcoming.sort(byDate);
    missed.sort(byDate);
    completed.sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
    cancelled.sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));

    return [
      { key: "overdue", label: "Overdue", schedules: overdue },
      { key: "today", label: "Due today", schedules: dueToday },
      { key: "upcoming", label: "Upcoming", schedules: upcoming },
      { key: "missed", label: "Missed", schedules: missed },
      { key: "completed", label: "Completed", schedules: completed },
      { key: "cancelled", label: "Cancelled", schedules: cancelled },
    ].filter((s) => s.schedules.length > 0);
  }, [schedules]);

  if (isLoading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-14 w-full" />
        <Skeleton className="mt-2 h-14 w-full" />
      </Card>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card/50 py-16 text-center">
        <p className="text-sm font-medium">No vaccination schedules</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Create a schedule to plan the first vaccination for this flock.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <div key={section.key}>
          <h3 className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {section.label}
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums">
              {section.schedules.length}
            </span>
          </h3>
          <Card className="overflow-hidden p-0">
            {section.schedules.map((s) => (
              <ScheduleCard
                key={s.id}
                schedule={s}
                canManage={canManage}
                onReschedule={onReschedule}
                onCancel={onCancel}
                onMarkMissed={onMarkMissed}
                onRecordVaccination={onRecordVaccination}
              />
            ))}
          </Card>
        </div>
      ))}
    </div>
  );
}