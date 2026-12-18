// app/dashboard/farms/components/PortfolioHeader.tsx
"use client";

import {
  Building2,
  Home,
  Bird,
  TriangleAlert,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  portfolio: any;
  farms: Array<{
    isActive: boolean;
    needsAttention: boolean;
    birdsActive: number;
  }>;
}

export function PortfolioHeader({ portfolio, farms }: Props) {
  const totalBirds = farms.reduce((s, f) => s + f.birdsActive, 0);
  const totalHouses = portfolio?.overview?.houses ?? 0;
  const actionable = portfolio?.health?.actionableItems ?? 0;
  const activeFarms = farms.filter((f) => f.isActive).length;

  const stats = [
    {
      label: "Farms",
      value: String(farms.length),
      sub: `${activeFarms} active`,
      icon: Building2,
      // Navy — brand / structure
      bg: "bg-flock",
      fg: "text-flock-foreground",
    },
    {
      label: "Houses",
      value: String(totalHouses),
      sub: "total",
      icon: Home,
      // Production tone for operational assets
      bg: "bg-production",
      fg: "text-production-foreground",
    },
    {
      label: "Active Birds",
      value: totalBirds.toLocaleString(),
      sub: "across all farms",
      icon: Bird,
      // Finance tone for scale / value
      bg: "bg-finance",
      fg: "text-finance-foreground",
    },
    {
      label: "Actions Needed",
      value: String(actionable),
      sub: actionable === 0 ? "all clear" : "review insights",
      icon: actionable > 0 ? TriangleAlert : Activity,
      // Success when clear, warning when not
      bg: actionable > 0 ? "bg-warning-bg" : "bg-success-bg",
      fg:
        actionable > 0
          ? "text-warning"
          : "text-success",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className="card-premium p-4"
          >
            <div
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg",
                s.bg,
              )}
            >
              <Icon className={cn("h-4 w-4", s.fg)} />
            </div>
            <p className="mt-3 text-[10px] font-medium uppercase tracking-wider text-foreground-subtle">
              {s.label}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground">
              {s.value}
            </p>
            <p className="text-[11px] text-foreground-muted">{s.sub}</p>
          </div>
        );
      })}
    </div>
  );
}