// app/dashboard/components/owner/charts/FlockPerformanceDonut.tsx
"use client";

import { Bird, CheckCircle2 } from "lucide-react";

interface FlockPerformanceDonutProps {
  score: number;
  activeBirds: number;
  inactiveBirds: number;
}

export function FlockPerformanceDonut({
  score,
  activeBirds,
  inactiveBirds,
}: FlockPerformanceDonutProps) {
  const total = activeBirds + inactiveBirds;
  const activePercent = total > 0 ? (activeBirds / total) * 100 : 0;

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
          <Bird className="h-5 w-5 text-emerald-500" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Flock Performance
          </h3>
          <p className="text-xs text-muted-foreground">
            Key metrics across all flocks
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-center">
        <div className="relative">
          <svg
            width="180"
            height="180"
            viewBox="0 0 180 180"
            className="-rotate-90"
          >
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="14"
              className="text-muted/40"
            />
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="text-emerald-500 transition-all duration-1000"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tracking-tight text-foreground">
              {score}%
            </span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Overall
            </span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Performance
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <div>
              <p className="text-xs text-muted-foreground">Active Birds</p>
              <p className="text-sm font-semibold text-foreground">
                {activeBirds.toLocaleString()}
              </p>
            </div>
            <span className="ml-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {activePercent.toFixed(1)}%
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
            <div>
              <p className="text-xs text-muted-foreground">Inactive Birds</p>
              <p className="text-sm font-semibold text-foreground">
                {inactiveBirds.toLocaleString()}
              </p>
            </div>
            <span className="ml-2 text-xs font-medium text-muted-foreground">
              {(100 - activePercent).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
        </div>
        <div>
          <p className="text-xs font-medium text-foreground">
            All flocks are within normal range.
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Keep up the good work!
          </p>
        </div>
      </div>
    </div>
  );
}