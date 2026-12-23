// …/sales/[saleId]/components/sale-acknowledgement-tab.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Clock, MessageSquare, PencilLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FormField,
  FormSection,
  touchInputClass,
} from "@/app/dashboard/components/form-primitives";
import {
  confirmAckSchema,
  manualAckSchema,
  type ConfirmAckFormValues,
  type ManualAckFormValues,
} from "@/lib/schemas/sales.schemas";
import {
  useConfirmAck,
  useManualAck,
  useRequestAck,
} from "@/lib/hooks/useSales";
import type { SalesAccess } from "@/lib/sales/access";
import { AckMethod, type AckView, type SaleView } from "@/types/sales";
import {
  ACK_METHOD_LABEL,
  formatDate,
} from "@/utils/sales.utils";

interface Props {
  sale: SaleView;
  farmId: string;
  access: SalesAccess;
  ack?: AckView;
  loading: boolean;
}

export function SaleAcknowledgementTab({
  sale,
  farmId,
  access,
  ack,
  loading,
}: Props) {
  const requestMutation = useRequestAck(farmId, sale.id);
  const confirmMutation = useConfirmAck(farmId, sale.id);
  const manualMutation = useManualAck(farmId, sale.id);

  const confirmForm = useForm<ConfirmAckFormValues>({
    resolver: zodResolver(confirmAckSchema),
    defaultValues: { code: "" },
  });
  const manualForm = useForm<ManualAckFormValues>({
    resolver: zodResolver(manualAckSchema),
    defaultValues: { note: "" },
  });

  useEffect(() => {
    if (ack?.state !== "pending") confirmForm.reset();
    if (ack?.state === "confirmed") manualForm.reset();
  }, [ack?.state, confirmForm, manualForm]);

  if (loading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-2 h-20 w-full" />
      </Card>
    );
  }

  const state = ack?.state ?? "none";

  return (
    <div className="space-y-4">
      {state === "confirmed" && ack && (
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 text-success" />
            <div className="min-w-0">
              <p className="font-semibold">The buyer confirmed these terms</p>
              <p className="mt-1 text-sm text-foreground-muted">
                {ack.method ? ACK_METHOD_LABEL[ack.method] : "Confirmed"}
                {ack.confirmedAt ? ` · ${formatDate(ack.confirmedAt)}` : ""}
              </p>
              {ack.note && (
                <p className="mt-1 text-xs text-foreground-subtle">
                  Note: {ack.note}
                </p>
              )}
              <p className="mt-2 text-xs text-foreground-subtle">
                Terms are now locked. Only notes can change; to change anything
                else, void this sale and record a new one.
              </p>
            </div>
          </div>
        </Card>
      )}

      {state !== "confirmed" && (
        <>
          {state === "pending" && ack && (
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <MessageSquare className="mt-0.5 size-5 text-warning" />
                <div className="min-w-0">
                  <p className="font-semibold">Waiting for the code</p>
                  <p className="mt-1 text-sm text-foreground-muted">
                    Sent to {ack.sentTo ?? "the buyer"}. Enter the 6-digit code
                    they read out.
                  </p>
                  {ack.expiresAt && (
                    <p className="mt-1 text-xs text-foreground-subtle">
                      Expires {formatDate(ack.expiresAt)}
                    </p>
                  )}
                </div>
              </div>
              {access.canManage && (
                <form
                  className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
                  onSubmit={confirmForm.handleSubmit((v) =>
                    confirmMutation.mutate(v.code),
                  )}
                >
                  <FormField
                    label="6-digit code"
                    error={confirmForm.formState.errors.code?.message}
                  >
                    <Input
                      className={`${touchInputClass} sm:w-40 tracking-widest`}
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="••••••"
                      {...confirmForm.register("code")}
                    />
                  </FormField>
                  <Button
                    type="submit"
                    className="h-11 sm:h-10"
                    disabled={confirmMutation.isPending}
                  >
                    {confirmMutation.isPending ? "Checking..." : "Confirm"}
                  </Button>
                </form>
              )}
            </Card>
          )}

          {(state === "none" || state === "expired") && access.canManage && (
            <Card className="p-5">
              <p className="font-semibold">Buyer confirmation</p>
              <p className="mt-1 text-sm text-foreground-muted">
                {state === "expired"
                  ? "The last code expired. Send a new one, or record a manual attestation."
                  : "Ask the buyer to confirm the sale's terms. This locks the terms so they can't be edited later."}
              </p>
              {!sale.buyerId && (
                <p className="mt-2 rounded-md bg-warning-bg px-3 py-2 text-xs text-warning">
                  Attach a buyer to this sale before asking them to confirm.
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={requestMutation.isPending || !sale.buyerId}
                  onClick={() => requestMutation.mutate()}
                >
                  <MessageSquare className="mr-1.5 size-4" />
                  {requestMutation.isPending ? "Sending..." : "Send code by SMS"}
                </Button>
              </div>
            </Card>
          )}

          {/* Manual attestation */}
          {state !== "pending" && access.canManage && sale.buyerId && (
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <PencilLine className="mt-0.5 size-5 text-foreground-subtle" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Manual confirmation</p>
                  <p className="mt-1 text-sm text-foreground-muted">
                    Use when you have a signed paper copy or other proof the
                    buyer agreed. Weaker than a code, and the receipt says so.
                  </p>
                  <form
                    className="mt-3 space-y-3"
                    onSubmit={manualForm.handleSubmit((v) =>
                      manualMutation.mutate(v.note || undefined),
                    )}
                  >
                    <FormSection columns={1}>
                      <FormField
                        label="What backs this up (optional)"
                        span="full"
                      >
                        <Textarea
                          rows={2}
                          maxLength={300}
                          placeholder="e.g. Signed paper copy kept in receipt book"
                          {...manualForm.register("note")}
                        />
                      </FormField>
                    </FormSection>
                    <Button
                      type="submit"
                      variant="outline"
                      disabled={manualMutation.isPending}
                    >
                      {manualMutation.isPending
                        ? "Saving..."
                        : "Record manual confirmation"}
                    </Button>
                  </form>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}