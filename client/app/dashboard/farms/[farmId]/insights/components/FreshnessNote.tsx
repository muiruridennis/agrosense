// app/dashboard/insights/components/FreshnessNote.tsx
"use client";

import { RefreshCw } from "lucide-react";

interface Props {
  staleCount: number;
  isFallback: boolean;
  isPartial: boolean;
  onRetry: () => void;
}

export function FreshnessNote({
  staleCount,
  isFallback,
  isPartial,
  onRetry,
}: Props) {
  if (staleCount === 0 && !isPartial && !isFallback) return null;

  const message = (() => {
    if (isPartial) {
      return "Not all flocks could be evaluated. Some didn't respond.";
    }
    if (staleCount > 0) {
      return staleCount === 1
        ? "One flock hasn't reported in the last two days. Its findings may be out of date."
        : `${staleCount} flocks haven't reported in the last two days. Their findings may be out of date.`;
    }
    if (isFallback) {
      return "Showing a partial briefing while the full one is being set up.";
    }
    return "";
  })();

  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-background-subtle/50 px-4 py-2.5 text-xs text-foreground-muted">
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-info-bg text-[10px] font-bold text-info"
          aria-hidden
        >
          i
        </span>
        <span className="truncate">{message}</span>
      </div>
      {(isPartial || staleCount > 0) && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-foreground-muted transition-colors hover:bg-background-subtle hover:text-foreground"
        >
          <RefreshCw className="h-3 w-3" />
          Retry
        </button>
      )}
    </div>
  );
}
