"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2, Ban } from "lucide-react";
import type { TreatmentCourse } from "@/types/health";

interface TreatmentActionsBarProps {
  treatment: TreatmentCourse;
  onComplete: () => void;
  onStop: () => void;
  isCompleting?: boolean;
  isStopping?: boolean;
}

export function TreatmentActionsBar({
  treatment,
  onComplete,
  onStop,
  isCompleting,
  isStopping,
}: TreatmentActionsBarProps) {
  if (treatment.status !== "active") {
    return (
      <div className="rounded-lg border bg-muted/30 p-4">
        <p className="text-sm font-medium capitalize">
          This treatment is {treatment.status}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          No further action is required. Withdrawal periods continue to be
          enforced until they expire.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-4">
      <div className="flex-1">
        <p className="text-sm font-medium">Active treatment</p>
        <p className="text-xs text-muted-foreground">
          Complete when the full course has been given. Stop if you need to end
          it early.
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onStop}
          disabled={isStopping || isCompleting}
        >
          <Ban className="mr-1.5 h-4 w-4" />
          Stop
        </Button>
        <Button
          size="sm"
          onClick={onComplete}
          disabled={isCompleting || isStopping}
        >
          <CheckCircle2 className="mr-1.5 h-4 w-4" />
          Complete
        </Button>
      </div>
    </div>
  );
}