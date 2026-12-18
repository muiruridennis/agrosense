"use client";

import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePendingTransfer, useCancelTransfer } from "@/lib/hooks/useFarmMembers";
import { formatExpiresIn } from "@/utils/farm-members.utils";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface Props {
  farmId: string;
}

export function PendingTransferBanner({ farmId }: Props) {
  const { data: transfer, isLoading } = usePendingTransfer(farmId);
  const cancelMutation = useCancelTransfer(farmId);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (isLoading || !transfer) return null;

  const expiresIn = formatExpiresIn(transfer.expiresAt);
  const isExpiringSoon = new Date(transfer.expiresAt).getTime() - Date.now() < 24 * 60 * 60 * 1000;

  return (
    <>
      <div
        className={`flex items-start gap-3 rounded-lg border p-4 ${
          isExpiringSoon
            ? "border-warning/40 bg-warning-bg"
            : "border-border bg-background-subtle"
        }`}
      >
        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
            isExpiringSoon
              ? "bg-warning/20 text-warning"
              : "bg-background text-foreground-muted"
          }`}
        >
          <AlertTriangle className="size-4" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            Ownership offer pending
          </p>
          <p className="mt-0.5 text-xs text-foreground-muted">
            Offered to{" "}
            <span className="font-medium text-foreground">
              {transfer.toName ?? "Unknown"}
            </span>{" "}
            ({transfer.toPhone}) · Expires in{" "}
            <span className={isExpiringSoon ? "font-medium text-warning" : ""}>
              {expiresIn}
            </span>
          </p>
          <p className="mt-1 text-xs text-foreground-subtle">
            Nothing has changed yet. {transfer.toName ?? "They"} must accept
            before the farm transfers.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() => setConfirmCancel(true)}
          disabled={cancelMutation.isPending}
        >
          <X className="mr-1.5 size-3.5" />
          Cancel offer
        </Button>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title="Cancel ownership offer?"
        description={`This will cancel the offer to ${transfer.toName ?? "them"}. You can offer ownership to someone else afterward.`}
        confirmLabel="Cancel offer"
        destructive
        isPending={cancelMutation.isPending}
        onConfirm={() => {
          cancelMutation.mutate(transfer.id, {
            onSuccess: () => setConfirmCancel(false),
          });
        }}
      />
    </>
  );
}