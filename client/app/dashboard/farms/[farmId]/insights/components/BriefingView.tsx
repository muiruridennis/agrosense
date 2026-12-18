// app/dashboard/insights/components/BriefingView.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFarms } from "@/lib/hooks/useFarms";
import { useBriefing } from "@/lib/hooks/useBriefing";
import { cn } from "@/lib/utils";

import { BriefingHeader } from "./BriefingHeader";
import { BriefingIntro } from "./BriefingIntro";
import { SummaryTiles } from "./SummaryTiles";
import { FarmChips } from "./FarmChips";
import { FindingList } from "./FindingList";
import { FindingPanel } from "./FindingPanel";
import { BriefingEmpty, type EmptyKind } from "./BriefingEmpty";
import { FreshnessNote } from "./FreshnessNote";
import { INTRO_DISMISSED_KEY, compareInsights } from "./insight-ui";
import type { ScopedInsight } from "@/types/insight";

export function BriefingView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: farms, isLoading: farmsLoading } = useFarms();
  const briefing = useBriefing();

  const [selectedFarm, setSelectedFarm] = useState<string | "all">("all");
  const [introDismissed, setIntroDismissed] = useState(true);

  // Selection is URL-driven — back button works, deep links work.
  const selectedId = searchParams.get("id");

  const setSelectedId = (id: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set("id", id);
    else params.delete("id");
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  };

  useEffect(() => {
    setIntroDismissed(localStorage.getItem(INTRO_DISMISSED_KEY) === "1");
  }, []);

  const dismissIntro = () => {
    localStorage.setItem(INTRO_DISMISSED_KEY, "1");
    setIntroDismissed(true);
  };

  /* ── Filtered findings ──────────────────────────────────── */
  console.log("[briefing]", {
  source: briefing.source,
  isFallback: briefing.isFallback,
  isPartial: briefing.isPartial,
  isLoading: briefing.isLoading,
  isError: briefing.isError,
  totalFindings: briefing.findings.length,
  findings: briefing.findings.map((f) => ({
    id: f.id,
    title: f.title,
    status: f.status,
    severity: f.severity,
    concern: f.concern,
    farmId: f.farm.id,
  })),
  selectedFarm,
});

  const visible = useMemo(() => {
    const scoped =
      selectedFarm === "all"
        ? briefing.findings
        : briefing.findings.filter((i) => i.farm.id === selectedFarm);
    return scoped
      .filter((i) => i.status !== "resolved" && i.status !== "dismissed")
      .sort(compareInsights);
  }, [briefing.findings, selectedFarm]);

  const selected = useMemo<ScopedInsight | null>(() => {
    if (!selectedId) return null;
    return visible.find((i) => i.id === selectedId) ?? null;
  }, [selectedId, visible]);

  /* Auto-select first finding on desktop when nothing is selected. */
  useEffect(() => {
    if (
      !selectedId &&
      visible.length > 0 &&
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches
    ) {
      setSelectedId(visible[0].id);
    }
  }, [visible, selectedId]);

  /* ── Scope / counts ─────────────────────────────────────── */

  const scopeLine = useMemo(() => {
    if (selectedFarm !== "all") {
      const farm = farms?.find((f) => f.id === selectedFarm);
      return `${farm?.name ?? "Farm"} · ${visible.length} open`;
    }
    const n = briefing.farmCount;
    const f = briefing.flockCount;
    if (n === 0) return "No farms yet";
    return `${n} ${n === 1 ? "farm" : "farms"} · ${f} ${
      f === 1 ? "flock" : "flocks"
    }`;
  }, [
    selectedFarm,
    farms,
    visible.length,
    briefing.farmCount,
    briefing.flockCount,
  ]);

  /* ── Summary tile counts ────────────────────────────────── */

  const tiles = useMemo(() => {
    const criticalOrHigh = visible.filter(
      (i) =>
        i.concern === "flock" &&
        (i.severity === "critical" || i.severity === "high"),
    ).length;
    const watch = visible.filter(
      (i) =>
        i.concern === "flock" &&
        (i.severity === "medium" || i.severity === "low"),
    ).length;
    const record = visible.filter((i) => i.concern === "data-quality").length;
    return { criticalOrHigh, watch, record };
  }, [visible]);

  /* ── Empty state ────────────────────────────────────────── */

  const emptyKind: EmptyKind | null = useMemo(() => {
    if (visible.length > 0 || briefing.isLoading) return null;
    const insufficient = Object.values(briefing.coverage).filter(
      (c) => c.insufficientHistory,
    ).length;
    if (insufficient > 0) return "insufficient";
    if (briefing.staleFlocks.length > 0) return "stale";
    return "clear";
  }, [
    visible.length,
    briefing.isLoading,
    briefing.coverage,
    briefing.staleFlocks.length,
  ]);

  const hasUrgent = useMemo(
    () =>
      visible.some((i) => i.severity === "critical" || i.severity === "high"),
    [visible],
  );

  /* ── Render ─────────────────────────────────────────────── */

  if (farmsLoading && !farms) return <BriefingSkeleton />;

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Header row: title + last-updated card */}
      <BriefingHeader
        count={visible.length}
        criticalCount={visible.filter((i) => i.severity === "critical").length}
        scopeLine={scopeLine}
        lastEvaluated={briefing.lastEvaluatedAt}
        flockCount={briefing.flockCount}
      />

      {/* Summary tiles */}
      {!briefing.isLoading && visible.length > 0 && (
        <SummaryTiles
          attention={tiles.criticalOrHigh}
          watch={tiles.watch}
          records={tiles.record}
        />
      )}

      {/* Farm filter */}
      <FarmChips
        farms={farms ?? []}
        byFarmId={briefing.byFarmId}
        selected={selectedFarm}
        onSelect={setSelectedFarm}
      />

      {/* First-run intro */}
      {!introDismissed && !hasUrgent && !briefing.isLoading && (
        <BriefingIntro onDismiss={dismissIntro} />
      )}

      {/* Main split: list + detail */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        {/* Left column — findings list */}
        <div className="min-w-0 space-y-4">
          {briefing.isLoading ? (
            <FindingsSkeleton />
          ) : briefing.isError ? (
            <ErrorBlock onRetry={briefing.refetch} />
          ) : emptyKind ? (
            <BriefingEmpty
              kind={emptyKind}
              staleCount={briefing.staleFlocks.length}
              insufficientCount={
                Object.values(briefing.coverage).filter(
                  (c) => c.insufficientHistory,
                ).length
              }
              flockCount={briefing.flockCount}
              lastEvaluated={null}
            />
          ) : (
            <>
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold text-foreground">
                  Findings{" "}
                  <span className="text-sm font-normal text-foreground-subtle">
                    {visible.length}
                  </span>
                </h2>
                <p className="text-xs text-foreground-subtle">
                  Sorted by severity, then most recent data
                </p>
              </div>

              <FindingList
                insights={visible}
                selectedId={selectedId}
                showFarm={selectedFarm === "all"}
                onSelect={(i) => setSelectedId(i.id)}
              />
            </>
          )}

          {/* Bottom caveat — inline below the list */}
          {!briefing.isLoading && (
            <FreshnessNote
              staleCount={briefing.staleFlocks.length}
              isFallback={briefing.isFallback}
              isPartial={briefing.isPartial}
              onRetry={briefing.refetch}
            />
          )}

          {/* Footer strip */}
          <div className="flex items-center justify-between text-xs text-foreground-subtle">
            <span>
              {briefing.source === "endpoint"
                ? "Live briefing"
                : "Briefing from farm records"}
            </span>
            <button
              type="button"
              onClick={() => briefing.refetch()}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1",
                "transition-colors hover:bg-background-subtle hover:text-foreground",
              )}
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Right column — detail panel (desktop) */}
        <div className="hidden min-w-0 lg:block">
          <div className="sticky top-6">
            {selected ? (
              <FindingPanel
                insight={selected}
                onClose={() => setSelectedId(null)}
              />
            ) : (
              <PanelPlaceholder />
            )}
          </div>
        </div>
      </div>

      {/* Mobile: full-screen detail overlay */}
      {selected && (
        <div className="fixed inset-0 z-40 bg-background lg:hidden">
          <div className="h-full overflow-y-auto">
            <FindingPanel
              insight={selected}
              onClose={() => setSelectedId(null)}
              mobile
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Placeholder for the right panel ────────────────────── */

function PanelPlaceholder() {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card/50 px-6 py-16 text-center">
      <p className="text-sm font-medium text-foreground">
        Select a finding to read it
      </p>
      <p className="mx-auto mt-1.5 max-w-xs text-sm text-foreground-subtle">
        Findings stay visible here while you read. Resolve one, the next
        appears.
      </p>
    </div>
  );
}

/* ── Skeleton / error ───────────────────────────────────── */

function BriefingSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-6 py-6">
      <div className="h-10 w-72 animate-pulse rounded bg-background-subtle" />
      <div className="h-20 animate-pulse rounded-lg bg-background-subtle" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <FindingsSkeleton />
        <div className="hidden h-96 animate-pulse rounded-lg bg-background-subtle lg:block" />
      </div>
    </div>
  );
}

function FindingsSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-40 animate-pulse rounded-lg border border-border bg-card"
        />
      ))}
    </div>
  );
}

function ErrorBlock({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-danger/30 bg-danger-bg/40 px-5 py-8 text-center">
      <p className="text-sm font-medium text-foreground">
        Couldn&apos;t load your briefing
      </p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-foreground-muted">
        Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:border-input"
      >
        Retry
      </button>
    </div>
  );
}
