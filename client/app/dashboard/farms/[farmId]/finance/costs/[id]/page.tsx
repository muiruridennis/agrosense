"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScope } from "@/lib/hooks/useScope";
import { useCost, useVoidCost } from "@/lib/hooks/useFinance";
import { EntryDetail } from "../../components/entry-detail";
import { VoidDialog } from "@/app/dashboard/farms/[farmId]/inventory/components/void-dialog";
import { RecordPaymentDialog } from "../../components/record-payment-dialog";

interface Props {
  params: Promise<{ id: string }>;
}

export default function CostDetailPage({ params }: Props) {
  const { id } = use(params);
  const { farmId } = useScope();
  const q = useCost(farmId ?? "", id);
  const voidMutation = useVoidCost(farmId ?? "");
  const [voidOpen, setVoidOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  return (
    <div className="space-y-6">
      <Link
        href={`/dashboard/farms/${farmId}/finance/costs`}
        className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to costs
      </Link>

      {q.isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48 w-full" />
        </div>
      )}

      {!q.isLoading && q.isError && (
        <Card className="flex items-center gap-3 p-6">
          <AlertCircle className="size-5 text-danger" />
          <div>
            <p className="font-medium">Cost not found</p>
            <p className="text-sm text-foreground-muted">
              It may have been voided or belongs to a different farm.
            </p>
          </div>
        </Card>
      )}

      {q.data && (
        <EntryDetail
          kind="cost"
          entry={q.data.entry}
          payments={q.data.payments}
          onVoid={() => setVoidOpen(true)}
          onRecordPayment={() => setPaymentOpen(true)}
        />
      )}

      <VoidDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Void cost entry"
        description="The entry will remain in the audit trail but its effect will be reversed. Payments must be voided first."
        isPending={voidMutation.isPending}
        onConfirm={(reason) => {
          voidMutation.mutate(
            { id, reason },
            { onSuccess: () => setVoidOpen(false) },
          );
        }}
      />

      {q.data && (
        <RecordPaymentDialog
          open={paymentOpen}
          onOpenChange={setPaymentOpen}
          farmId={farmId ?? ""}
          preselectedEntryId={id}
          preselectedDirection="cost"
        />
      )}
    </div>
  );
}
