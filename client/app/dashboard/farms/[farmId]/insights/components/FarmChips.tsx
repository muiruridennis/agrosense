// app/dashboard/insights/components/FarmChips.tsx
"use client";

import { cn } from "@/lib/utils";
import type { BriefingResult } from "@/lib/hooks/useBriefing";

interface Props {
  farms: Array<{ id: string; name: string | null }>;
  byFarmId: BriefingResult["byFarmId"];
  selected: string | "all";
  onSelect: (id: string | "all") => void;
}

export function FarmChips({
  farms,
  byFarmId,
  selected,
  onSelect,
}: Props) {
  if (farms.length <= 1) return null;

  const totalOpen = Object.values(byFarmId).reduce(
    (n, f) => n + f.open,
    0,
  );

  return (
    <div
      role="tablist"
      aria-label="Filter findings by farm"
      className="-mx-6 flex gap-1.5 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <Chip
        label="All farms"
        count={totalOpen}
        active={selected === "all"}
        onClick={() => onSelect("all")}
      />
      {farms.map((farm) => {
        const bucket = byFarmId[farm.id];
        return (
          <Chip
            key={farm.id}
            label={farm.name ?? "Unnamed farm"}
            count={bucket?.open ?? 0}
            critical={bucket?.critical ?? 0}
            active={selected === farm.id}
            onClick={() => onSelect(farm.id)}
          />
        );
      })}
    </div>
  );
}

function Chip({
  label,
  count,
  critical = 0,
  active,
  onClick,
}: {
  label: string;
  count: number;
  critical?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground-muted hover:border-input hover:text-foreground",
      )}
    >
      <span className="max-w-[12rem] truncate">{label}</span>
      {count > 0 && (
        <span
          className={cn(
            "rounded-full px-1.5 text-xs tabular-nums",
            active
              ? "bg-primary-foreground/20 text-primary-foreground"
              : critical > 0
                ? "bg-danger-bg text-danger"
                : "bg-background-subtle text-foreground-subtle",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}