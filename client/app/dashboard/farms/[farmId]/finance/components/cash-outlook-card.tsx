"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingDown, TrendingUp, AlertTriangle } from "lucide-react";
import { CashOutlookResponse } from "@/types/finance";
import { formatMoney } from "@/utils/finance.utils";

interface Props {
  data?: CashOutlookResponse;
}

export function CashOutlookCard({ data }: Props) {
  if (!data) return null;

  const projected = data.projectedBalance;
  const isRisk = projected !== null && projected.conservative < 0;
  const isTight =
    projected !== null &&
    projected.conservative >= 0 &&
    projected.expected < projected.conservative * 0.5;

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
            {data.days}-day outlook
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {data.cashBalance !== null
              ? formatMoney(data.cashBalance)
              : "—"}
          </p>
          <p className="mt-1 text-xs text-foreground-subtle">
            Cash today · horizon {data.horizon}
          </p>
        </div>
        <div
          className={`flex size-10 items-center justify-center rounded-xl ${
            isRisk
              ? "bg-danger-bg text-danger"
              : isTight
                ? "bg-warning-bg text-warning"
                : "bg-success-bg text-success"
          }`}
        >
          {isRisk ? (
            <AlertTriangle className="size-5" />
          ) : isTight ? (
            <TrendingDown className="size-5" />
          ) : (
            <TrendingUp className="size-5" />
          )}
        </div>
      </div>

      {projected && (
        <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
          <ProjectRow
            label="Conservative"
            value={projected.conservative}
            tooltip="No receivables collected"
          />
          <ProjectRow
            label="Expected"
            value={projected.expected}
            tooltip="Receivables due within the horizon are collected"
          />
          <ProjectRow
            label="Optimistic"
            value={projected.optimistic}
            tooltip="All overdue receivables also collected"
          />
        </div>
      )}

      {data.payables.overdue + data.payables.dueWithin > 0 && (
        <div className="mt-4 rounded-md bg-background-subtle p-2.5 text-xs">
          <p className="font-medium text-foreground">
            Bills to settle within horizon
          </p>
          <p className="mt-0.5 text-foreground-muted">
            Overdue {formatMoney(data.payables.overdue)} · Due within{" "}
            {formatMoney(data.payables.dueWithin)}
          </p>
        </div>
      )}

      <p className="mt-3 text-[11px] text-foreground-subtle">
        {data.limitations[0]}
      </p>
    </Card>
  );
}

function ProjectRow({
  label,
  value,
  tooltip,
}: {
  label: string;
  value: number;
  tooltip: string;
}) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-foreground-subtle" title={tooltip}>
        {label}
      </span>
      <span
        className={`font-medium tabular-nums ${
          value < 0 ? "text-danger" : "text-foreground"
        }`}
      >
        {formatMoney(value)}
      </span>
    </div>
  );
}