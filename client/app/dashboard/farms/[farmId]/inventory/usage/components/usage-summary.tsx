// …/inventory/usage/components/usage-summary.tsx
//
// "Where did it go, and what did it cost?" Totals come from the API over ALL
// matching records, so they're right however many rows there are.
"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { shareOf } from "@/lib/inventory/usage";
import { cn } from "@/lib/utils";
import type { ConsumptionSummary } from "@/types/inventory";
import { formatMoneyShort, formatQty } from "@/utils/inventory.utils";

interface Props {
  summary?: ConsumptionSummary;
  loading: boolean;
  flockLabels: ReadonlyMap<string, string>;
  /** Drill down: filter the report to this item / flock. */
  onPickItem: (itemId: string) => void;
  onPickFlock: (flockId: string) => void;
}

export function UsageSummary({ summary, loading, flockLabels, onPickItem, onPickFlock }: Props) {
  if (loading && !summary) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-3 h-8 w-20" />
          </Card>
        ))}
      </div>
    );
  }
  if (!summary) return null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Cost of stock used" value={formatMoneyShort(summary.totalCost)} note="Expensed in Finance" />
        <Stat label="Usage records" value={summary.records.toLocaleString()} />
        <Stat label="Items used" value={String(summary.byItem.length)} />
        <Stat
          label="Voided"
          value={String(summary.voidedRecords)}
          note={summary.voidedRecords > 0 ? "Not in the totals" : undefined}
          muted={summary.voidedRecords === 0}
        />
      </div>

      {summary.records > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Breakdown title="By item">
            {summary.byItem.map((i) => (
              <Row
                key={i.itemId}
                label={i.itemName}
                sub={`${formatQty(i.quantity, i.unit)} · ${i.records} record${i.records === 1 ? "" : "s"}`}
                cost={i.totalCost}
                share={shareOf(i.totalCost, summary.totalCost)}
                onClick={() => onPickItem(i.itemId)}
              />
            ))}
          </Breakdown>

          <Breakdown title="By flock">
            {summary.byFlock.map((f) => (
              <Row
                key={f.flockId ?? "general"}
                label={f.flockId ? (flockLabels.get(f.flockId) ?? "Flock") : "General use"}
                sub={`${f.records} record${f.records === 1 ? "" : "s"}`}
                cost={f.totalCost}
                share={shareOf(f.totalCost, summary.totalCost)}
                onClick={f.flockId ? () => onPickFlock(f.flockId as string) : undefined}
              />
            ))}
          </Breakdown>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, note, muted }: { label: string; value: string; note?: string; muted?: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">{label}</p>
      <p className={cn("mt-2 text-2xl font-semibold tabular-nums", muted && "text-foreground-subtle")}>{value}</p>
      {note && <p className="mt-0.5 text-xs text-foreground-subtle">{note}</p>}
    </Card>
  );
}

function Breakdown({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-3 space-y-1">{children}</ul>
    </Card>
  );
}

function Row({
  label,
  sub,
  cost,
  share,
  onClick,
}: {
  label: string;
  sub: string;
  cost: number;
  share: number;
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium">{label}</span>
        <span className="shrink-0 text-sm font-semibold tabular-nums">{formatMoneyShort(cost)}</span>
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-3 text-xs text-foreground-subtle">
        <span className="truncate">{sub}</span>
        <span className="shrink-0 tabular-nums">{Math.round(share)}%</span>
      </div>
      <div
        className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${Math.round(share)}% of the total cost`}
      >
        <div className="h-full rounded-full bg-primary/60" style={{ width: `${share}%` }} />
      </div>
    </>
  );

  return (
    <li>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="block w-full rounded-md px-2 py-2 text-left transition-colors hover:bg-background-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </button>
      ) : (
        <div className="px-2 py-2">{body}</div>
      )}
    </li>
  );
}