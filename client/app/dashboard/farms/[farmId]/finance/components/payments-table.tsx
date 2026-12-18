"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { FinancePayment } from "@/types/finance";
import {
  formatDate,
  formatMoney,
  PAYMENT_METHOD_LABEL,
} from "@/utils/finance.utils";

interface Props {
  payments: FinancePayment[];
  loading: boolean;
  onOpen: (p: FinancePayment) => void;
}

export function PaymentsTable({ payments, loading, onOpen }: Props) {
  if (loading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="mt-2 h-6 w-full" />
      </Card>
    );
  }

  if (payments.length === 0) {
    return (
      <Card className="py-12 text-center text-sm text-foreground-subtle">
        No payments found.
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-background-subtle text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
          <tr>
            <th className="px-3 py-2.5">Date</th>
            <th className="px-3 py-2.5">Direction</th>
            <th className="px-3 py-2.5">Method</th>
            <th className="px-3 py-2.5">Reference</th>
            <th className="px-3 py-2.5 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {payments.map((p) => {
            const isIn = p.direction === "in";
            return (
              <tr
                key={p.id}
                onClick={() => onOpen(p)}
                className={`cursor-pointer hover:bg-accent-subtle ${
                  p.voidedAt ? "opacity-60" : ""
                }`}
              >
                <td className="whitespace-nowrap px-3 py-2.5 text-foreground-muted">
                  {formatDate(p.paidDate)}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    {isIn ? (
                      <ArrowDownLeft className="size-3.5 text-success" />
                    ) : (
                      <ArrowUpRight className="size-3.5 text-danger" />
                    )}
                    <span className="text-xs capitalize">{p.direction}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-xs">
                  {PAYMENT_METHOD_LABEL[p.method]}
                </td>
                <td className="px-3 py-2.5 text-xs text-foreground-subtle">
                  {p.reference ?? "—"}
                </td>
                <td
                  className={`whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums ${
                    isIn ? "text-success" : "text-danger"
                  }`}
                >
                  {isIn ? "+" : "−"}
                  {formatMoney(p.amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}