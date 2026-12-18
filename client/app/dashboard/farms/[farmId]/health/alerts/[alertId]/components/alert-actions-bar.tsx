"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  XCircle,
  ArrowRightCircle,
  AlertCircle,
} from "lucide-react";
import type { HealthAlert } from "@/types/health";

interface AlertActionsBarProps {
  alert: HealthAlert;
  farmId: string;
  onAcknowledge: () => void;
  onDismiss: () => void;
  onConvert: () => void;
  isAcknowledging?: boolean;
}

export function AlertActionsBar({
  alert,
  farmId,
  onAcknowledge,
  onDismiss,
  onConvert,
  isAcknowledging,
}: AlertActionsBarProps) {
  const router = useRouter();

  // Converted alerts → link to the incident
  if (alert.status === "converted" && alert.incidentId) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-purple-50 p-4">
        <ArrowRightCircle className="h-5 w-5 text-purple-700" />
        <div className="flex-1">
          <p className="text-sm font-medium text-purple-900">
            This alert was converted to an incident
          </p>
          <p className="text-xs text-purple-700">
            Case management continues on the incident page.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() =>
            router.push(
              `/dashboard/farms/${farmId}/health/incidents/${alert.incidentId}`,
            )
          }
        >
          View incident
        </Button>
      </div>
    );
  }

  // Resolved or dismissed — no actions available
  if (alert.status === "resolved" || alert.status === "dismissed") {
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
        <AlertCircle className="h-5 w-5 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">
            This alert is {alert.status}
            {alert.dismissReason && (
              <span className="text-muted-foreground">
                {" "}
                — {alert.dismissReason}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            No further action is required.
          </p>
        </div>
      </div>
    );
  }

  // Active or acknowledged — show actions
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-4">
      <div className="flex-1">
        <p className="text-sm font-medium">Take action</p>
        <p className="text-xs text-muted-foreground">
          Acknowledge to say you're handling it. Convert to start a case file.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {alert.status === "active" && (
          <Button
            variant="outline"
            size="sm"
            onClick={onAcknowledge}
            disabled={isAcknowledging}
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" />
            Acknowledge
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onDismiss}>
          <XCircle className="mr-1.5 h-4 w-4" />
          Dismiss
        </Button>
        <Button size="sm" onClick={onConvert}>
          <ArrowRightCircle className="mr-1.5 h-4 w-4" />
          Convert to incident
        </Button>
      </div>
    </div>
  );
}