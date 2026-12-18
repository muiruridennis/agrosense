// app/dashboard/farms/[farmId]/flocks/components/FlocksPage.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useFarm } from "@/lib/hooks/useFarms";
import { usePoultryHouses, useFarmFlocks } from "@/lib/hooks/usePoultry";
import { usePortfolioFarm } from "@/lib/hooks/scoped/usePortfolioFarm";

import { FlocksTable } from "./FlocksTable";
import { FlockForm } from "./FlockForm";
import { FlocksPageSkeleton } from "./FlocksPageSkeleton";

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

export type FlockFilter = "all" | "active" | "closed";

interface Props {
  farmId: string;
}

/* ═══════════════════════════════════════════════════════════════
   PAGE
   ═══════════════════════════════════════════════════════════════ */

export function FlocksPage({ farmId }: Props) {
  const { data: farm, isLoading: farmLoading } = useFarm(farmId);
  const { data: houses, isLoading: housesLoading } = usePoultryHouses(farmId);
  const { data: allFlocks, isLoading: flocksLoading } = useFarmFlocks(farmId);
  const { data: portfolioFarm, isLoading: perfLoading } =
    usePortfolioFarm(farmId);

  const [filter, setFilter] = useState<FlockFilter>("active");
  const [houseFilter, setHouseFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [flockFormOpen, setFlockFormOpen] = useState(false);
  const [flockFormHouse, setFlockFormHouse] = useState<any | null>(null);

  const isLoading =
    farmLoading || housesLoading || flocksLoading || perfLoading;

  const houseList = (houses ?? []) as any[];
  const flockList = (allFlocks ?? []) as any[];

  const flockPerformanceMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const fp of portfolioFarm?.flockPerformance ?? []) {
      map.set(fp.flockId, fp);
    }
    return map;
  }, [portfolioFarm]);

  const houseNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of houseList) map.set(h.id, h.name);
    return map;
  }, [houseList]);

  /* ── Filter + search ───────────────────────────────────── */
  const filtered = useMemo(() => {
    let list = flockList;

    if (filter === "active") {
      list = list.filter((f) => f.status === "active");
    } else if (filter === "closed") {
      list = list.filter((f) => f.status === "closed");
    }

    if (houseFilter !== "all") {
      list = list.filter((f) => f.houseId === houseFilter);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (f) =>
          (f.name ?? "").toLowerCase().includes(q) ||
          (f.breed ?? "").toLowerCase().includes(q),
      );
    }

    return list;
  }, [flockList, filter, houseFilter, query]);

  const counts = useMemo(
    () => ({
      all: flockList.length,
      active: flockList.filter((f) => f.status === "active").length,
      closed: flockList.filter((f) => f.status === "closed").length,
    }),
    [flockList],
  );

  /* ── Handle add flock from the page header ─────────────── */
  const handleAddFlock = () => {
    // If there's only one house, use it directly. Otherwise pick
    // the first active house. The FlockForm will let the user
    // confirm or (in future) choose.
    const firstHouse = houseList.find((h) => h.isActive !== false);
    if (firstHouse) {
      setFlockFormHouse(firstHouse);
    } else if (houseList.length > 0) {
      setFlockFormHouse(houseList[0]);
    } else {
      // No houses yet — can't add a flock. Shouldn't happen in
      // practice because the farm dashboard gates this.
      setFlockFormOpen(true);
    }
  };

  /* ── Loading ───────────────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-6">
        <FlocksPageSkeleton />
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-6">
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-16 text-center">
          <p className="text-sm font-medium text-foreground">Farm not found</p>
          <p className="mt-1 text-xs text-foreground-subtle">
            This farm may have been deleted or you don't have access.
          </p>
        </div>
      </div>
    );
  }

  /* ── Render ────────────────────────────────────────────── */
  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-6 py-6">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="space-y-3">
        <Link
          href={`/dashboard/farms/${farmId}`}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-foreground-subtle transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {farm.name}
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold tracking-[-0.025em] text-foreground">
              Flocks
            </h1>
            <p className="mt-1 text-[12.5px] text-foreground-muted">
              {counts.all} flock{counts.all === 1 ? "" : "s"} · {counts.active}{" "}
              active
              {counts.closed > 0 && ` · ${counts.closed} closed`}
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleAddFlock}
            className="h-9 gap-1.5"
            disabled={houseList.length === 0}
          >
            <Plus className="h-3.5 w-3.5" />
            Add flock
          </Button>
        </div>
      </header>

      {/* ── Toolbar ────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-1">
          {(["all", "active", "closed"] as FlockFilter[]).map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium capitalize transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground-muted hover:bg-background-subtle hover:text-foreground",
                )}
              >
                {f}
                <span
                  className={cn(
                    "rounded px-1.5 py-px text-[10px] tabular-nums",
                    active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-background-subtle text-foreground-subtle",
                  )}
                >
                  {counts[f]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + house filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 lg:w-56 lg:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search flocks…"
              className={cn(
                "h-9 w-full rounded-lg border border-input bg-card pl-9 pr-8 text-[12.5px] text-foreground",
                "placeholder:text-foreground-subtle",
                "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
              )}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-foreground-subtle hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {houseList.length > 1 && (
            <select
              value={houseFilter}
              onChange={(e) => setHouseFilter(e.target.value)}
              className={cn(
                "h-9 rounded-lg border border-input bg-card px-3 text-[12.5px] text-foreground",
                "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
              )}
            >
              <option value="all">All houses</option>
              {houseList.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ── Content ────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <EmptyState
          hasAnyFlocks={flockList.length > 0}
          filter={filter}
          query={query}
          houseFilter={houseFilter}
          onClear={() => {
            setFilter("all");
            setQuery("");
            setHouseFilter("all");
          }}
        />
      ) : (
        <FlocksTable
          farmId={farmId}
          flocks={filtered}
          houseNameById={houseNameById}
          flockPerformanceMap={flockPerformanceMap}
        />
      )}

      {/* ── Modal ──────────────────────────────────────────── */}
      {flockFormHouse && (
        <FlockForm
          open={!!flockFormHouse}
          onOpenChange={(open) => {
            if (!open) setFlockFormHouse(null);
          }}
          farmId={farmId}
          houseId={flockFormHouse.id}
          houseName={flockFormHouse.name}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   EMPTY STATE
   ═══════════════════════════════════════════════════════════════ */

function EmptyState({
  hasAnyFlocks,
  filter,
  query,
  houseFilter,
  onClear,
}: {
  hasAnyFlocks: boolean;
  filter: FlockFilter;
  query: string;
  houseFilter: string;
  onClear: () => void;
}) {
  const hasFilters =
    filter !== "all" || query.trim() !== "" || houseFilter !== "all";

  if (!hasAnyFlocks) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/50 py-16 text-center">
        <p className="text-[13px] font-medium text-foreground">No flocks yet</p>
        <p className="mt-1 text-[11.5px] text-foreground-subtle">
          Add a flock to a house to start tracking production.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-dashed border-border bg-card/50 py-16 text-center">
      <p className="text-[13px] font-medium text-foreground">
        {query.trim()
          ? `No flocks match "${query.trim()}".`
          : filter === "active"
            ? "No active flocks."
            : filter === "closed"
              ? "No closed flocks."
              : "No flocks match your filters."}
      </p>
      <p className="mt-1 text-[11.5px] text-foreground-subtle">
        {hasFilters
          ? "Try a different filter or clear them to see all flocks."
          : "Add a flock to get started."}
      </p>
      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium text-foreground transition-colors hover:bg-background-subtle"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
