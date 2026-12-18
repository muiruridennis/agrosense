// app/dashboard/components/owner/widgets/QuickActionsWidget.tsx
"use client";

import Link from "next/link";
import { Droplet, FileText, HeartPulse, Syringe, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIONS = [
  {
    id: "feed",
    label: "Record Feed",
    icon: Droplet,
    color:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15",
    href: "/dashboard/records/feed",
  },
  {
    id: "vaccine",
    label: "Add Vaccine",
    icon: Syringe,
    color:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/15",
    href: "/dashboard/vaccinations/new",
  },
  {
    id: "mortality",
    label: "Log Mortality",
    icon: HeartPulse,
    color:
      "bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15",
    href: "/dashboard/records/mortality",
  },
  {
    id: "report",
    label: "New Report",
    icon: FileText,
    color:
      "bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/15",
    href: "/dashboard/reports/new",
  },
];

export function QuickActionsWidget() {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
          <Zap className="h-[18px] w-[18px] text-primary" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          Quick Actions
        </h3>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.id}
              href={action.href}
              className={cn(
                "group flex flex-col items-center gap-2 rounded-xl p-4 text-center transition-all duration-200 hover:scale-[1.02]",
                action.color,
              )}
            >
              <Icon className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
              <span className="text-xs font-medium">{action.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}