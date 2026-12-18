"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { AgingReport } from "@/types/finance";
import { formatMoney } from "@/utils/finance.utils";

interface Props {
  receivables: AgingReport;
  payables: AgingReport;
}

export function AgingChart({ receivables, payables }: Props) {
  const data = [
    { bucket: "Not due", Receivable: receivables.buckets.notDue, Payable: payables.buckets.notDue },
    { bucket: "1-30", Receivable: receivables.buckets.days1to30, Payable: payables.buckets.days1to30 },
    { bucket: "31-60", Receivable: receivables.buckets.days31to60, Payable: payables.buckets.days31to60 },
    { bucket: "61+", Receivable: receivables.buckets.days61plus, Payable: payables.buckets.days61plus },
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
          <XAxis
            dataKey="bucket"
            tick={{ fontSize: 11, fill: "var(--color-foreground-subtle)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--color-border)" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--color-foreground-subtle)" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--color-card)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(v: number) => formatMoney(v)}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} iconType="circle" />
          <Bar dataKey="Receivable" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Payable" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}