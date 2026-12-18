// app/dashboard/insights/components/HandledSection.tsx
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ScopedInsight } from "@/types/insight";
import { SEVERITY, formatActionDate } from "./insight-ui";

interface Props {
  insights: ScopedInsight[];
  onOpen: (insight: ScopedInsight) => void;
}

export function HandledSection({ insights, onOpen }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-3 text-left transition-colors hover:bg-background-subtle/40"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            Handled
          </span>
          <span className="text-xs tabular-nums text-foreground-subtle">
            {insights.length}
          </span>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-foreground-subtle" />
        ) : (
          <ChevronDown className="h-4 w-4 text-foreground-subtle" />
        )}
      </button>

      {open && (
        <ul className="divide-y divide-border border-t border-border">
          {insights.map((insight) => {
            const sev = SEVERITY[insight.severity];
            return (
              <li key={insight.id}>
                <button
                  type="button"
                  onClick={() => onOpen(insight)}
                  className="flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-background-subtle/30"
                >
                  <span
                    className={cn(
                      "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                      sev.dot,
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground-muted">
                      {insight.title}
                    </p>
                    <p className="mt-0.5 text-xs text-foreground-subtle">
                      {statusLine(insight)}
                    </p>
                    {insight.action?.note && (
                      <p className="mt-1 text-xs italic text-foreground-subtle">
                        &ldquo;{insight.action.note}&rdquo;
                      </p>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function statusLine(insight: ScopedInsight): string {
  const parts: string[] = [];

  if (insight.status === "resolved") parts.push("Resolved");
  else if (insight.status === "acknowledged") parts.push("Later");
  else if (insight.status === "dismissed") parts.push("Not real");

  if (insight.action?.takenBy.fullName) {
    parts.push(`by ${insight.action.takenBy.fullName}`);
  }
  if (insight.action?.takenAt) {
    parts.push(formatActionDate(insight.action.takenAt));
  }
  if (insight.status === "acknowledged") parts.push("returns in 7 days");
  else if (insight.status === "dismissed") parts.push("returns in 14 days");

  return parts.join(" · ");
}