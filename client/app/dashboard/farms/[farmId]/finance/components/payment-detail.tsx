"use client";

import { Archive, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FinancePayment } from "@/types/finance";
import {
  formatDate,
  formatMoney,
  PAYMENT_METHOD_LABEL,
} from "@/utils/finance.utils";

interface Props {
  payment: FinancePayment;
  onVoid: () => void;
}

export function PaymentDetail({ payment, onVoid }: Props) {
  const isIn = payment.direction === "in";
  const isVoided = !!payment.voidedAt;

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`flex size-11 items-center justify-center rounded-xl ${
                isIn
                  ? "bg-success-bg text-success"
                  : "bg-danger-bg text-danger"
              }`}
            >
              {isIn ? (
                <ArrowDownLeft className="size-5" />
              ) : (
                <ArrowUpRight className="size-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    isIn
                      ? "rounded-full bg-success-bg text-success"
                      : "rounded-full bg-danger-bg text-danger"
                  }
                >
                  {isIn ? "Money in" : "Money out"}
                </Badge>
                {isVoided && (
                  <Badge
                    variant="outline"
                    className="rounded-full bg-muted text-foreground-muted"
                  >
                    Voided
                  </Badge>
                )}
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {isIn ? "+" : "−"}
                {formatMoney(payment.amount)}
              </p>
              <p className="mt-1 text-sm text-foreground-muted">
                {formatDate(payment.paidDate)} ·{" "}
                {PAYMENT_METHOD_LABEL[payment.method]}
              </p>
            </div>
          </div>
          {!isVoided && (
            <Button variant="outline" size="sm" onClick={onVoid}>
              <Archive className="mr-1.5 size-4" />
              Void payment
            </Button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
          {payment.reference && (
            <div>
              <p className="text-xs text-foreground-subtle">Reference</p>
              <p className="mt-0.5 font-mono">{payment.reference}</p>
            </div>
          )}
          {payment.costEntryId && (
            <div>
              <p className="text-xs text-foreground-subtle">Cost entry</p>
              <p className="mt-0.5 font-mono text-xs truncate">
                {payment.costEntryId}
              </p>
            </div>
          )}
          {payment.revenueEntryId && (
            <div>
              <p className="text-xs text-foreground-subtle">Revenue entry</p>
              <p className="mt-0.5 font-mono text-xs truncate">
                {payment.revenueEntryId}
              </p>
            </div>
          )}
          {payment.notes && (
            <div className="col-span-2">
              <p className="text-xs text-foreground-subtle">Notes</p>
              <p className="mt-0.5 whitespace-pre-wrap">{payment.notes}</p>
            </div>
          )}
          {isVoided && payment.voidReason && (
            <div className="col-span-2 rounded-md bg-danger-bg p-2.5 text-xs text-danger">
              Voided: {payment.voidReason}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}