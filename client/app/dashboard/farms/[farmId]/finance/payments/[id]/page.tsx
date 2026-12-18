"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScope } from "@/lib/hooks/useScope";
import { useVoidPayment, usePayments } from "@/lib/hooks/useFinance";
import { VoidDialog } from "@/app/dashboard/farms/[farmId]/inventory/components/void-dialog";
import { PaymentDetail } from "../../components/payment-detail";
// import { PaymentDetail } from "../../../components/payment-detail";

interface Props {
  params: Promise<{ id: string }>;
}

export default function PaymentDetailPage({ params }: Props) {
  const { id } = use(params);
  const { farmId } = useScope();
  const voidMutation = useVoidPayment(farmId ?? "");
  const [voidOpen, setVoidOpen] = useState(false);

  // Fetch recent payments and find this one — backend doesn't have GET /payments/:id
  const q = usePayments(farmId ?? "", { limit: 200 });
  const payment = q.data?.items.find((p) => p.id === id);

  return (
    <div className="space-y-6">
      <Link
        href={`/dashboard/farms/${farmId}/finance/payments`}
        className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to payments
      </Link>

      {q.isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {!q.isLoading && !payment && (
        <Card className="p-6">
          <p className="font-medium">Payment not found</p>
        </Card>
      )}

      {payment && (
        <PaymentDetail payment={payment} onVoid={() => setVoidOpen(true)} />
      )}

      <VoidDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Void payment"
        description="This reverses the payment against its entry. The entry's outstanding balance will increase."
        isPending={voidMutation.isPending}
        onConfirm={(reason) => {
          voidMutation.mutate(
            { id, reason },
            { onSuccess: () => setVoidOpen(false) },
          );
        }}
      />
    </div>
  );
}
