// components/charts/EggProductionChart.tsx
"use client";

import React, { useState } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Egg, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { toTrays } from "@/utils/eggUtils";

// Hardcoded data - replace with API later
const eggProductionData = [
  {
    date: "Mon",
    eggs: 1820,
    layRate: 91.0,
    target: 90,
    broken: 12,
    soft: 5,
    flock: 2000,
  },
  {
    date: "Tue",
    eggs: 1856,
    layRate: 92.8,
    target: 90,
    broken: 8,
    soft: 4,
    flock: 2000,
  },
  {
    date: "Wed",
    eggs: 1795,
    layRate: 89.75,
    target: 90,
    broken: 15,
    soft: 7,
    flock: 2000,
  },
  {
    date: "Thu",
    eggs: 1889,
    layRate: 94.45,
    target: 90,
    broken: 6,
    soft: 3,
    flock: 2000,
  },
  {
    date: "Fri",
    eggs: 1902,
    layRate: 95.1,
    target: 90,
    broken: 9,
    soft: 2,
    flock: 2000,
  },
  {
    date: "Sat",
    eggs: 1845,
    layRate: 92.25,
    target: 90,
    broken: 11,
    soft: 6,
    flock: 2000,
  },
  {
    date: "Sun",
    eggs: 1768,
    layRate: 88.4,
    target: 90,
    broken: 14,
    soft: 8,
    flock: 2000,
  },
];

type ViewMode = "daily" | "weekly" | "monthly";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const saleable = data.eggs - data.broken - data.soft;
    const total = toTrays(data.eggs);
    const saleableTrays = toTrays(saleable);
    const brokenTrays = toTrays(data.broken);
    const softTrays = toTrays(data.soft);

    return (
      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 min-w-[200px]">
        <p className="font-semibold text-sm mb-2">{label}</p>
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-3">
            <span className="text-amber-600">Total:</span>
            <span className="font-medium text-right">{total.formatted}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-green-600">Saleable:</span>
            <span className="font-medium text-right">
              {saleableTrays.formatted}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-orange-500">Lay Rate:</span>
            <span className="font-medium">{data.layRate}%</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-blue-500">Target:</span>
            <span className="font-medium">{data.target}%</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-red-500">Broken:</span>
            <span className="font-medium text-right">
              {brokenTrays.formatted}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-pink-500">Soft-shell:</span>
            <span className="font-medium text-right">
              {softTrays.formatted}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export default function EggProductionChart() {
  const [view, setView] = useState<ViewMode>("daily");

  // Calculate stats
  const totalEggs = eggProductionData.reduce((s, d) => s + d.eggs, 0);
  const totalBroken = eggProductionData.reduce((s, d) => s + d.broken, 0);
  const totalSoft = eggProductionData.reduce((s, d) => s + d.soft, 0);
  const saleable = totalEggs - totalBroken - totalSoft;

  const totalTrays = toTrays(totalEggs);
  const saleableTrays = toTrays(saleable);
  const brokenTrays = toTrays(totalBroken);
  const softTrays = toTrays(totalSoft);

  const avgLayRate = (
    eggProductionData.reduce((s, d) => s + d.layRate, 0) /
    eggProductionData.length
  ).toFixed(1);
  const lastDay = eggProductionData[eggProductionData.length - 1];
  const prevDay = eggProductionData[eggProductionData.length - 2];
  const trend = lastDay.layRate >= prevDay.layRate ? "up" : "down";
  const isBelowTarget = parseFloat(avgLayRate) < 90;
  const defectRate = (((totalBroken + totalSoft) / totalEggs) * 100).toFixed(2);

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-start justify-between pb-2">
        <div>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Egg className="h-5 w-5 text-amber-500" />
            Egg Production
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Daily yield & lay rate — last 7 days
          </p>
        </div>
        <Badge
          variant={isBelowTarget ? "destructive" : "default"}
          className="flex items-center gap-1"
        >
          {isBelowTarget ? (
            <AlertTriangle className="h-3 w-3" />
          ) : trend === "up" ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {avgLayRate}% avg
        </Badge>
      </CardHeader>

      <CardContent>
        {/* View Toggle */}
        <div className="flex gap-1 mb-4">
          {(["daily", "weekly", "monthly"] as ViewMode[]).map((v) => (
            <Button
              key={v}
              size="sm"
              variant={view === v ? "default" : "outline"}
              className="h-7 text-xs capitalize"
              onClick={() => setView(v)}
            >
              {v}
            </Button>
          ))}
        </div>

        {/* Stats Row — in Trays + Loose */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <StatBox label="Total Eggs" trays={totalTrays} color="amber" />
          <StatBox label="Saleable" trays={saleableTrays} color="green" />
          <div className="text-center p-2 rounded-lg bg-orange-50 dark:bg-orange-950/20">
            <p className="text-xs text-muted-foreground">Avg Lay Rate</p>
            <p className="text-lg font-bold text-orange-500">{avgLayRate}%</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              target 90%
            </p>
          </div>
          <StatBox
            label="Defects"
            trays={toTrays(totalBroken + totalSoft)}
            color="red"
            subtext={`${defectRate}% of total`}
          />
        </div>

        {/* Chart */}
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={eggProductionData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${Math.floor(v / 30)}t`}
                label={{
                  value: "Trays",
                  angle: -90,
                  position: "insideLeft",
                  style: { fontSize: 11 },
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[80, 100]}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                unit="%"
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
                iconType="circle"
              />

              <ReferenceLine
                yAxisId="right"
                y={90}
                stroke="#3b82f6"
                strokeDasharray="5 5"
                label={{
                  value: "Target 90%",
                  position: "insideTopRight",
                  fontSize: 10,
                  fill: "#3b82f6",
                }}
              />

              <Bar
                yAxisId="left"
                dataKey="eggs"
                name="Eggs Laid"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
                barSize={36}
              />
              <Bar
                yAxisId="left"
                dataKey="broken"
                name="Broken"
                stackId="defects"
                fill="#ef4444"
                radius={[0, 0, 0, 0]}
                barSize={36}
              />
              <Bar
                yAxisId="left"
                dataKey="soft"
                name="Soft-shell"
                stackId="defects"
                fill="#ec4899"
                radius={[4, 4, 0, 0]}
                barSize={36}
              />

              <Line
                yAxisId="right"
                type="monotone"
                dataKey="layRate"
                name="Lay Rate (%)"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#10b981" }}
                activeDot={{ r: 6 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
          <span className="flex items-center gap-1">
            🥚 Best day:{" "}
            <span className="font-medium text-green-600">
              Fri ({toTrays(1902).shortFormatted})
            </span>
          </span>
          <span>Last updated: Today, 6:00 AM</span>
        </div>
      </CardContent>
    </Card>
  );
}

/* ---------- Stat Box with tray + loose display ---------- */
function StatBox({
  label,
  trays,
  color,
  subtext,
}: {
  label: string;
  trays: ReturnType<typeof toTrays>;
  color: "amber" | "green" | "red";
  subtext?: string;
}) {
  const colors = {
    amber: {
      bg: "bg-amber-50 dark:bg-amber-950/20",
      text: "text-amber-600",
    },
    green: {
      bg: "bg-green-50 dark:bg-green-950/20",
      text: "text-green-600",
    },
    red: {
      bg: "bg-red-50 dark:bg-red-950/20",
      text: "text-red-500",
    },
  }[color];

  return (
    <div className={`text-center p-2 rounded-lg ${colors.bg}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex items-baseline justify-center gap-1 mt-0.5">
        <span className={`text-lg font-bold ${colors.text}`}>
          {trays.trays}
        </span>
        <span className={`text-xs ${colors.text}`}>
          {trays.trays === 1 ? "tray" : "trays"}
        </span>
        {trays.loose > 0 && (
          <>
            <span className="text-muted-foreground text-xs">+</span>
            <span className={`text-lg font-bold ${colors.text}`}>
              {trays.loose}
            </span>
            <span className={`text-xs ${colors.text}`}>eggs</span>
          </>
        )}
      </div>
      {subtext && (
        <p className="text-[10px] text-muted-foreground mt-0.5">{subtext}</p>
      )}
    </div>
  );
}
