// app/dashboard/insights/components/FindingList.tsx
"use client";

import { cn } from "@/lib/utils";
import type { ScopedInsight } from "@/types/insight";
import {
  SEVERITY,
  categoryLabel,
  flockLabel,
  houseLabel,
  relativeDataDate,
} from "./insight-ui";

interface Props {
  insights: ScopedInsight[];
  selectedId: string | null;
  showFarm: boolean;
  onSelect: (insight: ScopedInsight) => void;
}

export function FindingList({
  insights,
  selectedId,
  showFarm,
  onSelect,
}: Props) {
  return (
    <ul className="space-y-3">
      {insights.map((insight) => (
        <FindingListRow
          key={insight.id}
          insight={insight}
          selected={insight.id === selectedId}
          showFarm={showFarm}
          onSelect={() => onSelect(insight)}
        />
      ))}
    </ul>
  );
}

function FindingListRow({
  insight,
  selected,
  showFarm,
  onSelect,
}: {
  insight: ScopedInsight;
  selected: boolean;
  showFarm: boolean;
  onSelect: () => void;
}) {
  const sev = SEVERITY[insight.severity];
  const flock = flockLabel(insight);
  const house = houseLabel(insight.house.id);
  const farmName = insight.farmName ?? insight.farm.name ?? "Farm";

  const contextParts = [
    showFarm ? farmName : null,
    house,
    flock,
    insight.flock.ageDays != null ? `Day ${insight.flock.ageDays}` : null,
  ].filter(Boolean);

  const isRecordGap = insight.concern === "data-quality";
  const edgeClass = isRecordGap ? "border-l-info" : sev.edge;
  const dotClass = isRecordGap ? "bg-info" : sev.dot;

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "card group flex w-full items-start gap-4 border-l-[3px] px-4 py-4 text-left",
          "transition-all",
          edgeClass,
          selected
            ? "ring-2 ring-ring/40 shadow-md"
            : "hover:shadow-md hover:border-input",
        )}
      >
        <span
          className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", dotClass)}
          aria-hidden
        />

        <div className="min-w-0 flex-1">
          {/* Title line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[15px] font-semibold leading-snug text-foreground">
              {insight.title}
            </p>
            {isRecordGap ? (
              <span className="inline-flex items-center rounded-full bg-info-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-info">
                Record
              </span>
            ) : (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                  sev.pill,
                )}
              >
                {sev.label}
              </span>
            )}
          </div>

          {/* Context line */}
          <p className="mt-1 truncate text-xs text-foreground-subtle">
            {contextParts.join(" · ")}
          </p>

          {/* Description */}
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-foreground-muted">
            {insight.description}
          </p>

          {/* Meta line */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-subtle">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDot />
              {insight.dataThrough
                ? `Data ${relativeDataDate(insight.dataThrough)}`
                : "No data"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <EvidenceBars strength={insight.evidence.strength} />
              {confidenceWord(insight.evidence.strength)} confidence
            </span>
          </div>
          {insight.status === "acknowledged" && (
            <p className="mt-2 text-xs text-foreground-subtle">
              <span aria-hidden>✓ </span>
              Acknowledged
              {insight.action?.takenAt && (
                <> {relativeDataDate(insight.action.takenAt.slice(0, 10))}</>
              )}
              {insight.action?.takenBy.fullName && (
                <> by {insight.action.takenBy.fullName}</>
              )}
              {" — still open."}
            </p>
          )}
        </div>
      </button>
    </li>
  );
}

function CalendarDot() {
  return (
    <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" aria-hidden>
      <rect
        x="1.5"
        y="2.5"
        width="9"
        height="8"
        rx="1"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M1.5 5h9M4 1.5v2M8 1.5v2"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}

function EvidenceBars({
  strength,
}: {
  strength: "strong" | "moderate" | "weak";
}) {
  const level = strength === "strong" ? 3 : strength === "moderate" ? 2 : 1;
  return (
    <span className="inline-flex items-end gap-0.5" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={cn(
            "w-0.5 rounded-sm",
            n <= level ? "bg-foreground-muted" : "bg-border",
            n === 1 && "h-1.5",
            n === 2 && "h-2",
            n === 3 && "h-2.5",
          )}
        />
      ))}
    </span>
  );
}

function confidenceWord(s: "strong" | "moderate" | "weak"): string {
  return s === "strong" ? "High" : s === "moderate" ? "Medium" : "Low";
}
