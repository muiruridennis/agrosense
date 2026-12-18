// app/dashboard/insights/components/BriefingEmpty.tsx
"use client";

import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export type EmptyKind = "clear" | "stale" | "insufficient";

interface Props {
  kind: EmptyKind;
  /** For "stale": how many flocks are behind. */
  staleCount?: number;
  /** For "insufficient": how many flocks lack history. */
  insufficientCount?: number;
  /** Number of flocks checked — used in the clear state. */
  flockCount: number;
  /** Last evaluation time, pre-formatted. */
  lastEvaluated: string | null;
}

export function BriefingEmpty({
  kind,
  staleCount = 0,
  insufficientCount = 0,
  flockCount,
  lastEvaluated,
}: Props) {
  const config = emptyConfig(kind, {
    staleCount,
    insufficientCount,
    flockCount,
    lastEvaluated,
  });

  const Icon = config.icon;

  return (
    <div
      className={cn(
        "rounded-lg border px-5 py-6",
        config.wrapper,
      )}
    >
      <div className="flex items-start gap-4">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
            config.iconBg,
          )}
        >
          <Icon className={cn("h-4 w-4", config.iconTone)} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-foreground">
            {config.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-foreground-muted">
            {config.body}
          </p>
        </div>
      </div>
    </div>
  );
}

function emptyConfig(
  kind: EmptyKind,
  ctx: {
    staleCount: number;
    insufficientCount: number;
    flockCount: number;
    lastEvaluated: string | null;
  },
) {
  switch (kind) {
    case "clear":
      return {
        icon: CheckCircle2,
        wrapper: "border-success/30 bg-success-bg/40",
        iconBg: "bg-success-bg",
        iconTone: "text-success",
        title: "Nothing needs you today",
        body: [
          ctx.flockCount > 0
            ? `Checked ${ctx.flockCount} ${
                ctx.flockCount === 1 ? "flock" : "flocks"
              }`
            : null,
          ctx.lastEvaluated,
        ]
          .filter(Boolean)
          .join(" · ")
          ? `${
              ctx.flockCount > 0
                ? `Checked ${ctx.flockCount} ${
                    ctx.flockCount === 1 ? "flock" : "flocks"
                  }`
                : ""
            }${
              ctx.flockCount > 0 && ctx.lastEvaluated ? ". " : ""
            }${
              ctx.lastEvaluated
                ? `Last checked ${ctx.lastEvaluated}.`
                : ""
            } New findings appear here as records come in.`
          : "New findings appear here as records come in.",
      };

    case "stale":
      return {
        icon: AlertCircle,
        wrapper: "border-warning/40 bg-warning-bg/40",
        iconBg: "bg-warning-bg",
        iconTone: "text-warning",
        title: "No open findings — but some records are behind",
        body:
          ctx.staleCount === 1
            ? "One flock hasn't reported for at least two days. Its records need to be logged before AgroSense can be confident nothing is wrong."
            : `${ctx.staleCount} flocks haven't reported for at least two days. Their records need to be logged before AgroSense can be confident nothing is wrong.`,
      };

    case "insufficient":
      return {
        icon: Clock,
        wrapper: "border-border bg-background-subtle/60",
        iconBg: "bg-background-subtle",
        iconTone: "text-foreground-muted",
        title: "Not enough history yet",
        body:
          ctx.insufficientCount === 1
            ? "One flock doesn't have enough records for AgroSense to compare against. Keep logging daily — findings will start in about a week."
            : `${ctx.insufficientCount} flocks don't have enough records for AgroSense to compare against. Keep logging daily — findings will start in about a week.`,
      };
  }
}