"use client";

import { useState } from "react";
import { Calendar, Syringe } from "lucide-react";

export type VaccinationTabId = "schedules" | "records";

interface VaccinationTabsProps {
  schedulesCount: number;
  recordsCount: number;
  children: {
    schedules: React.ReactNode;
    records: React.ReactNode;
  };
}

export function VaccinationTabs({
  schedulesCount,
  recordsCount,
  children,
}: VaccinationTabsProps) {
  const [tab, setTab] = useState<VaccinationTabId>("schedules");

  const tabs = [
    {
      id: "schedules" as const,
      label: "Schedules",
      icon: Calendar,
      count: schedulesCount,
    },
    {
      id: "records" as const,
      label: "Records",
      icon: Syringe,
      count: recordsCount,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex overflow-x-auto border-b">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === "schedules" && children.schedules}
      {tab === "records" && children.records}
    </div>
  );
}