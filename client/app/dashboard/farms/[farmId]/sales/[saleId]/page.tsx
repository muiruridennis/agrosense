// app/dashboard/farms/[farmId]/sales/[saleId]/page.tsx
"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Receipt } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScope } from "@/lib/hooks/useScope";
import {
  downloadReceipt,
  useSale,
  useVoidSale,
} from "@/lib/hooks/useSales";
import { useSalesAccess } from "@/lib/sales/access";
import { canVoidSale, canEditSale } from "@/lib/sales/insights";

import { SaleHeader } from "./components/sale-header";
import { SaleDetailTabs } from "./components/sale-detail-tabs";
import { EditSaleDialog } from "./components/edit-sale-dialog";
import { RecordPaymentDialog } from "./components/record-payment-dialog";
import { VoidDialog } from "@/app/dashboard/components/void-dialog";

interface Props {
  params: Promise<{ saleId: string }>;
}

export default function SaleDetailPage({ params }: Props) {
  const { saleId } = use(params);
  const { farmId } = useScope();
  const access = useSalesAccess();
  const id = farmId ?? "";

  const saleQuery = useSale(id, saleId);
  const voidMutation = useVoidSale(id, saleId);

  const [editOpen, setEditOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);

  const sale = saleQuery.data;
  const back = `/dashboard/farms/${farmId}/sales`;

  return (
    <div className="space-y-6">
      <Link
        href={back}
        className="inline-flex items-center gap-1.5 text-sm text-foreground-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to sales
      </Link>

      {saleQuery.isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!saleQuery.isLoading && !sale && (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <Receipt className="size-10 text-foreground-subtle" />
          <div>
            <p className="font-medium">Sale not found</p>
            <p className="text-sm text-foreground-muted">
              It may have been removed or belongs to a different farm.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={back}>Back to sales</Link>
          </Button>
        </Card>
      )}

      {sale && (
        <>
          <SaleHeader
            sale={sale}
            access={access}
            onEdit={() => setEditOpen(true)}
            onRecordPayment={() => setPaymentOpen(true)}
            onVoid={() => setVoidOpen(true)}
            onDownload={() =>
              downloadReceipt(id, sale.id, sale.receiptNumber)
            }
          />
          <SaleDetailTabs sale={sale} farmId={id} access={access} />

          <EditSaleDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            farmId={id}
            sale={sale}
            canEdit={canEditSale(sale).canEdit}
            canEditNotes={canEditSale(sale).canEditNotes}
            reason={canEditSale(sale).reason}
          />
          <RecordPaymentDialog
            open={paymentOpen}
            onOpenChange={setPaymentOpen}
            farmId={id}
            sale={sale}
          />
          <VoidDialog
            open={voidOpen}
            onOpenChange={setVoidOpen}
            title="Void sale"
            description={
              canVoidSale(sale).allowed
                ? "The sale stays in the record but is reversed. Payments and any dispatches must be voided or cancelled first."
                : `This sale cannot be voided yet: ${canVoidSale(sale).reason}`
            }
            confirmLabel="Void sale"
            isPending={voidMutation.isPending}
            onConfirm={(reason) =>
              voidMutation.mutate(
                { reason },
                { onSuccess: () => setVoidOpen(false) },
              )
            }
          />
        </>
      )}
    </div>
  );
}