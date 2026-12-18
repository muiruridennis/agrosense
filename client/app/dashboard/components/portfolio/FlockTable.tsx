// app/dashboard/components/portfolio/FlockTable.tsx
//
// The farm-scope flock breakdown (replaces the "coming soon" placeholder).
// A table on wide screens, a stacked list on narrow ones: the same data, laid
// out for the width, not a shrunken table.
//
// Rules:
//   - "Latest eggs" and "Latest mortality" are the last approved record, not a
//     period total, and the header says so.
//   - A flock that never logged shows "Never logged", not zeros.
//   - A flock with no name gets a readable label (type and placement date).
//   - "Not enough records" is a distinct, dashed state: neither healthy nor bad.

"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import type {
  FlockBreakdownResponse,
  FlockBreakdownRow,
  FlockBreakdownState,
} from "@/types/portfolio";
import { daysBetween, formatDaysAgo, toFarmDay } from "@/lib/dashboard/dates";
import { flockLabel } from "@/lib/dashboard/derive";
import { formatInt, plural } from "@/lib/dashboard/format";
import { farmPath } from "@/lib/dashboard/actions";

import { Panel } from "./Panel";

const STATE_META: Record<FlockBreakdownState, { label: string; className: string }> = {
  critical: { label: "Critical", className: "bg-danger-bg text-danger" },
  attention: { label: "Attention", className: "bg-warning-bg text-warning" },
  unassessable: {
    label: "Not enough records",
    className: "border border-dashed border-input text-foreground-muted",
  },
  healthy: { label: "Healthy", className: "bg-success-bg text-success" },
  idle: { label: "Idle", className: "bg-muted text-foreground-muted" },
};

const STALE_AFTER_DAYS = 3;

function StateBadge({ state }: { state: FlockBreakdownState }) {
  const meta = STATE_META[state];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function lastRecord(
  row: FlockBreakdownRow,
  nowIso: string,
): { text: string; stale: boolean } {
  if (!row.latestRecordDate) return { text: "Never logged", stale: true };

  const today = toFarmDay(nowIso);
  const age = today ? daysBetween(row.latestRecordDate, today) : null;

  return {
    text: formatDaysAgo(row.latestRecordDate, nowIso) ?? row.latestRecordDate,
    stale: age !== null && age > STALE_AFTER_DAYS,
  };
}

const isType = (row: FlockBreakdownRow, word: string): boolean =>
  row.flockType.toLowerCase().includes(word);

/** Rates use today's head count, so they are approximate. */
function henDayPct(row: FlockBreakdownRow): number | null {
  if (!isType(row, "layer") || row.latestEggs === null || row.currentCount <= 0) return null;
  return (row.latestEggs / row.currentCount) * 100;
}

function mortalityPct(row: FlockBreakdownRow): number | null {
  if (row.latestMortality === null || row.currentCount <= 0) return null;
  return (row.latestMortality / row.currentCount) * 100;
}

const rate = (pct: number | null, suffix: string): string =>
  pct === null ? "" : `≈ ${pct.toFixed(1)}%${suffix}`;

/** Tune to your breeds. Slow-growing birds are legitimately kept longer. */
const BROILER_MARKET_AGE_DAYS = 70;

function ageWarning(row: FlockBreakdownRow): string | null {
  return isType(row, "broiler") && row.ageDays > BROILER_MARKET_AGE_DAYS
    ? "Past usual market age: close or update this batch"
    : null;
}

const number = (value: number | null): string =>
  value === null ? "—" : formatInt(value);

const weeks = (ageDays: number): string => `${Math.floor(ageDays / 7)} wk`;

function Body({
  data,
  farmId,
}: {
  data: FlockBreakdownResponse;
  farmId: string;
}) {
  const href = (row: FlockBreakdownRow) =>
    farmPath(farmId, `/flocks/${row.flockId}`);

  return (
    <>
      {/* Wide screens */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Open flocks on this farm</caption>
          <thead>
            <tr className="border-b border-border text-xs text-foreground-muted">
              <th scope="col" className="py-2 pr-3 font-medium">Flock</th>
              <th scope="col" className="py-2 pr-3 font-medium">Status</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Birds</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Age</th>
              <th scope="col" className="py-2 pr-3 font-medium">Last record</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Latest eggs</th>
              <th scope="col" className="py-2 text-right font-medium">Latest mortality</th>
            </tr>
          </thead>
          <tbody>
            {data.flocks.map((row) => {
              const last = lastRecord(row, data.generatedAt);
              return (
                <tr key={row.flockId} className="border-b border-border/60 last:border-0">
                  <td className="py-3 pr-3">
                    <Link
                      href={href(row)}
                      className="font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {flockLabel(row)}
                    </Link>
                    <p className="text-xs capitalize text-foreground-muted">{row.flockType}</p>
                    {ageWarning(row) && (
                      <p className="mt-0.5 text-xs font-medium text-warning">{ageWarning(row)}</p>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <StateBadge state={row.state} />
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">{formatInt(row.currentCount)}</td>
                  <td className="py-3 pr-3 text-right tabular-nums text-foreground-muted">{weeks(row.ageDays)}</td>
                  <td className={cn("py-3 pr-3", last.stale ? "font-medium text-warning" : "text-foreground-muted")}>
                    {last.text}
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    {number(row.latestEggs)}
                    {henDayPct(row) !== null && (
                      <span className="block text-xs text-foreground-muted">{rate(henDayPct(row), " hen-day")}</span>
                    )}
                  </td>
                  <td className="py-3 text-right tabular-nums">
                    {number(row.latestMortality)}
                    {mortalityPct(row) !== null && (
                      <span className="block text-xs text-foreground-muted">{rate(mortalityPct(row), " of flock")}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Narrow screens */}
      <ul className="divide-y divide-border/60 md:hidden">
        {data.flocks.map((row) => {
          const last = lastRecord(row, data.generatedAt);
          return (
            <li key={row.flockId}>
              <Link
                href={href(row)}
                className="block py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{flockLabel(row)}</p>
                    <p className="text-xs text-foreground-muted">
                      <span className="capitalize">{row.flockType}</span> · {plural(row.currentCount, "bird")} · {weeks(row.ageDays)}
                    </p>
                  </div>
                  <StateBadge state={row.state} />
                </div>
                <p className={cn("mt-1.5 text-xs", last.stale ? "font-medium text-warning" : "text-foreground-muted")}>
                  Last record: {last.text}
                </p>
                {ageWarning(row) && (
                  <p className="mt-0.5 text-xs font-medium text-warning">{ageWarning(row)}</p>
                )}
                <p className="mt-0.5 text-xs text-foreground-muted">
                  Latest eggs {number(row.latestEggs)} {rate(henDayPct(row), " hen-day")} · Latest mortality {number(row.latestMortality)} {rate(mortalityPct(row), " of flock")}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-xs text-foreground-subtle">
        Latest eggs and mortality come from each flock&apos;s most recent approved
        record, not a period total. Rates use today&apos;s head count, so treat them as approximate.
      </p>
    </>
  );
}

export function FlockTable({
  farmId,
  data,
  isLoading,
  isError,
  onRetry,
}: {
  farmId: string;
  data: FlockBreakdownResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  return (
    <Panel
      id="flocks"
      title="Flocks"
      question="Which flock needs me first?"
      action={
        data && (
          <span className="text-xs text-foreground-muted">
            {plural(data.flocks.length, "flock")}
          </span>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground-muted">Could not load flock details.</p>
          <button
            type="button"
            onClick={onRetry}
            className="self-start rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-background-subtle"
          >
            Retry
          </button>
        </div>
      ) : !data || data.flocks.length === 0 ? (
        <p className="text-sm text-foreground-muted">No open flocks on this farm.</p>
      ) : (
        <Body data={data} farmId={farmId} />
      )}
    </Panel>
  );
}