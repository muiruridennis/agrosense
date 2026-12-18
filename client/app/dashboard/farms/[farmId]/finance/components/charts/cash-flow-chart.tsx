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
import { TrendPoint } from "@/types/finance";
import { formatMoney } from "@/utils/finance.utils";

interface Props {
  points: TrendPoint[];
}

export function CashFlowChart({ points }: Props) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart
          data={points}
          margin={{ top: 10, right: 20, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
          <XAxis
            dataKey="period"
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
          <Legend
            wrapperStyle={{ fontSize: "12px" }}
            iconType="circle"
          />
          <Bar
            dataKey="cashIn"
            name="In"
            fill="var(--color-success)"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="cashOut"
            name="Out"
            fill="var(--color-danger)"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}