"use client";

import { useRouter } from "next/navigation";
import { Eye, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShadowBannerProps {
  farmId: string;
  counts: { urgent: number; warning: number; info: number; total: number };
}

export function ShadowBanner({ farmId, counts }: ShadowBannerProps) {
  const router = useRouter();

  if (counts.total === 0) return null;

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="rounded-md bg-indigo-100 p-1.5">
          <Eye className="h-4 w-4 text-indigo-600" />
        </div>
        <div>
          <p className="text-sm font-medium text-indigo-900">
            Shadow mode active — {counts.total} alert
            {counts.total === 1 ? "" : "s"} pending review
          </p>
          <p className="text-xs text-indigo-700">
            These alerts are hidden from farmers until validation completes.
            Review the evidence before turning on live mode.
          </p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="shrink-0 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-900"
        onClick={() =>
          router.push(`/dashboard/farms/${farmId}/health/alerts?includeShadow=true`)
        }
      >
        Review
        <ChevronRight className="ml-1 h-3 w-3" />
      </Button>
    </div>
  );
}