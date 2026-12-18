// app/dashboard/farms/[farmId]/poultry/components/FlockList.tsx
//
// The occupants section of a house card.
//
// Shows up to MAX_VISIBLE flocks. When there are more, a "View all N flocks"
// link opens the house detail page — cards stay a predictable height.
//
// Empty state is intentional: a real sentence, not a placeholder box.

"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Flock } from "@/types";

const MAX_VISIBLE = 3;

const TYPE_COLOR: Record<string, string> = {
  layers: "bg-flock-foreground",
  broilers: "bg-production-foreground",
  kienyeji: "bg-market-foreground",
  unknown: "bg-foreground-subtle",
};

const TYPE_LABEL: Record<string, string> = {
  layers: "Layers",
  broilers: "Broilers",
  kienyeji: "Kienyeji",
  unknown: "Unknown",
};

export function FlockList({
  flocks,
  farmId,
}: {
  flocks: Flock[];
  farmId: string;
}) {
  if (flocks.length === 0) {
    return (
      <p className="text-sm text-foreground-muted">
        This house is empty. Add your first flock to start tracking birds, eggs,
        and health records.
      </p>
    );
  }

  const visible = flocks.slice(0, MAX_VISIBLE);
  const hidden = flocks.length - visible.length;

  return (
    <div>
      <ul className="space-y-2.5">
        {visible.map((flock) => (
          <li key={flock.id} className="flex items-start gap-2.5">
            <span
              aria-hidden
              className={cn(
                "mt-1.5 size-1.5 shrink-0 rounded-full",
                TYPE_COLOR[flock.type] ?? "bg-foreground-subtle",
              )}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {flock.name ?? flock.breed}
              </p>
              <p className="text-xs text-foreground-muted">
                {flock.currentCount.toLocaleString()} birds ·{" "}
                {TYPE_LABEL[flock.type] ?? flock.type}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {hidden > 0 && (
        <Link
          href={`/dashboard/farms/${farmId}/houses`}
          className="mt-2 inline-flex text-xs font-medium text-primary-text hover:underline"
        >
          View all {flocks.length} flocks
        </Link>
      )}
    </div>
  );
}