// app/dashboard/farms/[farmId]/components/QuickActionsPanel.tsx
"use client";

import Link from "next/link";
import { ChevronRight, Droplet, Egg, HeartPulse, Syringe } from "lucide-react";

interface Props {
  farmId: string;
}

const ACTIONS = [
  {
    id: "mortality",
    label: "Record Mortality",
    description: "Log bird losses",
    icon: HeartPulse,
    iconBg: "bg-danger-bg",
    iconText: "text-danger",
    href: "/records/new?type=mortality",
  },
  {
    id: "feed",
    label: "Add Feed",
    description: "Update feed inventory",
    icon: Droplet,
    iconBg: "bg-finance/60",
    iconText: "text-finance-foreground",
    href: "/records/new?type=feed",
  },
  {
    id: "eggs",
    label: "Record Egg Collection",
    description: "Log daily collection",
    icon: Egg,
    iconBg: "bg-production/70",
    iconText: "text-production-foreground",
    href: "/records/new?type=eggs",
  },
  {
    id: "vaccine",
    label: "Schedule Vaccination",
    description: "Keep birds healthy",
    icon: Syringe,
    iconBg: "bg-health/60",
    iconText: "text-health-foreground",
    href: "/vaccinations/new",
  },
] as const;

export function QuickActionsPanel({ farmId }: Props) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <h3 className="mb-2 px-1 text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
        Quick Actions
      </h3>
      <ul className="space-y-0.5">
        {ACTIONS.map((a) => {
          const Icon = a.icon;
          return (
            <li key={a.id}>
              <Link
                href={`/dashboard/farms/${farmId}${a.href}`}
                className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-background-subtle"
              >
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    a.iconBg,
                    a.iconText,
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-foreground">
                    {a.label}
                  </p>
                  <p className="truncate text-[11px] text-foreground-subtle">
                    {a.description}
                  </p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-foreground-subtle transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

import { cn } from "@/lib/utils";
