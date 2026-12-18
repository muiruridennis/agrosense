// app/dashboard/components/portfolio/ComparisonBadge.tsx
//
// One badge for every period-over-period change on the page. Colour follows
// what the change MEANS (lib/dashboard/metrics.ts), never whether the number
// went up.

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Comparison, ComparisonTone } from "@/lib/dashboard/metrics";

const TONE_CLASS: Record<ComparisonTone, string> = {
  good: "bg-success-bg text-success",
  bad: "bg-danger-bg text-danger",
  neutral: "bg-muted text-foreground-muted",
};

const DIRECTION_LABEL: Record<Comparison["direction"], string> = {
  up: "Up",
  down: "Down",
  flat: "Unchanged",
  none: "No comparison available",
};

export function ComparisonBadge({ comparison }: { comparison: Comparison }) {
  const Icon =
    comparison.direction === "up"
      ? ArrowUpRight
      : comparison.direction === "down"
        ? ArrowDownRight
        : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
        TONE_CLASS[comparison.tone],
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">{DIRECTION_LABEL[comparison.direction]}: </span>
      {comparison.text}
    </span>
  );
}