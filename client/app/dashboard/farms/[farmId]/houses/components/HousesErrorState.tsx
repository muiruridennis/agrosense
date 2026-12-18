"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HousesErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-danger-bg text-danger">
        <AlertCircle className="size-5" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-medium text-foreground">
          Could not load houses
        </p>
        <p className="mt-0.5 text-xs text-foreground-muted">
          Check your connection and try again.
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="mr-1.5 size-3.5" aria-hidden />
        Retry
      </Button>
    </div>
  );
}