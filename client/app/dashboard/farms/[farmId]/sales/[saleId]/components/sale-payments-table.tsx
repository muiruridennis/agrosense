// …/sales/[saleId]/components/sale-payments-table.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { MoreHorizontal, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { VoidDialog } from "@/app/dashboard/components/void-dialog";
import {
  DEFAULT_PAGE_SIZE,
  TablePagination,
} from "@/app/dashboard/components/table-pagination";
import { MobileRow, TabEmpty } from "@/app/dashboard/components/tab-toolbar";
import { useVoidPayment } from "@/lib/hooks/useSales";
import type { SalesAccess } from "@/lib/sales/access";
import type { SalePaymentView, SaleView } from "@/types/sales";
import {
  METHOD_LABEL,
  formatDate,
  formatMoney,
  formatMoneyShort,
  outstandingOf,
} from "@/utils/sales.utils";

interface Props {
  sale: SaleView;
  farmId: string;
  payments: SalePaymentView[];
  loading: boolean;
  access: SalesAccess;
}

export function SalePaymentsTable({
  sale,
  farmId,
  payments,
  loading,
  access,
}: Props) {
  const [showVoided, setShowVoided] = useState(false);
  const [voidTarget, setVoidTarget] = useState<SalePaymentView | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const voidMutation = useVoidPayment(farmId, sale.id);

  const filtered = useMemo(
    () => payments.filter((p) => showVoided || !p.voidedAt),
    [payments, showVoided],
  );
  const live = useMemo(
    () => payments.filter((p) => !p.voidedAt),
    [payments],
  );
  const totalPaid = live.reduce((s, p) => s + p.amount, 0);

  useEffect(() => setPage(1), [showVoided, pageSize]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-foreground-muted">
          Total paid:{" "}
          <span className="font-semibold text-foreground">
            {formatMoneyShort(totalPaid)}
          </span>{" "}
          · Outstanding:{" "}
          <span className="font-semibold text-foreground">
            {formatMoneyShort(outstandingOf(sale))}
          </span>
        </p>
        <label className="flex items-center gap-1.5 text-xs text-foreground-muted">
          <input
            type="checkbox"
            checked={showVoided}
            onChange={(e) => setShowVoided(e.target.checked)}
            className="size-4 accent-primary"
          />
          Show voided
        </label>
      </div>

      {loading && (
        <Card className="p-4">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="mt-2 h-6 w-full" />
        </Card>
      )}

      {!loading && filtered.length === 0 && (
        <TabEmpty
          title="No payments recorded"
          hint="Record a payment against this sale to see it here."
        />
      )}

      {!loading && filtered.length > 0 && (
        <>
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                  <tr>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Method</th>
                    <th className="px-3 py-2.5">Reference</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="w-10 px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map((p) => (
                    <tr
                      key={p.id}
                      className={
                        p.voidedAt
                          ? "bg-background-subtle/60 text-foreground-subtle"
                          : "hover:bg-table-hover"
                      }
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {formatDate(p.paidDate)}
                      </td>
                      <td className="px-3 py-2.5">{METHOD_LABEL[p.method]}</td>
                      <td className="px-3 py-2.5 text-foreground-muted">
                        {p.reference ?? "—"}
                      </td>
                      <td
                        className={`whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums ${
                          p.voidedAt ? "line-through" : ""
                        }`}
                      >
                        {formatMoney(p.amount)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {!p.voidedAt && access.canManage && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label="Payment actions"
                              >
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onSelect={() => setVoidTarget(p)}
                                className="text-danger focus:text-danger"
                              >
                                <XCircle className="mr-2 size-4" />
                                Void payment
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-2.5 md:hidden">
            {visible.map((p) => (
              <MobileRow key={p.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        p.voidedAt ? "line-through" : ""
                      }`}
                    >
                      {formatMoney(p.amount)}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-muted">
                      {METHOD_LABEL[p.method]}
                      {p.reference ? ` · ${p.reference}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-subtle">
                      {formatDate(p.paidDate)}
                    </p>
                  </div>
                  {!p.voidedAt && access.canManage && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-danger"
                      aria-label="Void payment"
                      onClick={() => setVoidTarget(p)}
                    >
                      <XCircle className="size-4" />
                    </Button>
                  )}
                </div>
              </MobileRow>
            ))}
          </div>

          <TablePagination
            total={filtered.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            noun="payments"
          />
        </>
      )}

      <VoidDialog
        open={!!voidTarget}
        onOpenChange={(o) => !o && setVoidTarget(null)}
        title="Void payment"
        description={
          voidTarget
            ? `This reverses ${formatMoney(voidTarget.amount)} and updates the sale's balance.`
            : ""
        }
        confirmLabel="Void payment"
        isPending={voidMutation.isPending}
        onConfirm={(reason) => {
          if (!voidTarget) return;
          voidMutation.mutate(
            { paymentId: voidTarget.id, data: { reason } },
            { onSuccess: () => setVoidTarget(null) },
          );
        }}
      />
    </div>
  );
}