"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  AlertCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";
import type { FarmVaccinationOverview } from "@/lib/hooks/vaccinations/use-farm-vaccination-overview";

const URGENCY_CONFIG = {
  overdue: {
    icon: AlertCircle,
    color: "text-rose-600",
    bg: "bg-rose-50",
    label: "Overdue",
  },
  today: {
    icon: Clock,
    color: "text-amber-600",
    bg: "bg-amber-50",
    label: "Due today",
  },
  missed: {
    icon: AlertTriangle,
    color: "text-orange-600",
    bg: "bg-orange-50",
    label: "Missed",
  },
} as const;

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function urgencyText(urgency: "overdue" | "today" | "missed", days: number): string {
  if (urgency === "today") return "due today";
  if (days === 0) return "today";
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} ${urgency}`;
  return urgency;
}

interface NeedsActionSectionProps {
  farmId: string;
  items: FarmVaccinationOverview["needsAttention"];
  isLoading: boolean;
}

export function NeedsActionSection({
  farmId,
  items,
  isLoading,
}: NeedsActionSectionProps) {
  const router = useRouter();

  if (isLoading) {
    return null;
  }

  if (items.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-medium">All caught up</p>
        <p className="mt-1 text-xs text-muted-foreground">
          No overdue, due-today, or missed vaccinations.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b bg-muted/30 px-4 py-2.5">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
          Needs attention
          <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] text-background tabular-nums">
            {items.length}
          </span>
        </h2>
      </div>
      <div>
        {items.map((item) => {
          const config = URGENCY_CONFIG[item.urgency];
          const Icon = config.icon;
          return (
            <button
              key={`${item.flockId}-${item.schedule.id}`}
              type="button"
              onClick={() =>
                router.push(
                  `/dashboard/farms/${farmId}/flocks/${item.flockId}/vaccinations`,
                )
              }
              className="group flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-muted/40"
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${config.bg}`}
              >
                <Icon className={`h-4 w-4 ${config.color}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <p className="truncate text-sm font-medium">
                    {item.flockName}
                  </p>
                  <span className="text-xs text-muted-foreground">·</span>
                  <p className="truncate text-sm">
                    {item.schedule.vaccineName}
                  </p>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  <span className={`font-medium ${config.color}`}>
                    {urgencyText(item.urgency, item.daysDelta)}
                  </span>
                  <span className="mx-1.5">·</span>
                  scheduled {formatDate(item.schedule.scheduledDate)}
                  <span className="mx-1.5">·</span>
                  <span className="tabular-nums">
                    {item.schedule.vaccinatedBirds.toLocaleString()}/
                    {item.schedule.targetBirds.toLocaleString()} birds
                  </span>
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="shrink-0 text-muted-foreground group-hover:text-foreground"
                tabIndex={-1}
              >
                Open
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </button>
          );
        })}
      </div>
    </Card>
  );
}