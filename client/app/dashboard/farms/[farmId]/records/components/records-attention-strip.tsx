// components/farm-records/records-attention-strip.tsx
"use client";

import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AttentionStripProps {
  missingCount: number;
  activeFlocks: number;
  missingNames: string[];
  pendingReviewCount: number;
  onShowMissing: () => void;
  onShowPending: () => void;
}

export function RecordsAttentionStrip({
  missingCount,
  activeFlocks,
  missingNames,
  pendingReviewCount,
  onShowMissing,
  onShowPending,
}: AttentionStripProps) {
  if (missingCount === 0 && pendingReviewCount === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {missingCount > 0 && (
        <button
          type="button"
          onClick={onShowMissing}
          className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-left transition hover:bg-amber-100"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-900">
              {missingCount} of {activeFlocks} flocks haven&apos;t logged today
            </p>
            <p className="mt-1 truncate text-xs text-amber-800">
              {missingNames.join(" · ")}
            </p>
          </div>
        </button>
      )}

      {pendingReviewCount > 0 && (
        <button
          type="button"
          onClick={onShowPending}
          className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-left transition hover:bg-blue-100"
        >
          <Inbox className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-blue-900">
              {pendingReviewCount} record{pendingReviewCount === 1 ? "" : "s"} awaiting approval
            </p>
            <p className="mt-1 text-xs text-blue-800">Tap to review</p>
          </div>
        </button>
      )}
    </div>
  );
}