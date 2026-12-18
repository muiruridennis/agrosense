// app/dashboard/components/portfolio/FarmsGrid.tsx
//
// "Which farm needs me first?" One row per farm at portfolio scope (hidden at
// farm scope, where the flock table replaces it). Rows, not boxed mini-cards:
// a card inside a card is the clutter the redesign removes.
//
// Rules:
//   - data_incomplete gets a hollow, muted dot, never green: the farm's numbers
//     cannot be trusted, so it must not look healthy.
//   - "Last logged" is measured from the response's own timestamp in farm time.
//   - Active withdrawals are safety-critical and are never collapsed away.
//   - Sources that could not be checked are named, not hidden.

"use client";

import Link from "next/link";
import { ArrowRight, ShieldAlert } from "lucide-react";

import { cn } from "@/lib/utils";
import type { FarmState, PortfolioFarmRow, PortfolioResponse } from "@/types/portfolio";
import { daysBetween, toFarmDay } from "@/lib/dashboard/dates";
import { formatInt, plural } from "@/lib/dashboard/format";
import { farmPath } from "@/lib/dashboard/actions";

import { Panel } from "./Panel";

const STATE_META: Record<FarmState, { label: string; dot: string; hollow?: boolean }> = {
  healthy: { label: "Healthy", dot: "text-success" },
  attention: { label: "Attention", dot: "text-warning" },
  critical: { label: "Critical", dot: "text-danger" },
  data_incomplete: { label: "Data incomplete", dot: "text-foreground-subtle", hollow: true },
  idle: { label: "Idle", dot: "text-foreground-subtle", hollow: true },
  unavailable: { label: "Unavailable", dot: "text-foreground-subtle", hollow: true },
};

const STALE_AFTER_DAYS = 3;

function lastLogged(isoDate: string | null, nowIso: string): { text: string; stale: boolean } {
  if (!isoDate) return { text: "Never logged", stale: true };

  const today = toFarmDay(nowIso);
  const days = today ? daysBetween(isoDate, today) : null;
  if (days === null) return { text: "Last logged —", stale: false };
  if (days <= 0) return { text: "Last logged today", stale: false };
  if (days === 1) return { text: "Last logged yesterday", stale: false };
  return { text: `Last logged ${days} days ago`, stale: days > STALE_AFTER_DAYS };
}

function FarmRow({ farm, nowIso }: { farm: PortfolioFarmRow; nowIso: string }) {
  const meta = STATE_META[farm.state];
  const last = lastLogged(farm.lastRecordDate, nowIso);

  return (
    <li>
      <Link
        href={farmPath(farm.farmId)}
        className={cn(
          "group flex flex-col gap-2 rounded-md px-3 py-3 transition-colors hover:bg-background-subtle",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "sm:flex-row sm:items-center sm:gap-5",
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "size-2.5 shrink-0 rounded-full",
                meta.dot,
                meta.hollow ? "border-2 border-current" : "bg-current",
              )}
            />
            <span className="truncate text-sm font-medium text-foreground">{farm.name}</span>
            <span className="shrink-0 text-xs text-foreground-muted">{meta.label}</span>
          </div>

          <p className="mt-1 text-xs text-foreground-muted">
            {plural(farm.openFlocks, "flock")} · {formatInt(farm.liveBirds)} birds
            {farm.unassessableFlocks > 0 && (
              <span className="text-warning"> · {farm.unassessableFlocks} without enough records</span>
            )}
          </p>

          {farm.topSignal ? (
            <p className="mt-1 line-clamp-1 text-xs text-foreground-muted">{farm.topSignal.title}</p>
          ) : (
            <p className="mt-1 text-xs text-foreground-subtle">No open issues</p>
          )}

          {farm.activeWithdrawalCount > 0 && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-danger/25 bg-danger-bg/50 px-2 py-1 text-xs font-medium text-danger">
              <ShieldAlert className="size-3.5" aria-hidden />
              Active withdrawal — eggs not saleable
            </p>
          )}

          {farm.sourcesUnavailable.length > 0 && (
            <p className="mt-1 text-xs text-foreground-subtle">
              Could not check: {farm.sourcesUnavailable.join(", ")}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 sm:text-right">
          <div className="text-xs">
            <p className={cn(farm.needsActionCount > 0 ? "font-medium text-warning" : "text-foreground-subtle")}>
              {farm.needsActionCount} need{farm.needsActionCount === 1 ? "s" : ""} action
            </p>
            <p className="text-foreground-muted">{plural(farm.dataGapCount, "data gap")}</p>
            <p className={cn("mt-0.5", last.stale ? "font-medium text-warning" : "text-foreground-subtle")}>
              {last.text}
            </p>
          </div>
          <ArrowRight
            className="hidden size-4 shrink-0 text-foreground-subtle transition-transform group-hover:translate-x-0.5 sm:block"
            aria-hidden
          />
        </div>
      </Link>
    </li>
  );
}

export function FarmsGrid({ data }: { data: PortfolioResponse }) {
  // Hidden at farm scope: the flock table replaces it.
  if (data.scope.kind === "farm") return null;

  const farms = data.farms;

  return (
    <Panel
      id="farms"
      title="Farms"
      question="Which farm needs me first?"
      action={<span className="text-xs text-foreground-muted">{plural(farms.length, "farm")}</span>}
    >
      {farms.length === 0 ? (
        <div className="space-y-2 text-sm">
          <p className="font-medium text-foreground">No farms in scope</p>
          <Link href="/dashboard/farms" className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline">
            Manage farms
            <ArrowRight className="size-3" aria-hidden />
          </Link>
        </div>
      ) : (
        <ul className="-mx-3 divide-y divide-border/60">
          {farms.map((farm) => (
            <FarmRow key={farm.farmId} farm={farm} nowIso={data.generatedAt} />
          ))}
        </ul>
      )}
    </Panel>
  );
}