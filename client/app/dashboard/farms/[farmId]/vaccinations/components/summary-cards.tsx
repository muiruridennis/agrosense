"use client";

import { Card } from "@/components/ui/card";
import { AlertCircle, Clock, AlertTriangle, Calendar } from "lucide-react";

interface SummaryCardsProps {
  overdue: number;
  dueToday: number;
  missed: number;
  upcoming: number;
}

export function SummaryCards({
  overdue,
  dueToday,
  missed,
  upcoming,
}: SummaryCardsProps) {
  const cards = [
    {
      label: "Overdue",
      count: overdue,
      icon: AlertCircle,
      bg: "bg-rose-100",
      color: "text-rose-600",
      highlight: overdue > 0,
    },
    {
      label: "Due today",
      count: dueToday,
      icon: Clock,
      bg: "bg-amber-100",
      color: "text-amber-600",
      highlight: dueToday > 0,
    },
    {
      label: "Missed",
      count: missed,
      icon: AlertTriangle,
      bg: "bg-orange-100",
      color: "text-orange-600",
      highlight: missed > 0,
    },
    {
      label: "Upcoming",
      count: upcoming,
      icon: Calendar,
      bg: "bg-blue-100",
      color: "text-blue-600",
      highlight: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="p-4">
          <div
            className={`inline-flex rounded-md ${card.bg} p-2`}
          >
            <card.icon className={`h-4 w-4 ${card.color}`} />
          </div>
          <p className="mt-3 text-xs font-medium text-muted-foreground">
            {card.label}
          </p>
          <p
            className={`text-2xl font-bold tabular-nums ${
              card.highlight && card.count > 0
                ? card.color
                : "text-foreground"
            }`}
          >
            {card.count}
          </p>
        </Card>
      ))}
    </div>
  );
}