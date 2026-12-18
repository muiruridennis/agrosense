// app/dashboard/insights/components/FindingDrawer.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import type { ScopedInsight } from "@/types/insight";
import {
  useAcknowledgeInsight,
  useDismissInsight,
  useResolveInsight,
} from "@/lib/hooks/useInsightActions";
import { cn } from "@/lib/utils";
import {
  CONFIDENCE_LABEL,
  SEVERITY,
  categoryLabel,
  evidenceCopy,
  flockLabel,
  formatChange,
  formatDataDate,
  humanMetric,
} from "./insight-ui";

interface Props {
  insight: ScopedInsight | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function FindingDrawer({
  insight,
  open,
  onOpenChange,
  farmId,
}: Props) {
  const [note, setNote] = useState("");
  const acknowledge = useAcknowledgeInsight();
  const dismiss = useDismissInsight();
  const resolve = useResolveInsight();

  const pending =
    acknowledge.isPending || dismiss.isPending || resolve.isPending;

  // Reset the note whenever the drawer opens on a new insight.
  useEffect(() => {
    if (open) setNote("");
  }, [open, insight?.id]);

  if (!insight) return null;

  const sev = SEVERITY[insight.severity];
  const r = insight.reading;
  const flock = flockLabel(insight);
  const basis = evidenceCopy(insight.evidence.basis);

  const act = (
    mutation: ReturnType<typeof useResolveInsight>,
  ) => {
    mutation.mutate(
      {
        farmId,
        flockId: insight.flock.id,
        insightId: insight.id,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          setNote("");
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-lg"
      >
        {/* Header */}
        <SheetHeader className="space-y-2 border-b border-border px-5 py-4 text-left">
          <div className="flex items-center gap-2">
            <span
              className={cn("h-2 w-2 rounded-full", sev.dot)}
              aria-hidden
            />
            <span
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                sev.text,
              )}
            >
              {sev.label}
            </span>
            <span className="text-xs text-foreground-subtle">
              · {categoryLabel(insight.category)}
            </span>
          </div>
          <SheetTitle className="text-left text-base font-semibold leading-snug text-foreground">
            {insight.title}
          </SheetTitle>
          <SheetDescription className="text-left text-xs text-foreground-subtle">
            {flock}
            {insight.dataThrough && (
              <> · records through {formatDataDate(insight.dataThrough)}</>
            )}
          </SheetDescription>
        </SheetHeader>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <Section label="The finding">
            <p className="text-sm leading-relaxed text-foreground">
              {insight.description}
            </p>
          </Section>

          {insight.interpretation && (
            <Section label="Why it matters">
              <p className="text-sm leading-relaxed text-foreground-muted">
                {insight.interpretation}
              </p>
            </Section>
          )}

          {insight.suggestedFocus && (
            <Section label="What to check">
              <p className="text-sm leading-relaxed text-foreground">
                {insight.suggestedFocus}
              </p>
            </Section>
          )}

          {(r.observed != null ||
            r.expected != null ||
            r.deviationPct != null ||
            r.previous != null) && (
            <Section label="The numbers">
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
                {humanMetric(r.metric) && (
                  <>
                    <dt className="text-foreground-subtle">Metric</dt>
                    <dd className="text-foreground">
                      {humanMetric(r.metric)}
                    </dd>
                  </>
                )}
                {r.observed != null && (
                  <>
                    <dt className="text-foreground-subtle">Observed</dt>
                    <dd className="tabular-nums text-foreground">
                      {r.observed}
                    </dd>
                  </>
                )}
                {r.expected != null && (
                  <>
                    <dt className="text-foreground-subtle">Expected</dt>
                    <dd className="tabular-nums text-foreground">
                      {r.expected}
                    </dd>
                  </>
                )}
                {r.expectedRange && (
                  <>
                    <dt className="text-foreground-subtle">Range</dt>
                    <dd className="tabular-nums text-foreground">
                      {r.expectedRange.min} – {r.expectedRange.max}
                    </dd>
                  </>
                )}
                {r.previous != null && (
                  <>
                    <dt className="text-foreground-subtle">Previous</dt>
                    <dd className="tabular-nums text-foreground">
                      {r.previous}
                    </dd>
                  </>
                )}
                {r.deviationPct != null && (
                  <>
                    <dt className="text-foreground-subtle">Change</dt>
                    <dd
                      className={cn(
                        "tabular-nums font-medium",
                        r.deviationPct < 0 ? "text-danger" : "text-foreground",
                      )}
                    >
                      {formatChange(r.deviationPct)}
                    </dd>
                  </>
                )}
              </dl>

              {basis && (
                <p className="mt-3 text-xs leading-relaxed text-foreground-subtle">
                  {basis}
                </p>
              )}
              <p className="mt-1 text-xs text-foreground-subtle">
                {CONFIDENCE_LABEL[insight.evidence.strength]}.
              </p>
            </Section>
          )}

          <Link
            href={`/dashboard/farms/${insight.farm.id}/flocks/${insight.flock.id}`}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background-subtle/60 px-4 py-3 transition-colors hover:border-input hover:bg-background-subtle"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                Go to {flock}
              </p>
              <p className="mt-0.5 text-xs text-foreground-subtle">
                Inspect records, log a new entry, follow up.
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-foreground-subtle" />
          </Link>

          <Section label="Add a note (optional)">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="What did you find? A short note helps you remember."
              className={cn(
                "w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground",
                "placeholder:text-foreground-subtle",
                "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
              )}
            />
            <p className="mt-1 text-xs tabular-nums text-foreground-subtle">
              {note.length} / 500
            </p>
          </Section>
        </div>

        {/* Footer — the three actions */}
        <SheetFooter className="flex-row items-center justify-between gap-2 border-t border-border bg-background-subtle/40 px-4 py-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => act(dismiss)}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium text-foreground-muted",
              "transition-colors hover:bg-background-subtle disabled:opacity-50",
            )}
          >
            Not real
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => act(acknowledge)}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium text-foreground-muted",
                "transition-colors hover:bg-background-subtle disabled:opacity-50",
              )}
            >
              Later
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => act(resolve)}
              className={cn(
                "rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground",
                "transition-colors hover:opacity-90 disabled:opacity-50",
              )}
            >
              {resolve.isPending ? "Resolving…" : "Resolve"}
            </button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
        {label}
      </h3>
      {children}
    </section>
  );
}