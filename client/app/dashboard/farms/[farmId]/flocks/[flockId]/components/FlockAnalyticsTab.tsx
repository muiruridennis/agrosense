// app/dashboard/farms/[farmId]/flocks/components/FlockAnalyticsTab.tsx
"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// import { FlockRecordsChart } from "./FlockRecordsChart";

interface Props {
  flock: any;
  summary: any;
  eggTrend: any;
  growthTrend: any;
  feedEfficiency: any;
  hasEggs: boolean;
  hasGrowth: boolean;
}

export function FlockAnalyticsTab({
  flock,
  summary,
  eggTrend,
  growthTrend,
  feedEfficiency,
  hasEggs,
  hasGrowth,
}: Props) {
  return (
    <div className="space-y-5">
      {hasEggs && (
        <EggProductionTrendCard trend={eggTrend} />
      )}

      {hasGrowth && (
        <GrowthTrendCard trend={growthTrend} flock={flock} />
      )}

      {feedEfficiency?.available && (
        <FeedEfficiencyCard efficiency={feedEfficiency} />
      )}
    </div>
  );
}

/* ── Egg production trend ─────────────────────────────────── */

function EggProductionTrendCard({ trend }: { trend: any }) {
  if (!trend?.available) {
    return (
      <Card className="p-5">
        <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
          Egg production trend
        </h3>
        <p className="mt-3 text-[12.5px] text-foreground-subtle">
          {trend?.reason ?? "Not enough data yet."}
        </p>
      </Card>
    );
  }

  const maxEggs = Math.max(...trend.daily.map((d: any) => d.totalEggs), 1);

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
          Egg production trend
        </h3>
        <p className="text-[11px] text-foreground-subtle">
          Last {trend.windowDays} days · avg {trend.avgEggsPerDay} eggs/day
        </p>
      </div>

      <div className="space-y-1.5">
        {trend.daily.map((day: any) => (
          <div
            key={day.recordDate}
            className="flex items-center gap-3 text-[11.5px]"
          >
            <span className="w-20 shrink-0 tabular-nums text-foreground-subtle">
              {day.recordDate}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-background-subtle">
              <div
                className="h-full rounded-full bg-production-foreground/60"
                style={{
                  width: `${(day.totalEggs / maxEggs) * 100}%`,
                }}
              />
            </div>
            <span className="w-24 shrink-0 text-right tabular-nums text-foreground">
              {day.totalEggs.toLocaleString()} eggs
            </span>
            <span className="w-16 shrink-0 text-right tabular-nums text-foreground-subtle">
              {day.productionRatePercent != null
                ? `${day.productionRatePercent}%`
                : "—"}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── Growth trend ─────────────────────────────────────────── */

function GrowthTrendCard({ trend, flock }: { trend: any; flock: any }) {
  const [targetWeight, setTargetWeight] = useState<string>("");
  const [forecast, setForecast] = useState<any>(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  if (!trend?.available) {
    return (
      <Card className="p-5">
        <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
          Growth trend
        </h3>
        <p className="mt-3 text-[12.5px] text-foreground-subtle">
          {trend?.reason ?? "Not enough weight records yet."}
        </p>
      </Card>
    );
  }

  const maxWeight = Math.max(
    ...trend.daily.map((d: any) => d.averageWeightKg),
    1,
  );

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
          Growth trend
        </h3>
        <p className="text-[11px] text-foreground-subtle">
          {trend.recordsCount} weigh-ins over {trend.totalDays} days ·{" "}
          {trend.averageDailyGainKg
            ? `+${trend.averageDailyGainKg} kg/day`
            : "no gain"}
        </p>
      </div>

      <div className="space-y-1.5">
        {trend.daily.map((day: any) => (
          <div
            key={day.recordDate}
            className="flex items-center gap-3 text-[11.5px]"
          >
            <span className="w-20 shrink-0 tabular-nums text-foreground-subtle">
              {day.recordDate}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-background-subtle">
              <div
                className="h-full rounded-full bg-health-foreground/60"
                style={{
                  width: `${(day.averageWeightKg / maxWeight) * 100}%`,
                }}
              />
            </div>
            <span className="w-20 shrink-0 text-right tabular-nums text-foreground">
              {day.averageWeightKg} kg
            </span>
            <span className="w-24 shrink-0 text-right tabular-nums text-foreground-subtle">
              {day.dailyGainKg != null ? `+${day.dailyGainKg} kg` : "—"}
            </span>
          </div>
        ))}
      </div>

      {/* Forecast */}
      <div className="mt-5 rounded-xl border border-border bg-background-subtle/40 p-4">
        <p className="text-[11.5px] font-semibold text-foreground">
          Forecast to target weight
        </p>
        <div className="mt-2 flex gap-2">
          <Input
            type="number"
            step="0.1"
            placeholder="Target weight (kg)"
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
            className="h-9 flex-1"
          />
          <ForecastButton
            farmId={flock.farmId}
            flockId={flock.id}
            targetWeightKg={parseFloat(targetWeight)}
            disabled={!targetWeight || Number.isNaN(parseFloat(targetWeight))}
            onResult={setForecast}
            onPendingChange={setForecastLoading}
            isPending={forecastLoading}
          />
        </div>
        {forecast && <ForecastResult forecast={forecast} />}
      </div>
    </Card>
  );
}

function ForecastButton({
  farmId,
  flockId,
  targetWeightKg,
  disabled,
  onResult,
  onPendingChange,
  isPending,
}: {
  farmId: string;
  flockId: string;
  targetWeightKg: number;
  disabled: boolean;
  onResult: (data: any) => void;
  onPendingChange: (v: boolean) => void;
  isPending: boolean;
}) {
  const handleClick = async () => {
    onPendingChange(true);
    try {
      const { apiClient } = await import("@/lib/api/client");
      const res = await apiClient.get(
        `/farms/${farmId}/flocks/${flockId}/forecast`,
        { targetWeightKg },
      );
      onResult(res.data);
    } catch (err) {
      onResult({ available: false, reason: "Forecast request failed" });
    } finally {
      onPendingChange(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      onClick={handleClick}
      disabled={disabled || isPending}
      className="h-9"
    >
      {isPending ? "…" : "Forecast"}
    </Button>
  );
}

function ForecastResult({ forecast }: { forecast: any }) {
  if (!forecast.available) {
    return (
      <p className="mt-3 text-[11.5px] text-foreground-subtle">
        {forecast.reason ?? "Forecast not available."}
      </p>
    );
  }

  if (forecast.alreadyAtTarget) {
    return (
      <p className="mt-3 text-[11.5px] font-semibold text-success">
        Already at target weight ({forecast.currentAvgWeightKg} kg).
      </p>
    );
  }

  return (
    <div className="mt-3 space-y-1.5 text-[11.5px]">
      <div className="flex justify-between">
        <span className="text-foreground-subtle">Daily gain</span>
        <span className="font-medium tabular-nums text-foreground">
          {forecast.observedDailyGainKg} kg
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-foreground-subtle">Days to target</span>
        <span className="font-medium tabular-nums text-foreground">
          {forecast.estimatedDaysToTarget} days
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-foreground-subtle">Est. ready date</span>
        <span className="font-medium tabular-nums text-foreground">
          {new Date(forecast.estimatedReadyDate).toLocaleDateString()}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-foreground-subtle">Confidence</span>
        <span
          className={cn(
            "font-medium capitalize",
            forecast.confidence === "strong" && "text-success",
            forecast.confidence === "moderate" && "text-warning",
            forecast.confidence === "low" && "text-foreground-muted",
          )}
        >
          {forecast.confidence}
        </span>
      </div>
    </div>
  );
}

/* ── Feed efficiency ──────────────────────────────────────── */

function FeedEfficiencyCard({ efficiency }: { efficiency: any }) {
  const isFCR = efficiency.metric === "estimated_feed_conversion_ratio";

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
          Feed efficiency
        </h3>
      </div>

      <div className="flex items-baseline gap-3">
        <p className="text-[28px] font-bold tabular-nums tracking-[-0.02em] text-foreground">
          {efficiency.value}
        </p>
        <p className="text-[12px] text-foreground-muted">
          {isFCR ? "kg feed / kg gain" : "kg feed / dozen eggs"}
        </p>
      </div>

      {efficiency.caveat && (
        <p className="mt-3 text-[11px] italic text-foreground-subtle">
          {efficiency.caveat}
        </p>
      )}

      {efficiency.basis && (
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
          {Object.entries(efficiency.basis).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2">
              <span className="text-foreground-subtle">
                {k.replace(/([A-Z])/g, " $1").toLowerCase()}
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {String(v)}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}