// app/dashboard/insights/components/SummaryTiles.tsx
"use client";

import { AlertTriangle, FileWarning, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  attention: number;
  watch: number;
  records: number;
}

export function SummaryTiles({ attention, watch, records }: Props) {
  const tiles = [
    {
      key: "attention",
      icon: AlertTriangle,
      count: attention,
      label: "Need your attention",
      tone: "danger" as const,
    },
    {
      key: "watch",
      icon: Eye,
      count: watch,
      label: "Worth keeping an eye on",
      tone: "warning" as const,
    },
    {
      key: "records",
      icon: FileWarning,
      count: records,
      label: "Record issue",
      tone: "info" as const,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        const active = tile.count > 0;
        const tone = toneClasses(tile.tone, active);
        return (
          <div
            key={tile.key}
            className={cn(
              "flex items-center gap-3 rounded-lg border px-4 py-3",
              tone.wrapper,
            )}
          >
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                tone.iconBg,
              )}
            >
              <Icon
                className={cn("h-4 w-4", tone.iconTone)}
                strokeWidth={2}
                aria-hidden
              />
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-2xl font-semibold tabular-nums leading-none",
                  tone.count,
                )}
              >
                {tile.count}
              </p>
              <p className="mt-1 truncate text-xs text-foreground-muted">
                {tile.label}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function toneClasses(
  tone: "danger" | "warning" | "info",
  active: boolean,
) {
  if (!active) {
    return {
      wrapper: "border-border bg-card",
      iconBg: "bg-background-subtle",
      iconTone: "text-foreground-subtle",
      count: "text-foreground-muted",
    };
  }
  switch (tone) {
    case "danger":
      return {
        wrapper: "border-danger/30 bg-danger-bg/40",
        iconBg: "bg-danger-bg",
        iconTone: "text-danger",
        count: "text-danger",
      };
    case "warning":
      return {
        wrapper: "border-warning/30 bg-warning-bg/40",
        iconBg: "bg-warning-bg",
        iconTone: "text-warning",
        count: "text-warning",
      };
    case "info":
      return {
        wrapper: "border-info/30 bg-info-bg/40",
        iconBg: "bg-info-bg",
        iconTone: "text-info",
        count: "text-info",
      };
  }
}