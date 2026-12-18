// app/dashboard/farms/[farmId]/flocks/components/FlockRecordsTab.tsx
//
// The flock page's Records tab. Server-paginated, filtered and sorted;
// the view lives in the URL (see useRecordsUrlState). Creating and editing
// happen on their own pages, not in a dialog.
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarSearch, ClipboardList, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useDailyRecord,
  useDeleteDailyRecord,
  useFlockRecordsPage,
  useRecordCoverage,
  recordErrorMessage,
  useReviewDailyRecord,
  useSubmitDailyRecord,
} from "@/lib/hooks/useFlockDailyRecords";
import { addDays, formatDay, todayInFarmTz } from "@/lib/flock-records/dates";
import type { Flock } from "@/types";
import type { FlockDailyRecord, RecordStatus } from "@/types/flock-records";
import { cn } from "@/lib/utils";
import { hasCapability } from "../capabilities";

import { FlockRecordsTable } from "./records/FlockRecordsTable";
import { RecordDetailDialog } from "./records/RecordDetailDialog";
import { RecordsCoverageStrip } from "./records/RecordsCoverageStrip";
import { RecordsPagination } from "./records/RecordsPagination";
import { ReviewPanel } from "./records/ReviewPanel";
import { TodayRecordCard } from "./records/TodayRecordCard";
import {
  useRecordsUrlState,
  type RangeFilter,
  type StatusFilter,
} from "./records/useRecordsUrlState";
import { DeleteRecordDialog } from "./DeleteRecordDialog";

interface Props {
  flock: Flock;
  farmId: string;
}

const RANGE_OPTIONS: ReadonlyArray<{ value: RangeFilter; label: string }> = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "all", label: "All" },
];

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: "All",
  draft: "Drafts",
  submitted: "Submitted",
  flagged: "Flagged",
  approved: "Approved",
};

/** Statuses a person has to act on get a stronger chip when non-empty. */
const URGENT: ReadonlySet<StatusFilter> = new Set([
  "flagged",
  "submitted",
  "draft",
]);

function rangeToFrom(range: RangeFilter, today: string): string | undefined {
  if (range === "today") return today;
  if (range === "7d") return addDays(today, -6);
  if (range === "30d") return addDays(today, -29);
  return undefined;
}

export function FlockRecordsTab({ flock, farmId }: Props) {
  const router = useRouter();
  const flockId = flock.id;
  const today = useMemo(() => todayInFarmTz(), []);
  const { state, update } = useRecordsUrlState();

  const hasEggs = hasCapability(flock.type, "egg_production");
  const hasGrowth = hasCapability(flock.type, "growth_tracking");
  const active = flock.status === "active";

  const base = `/dashboard/farms/${farmId}/flocks/${flockId}/records`;
  const goNew = (date?: string) =>
    router.push(date ? `${base}/new?date=${date}` : `${base}/new`);
  const goEdit = (r: FlockDailyRecord) => router.push(`${base}/${r.id}/edit`);

  /* ── Data ──────────────────────────────────────────────────────────── */
  const from = rangeToFrom(state.range, today);
  const to = state.before ?? undefined;

  const list = useFlockRecordsPage(farmId, flockId, {
    status: state.status,
    from,
    to,
    page: state.page,
    limit: state.size,
    order: "desc",
  });
  const records = list.data?.data ?? [];
  const meta = list.data?.meta;
  const counts = list.data?.statusCounts;

  // The coverage window is fixed (last 30 days) so it doesn't jump around
  // when the list filters change.
  const coverage = useRecordCoverage(
    farmId,
    flockId,
    addDays(today, -29),
    today,
    active,
  );

  // A requested page past the end (stale link, or the last row on the last
  // page was just deleted) → go to the real last page.
  useEffect(() => {
    if (!meta || list.isPlaceholderData) return;
    if (
      meta.total > 0 &&
      records.length === 0 &&
      state.page > meta.totalPages
    ) {
      update({ page: meta.totalPages });
    }
  }, [meta, records.length, state.page, list.isPlaceholderData, update]);

  /* ── Record dialogs ────────────────────────────────────────────────── */
  const openedFromList = records.find((r) => r.id === state.record) ?? null;
  const openedQuery = useDailyRecord(farmId, flockId, state.record);
  const opened: FlockDailyRecord | null = openedQuery.data ?? openedFromList;

  // A link to a record that no longer exists: drop the param quietly.
  useEffect(() => {
    if (state.record && openedQuery.isError && !openedFromList) {
      update({ record: null });
    }
  }, [state.record, openedQuery.isError, openedFromList, update]);

  const [reviewing, setReviewing] = useState<FlockDailyRecord | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const openReview = (r: FlockDailyRecord) => {
    setReviewError(null);
    setReviewing(r);
  };
  const [deleting, setDeleting] = useState<FlockDailyRecord | null>(null);

  const submit = useSubmitDailyRecord(farmId, flockId);
  const review = useReviewDailyRecord(farmId, flockId);
  const remove = useDeleteDailyRecord(farmId, flockId);

  const busyId =
    (submit.isPending && submit.variables) ||
    (review.isPending && review.variables?.recordId) ||
    (remove.isPending && remove.variables) ||
    null;

  /* ── Render ────────────────────────────────────────────────────────── */
  const total = counts
    ? (Object.values(counts) as number[]).reduce((a, b) => a + b, 0)
    : 0;
  const filtered =
    state.status !== "all" || state.range !== "all" || state.before !== null;
  const firstLoad = list.isLoading;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-foreground">
            Daily records
          </h2>
          <p className="mt-0.5 text-[11.5px] text-foreground-subtle">
            What was logged for this flock each day.
          </p>
        </div>
        {active && (
          <Button asChild size="sm" className="h-9 gap-1.5">
            <Link href={`${base}/new`}>
              <Plus className="h-3.5 w-3.5" /> Add record
            </Link>
          </Button>
        )}
      </div>

      <TodayRecordCard
        farmId={farmId}
        flockId={flockId}
        today={today}
        active={active}
        onOpenRecord={(id) => update({ record: id }, { push: true })}
      />

      {coverage.data && (
        <RecordsCoverageStrip
          coverage={coverage.data}
          rangeLabel="Last 30 days"
          onJumpToMissing={goNew}
        />
      )}

      {/* ── Filters ──────────────────────────────────────────────────── */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(STATUS_LABEL) as StatusFilter[]).map((s) => {
            const count =
              s === "all" ? total : (counts?.[s as RecordStatus] ?? 0);
            if (s !== "all" && s !== state.status && count === 0) return null;
            const selected = state.status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => update({ status: s })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                  selected
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-foreground-muted hover:bg-muted/50",
                  !selected &&
                    count > 0 &&
                    URGENT.has(s) &&
                    s === "flagged" &&
                    "border-danger/30 text-danger",
                )}
              >
                {STATUS_LABEL[s]}
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Date range"
            className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5"
          >
            {RANGE_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={state.range === o.value}
                onClick={() => update({ range: o.value })}
                className={cn(
                  "rounded-md px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                  state.range === o.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-foreground-subtle hover:text-foreground",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11.5px] text-foreground-subtle">
            <CalendarSearch className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only">Up to</span>
            <Input
              type="date"
              max={today}
              value={state.before ?? ""}
              onChange={(e) =>
                e.target.value
                  ? update({ before: e.target.value, range: "all" })
                  : update({ before: null })
              }
              className="h-8 w-[150px] text-[12px]"
            />
          </label>

          {state.before && (
            <button
              type="button"
              onClick={() => update({ before: null })}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] text-foreground-muted hover:bg-muted/70"
            >
              Up to {formatDay(state.before)} <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* ── List ─────────────────────────────────────────────────────── */}
      {firstLoad ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-muted/60"
            />
          ))}
        </div>
      ) : list.isError ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-12 text-center">
          <p className="text-[13px] font-medium text-foreground">
            Couldn&apos;t load records
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => list.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          filtered={filtered}
          active={active}
          onClear={() => update({ status: "all", range: "all", before: null })}
          addHref={`${base}/new`}
        />
      ) : (
        <div
          className={cn(
            list.isPlaceholderData && "opacity-60 transition-opacity",
          )}
        >
          <FlockRecordsTable
            records={records}
            hasEggs={hasEggs}
            hasGrowth={hasGrowth}
            busyId={busyId}
            onView={(r) => update({ record: r.id }, { push: true })}
            onEdit={goEdit}
            onSubmit={(r) => submit.mutate(r.id)}
            onReview={openReview}
            onDelete={(r) => setDeleting(r)}
          />
        </div>
      )}

      {meta && (
        <RecordsPagination
          meta={meta}
          onPageChange={(page) => update({ page }, { push: true })}
          onJumpToLatest={() => update({ page: 1, before: null })}
        />
      )}

      {/* ── Dialogs ──────────────────────────────────────────────────── */}
      <RecordDetailDialog
        open={!!state.record && !!opened}
        onOpenChange={(o) => !o && update({ record: null })}
        record={opened}
        onEdit={goEdit}
        onSubmit={(r) => submit.mutate(r.id)}
        onReview={openReview}
        onDelete={(r) => setDeleting(r)}
      />

      <ReviewPanel
        open={!!reviewing}
        onOpenChange={(o) => !o && setReviewing(null)}
        record={reviewing}
        isPending={review.isPending}
        error={reviewError}
        onReview={(status, note) => {
          if (!reviewing) return;
          setReviewError(null);
          review.mutate(
            {
              recordId: reviewing.id,
              decision: status === "approved" ? "approve" : "flag",
              note: status === "flagged" ? note : undefined,
            },
            {
              onSuccess: () => setReviewing(null),
              // Stays open so the reviewer sees WHY (e.g. "Insufficient usable
              // stock for Layers Mash: 30 kg available, 45 requested").
              onError: (e) =>
                setReviewError(
                  recordErrorMessage(e, "Unable to review record."),
                ),
            },
          );
        }}
      />

      <DeleteRecordDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        record={deleting}
        isPending={remove.isPending}
        onConfirm={(r) =>
          remove.mutate(r.id, { onSuccess: () => setDeleting(null) })
        }
      />
    </div>
  );
}

function EmptyState({
  filtered,
  active,
  onClear,
  addHref,
}: {
  filtered: boolean;
  active: boolean;
  onClear: () => void;
  addHref: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
      <ClipboardList
        className="mx-auto h-8 w-8 text-foreground-subtle"
        strokeWidth={1.5}
      />
      <p className="mt-3 text-[13px] font-medium text-foreground">
        {filtered ? "No records match these filters" : "No records yet"}
      </p>
      <p className="mt-1 text-[11.5px] text-foreground-subtle">
        {filtered
          ? "Try a wider date range or a different status."
          : "Daily records show up here once they are logged."}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        {filtered && (
          <Button variant="outline" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        )}
        {!filtered && active && (
          <Button asChild size="sm">
            <Link href={addHref}>Log the first record</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
