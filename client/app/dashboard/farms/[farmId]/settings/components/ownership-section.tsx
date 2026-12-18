"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft, Clock } from "lucide-react";
import {
  usePendingOwnershipOffer,
  useCancelOwnershipOffer,
} from "@/lib/hooks/settings/use-ownership-transfer";
import { TransferOwnershipDialog } from "./transfer-ownership-dialog";
import { formatDistanceToNow } from "date-fns";

interface OwnershipSectionProps {
  farmId: string;
  isOwner: boolean;
  ownerName?: string;
}

export function OwnershipSection({
  farmId,
  isOwner,
  ownerName,
}: OwnershipSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: pendingOffer } = usePendingOwnershipOffer(farmId);
  const cancel = useCancelOwnershipOffer(farmId);

  if (!isOwner) {
    return (
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Ownership</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          {ownerName
            ? `This farm is owned by ${ownerName}. Only the owner can transfer ownership.`
            : "Only the farm owner can transfer ownership."}
        </p>
      </Card>
    );
  }

  return (
    <>
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Ownership</h2>
        </div>

        {pendingOffer ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-amber-900">
                  Ownership offer pending
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Sent to {pendingOffer.toName ?? pendingOffer.toPhone}. Expires{" "}
                  {formatDistanceToNow(new Date(pendingOffer.expiresAt), {
                    addSuffix: true,
                  })}
                  .
                </p>
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => cancel.mutate(pendingOffer.id)}
                disabled={cancel.isPending}
              >
                {cancel.isPending ? "Cancelling…" : "Cancel offer"}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Transfer this farm to another AgroSense user. You'll become a
              manager. The recipient has 72 hours to accept.
            </p>
            <div className="mt-3 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(true)}
              >
                <ArrowRightLeft className="mr-1.5 h-3.5 w-3.5" />
                Transfer ownership
              </Button>
            </div>
          </>
        )}
      </Card>

      <TransferOwnershipDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        farmId={farmId}
      />
    </>
  );
}