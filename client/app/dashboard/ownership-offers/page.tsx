"use client";

import { Shield, Clock, Check, X, Home } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useIncomingTransfers,
  useAcceptTransfer,
  useDeclineTransfer,
} from "@/lib/hooks/useFarmMembers";
import { formatExpiresIn } from "@/utils/farm-members.utils";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useState } from "react";
import { IncomingOwnershipOffer } from "@/types/farm-members";

export default function OwnershipOffersPage() {
  const { data, isLoading } = useIncomingTransfers();
  const acceptMutation = useAcceptTransfer();
  const declineMutation = useDeclineTransfer();

  const [acceptTarget, setAcceptTarget] =
    useState<IncomingOwnershipOffer | null>(null);
  const [declineTarget, setDeclineTarget] =
    useState<IncomingOwnershipOffer | null>(null);

  const offers = data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-finance/40 text-finance-foreground">
          <Shield className="size-6" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">Ownership offers</h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            Offers to take over a farm. Accepting makes you the owner and demotes
            the previous owner to a manager.
          </p>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <Card className="p-4">
          <Skeleton className="h-24 w-full" />
        </Card>
      ) : offers.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-background-subtle text-foreground-subtle">
            <Shield className="size-5" />
          </div>
          <div>
            <p className="font-medium text-foreground">No pending offers</p>
            <p className="mt-1 text-sm text-foreground-muted">
              If someone offers you ownership of a farm, it will appear here.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => {
            const expiresIn = formatExpiresIn(offer.expiresAt);
            const isExpiringSoon =
              new Date(offer.expiresAt).getTime() - Date.now() <
              24 * 60 * 60 * 1000;

            return (
              <Card key={offer.id} className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background-subtle text-foreground-muted">
                      <Home className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
                        Farm
                      </p>
                      <p className="mt-0.5 truncate text-lg font-semibold">
                        Farm {offer.farmId.slice(0, 8)}
                      </p>
                      <p className="mt-1 text-sm text-foreground-muted">
                        From:{" "}
                        <span className="font-medium text-foreground">
                          {offer.fromName ?? "Unknown"}
                        </span>
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={
                            isExpiringSoon
                              ? "bg-warning-bg text-warning border-transparent"
                              : "bg-background-subtle text-foreground-muted"
                          }
                        >
                          <Clock className="mr-1 size-3" />
                          Expires in {expiresIn}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="bg-muted text-foreground-muted"
                        >
                          Pending
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
                    <Button
                      variant="outline"
                      className="h-10"
                      onClick={() => setDeclineTarget(offer)}
                    >
                      <X className="mr-1.5 size-4" />
                      Decline
                    </Button>
                    <Button
                      className="h-10"
                      onClick={() => setAcceptTarget(offer)}
                    >
                      <Check className="mr-1.5 size-4" />
                      Accept ownership
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Accept confirmation */}
      <ConfirmDialog
        open={!!acceptTarget}
        onOpenChange={(o) => !o && setAcceptTarget(null)}
        title="Accept ownership?"
        description={`You will become the owner of this farm. The current owner (${
          acceptTarget?.fromName ?? "they"
        }) will become a manager. This cannot be undone unless the new ownership is transferred back.`}
        confirmLabel="Accept ownership"
        isPending={acceptMutation.isPending}
        onConfirm={() => {
          if (!acceptTarget) return;
          acceptMutation.mutate(acceptTarget.id, {
            onSuccess: () => setAcceptTarget(null),
          });
        }}
      />

      {/* Decline confirmation */}
      <ConfirmDialog
        open={!!declineTarget}
        onOpenChange={(o) => !o && setDeclineTarget(null)}
        title="Decline ownership offer?"
        description={`The offer to take over this farm will be declined. The current owner stays as owner.`}
        confirmLabel="Decline"
        destructive
        isPending={declineMutation.isPending}
        onConfirm={() => {
          if (!declineTarget) return;
          declineMutation.mutate(declineTarget.id, {
            onSuccess: () => setDeclineTarget(null),
          });
        }}
      />
    </div>
  );
}