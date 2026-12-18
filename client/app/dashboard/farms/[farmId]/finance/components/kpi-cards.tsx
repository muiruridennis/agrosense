"use client";

import { Card } from "@/components/ui/card";
import { ArrowDown, ArrowUp } from "lucide-react";
import { SummaryResponse } from "@/types/finance";
import {
  formatMoney,
  formatPct,
  formatPctChange,
} from "@/utils/finance.utils";

interface Props {
  summary?: SummaryResponse;
  receivablesTotal?: number;
  payablesTotal?: number;
}

export function KpiCards({ summary }: Props) {
  const s = summary;
  const change = s?.previous?.change;

  const items = [
    {
      label: "Revenue",
      value: s ? formatMoney(s.revenue.total) : "—",
      change: change?.revenuePercent,
      positive: (change?.revenuePercent ?? 0) > 0,
    },
    {
      label: "Costs",
      value: s ? formatMoney(s.costs.total) : "—",
      change: change?.costsPercent,
      positive: (change?.costsPercent ?? 0) < 0, // costs going down is good
      reverse: true,
    },
    {
      label: "Operating profit",
      value: s ? formatMoney(s.operatingProfit) : "—",
      change: null,
      positive: (s?.operatingProfit ?? 0) >= 0,
      emphasis: true,
      negative: (s?.operatingProfit ?? 0) < 0,
    },
    {
      label: "Margin",
      value: s ? formatPct(s.operatingMargin) : "—",
      change: change?.operatingMarginPoints,
      positive: (change?.operatingMarginPoints ?? 0) > 0,
      suffix: " pp",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
            {item.label}
          </p>
          <p
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              item.negative ? "text-danger" : "text-foreground"
            }`}
          >
            {item.value}
          </p>
          {item.change !== null && item.change !== undefined && (
            <p
              className={`mt-1 flex items-center gap-1 text-xs font-medium ${
                item.positive ? "text-success" : "text-danger"
              }`}
            >
              {item.positive ? (
                <ArrowUp className="size-3" />
              ) : (
                <ArrowDown className="size-3" />
              )}
              {formatPctChange(item.change)}
              {item.suffix && <span>{item.suffix}</span>}
              <span className="text-foreground-subtle">vs prior</span>
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}