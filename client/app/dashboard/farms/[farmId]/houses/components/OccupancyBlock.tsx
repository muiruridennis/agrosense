// app/dashboard/farms/[farmId]/poultry/components/OccupancyBlock.tsx
//
// The inset box inside the house card. Number + label + bar + percent.
// This is the visual anchor of the card — the number a farm manager opens
// the page to see.
//
// Inactive houses render at reduced opacity. Over-capacity is flagged by the
// card border, not by this block — the block stays neutral so the bar's
// meaning (how much of the house is full) is never overloaded.

"use client";

import { cn } from "@/lib/utils";

export function OccupancyBlock({
  currentBirds,
  capacity,
  inactive = false,
}: {
  currentBirds: number;
  capacity: number;
  inactive?: boolean;
}) {
  const pct = capacity > 0 ? (currentBirds / capacity) * 100 : 0;
  const clamped = Math.min(100, Math.max(0, pct));
  const over = currentBirds > capacity;

  return (
    <div
      className={cn(
        "surface-inset grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3.5",
        inactive && "opacity-70",
      )}
    >
      <div className="min-w-0">
        <p className="numeric text-2xl font-semibold leading-none text-foreground">
          {currentBirds.toLocaleString()}
        </p>
        <p className="mt-1 text-xs text-foreground-muted">
          of {capacity.toLocaleString()} birds
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="House occupancy"
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width]",
            over ? "bg-warning" : "bg-primary",
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>

      <p
        className={cn(
          "numeric shrink-0 text-sm font-medium",
          over ? "text-warning" : "text-foreground-muted",
        )}
      >
        {Math.round(pct)}%
      </p>
    </div>
  );
}