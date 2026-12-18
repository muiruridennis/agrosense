// app/dashboard/components/portfolio/AttentionPanel.tsx
//
// What needs attention, and why. Replaces the single-item hero and the
// separate data-gaps card with one panel and two lanes:
//
//   Needs action  – real events, warnings, suspected issues, money exposure
//   Data gaps     – records that are missing, so some statuses can't be trusted
//
// Rules:
//   - Severity (how urgent) and kind (what sort of thing) are shown separately.
//   - "All clear" never hides gaps: no action signals is not the same as fine.
//   - Only signals with a real detection time show "Detected …"; the backend
//     stamps others with the request time, which would read as "just now".
//   - Every item says where to go to fix it, with a source-specific label.
//   - Container colour does not change with severity; only the dot does, so
//     one critical item cannot make every card look like an emergency.

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import type {
  PortfolioResponse,
  PortfolioSignal,
  PortfolioUnavailableSection,
} from "@/types/portfolio";
import {
  REASON_META,
  SOURCE_CTA,
  signalHref,
  signalTimeLabel,
} from "@/lib/dashboard/reasons";
import { plural } from "@/lib/dashboard/format";
import { formatDay } from "@/lib/dashboard/dates";

import { Panel } from "./Panel";
import { UnderlineTabs } from "./UnderlineTabs";

const VISIBLE = 4;

type Lane = "needs_action" | "data_gap";

const SEVERITY_LABEL: Record<PortfolioSignal["severity"], string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const SEVERITY_COLOR: Record<PortfolioSignal["severity"], string> = {
  critical: "text-danger",
  high: "text-warning",
  medium: "text-info",
  low: "text-foreground-subtle",
};

const CHECK_LABEL: Partial<Record<PortfolioUnavailableSection, string>> = {
  insights: "insights",
  health: "health alerts",
  inventory: "stock",
  finance: "finance",
  records: "records",
};

const SEVERITY_RANK: Record<PortfolioSignal["severity"], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/** An unresolved health event this old is no longer "medium". */
const ESCALATE_AFTER_DAYS = 7;

function ageInDays(iso: string, nowIso: string): number | null {
  const then = Date.parse(iso);
  const now = Date.parse(nowIso);
  if (Number.isNaN(then) || Number.isNaN(now)) return null;
  return Math.floor((now - then) / 86_400_000);
}

function effectiveSeverity(
  signal: PortfolioSignal,
  nowIso: string,
): { severity: PortfolioSignal["severity"]; escalated: boolean } {
  const lowish = signal.severity === "medium" || signal.severity === "low";
  if (signal.source === "health" && signal.reason === "real_event" && lowish) {
    const age = ageInDays(signal.detectedAt, nowIso);
    if (age !== null && age >= ESCALATE_AFTER_DAYS) {
      return { severity: "high", escalated: true };
    }
  }
  return { severity: signal.severity, escalated: false };
}

function SeverityDot({
  signal,
  severity,
}: {
  signal: PortfolioSignal;
  severity: PortfolioSignal["severity"];
}) {
  const missing = REASON_META[signal.reason].kind === "missing";

  return (
    <span className="mt-1.5 shrink-0">
      <span
        aria-hidden
        className={cn(
          "block size-2.5 rounded-full",
          SEVERITY_COLOR[severity],
          // Hollow = something is missing, not something that happened.
          missing ? "border-2 border-current" : "bg-current",
        )}
      />
      <span className="sr-only">
        {SEVERITY_LABEL[severity]} severity
      </span>
    </span>
  );
}

function SignalRow({
  signal,
  nowIso,
}: {
  signal: PortfolioSignal;
  nowIso: string;
}) {
  const meta = REASON_META[signal.reason];
  const { severity, escalated } = effectiveSeverity(signal, nowIso);
  const time = signalTimeLabel(signal, nowIso);
  const context = signal.flockName
    ? `${signal.farmName} · ${signal.flockName}`
    : signal.farmName;

  return (
    <li>
      <Link
        href={signalHref(signal)}
        className={cn(
          "group block rounded-md px-3 py-3 transition-colors hover:bg-background-subtle",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <div className="flex items-start gap-3">
          <SeverityDot signal={signal} severity={severity} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={cn("text-xs font-semibold", SEVERITY_COLOR[severity])}>
                {SEVERITY_LABEL[severity]}
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground-muted">
                {meta.label}
              </span>
              <span className="truncate text-xs text-foreground-muted">
                {context}
              </span>
            </div>

            <p className="mt-1.5 text-sm font-medium leading-snug text-foreground">
              {signal.title}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-foreground-muted">
              {signal.description}
            </p>

            <div className="mt-2 flex items-center justify-between gap-3 text-xs">
              <span className="text-foreground-muted">
                {[time, escalated ? "open 7+ days, escalated" : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-medium text-primary-text">
                {SOURCE_CTA[signal.source]}
                <ArrowRight
                  className="size-3 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}

function EmptyLane({
  lane,
  otherCount,
  asOfDate,
}: {
  lane: Lane;
  otherCount: number;
  asOfDate: string;
}) {
  const isAction = lane === "needs_action";

  return (
    <div className="flex items-start gap-3 rounded-md bg-success-bg/50 p-4">
      <CheckCircle2
        className="mt-0.5 size-4 shrink-0 text-success"
        aria-hidden
      />
      <div>
        <p className="text-sm font-medium text-foreground">
          {isAction ? "Nothing needs action" : "All flocks logging"}
        </p>
        <p className="mt-0.5 text-xs text-foreground-muted">
          {isAction
            ? otherCount > 0
              ? `${plural(otherCount, "flock")} still missing records, so this may not be the full picture. See Data gaps.`
              : "No open signals across the farms you can see."
            : `Records are up to date as of ${formatDay(asOfDate)}.`}
        </p>
      </div>
    </div>
  );
}

export function AttentionPanel({ data }: { data: PortfolioResponse }) {
  const { needsAction, dataGaps } = data;

  const [lane, setLane] = useState<Lane>(
    needsAction.totalCount > 0 || dataGaps.totalCount === 0
      ? "needs_action"
      : "data_gap",
  );
  const [expanded, setExpanded] = useState(false);

  const active = lane === "needs_action" ? needsAction : dataGaps;
  const otherCount =
    lane === "needs_action" ? dataGaps.totalCount : needsAction.totalCount;
  // Most urgent first. Sort is stable, so equal severity keeps the backend order.
  const ranked = [...active.items].sort(
    (x, y) =>
      SEVERITY_RANK[effectiveSeverity(x, data.generatedAt).severity] -
      SEVERITY_RANK[effectiveSeverity(y, data.generatedAt).severity],
  );
  const shown = expanded ? ranked : ranked.slice(0, VISIBLE);
  const hiddenLoaded = active.items.length - shown.length;
  const notLoaded = active.totalCount - active.items.length;

  const failedChecks = data.unavailable
    .map((section) => CHECK_LABEL[section])
    .filter((label): label is string => Boolean(label));

  return (
    <Panel
      id="attention"
      title="Attention"
      question="What needs me, and what can't I trust yet?"
    >
      <UnderlineTabs
        label="Attention lane"
        value={lane}
        onChange={(next) => {
          setLane(next);
          setExpanded(false);
        }}
        className="mb-1"
        options={[
          {
            value: "needs_action",
            label: "Needs action",
            count: needsAction.totalCount,
          },
          { value: "data_gap", label: "Data gaps", count: dataGaps.totalCount },
        ]}
      />

      {active.totalCount === 0 ? (
        <EmptyLane
          lane={lane}
          otherCount={otherCount}
          asOfDate={dataGaps.asOfDate}
        />
      ) : (
        <ul className="-mx-3 divide-y divide-border/60">
          {shown.map((signal) => (
            <SignalRow
              key={signal.key}
              signal={signal}
              nowIso={data.generatedAt}
            />
          ))}
        </ul>
      )}

      {hiddenLoaded > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-2 text-xs font-medium text-primary-text hover:underline"
        >
          Show {hiddenLoaded} more
        </button>
      )}

      {expanded && notLoaded > 0 && (
        <p className="mt-2 text-xs text-foreground-muted">
          {plural(notLoaded, "more item")} not listed here. Open a farm to see
          everything.
        </p>
      )}

      {lane === "data_gap" && dataGaps.totalCount > 0 && (
        <p className="mt-3 border-t border-border pt-3 text-xs text-foreground-muted">
          Statuses elsewhere on this page may be incomplete until these flocks
          log records. As of {formatDay(dataGaps.asOfDate)}.
        </p>
      )}

      {failedChecks.length > 0 && (
        <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-3 text-xs text-foreground-muted">
          <CircleAlert
            className="mt-0.5 size-3.5 shrink-0 text-warning"
            aria-hidden
          />
          <span>
            Some checks could not run: {failedChecks.join(", ")}. This list may
            be incomplete.
          </span>
        </p>
      )}
    </Panel>
  );
}