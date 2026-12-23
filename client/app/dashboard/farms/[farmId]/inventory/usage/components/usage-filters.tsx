// …/inventory/usage/components/usage-filters.tsx
"use client";

import { Filter, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayInFarmTz } from "@/lib/flock-records/dates";
import {
  hasActiveFilters,
  sourceLabel,
  type UsageFilters,
  type UsageRange,
} from "@/lib/inventory/usage";
import { cn } from "@/lib/utils";
import { StockConsumptionSource } from "@/types/inventory";

interface Props {
  filters: UsageFilters;
  onChange: (patch: Partial<UsageFilters>) => void;
  onReset: () => void;
  flocks: Array<{ id: string; label: string }>;
  items: Array<{ id: string; name: string }>;
}

const RANGES: Array<{ value: UsageRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "custom", label: "Custom" },
];

const ALL = "__all__";

export function UsageFilterBar({
  filters,
  onChange,
  flocks,
  items,
  onReset,
}: Props) {
  const today = todayInFarmTz();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Date range"
          className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5"
        >
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={filters.range === r.value}
              onClick={() =>
                r.value === "custom"
                  ? onChange({
                      range: "custom",
                      from: filters.from ?? today,
                      to: filters.to ?? today,
                    })
                  : onChange({ range: r.value })
              }
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                filters.range === r.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-foreground-subtle hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>

        {filters.range === "custom" && (
          <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
            <Input
              type="date"
              aria-label="From"
              max={filters.to ?? today}
              value={filters.from ?? ""}
              onChange={(e) =>
                e.target.value &&
                onChange({
                  range: "custom",
                  from: e.target.value,
                  to: filters.to ?? today,
                })
              }
              className="h-9 w-[140px] text-xs"
            />
            <span>to</span>
            <Input
              type="date"
              aria-label="To"
              min={filters.from ?? undefined}
              max={today}
              value={filters.to ?? ""}
              onChange={(e) =>
                e.target.value &&
                onChange({
                  range: "custom",
                  to: e.target.value,
                  from: filters.from ?? e.target.value,
                })
              }
              className="h-9 w-[140px] text-xs"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Filter className="size-4 text-foreground-subtle" aria-hidden />

        <Select
          value={filters.flockId ?? ALL}
          onValueChange={(v) => onChange({ flockId: v === ALL ? null : v })}
        >
          <SelectTrigger className="h-9 w-[170px] text-xs" aria-label="Flock">
            <SelectValue placeholder="All flocks" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All flocks</SelectItem>
            {flocks.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.itemId ?? ALL}
          onValueChange={(v) => onChange({ itemId: v === ALL ? null : v })}
        >
          <SelectTrigger className="h-9 w-[170px] text-xs" aria-label="Item">
            <SelectValue placeholder="All items" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All items</SelectItem>
            {items.map((i) => (
              <SelectItem key={i.id} value={i.id}>
                {i.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.source ?? ALL}
          onValueChange={(v) =>
            onChange({
              source: v === ALL ? null : (v as StockConsumptionSource),
            })
          }
        >
          <SelectTrigger className="h-9 w-[170px] text-xs" aria-label="Source">
            <SelectValue placeholder="Any source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any source</SelectItem>
            {Object.values(StockConsumptionSource).map((s) => (
              <SelectItem key={s} value={s}>
                {sourceLabel(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <label className="flex items-center gap-1.5 text-xs text-foreground-muted">
          <input
            type="checkbox"
            checked={filters.includeVoided}
            onChange={(e) => onChange({ includeVoided: e.target.checked })}
            className="size-4 accent-primary"
          />
          Show voided
        </label>

        {hasActiveFilters(filters) && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={onReset}
          >
            <X className="size-3.5" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
