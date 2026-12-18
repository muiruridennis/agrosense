// components/farm-records/record-row.tsx
"use client";

import { Badge } from "@/components/ui/badge";
import type { FarmFlockRecord, RecordStatus } from "@/types/flock-records";

const STATUS_STYLES: Record<RecordStatus, string> = {
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  submitted: "bg-blue-100 text-blue-800 border-blue-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  flagged: "bg-rose-100 text-rose-800 border-rose-200",
};

function formatDate(iso: string): string {
  // recordDate is "YYYY-MM-DD"; parse as date-only to avoid TZ shift
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface RecordRowProps {
  record: FarmFlockRecord;
  onClick: () => void;
}

export function RecordRow({ record, onClick }: RecordRowProps) {
  const flockLabel = record.flock.displayName ?? record.flock.name;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-lg border bg-card p-4 text-left transition hover:border-primary/40 hover:bg-muted/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="font-semibold">{formatDate(record.recordDate)}</span>
            <span className="text-muted-foreground">·</span>
            <span className="font-medium">{flockLabel}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">{record.flock.house.name}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Logged by {record.createdBy?.fullName ?? "Unknown"}
            {record.reviewedBy && (
              <> · Reviewed by {record.reviewedBy.fullName}</>
            )}
          </p>
        </div>
        <Badge className={`border ${STATUS_STYLES[record.status]}`}>
          {record.status}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>Feed {record.feedConsumedKg} kg</span>
        {record.eggCollection && (
          <span>
            Eggs {record.eggCollection.totalEggs.toLocaleString()} (
            {record.eggCollection.trayBreakdown.display})
          </span>
        )}
        {record.mortalityCount > 0 && (
          <span className="text-rose-600">Mortality {record.mortalityCount}</span>
        )}
        {record.cullingCount > 0 && (
          <span className="text-amber-600">Culled {record.cullingCount}</span>
        )}
        {record.sickCount > 0 && (
          <span className="text-amber-600">Sick {record.sickCount}</span>
        )}
        {record.growthRecord && (
          <span>Avg weight {record.growthRecord.averageWeightKg} kg</span>
        )}
      </div>
    </button>
  );
}