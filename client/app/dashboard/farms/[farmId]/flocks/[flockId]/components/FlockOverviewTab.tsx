// app/dashboard/farms/[farmId]/flocks/components/FlockOverviewTab.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

import { RecordForm } from "../../components/RecordForm";
import { getCapabilities } from "../../capabilities";

interface Props {
  farmId: string;
  flock: any;
  summary: any;
  feedEfficiency: any;
}

export function FlockOverviewTab({
  farmId,
  flock,
  summary,
  feedEfficiency,
}: Props) {
  const [recordOpen, setRecordOpen] = useState(false);

  const capabilities = getCapabilities(flock.type);
  const hasEggs = capabilities.includes("egg_production");
  const hasGrowth = capabilities.includes("growth_tracking");
  const isActive = flock.status === "active";

  const isEmpty = !summary?.recordsLogged || summary.recordsLogged === 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {/* Left column — details */}
      <div className="space-y-5">
        {/* Latest activity summary */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
            Latest activity
          </h3>

          {isEmpty ? (
            <div className="rounded-lg border border-dashed border-border py-8 text-center">
              <p className="text-[12.5px] font-medium text-foreground">
                No records yet
              </p>
              <p className="mt-1 text-[11px] text-foreground-subtle">
                {isActive
                  ? "Add the first record to start tracking this flock."
                  : "No records were logged for this flock."}
              </p>
              {isActive && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setRecordOpen(true)}
                  className="mt-4 h-8 gap-1.5 text-[11.5px]"
                >
                  <Plus className="h-3 w-3" />
                  Add first record
                </Button>
              )}
            </div>
          ) : (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              {summary.production?.latestRecordDate && (
                <Metric
                  label="Latest record"
                  value={summary.production.latestRecordDate}
                />
              )}
              {hasEggs && summary.production?.latestRecordEggs != null && (
                <Metric
                  label="Latest eggs"
                  value={summary.production.latestRecordEggs.toLocaleString()}
                />
              )}
              {summary.feed?.latestRecordFeedKg != null && (
                <Metric
                  label="Latest feed"
                  value={`${summary.feed.latestRecordFeedKg} kg`}
                />
              )}
              {hasGrowth && summary.growth?.available && (
                <Metric
                  label="Latest weight"
                  value={`${summary.growth.currentAverageWeightKg} kg`}
                />
              )}
              {summary.health?.totalMortality != null && (
                <Metric
                  label="Mortality (total)"
                  value={summary.health.totalMortality.toLocaleString()}
                />
              )}
              {summary.health?.totalCulls != null &&
                summary.health.totalCulls > 0 && (
                  <Metric
                    label="Culls (total)"
                    value={summary.health.totalCulls.toLocaleString()}
                  />
                )}
            </dl>
          )}
        </section>

        {/* Feed efficiency */}
        {feedEfficiency?.available && (
          <section className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-3 text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
              Feed efficiency
            </h3>

            <div className="flex items-baseline gap-3">
              <p className="text-[28px] font-bold tracking-[-0.02em] tabular-nums text-foreground">
                {feedEfficiency.value}
              </p>
              <p className="text-[12px] text-foreground-muted">
                {feedEfficiency.metric === "estimated_feed_conversion_ratio"
                  ? "kg feed / kg gain"
                  : "kg feed / dozen eggs"}
              </p>
            </div>

            {feedEfficiency.caveat && (
              <p className="mt-3 text-[11px] italic text-foreground-subtle">
                {feedEfficiency.caveat}
              </p>
            )}

            {feedEfficiency.basis && (
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px]">
                {Object.entries(feedEfficiency.basis).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <span className="text-foreground-subtle capitalize">
                      {k.replace(/([A-Z])/g, " $1").toLowerCase()}:
                    </span>
                    <span className="font-medium tabular-nums text-foreground">
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Notes */}
        {flock.notes && (
          <section className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-2 text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
              Notes
            </h3>
            <p className="whitespace-pre-wrap text-[12.5px] text-foreground-muted">
              {flock.notes}
            </p>
          </section>
        )}
      </div>

      {/* Right column — quick info */}
      <div className="space-y-5">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
            Key dates
          </h3>
          <dl className="space-y-3">
            <Metric
              label="Placed"
              value={
                flock.placementDate
                  ? new Date(flock.placementDate).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"
              }
            />
            {flock.ageAtPlacementWeeks > 0 && (
              <Metric
                label="Age at placement"
                value={`${flock.ageAtPlacementWeeks} weeks`}
              />
            )}
            {summary?.flock?.age && (
              <Metric label="Current age" value={summary.flock.age.display} />
            )}
            {flock.closedAt && (
              <Metric
                label="Closed"
                value={new Date(flock.closedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              />
            )}
            {flock.closureReason && (
              <Metric label="Closure reason" value={flock.closureReason} />
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 text-[12px] font-bold uppercase tracking-[0.1em] text-foreground">
            Actions
          </h3>
          <div className="flex flex-col gap-2">
            {isActive && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRecordOpen(true)}
                className="h-9 justify-start gap-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Add a record
              </Button>
            )}
            <Link
              href={`/dashboard/farms/${farmId}/flocks`}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-background-subtle"
            >
              View all flocks
            </Link>
          </div>
        </section>
      </div>

      {/* Add record modal */}
      {isActive && (
        <RecordForm
          open={recordOpen}
          onOpenChange={setRecordOpen}
          farmId={farmId}
          flockId={flock.id}
          flockType={flock.type === "layers" ? "layers" : "broilers"}
        />
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
        {label}
      </dt>
      <dd className="mt-0.5 text-[12.5px] font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}
