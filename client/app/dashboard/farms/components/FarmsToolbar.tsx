// app/dashboard/farms/components/FarmsToolbar.tsx
"use client";

import { LayoutGrid, List, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SortSelect } from "./SortSelect";
import type { FarmFilter, FarmSort, ViewMode } from "./FarmsPage";

interface Props {
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  filter: FarmFilter;
  onFilterChange: (f: FarmFilter) => void;
  sort: FarmSort;
  onSortChange: (s: FarmSort) => void;
  query: string;
  onQueryChange: (q: string) => void;
  counts: Record<FarmFilter, number>;
}

const FILTERS: Array<{ id: FarmFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "attention", label: "Needs attention" },
  { id: "empty", label: "Empty" },
];

export function FarmsToolbar({
  view,
  onViewChange,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  query,
  onQueryChange,
  counts,
}: Props) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onFilterChange(f.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground-muted hover:bg-background-subtle hover:text-foreground",
              )}
            >
              {f.label}
              <span
                className={cn(
                  "rounded px-1.5 py-px text-[10px] tabular-nums",
                  active
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-background-subtle text-foreground-subtle",
                )}
              >
                {counts[f.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + sort + view toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 lg:w-56 lg:flex-initial">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground-subtle" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search farms…"
            className={cn(
              "h-9 w-full rounded-lg border border-input bg-card pl-9 pr-8 text-[12.5px] text-foreground",
              "placeholder:text-foreground-subtle",
              "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
            )}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-foreground-subtle hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <SortSelect value={sort} onChange={onSortChange} />

        <div className="inline-flex rounded-lg border border-input bg-card p-0.5">
          <button
            type="button"
            onClick={() => onViewChange("grid")}
            className={cn(
              "rounded-md p-1.5 transition-colors",
              view === "grid"
                ? "bg-background-subtle text-foreground"
                : "text-foreground-subtle hover:text-foreground",
            )}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onViewChange("list")}
            className={cn(
              "rounded-md p-1.5 transition-colors",
              view === "list"
                ? "bg-background-subtle text-foreground"
                : "text-foreground-subtle hover:text-foreground",
            )}
            aria-label="List view"
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}