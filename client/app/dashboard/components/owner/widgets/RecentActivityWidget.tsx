// app/dashboard/components/owner/widgets/RecentActivityWidget.tsx
"use client";

import Link from "next/link";
import { Clock, Droplet, Egg, HeartPulse, Syringe } from "lucide-react";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  icon: React.ElementType;
  title: string;
  time: string;
  color: string;
}

const ACTIVITIES: Activity[] = [
  {
    id: "act-1",
    icon: Egg,
    title: "Eggs collected - House 1",
    time: "2 hours ago",
    color: "text-amber-500 bg-amber-500/10",
  },
  {
    id: "act-2",
    icon: Droplet,
    title: "Feed added - House 3",
    time: "4 hours ago",
    color: "text-emerald-500 bg-emerald-500/10",
  },
  {
    id: "act-3",
    icon: Syringe,
    title: "Birds vaccinated - Flock 2",
    time: "6 hours ago",
    color: "text-blue-500 bg-blue-500/10",
  },
  {
    id: "act-4",
    icon: HeartPulse,
    title: "Mortality updated - House 2",
    time: "8 hours ago",
    color: "text-rose-500 bg-rose-500/10",
  },
];

export function RecentActivityWidget() {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Clock className="h-[18px] w-[18px] text-primary" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            Recent Activity
          </h3>
        </div>
        <Link
          href="/dashboard/activity"
          className="text-xs font-medium text-primary transition-colors hover:text-primary/80"
        >
          View all
        </Link>
      </div>

      <div className="mt-4 space-y-4">
        {ACTIVITIES.map((activity, index) => {
          const Icon = activity.icon;
          const isLast = index === ACTIVITIES.length - 1;

          return (
            <div key={activity.id} className="relative flex items-start gap-3">
              {!isLast && (
                <div className="absolute left-[18px] top-9 h-[calc(100%+16px)] w-px bg-border" />
              )}

              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                  activity.color,
                )}
              >
                <Icon className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-xs font-medium text-foreground">
                  {activity.title}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {activity.time}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}