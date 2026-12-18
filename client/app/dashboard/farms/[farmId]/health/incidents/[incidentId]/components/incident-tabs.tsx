"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Clock, ListTodo, Pill, FileText } from "lucide-react";

export type IncidentTab = "timeline" | "tasks" | "treatments" | "notes";

interface IncidentTabsProps {
  counts: {
    timeline: number;
    tasks: { open: number; total: number };
    treatments: { active: number; total: number };
  };
  children: {
    timeline: React.ReactNode;
    tasks: React.ReactNode;
    treatments: React.ReactNode;
    notes: React.ReactNode;
  };
}

export function IncidentTabs({ counts, children }: IncidentTabsProps) {
  const [tab, setTab] = useState<IncidentTab>("timeline");

  const tabs: Array<{ id: IncidentTab; label: string; icon: typeof Clock; badge?: string }> = [
    {
      id: "timeline",
      label: "Timeline",
      icon: Clock,
      badge: counts.timeline > 0 ? String(counts.timeline) : undefined,
    },
    {
      id: "tasks",
      label: "Tasks",
      icon: ListTodo,
      badge:
        counts.tasks.open > 0
          ? `${counts.tasks.open}/${counts.tasks.total}`
          : counts.tasks.total > 0
            ? String(counts.tasks.total)
            : undefined,
    },
    {
      id: "treatments",
      label: "Treatments",
      icon: Pill,
      badge:
        counts.treatments.active > 0
          ? `${counts.treatments.active} active`
          : counts.treatments.total > 0
            ? String(counts.treatments.total)
            : undefined,
    },
    { id: "notes", label: "Add note", icon: FileText },
  ];

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden p-0">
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
                {t.badge && (
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="p-5">
          {tab === "timeline" && children.timeline}
          {tab === "tasks" && children.tasks}
          {tab === "treatments" && children.treatments}
          {tab === "notes" && children.notes}
        </div>
      </Card>
    </div>
  );
}