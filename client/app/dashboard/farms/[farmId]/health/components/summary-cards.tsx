"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { AlertCircle, AlertTriangle, Info, Pill, ChevronRight } from "lucide-react";

// components/health/summary-cards.tsx

interface SummaryCardsProps {
  farmId: string;
  counts: { urgent: number; warning: number; info: number; total: number };
  shadowCounts: { urgent: number; warning: number; info: number; total: number };
  withdrawalsCount: number;
}

export function SummaryCards({ farmId, counts, shadowCounts, withdrawalsCount }: SummaryCardsProps) {
  const router = useRouter();
  const base = `/dashboard/farms/${farmId}/health`;

  const cards = [
    {
      label: "Urgent",
      count: counts?.urgent,
      shadow: shadowCounts?.urgent,
      icon: AlertCircle,
      iconBg: "bg-rose-100",
      iconColor: "text-rose-600",
      href: `${base}/alerts?severity=urgent&status=active`,
    },
    {
      label: "Warning",
      count: counts?.warning,
      shadow: shadowCounts?.warning,
      icon: AlertTriangle,
      iconBg: "bg-amber-100",
      iconColor: "text-amber-600",
      href: `${base}/alerts?severity=warning&status=active`,
    },
    {
      label: "Info",
      count: counts?.info,
      shadow: shadowCounts?.info,
      icon: Info,
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
      href: `${base}/alerts?severity=info&status=active`,
    },
    {
      label: "Withdrawals",
      count: withdrawalsCount,
      shadow: 0,
      icon: Pill,
      iconBg: "bg-orange-100",
      iconColor: "text-orange-600",
      href: `${base}/treatments?status=active`,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {cards.map((card) => (
        <Card
          key={card.label}
          className="group cursor-pointer p-5 transition-colors hover:border-primary/40"
          onClick={() => router.push(card.href)}
        >
          <div className="flex items-start justify-between">
            <div className={`rounded-md ${card.iconBg} p-2`}>
              <card.icon className={`h-4 w-4 ${card.iconColor}`} />
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <p className="mt-3 text-xs font-medium text-muted-foreground">
            {card.label}
          </p>
          <p className="text-2xl font-bold tabular-nums">{card.count}</p>
          {card.shadow > 0 && (
            <p className="mt-0.5 text-[11px] font-medium text-indigo-600">
              {card.shadow} in shadow
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}