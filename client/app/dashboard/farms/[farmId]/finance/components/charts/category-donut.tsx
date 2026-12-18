"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney } from "@/utils/finance.utils";

interface Props {
  items: Array<{ label: string; amount: number }>;
}

const COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

export function CategoryDonut({ items }: Props) {
  const filtered = items.filter((i) => i.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = filtered.reduce((s, i) => s + i.amount, 0);

  if (filtered.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-foreground-subtle">
        No data.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-52 w-52 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={filtered}
              dataKey="amount"
              nameKey="label"
              innerRadius={50}
              outerRadius={85}
              paddingAngle={2}
            >
              {filtered.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(v: number) => formatMoney(v)}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="min-w-0 flex-1 space-y-1.5">
        {filtered.slice(0, 6).map((i, idx) => (
          <li key={i.label} className="flex items-center gap-2 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: COLORS[idx % COLORS.length] }}
            />
            <span className="min-w-0 flex-1 truncate capitalize">
              {i.label.replace(/_/g, " ")}
            </span>
            <span className="shrink-0 text-foreground-muted tabular-nums">
              {formatMoney(i.amount)}
            </span>
            <span className="shrink-0 text-xs text-foreground-subtle tabular-nums">
              {total > 0 ? `${((i.amount / total) * 100).toFixed(0)}%` : "—"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}