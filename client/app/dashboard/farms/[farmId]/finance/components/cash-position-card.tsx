"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { CashPositionResponse } from "@/types/finance";
import { formatDate, formatMoney } from "@/utils/finance.utils";

interface Props {
  data?: CashPositionResponse;
}

export function CashPositionCard({ data }: Props) {
  if (!data) return null;

  if (!data.configured) {
    return (
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-warning-bg text-warning">
            <Wallet className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold">Cash position not set up</p>
            <p className="mt-1 text-sm text-foreground-muted">
              {data.message ??
                "Set the opening cash balance and date in settings to enable the cash position."}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const method = data.netMovementByMethod ?? {};

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
            Cash on hand
          </p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">
            {formatMoney(data.currentBalance ?? 0)}
          </p>
          <p className="mt-1 text-xs text-foreground-subtle">
            Opening {formatMoney(data.openingCashBalance ?? 0)} on{" "}
            {formatDate(data.openingBalanceDate ?? null)}
          </p>
        </div>
        <div className="flex size-10 items-center justify-center rounded-xl bg-success-bg text-success">
          <Wallet className="size-5" />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
        <div>
          <p className="text-xs text-foreground-subtle">In</p>
          <p className="mt-0.5 font-medium tabular-nums text-success">
            +{formatMoney(data.cashIn ?? 0)}
          </p>
        </div>
        <div>
          <p className="text-xs text-foreground-subtle">Out</p>
          <p className="mt-0.5 font-medium tabular-nums text-danger">
            −{formatMoney(data.cashOut ?? 0)}
          </p>
        </div>
      </div>

      {Object.keys(method).length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-xs">
          <p className="font-medium uppercase tracking-wide text-foreground-subtle">
            By method
          </p>
          {Object.entries(method).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between">
              <span className="capitalize text-foreground-muted">{k}</span>
              <span
                className={`font-medium tabular-nums ${
                  v >= 0 ? "text-success" : "text-danger"
                }`}
              >
                {v >= 0 ? "+" : "−"}
                {formatMoney(Math.abs(v))}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}