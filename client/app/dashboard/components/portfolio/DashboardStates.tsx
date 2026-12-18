// app/dashboard/components/portfolio/DashboardStates.tsx
//
// Whole-page states and the per-section failure notices. One skeleton, shaped
// like the real layout so nothing jumps when data arrives.

"use client";

import { AlertCircle, RefreshCw, Warehouse } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PortfolioUnavailableSection } from "@/types/portfolio";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="size-9 rounded-md" />
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[188px] rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[128px] rounded-lg" />
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Skeleton className="h-[420px] rounded-lg" />
          <Skeleton className="h-[240px] rounded-lg" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-[360px] rounded-lg" />
          <Skeleton className="h-[220px] rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function DashboardError({
  onRetry,
  isRetrying,
}: {
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div className="card mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <AlertCircle className="size-6" aria-hidden />
      </div>
      <div>
        <p className="text-lg font-semibold text-foreground">Could not load the dashboard</p>
        <p className="mt-1 text-sm text-foreground-muted">
          Check your connection and try again.
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} disabled={isRetrying}>
        <RefreshCw className={`mr-1.5 size-3.5 ${isRetrying ? "animate-spin" : ""}`} aria-hidden />
        {isRetrying ? "Retrying…" : "Retry"}
      </Button>
    </div>
  );
}

export function DashboardEmpty() {
  return (
    <div className="card mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-muted">
        <Warehouse className="size-8 text-foreground-muted" aria-hidden />
      </div>
      <div>
        <p className="text-lg font-semibold text-foreground">No farms yet</p>
        <p className="mt-1 text-sm text-foreground-muted">
          Add a farm and a flock to start tracking operations.
        </p>
      </div>
    </div>
  );
}

const SECTION_LABELS: Record<PortfolioUnavailableSection, string> = {
  insights: "insights",
  health: "health alerts",
  inventory: "stock",
  finance: "finance",
  records: "records",
  production: "production",
};

export function PartialFailureNotice({
  unavailable,
  onRetry,
  isRetrying,
}: {
  unavailable: PortfolioUnavailableSection[];
  onRetry: () => void;
  isRetrying: boolean;
}) {
  return (
    <div
      role="status"
      className="card flex flex-col gap-3 border-warning/30 bg-warning-bg/20 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">Some sections could not be loaded</p>
          <p className="mt-0.5 text-xs text-foreground-muted">
            Affected: {unavailable.map((s) => SECTION_LABELS[s]).join(", ")}. The
            rest of the dashboard is valid.
          </p>
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} disabled={isRetrying} className="shrink-0">
        <RefreshCw className={`mr-1.5 size-3.5 ${isRetrying ? "animate-spin" : ""}`} aria-hidden />
        {isRetrying ? "Retrying…" : "Retry"}
      </Button>
    </div>
  );
}

/** A section that failed to load, shown in its own place instead of vanishing. */
export function UnavailablePanel({ name }: { name: string }) {
  return (
    <div className="card flex items-center gap-3 border-dashed p-5">
      <AlertCircle className="size-4 shrink-0 text-foreground-subtle" aria-hidden />
      <p className="text-sm text-foreground-muted">
        {name} could not be loaded. Refresh to try again.
      </p>
    </div>
  );
}