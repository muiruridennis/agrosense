// app/dashboard/farms/[farmId]/flocks/components/records/RecordsCoverageStrip.tsx
"use client";

import { AlertTriangle, CalendarX, Flag } from "lucide-react";

import { formatDay } from "@/lib/flock-records/dates";
import type { RecordCoverage } from "@/types/flock-records";

interface Props {
  coverage: RecordCoverage;
  rangeLabel: string;
  /** Open the form pre-set to this day. */
  onJumpToMissing: (date: string) => void;
}

const MAX_CHIPS = 7;

export function RecordsCoverageStrip({
  coverage,
  rangeLabel,
  onJumpToMissing,
}: Props) {
  const missing = coverage.missingDates.length;
  const drafts = coverage.draftOnlyDates.length;
  const flagged = coverage.flaggedDates.length;

  if (coverage.expectedDays === 0) return null;

  // Newest first — the most recent gaps are the ones still easy to fill in.
  const chips = [...coverage.missingDates].reverse().slice(0, MAX_CHIPS);
  const hiddenCount = missing - chips.length;

  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 text-[11.5px]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold text-foreground">{rangeLabel}</span>
        <span className="text-foreground-muted">
          {coverage.loggedDays} of {coverage.expectedDays} days logged
        </span>
        {missing > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-warning">
            <CalendarX className="h-3 w-3" strokeWidth={2.4} />
            {missing} missing
          </span>
        )}
        {drafts > 0 && (
          <span className="inline-flex items-center gap-1 text-info">
            <AlertTriangle className="h-3 w-3" strokeWidth={2.4} />
            {drafts} draft{drafts === 1 ? "" : "s"} not submitted
          </span>
        )}
        {flagged > 0 && (
          <span className="inline-flex items-center gap-1 font-medium text-danger">
            <Flag className="h-3 w-3" strokeWidth={2.4} />
            {flagged} flagged
          </span>
        )}
      </div>

      {chips.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-border pt-2">
          <span className="text-foreground-subtle">Log a missing day:</span>
          {chips.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onJumpToMissing(d)}
              className="rounded-md border border-warning/25 bg-warning-bg/30 px-2 py-0.5 text-[11px] font-medium text-warning hover:bg-warning-bg/50"
            >
              {formatDay(d)}
            </button>
          ))}
          {hiddenCount > 0 && (
            <span className="text-foreground-subtle">+{hiddenCount} earlier</span>
          )}
        </div>
      )}
    </div>
  );
}