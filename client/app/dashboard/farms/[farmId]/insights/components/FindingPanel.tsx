// app/dashboard/insights/components/FindingPanel.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Info, X } from "lucide-react";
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
  houseLabel,
  humanMetric,
  relativeDataDate,
} from "./insight-ui";

interface Props {
  insight: ScopedInsight;
  onClose: () => void;
  mobile?: boolean;
}

export function FindingPanel({ insight, onClose, mobile }: Props) {
  const [note, setNote] = useState("");
  const acknowledge = useAcknowledgeInsight();
  const dismiss = useDismissInsight();
  const resolve = useResolveInsight();

  const pending =
    acknowledge.isPending || dismiss.isPending || resolve.isPending;

  useEffect(() => {
    setNote("");
  }, [insight.id]);

  const sev = SEVERITY[insight.severity];
  const flock = flockLabel(insight);
  const house = houseLabel(insight.house.id);
  const farmName = insight.farmName ?? insight.farm.name ?? "Farm";
  const basis = evidenceCopy(insight.evidence.basis);
  const r = insight.reading;

  const locationParts = [farmName, house, flock].filter(Boolean);
  const isRecordGap = insight.concern === "data-quality";

  const act = (mutation: ReturnType<typeof useResolveInsight>) => {
    mutation.mutate(
      {
        farmId: insight.farm.id,
        flockId: insight.flock.id,
        insightId: insight.id,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          setNote("");
          onClose();
        },
      },
    );
  };

  return (
    <article
      className={cn(
        "card overflow-hidden",
        mobile && "rounded-none border-x-0 border-t-0",
      )}
    >
      {/* Header */}
      <header className="space-y-3 border-b border-border px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {isRecordGap ? (
              <span className="inline-flex items-center rounded-full bg-info-bg px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-info">
                Record issue
              </span>
            ) : (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                  sev.pill,
                )}
              >
                {sev.label}
              </span>
            )}
            <span className="text-xs text-foreground-subtle">
              {categoryLabel(insight.category)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded p-1 text-foreground-subtle transition-colors hover:bg-background-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="text-xl font-semibold leading-snug tracking-[-0.01em] text-foreground">
          {insight.title}
        </h2>

        <p className="text-xs text-foreground-subtle">
          {locationParts.join(" · ")}
        </p>

        {/* Three inline pills: Data / Confidence / Status */}
        <dl className="grid grid-cols-3 gap-2 pt-1">
          <PillCell
            label="Data"
            value={
              insight.dataThrough ? relativeDataDate(insight.dataThrough) : "—"
            }
          />
          <PillCell
            label="Confidence"
            value={
              insight.evidence.strength === "strong"
                ? "High"
                : insight.evidence.strength === "moderate"
                  ? "Medium"
                  : "Low"
            }
          />
          <PillCell
            label="Status"
            value={insight.status === "acknowledged" ? "Acknowledged" : "Open"}
          />{" "}
        </dl>
      </header>

      {/* Body */}
      <div className="space-y-5 px-5 py-5">
        <Section title="What we detected">
          <p className="text-sm leading-relaxed text-foreground">
            {insight.description}
          </p>
        </Section>

        {insight.interpretation && (
          <Section title="Why it matters">
            <p className="text-sm leading-relaxed text-foreground-muted">
              {insight.interpretation}
            </p>
          </Section>
        )}

        {insight.suggestedFocus && (
          <Section title="What to check next">
            <NumberedFocus text={insight.suggestedFocus} />
          </Section>
        )}

        <SignalCallout />

        {/* Related reading — single link */}
        <Link
          href={`/dashboard/farms/${insight.farm.id}/flocks/${insight.flock.id}`}
          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background-subtle/50 px-4 py-3 transition-colors hover:border-input hover:bg-background-subtle"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              View {flock} records
            </p>
            <p className="mt-0.5 text-xs text-foreground-subtle">
              See the entries behind this finding
            </p>
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-foreground-subtle" />
        </Link>

        {/* Note */}
        <Section title="Optional note">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Add a note…"
            className={cn(
              "w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground",
              "placeholder:text-foreground-subtle",
              "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
            )}
          />
          <p className="mt-1 text-right text-xs tabular-nums text-foreground-subtle">
            {note.length}/500
          </p>
        </Section>

        {/* The numbers — last, for those who want them */}
        {(r.observed != null ||
          r.expected != null ||
          r.deviationPct != null ||
          r.previous != null) && (
          <details className="group rounded-lg border border-border bg-background-subtle/30">
            <summary className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
              <span>The numbers</span>
              <span className="text-foreground-subtle transition-transform group-open:rotate-180">
                ▾
              </span>
            </summary>
            <div className="border-t border-border px-4 py-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
                {humanMetric(r.metric) && (
                  <>
                    <dt className="text-foreground-subtle">Metric</dt>
                    <dd className="text-foreground">{humanMetric(r.metric)}</dd>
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
            </div>
          </details>
        )}
      </div>

      {/* Footer — actions */}
      <footer className="border-t border-border bg-background-subtle/40 px-5 py-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => act(dismiss)}
            className="text-xs font-medium text-foreground-subtle underline-offset-2 hover:text-foreground hover:underline disabled:opacity-50"
          >
            Not real for this flock
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => act(acknowledge)}
              className={cn(
                "rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground",
                "transition-colors hover:bg-background-subtle disabled:opacity-50",
              )}
            >
              Mark as acknowledged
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
        </div>
      </footer>
    </article>
  );
}

/* ── Helpers ─────────────────────────────────────────────── */

function PillCell({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "primary";
}) {
  return (
    <div className="rounded-md border border-border bg-background-subtle/40 px-3 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-wide text-foreground-subtle">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 text-sm font-semibold tabular-nums",
          tone === "primary" ? "text-primary-text" : "text-foreground",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * "What to check next" content arrives as a single string from the
 * backend. We split on sentence boundaries and render as a numbered
 * list when there are multiple steps. One step renders as a paragraph.
 */
function NumberedFocus({ text }: { text: string }) {
  const steps = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (steps.length <= 1) {
    return <p className="text-sm leading-relaxed text-foreground">{text}</p>;
  }

  return (
    <ol className="space-y-2.5">
      {steps.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span
            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary-text"
            aria-hidden
          >
            {i + 1}
          </span>
          <p className="text-sm leading-relaxed text-foreground">{step}</p>
        </li>
      ))}
    </ol>
  );
}

function SignalCallout() {
  return (
    <div className="flex items-start gap-2.5 rounded-md border border-info/20 bg-info-bg/40 px-3.5 py-3">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden />
      <p className="text-xs leading-relaxed text-foreground-muted">
        This is a signal, not a diagnosis. The cause can only be confirmed
        through on-farm checks.
      </p>
    </div>
  );
}
