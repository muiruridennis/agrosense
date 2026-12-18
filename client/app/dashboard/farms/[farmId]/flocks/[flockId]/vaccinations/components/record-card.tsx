"use client";

import { Button } from "@/components/ui/button";
import { Calendar, Syringe, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { VaccinationRecord } from "@/lib/hooks/vaccinations/use-vaccination-schedules";

const ROUTE_LABELS: Record<string, string> = {
  drinking_water: "Drinking water",
  spray: "Spray",
  eye_drop: "Eye drop",
  injection: "Injection",
  oral: "Oral",
  other: "Other",
};

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface RecordCardProps {
  record: VaccinationRecord;
  canEdit: boolean;
  canVoid: boolean;
  onEdit: (record: VaccinationRecord) => void;
  onVoid: (record: VaccinationRecord) => void;
}

export function RecordCard({
  record,
  canEdit,
  canVoid,
  onEdit,
  onVoid,
}: RecordCardProps) {
  return (
    <div className="group flex items-center gap-3 border-b px-4 py-2.5 last:border-b-0 hover:bg-muted/40">
      <Syringe
        className="h-4 w-4 shrink-0 text-muted-foreground"
        strokeWidth={2}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate text-sm font-medium leading-tight">
            {record.vaccineName}
          </p>
          {!record.scheduleId && (
            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
              Unplanned
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatDate(record.vaccinationDate)}
          </span>
          <span className="mx-1.5">·</span>
          <span className="tabular-nums">
            {record.birdsVaccinated.toLocaleString()} birds
          </span>
          <span className="mx-1.5">·</span>
          {ROUTE_LABELS[record.route] ?? record.route}
          {record.dose && (
            <>
              <span className="mx-1.5">·</span>
              {record.dose}
            </>
          )}
          {record.administeredBy && (
            <>
              <span className="mx-1.5">·</span>
              {record.administeredBy}
            </>
          )}
        </p>
      </div>

      {(canEdit || canVoid) && (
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
            {canEdit && (
              <DropdownMenuItem onClick={() => onEdit(record)}>
                Edit
              </DropdownMenuItem>
            )}
            {canVoid && (
              <DropdownMenuItem
                onClick={() => onVoid(record)}
                className="text-destructive"
              >
                Void record
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}