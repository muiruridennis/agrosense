// app/dashboard/components/portfolio/HeroBand.tsx
//
// The key figures, as ONE surface with hairline dividers between columns, not
// a row of separate boxed cards. The number is the design: large, tabular, in
// the foreground colour. Colour appears only where something is wrong (the
// change badge, a warning note); everything else is neutral.
//
// Rules:
//   - "No approved records" is shown instead of 0. A real zero and the absence
//     of data are different things, in the figure and in the sparkline.
//   - Sparkline: one bar per day. A day nobody reported is empty; a day with a
//     recorded zero gets a small baseline mark.
//   - A figure that cannot follow the period selector says so ("Fixed period").
//   - Hairlines are made by a 1px gap over a border-coloured background, so
//     they stay correct at any column count and on any breakpoint.

"use client";

import Link from "next/link";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { farmPath } from "@/lib/dashboard/actions";
import type { HeroColumn, QuietStat } from "@/lib/dashboard/hero";

import { ComparisonBadge } from "./ComparisonBadge";

function MiniBars({ values }: { values: Array<number | null> }) {
  const present = values.filter((value): value is number => value !== null);
  if (present.length === 0) return null;

  const max = Math.max(...present, 1);
  const slot = 100 / values.length;
  const width = Math.max(1.2, slot * 0.62);

  return (
    <svg
      aria-hidden
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      className="mt-auto h-6 w-full pt-0.5"
    >
      {values.map((value, index) => {
        if (value === null) return null;
        const x = index * slot + (slot - width) / 2;
        const height = value === 0 ? 1.6 : Math.max(2.4, (value / max) * 22);
        return (
          <rect
            key={index}
            x={x}
            y={24 - height}
            width={width}
            height={height}
            rx={0.8}
            fill="var(--color-chart-1)"
            opacity={value === 0 ? 0.55 : 1}
          />
        );
      })}
    </svg>
  );
}

function HeroCell({
  column,
  href,
  spanTwoOnSmall,
}: {
  column: HeroColumn;
  href: string | null;
  spanTwoOnSmall: boolean;
}) {
  const hasValue = column.state === "value";

  const body = (
    <>
      <p className="text-xs font-medium text-foreground-muted">{column.label}</p>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
        {column.state === "loading" ? (
          <span className="block h-8 w-28 animate-pulse rounded bg-muted" aria-label="Loading" />
        ) : (
          <>
            {column.state === "unavailable" && (
              <AlertCircle className="size-4 shrink-0 self-center text-foreground-subtle" aria-hidden />
            )}
            <p
              className={cn(
                "numeric",
                hasValue
                  ? "text-kpi font-semibold text-foreground"
                  : "text-base font-medium text-foreground-muted",
              )}
            >
              {column.value}
            </p>
            {hasValue && column.unit && (
              <span className="text-sm text-foreground-muted">{column.unit}</span>
            )}
          </>
        )}
      </div>

      {column.comparison && (
        <div className="mt-2">
          <ComparisonBadge comparison={column.comparison} />
        </div>
      )}

      {column.caption && (
        <p className="mt-2 text-xs text-foreground-muted">{column.caption}</p>
      )}

      {column.note && (
        <p
          className={cn(
            "mt-1 text-xs",
            column.note.tone === "warning" ? "font-medium text-warning" : "text-foreground-muted",
          )}
        >
          {column.note.text}
        </p>
      )}

      {column.tag && <p className="mt-1 text-xs text-foreground-muted">{column.tag}</p>}

      {column.spark && (
        <>
          <MiniBars values={column.spark} />
          <p className="mt-1 text-[11px] text-foreground-muted">One bar per logged day</p>
        </>
      )}
    </>
  );

  const cell = cn(
    "flex min-h-[176px] flex-col bg-card p-4 lg:p-5",
    spanTwoOnSmall && "max-lg:col-span-2",
  );

  return href ? (
    <Link
      href={href}
      className={cn(
        cell,
        "transition-colors hover:bg-background-subtle",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cell}>{body}</div>
  );
}

const LARGE_COLUMNS: Record<number, string> = {
  1: "lg:grid-cols-1",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

export function HeroBand({
  columns,
  linkFarmId,
}: {
  columns: HeroColumn[];
  /** The farm cells link into, or null when the farm is ambiguous. */
  linkFarmId: string | null;
}) {
  const count = Math.min(columns.length, 4);

  return (
    <section aria-label="Key figures" className="card overflow-hidden">
      <div className={cn("grid grid-cols-2 gap-px bg-border", LARGE_COLUMNS[count])}>
        {columns.map((column, index) => (
          <HeroCell
            key={column.key}
            column={column}
            href={linkFarmId && column.hrefPath ? farmPath(linkFarmId, column.hrefPath) : null}
            // An odd last cell takes the full row on small screens, so no empty
            // slot shows the divider colour.
            spanTwoOnSmall={columns.length % 2 === 1 && index === columns.length - 1}
          />
        ))}
      </div>
    </section>
  );
}

export function QuietStats({ stats }: { stats: QuietStat[] }) {
  if (stats.length === 0) return null;

  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-1 px-1 text-xs text-foreground-muted">
      {stats.map((stat) => (
        <div key={stat.label} className="flex items-baseline gap-1.5">
          <dt>{stat.label}</dt>
          <dd className="numeric font-medium text-foreground">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}