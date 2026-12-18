// app/dashboard/farms/components/FarmsPage.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFarms } from "@/lib/hooks/useFarms";
import { usePortfolioSummary } from "@/lib/hooks/scoped/usePortfolioSummary";
import { useScope } from "@/lib/hooks/useScope";

import { FarmsToolbar } from "./FarmsToolbar";
import { FarmCard } from "./FarmCard";
import { FarmCardSkeleton } from "./FarmCardSkeleton";
import { FarmRow } from "./FarmRow";
import { EmptyFarmsState } from "./EmptyFarmsState";
import { CreateFarmDialog } from "./CreateFarmDialog";
import {getFarmState}  from "./getFarmState";

export type ViewMode = "grid" | "list";
export type FarmFilter = "all" | "active" | "empty" | "attention";
export type FarmSort = "name" | "birds" | "performance" | "attention";

function severityRank(severity: string | undefined | null): number {
  switch (severity) {
    case "critical": return 4;
    case "high":     return 3;
    case "medium":   return 2;
    case "low":      return 1;
    default:         return 0;
  }
}

export default function FarmsPage() {
  const { data: farms, isLoading: farmsLoading } = useFarms();
  const { data: portfolio, isLoading: portfolioLoading } = usePortfolioSummary();
  const { scope, setFarmScope } = useScope();

  const [view, setView] = useState<ViewMode>("grid");
  const [filter, setFilter] = useState<FarmFilter>("all");
  const [sort, setSort] = useState<FarmSort>("name");
  const [query, setQuery] = useState("");

  const isLoading = farmsLoading || portfolioLoading;

  /* ── Enrich farms with portfolio metadata ─────────────────
     Each entry carries everything the card and row need. No
     additional derivations happen in child components. */
  const enriched = useMemo(() => {
    if (!farms) return [];

    const byFarmMap = new Map(
      (portfolio?.byFarm ?? []).map((f: any) => [f.farmId, f]),
    );
    const attention = portfolio?.attention ?? [];

    return farms.map((farm) => {
      const meta = byFarmMap.get(farm.id);

      const houseTotal = meta?.houses.total ?? 0;
      const houseOccupied = meta?.houses.occupied ?? 0;
      const birdsActive = meta?.birds.active ?? 0;
      const flockActive = meta?.flocks.active ?? 0;
      const actionable = meta?.intelligence.actionableInsightCount ?? 0;
      const criticalInsights = meta?.intelligence.criticalInsightCount ?? 0;
      const insightCount = meta?.intelligence.insightCount ?? 0;
      const health = meta?.intelligence.health ?? "unknown";

      const isActive = flockActive > 0;
      const needsAttention = actionable > 0 || health === "critical";

      // Only use an insight when the backend explicitly identifies
      // which farm it belongs to. Never guess ownership.
      const farmInsights = attention.filter((i: any) => i.farmId === farm.id);
      const topInsight =
        farmInsights.length > 0
          ? [...farmInsights].sort(
              (a: any, b: any) =>
                severityRank(b.severity) - severityRank(a.severity),
            )[0]
          : null;

      const state = getFarmState({
        houseTotal,
        birdsActive,
        flockActive,
        insightCount,
        actionable,
        criticalInsights,
        health,
      });

      return {
        farm,
        meta,
        state,

        // numbers shown on the card
        houseTotal,
        houseOccupied,
        birdsActive,
        flockActive,
        performanceScore: meta?.performanceScore ?? null,

        // state context
        actionable,
        criticalInsights,
        insightCount,
        attentionSummary: topInsight?.title ?? null,
        lastUpdatedAt: meta?.lastRecordAt ?? null,

        // filter flags
        isActive,
        needsAttention,
      };
    });
  }, [farms, portfolio]);

  /* Auto-select the "attention" filter once if any farm is
     critical — the farmer should land on what matters. */
  const hasAutoSwitched = useRef(false);
  useEffect(() => {
    if (
      !hasAutoSwitched.current &&
      enriched.some((f) => f.state.state === "critical")
    ) {
      setFilter("attention");
      hasAutoSwitched.current = true;
    }
  }, [enriched]);

  /* ── Filter + search + sort ──────────────────────────────── */
  const filtered = useMemo(() => {
    let list = enriched;

    if (filter === "active")    list = list.filter((f) => f.isActive);
    if (filter === "empty")     list = list.filter((f) => !f.isActive);
    if (filter === "attention") list = list.filter((f) => f.needsAttention);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (f) =>
          f.farm.name?.toLowerCase().includes(q) ||
          f.farm.location?.toLowerCase().includes(q),
      );
    }

    return [...list].sort((a, b) => {
      switch (sort) {
        case "birds":
          return b.birdsActive - a.birdsActive;
        case "performance":
          if (a.performanceScore == null) return 1;
          if (b.performanceScore == null) return -1;
          return a.performanceScore - b.performanceScore;
        case "attention":
          return b.actionable - a.actionable;
        case "name":
        default:
          return (a.farm.name ?? "").localeCompare(b.farm.name ?? "");
      }
    });
  }, [enriched, filter, query, sort]);

  const counts = useMemo(
    () => ({
      all:       enriched.length,
      active:    enriched.filter((f) => f.isActive).length,
      empty:     enriched.filter((f) => !f.isActive).length,
      attention: enriched.filter((f) => f.needsAttention).length,
    }),
    [enriched],
  );

  /* Portfolio summary — one line of prose replaces the old
     four-card PortfolioHeader. */
  const summary = useMemo(() => {
    const totalFarms = enriched.length;
    const totalBirds = enriched.reduce((s, f) => s + f.birdsActive, 0);
    const totalHouses = enriched.reduce((s, f) => s + f.houseTotal, 0);
    const attentionFarms = enriched.filter((f) => f.needsAttention).length;
    const criticalFarms = enriched.filter(
      (f) => f.state.state === "critical",
    ).length;

    const parts: string[] = [];
    parts.push(`${totalFarms} farm${totalFarms === 1 ? "" : "s"}`);
    if (totalBirds > 0) parts.push(`${totalBirds.toLocaleString()} birds`);
    if (totalHouses > 0)
      parts.push(`${totalHouses} house${totalHouses === 1 ? "" : "s"}`);
    if (criticalFarms > 0)
      parts.push(`${criticalFarms} critical`);
    else if (attentionFarms > 0)
      parts.push(`${attentionFarms} need${attentionFarms === 1 ? "s" : ""} attention`);
    else if (totalFarms > 0) parts.push("all clear");

    return parts.join(" · ");
  }, [enriched]);

  /* ── Empty: no farms at all ──────────────────────────────── */
  if (!farmsLoading && (!farms || farms.length === 0)) {
    return <EmptyFarmsState />;
  }

  const hasActiveFilters = filter !== "all" || query.trim() !== "";

  const clearFilters = () => {
    setFilter("all");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      {/* ── Page header ──────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-bold tracking-[-0.025em] text-foreground">
            Farms
          </h1>
          <p className="mt-1 text-[12.5px] text-foreground-muted">
            {isLoading ? "Loading your farms…" : summary}
          </p>
        </div>
        <CreateFarmDialog />
      </div>

      {/* ── Toolbar ──────────────────────────────────────────── */}
      <FarmsToolbar
        view={view}
        onViewChange={setView}
        filter={filter}
        onFilterChange={setFilter}
        sort={sort}
        onSortChange={setSort}
        query={query}
        onQueryChange={setQuery}
        counts={counts}
      />

      {/* ── Content ──────────────────────────────────────────── */}
      {isLoading ? (
        view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <FarmCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="divide-y divide-border">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-5 py-4">
                  <div className="h-8 w-8 animate-pulse rounded-lg bg-background-subtle" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-background-subtle" />
                  <div className="h-4 w-20 animate-pulse rounded bg-background-subtle" />
                  <div className="h-4 w-20 animate-pulse rounded bg-background-subtle" />
                </div>
              ))}
            </div>
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/50 py-16 text-center">
          <p className="text-[13px] font-medium text-foreground">
            {query.trim()
              ? `No farms match "${query.trim()}".`
              : filter === "attention"
                ? "No farms need attention right now."
                : filter === "empty"
                  ? "No inactive farms. Every farm has an active flock."
                  : filter === "active"
                    ? "No active farms yet."
                    : "No farms match your filters."}
          </p>
          <p className="mt-1 text-[11.5px] text-foreground-subtle">
            {hasActiveFilters
              ? "Try a different filter or clear them to see all farms."
              : "Add a farm to get started."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium text-foreground transition-colors hover:bg-background-subtle"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item, i) => (
            <FarmCard
              key={item.farm.id}
              data={item}
              state={item.state.state}
              isCurrentScope={
                scope.type === "farm" && scope.farmId === item.farm.id
              }
              index={i}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="hidden grid-cols-12 gap-4 border-b border-border px-5 py-2.5 text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle lg:grid">
            <div className="col-span-4">Farm</div>
            <div className="col-span-2 text-right">Houses</div>
            <div className="col-span-2 text-right">Birds</div>
            <div className="col-span-2 text-right">Performance</div>
            <div className="col-span-2 text-right">Status</div>
          </div>
          <div className="divide-y divide-border">
            {filtered.map((item) => (
              <FarmRow
                key={item.farm.id}
                data={item}
                state={item.state.state}
                isCurrentScope={
                  scope.type === "farm" && scope.farmId === item.farm.id
                }
                onEnter={() => setFarmScope(item.farm.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}