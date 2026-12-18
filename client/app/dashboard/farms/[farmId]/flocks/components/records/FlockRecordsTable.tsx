// app/dashboard/farms/[farmId]/flocks/components/records/FlockRecordsTable.tsx
//
// Every button here comes from `record.capabilities` — the server's answer
// to "what may THIS user do with THIS record right now". There is no
// permission logic in the client to drift out of step with the API.
"use client";

import {
  Egg,
  Eye,
  Flag,
  MoreHorizontal,
  Pencil,
  Scale,
  Send,
  Trash2,
  ClipboardCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { dayLabel, formatDay, todayInFarmTz } from "@/lib/flock-records/dates";
import type { FlockDailyRecord } from "@/types/flock-records";
import { cn } from "@/lib/utils";

import { RecordStatusBadge } from "./RecordStatusBadge";

export interface RecordRowActions {
  onView: (record: FlockDailyRecord) => void;
  onEdit: (record: FlockDailyRecord) => void;
  onSubmit: (record: FlockDailyRecord) => void;
  onReview: (record: FlockDailyRecord) => void;
  onDelete: (record: FlockDailyRecord) => void;
}

interface Props extends RecordRowActions {
  records: FlockDailyRecord[];
  hasEggs: boolean;
  hasGrowth: boolean;
  /** Record with a request in flight — its actions are disabled. */
  busyId?: string | null;
}

type PrimaryKind = "submit" | "edit" | "review";

/** The one action a person most likely wants for this row. */
function primaryAction(
  r: FlockDailyRecord,
): { kind: PrimaryKind; label: string } | null {
  const c = r.capabilities;
  if (r.status === "submitted" && c.canReview)
    return { kind: "review", label: "Review" };
  if (r.status === "flagged" && c.canEdit)
    return { kind: "edit", label: "Fix & resubmit" };
  if (r.status === "draft" && c.canSubmit)
    return { kind: "submit", label: "Submit" };
  return null;
}

const num = (n: number | null | undefined, digits = 0) =>
  n === null || n === undefined
    ? "—"
    : n.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: digits,
      });

export function FlockRecordsTable(props: Props) {
  const { records, hasEggs, hasGrowth } = props;
  const today = todayInFarmTz();
  // Layers care about eggs every day; weight is a weekly extra for them but
  // the headline number for broilers.
  const showEggs = hasEggs;
  const showWeight = hasGrowth && !hasEggs;

  return (
    <>
      {/* Desktop */}
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
        <table className="w-full text-[12px]">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-[10px] font-bold uppercase tracking-[0.08em] text-foreground-subtle">
              <th className="px-4 py-2.5">Date</th>
              <th className="px-3 py-2.5">Status</th>
              {showEggs && <th className="px-3 py-2.5 text-right">Eggs</th>}
              {showWeight && (
                <th className="px-3 py-2.5 text-right">Avg weight</th>
              )}
              <th className="px-3 py-2.5 text-right">Feed</th>
              <th className="px-3 py-2.5 text-right">Deaths</th>
              <th className="px-3 py-2.5 text-right">Sick</th>
              <th className="px-4 py-2.5 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => {
              const primary = primaryAction(r);
              const busy = props.busyId === r.id;
              return (
                <tr
                  key={r.id}
                  className="border-b border-border last:border-0 hover:bg-muted/20"
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => props.onView(r)}
                      className="text-left"
                    >
                      <span className="block font-medium text-foreground">
                        {dayLabel(r.recordDate, today)}
                      </span>
                      <span className="block text-[11px] text-foreground-subtle">
                        {formatDay(r.recordDate, "long")}
                      </span>
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <RecordStatusBadge status={r.status} />
                    {r.status === "flagged" && r.reviewNote && (
                      <p
                        className="mt-1 max-w-[220px] truncate text-[11px] text-danger"
                        title={r.reviewNote}
                      >
                        {r.reviewNote}
                      </p>
                    )}
                  </td>
                  {showEggs && (
                    <td className="px-3 py-3 text-right tabular-nums">
                      {r.eggCollection ? (
                        <>
                          <span className="font-medium text-foreground">
                            {num(r.eggCollection.totalEggs)}
                          </span>
                          <span className="block text-[11px] text-foreground-subtle">
                            {r.eggCollection.trayBreakdown.display}
                          </span>
                        </>
                      ) : (
                        <span className="text-foreground-subtle">—</span>
                      )}
                    </td>
                  )}
                  {showWeight && (
                    <td className="px-3 py-3 text-right tabular-nums">
                      {r.growthRecord
                        ? `${r.growthRecord.averageWeightKg.toFixed(2)} kg`
                        : "—"}
                    </td>
                  )}
                  <td className="px-3 py-3 text-right tabular-nums">
                    {num(r.feedConsumedKg, 1)} kg
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right tabular-nums",
                      r.mortalityCount > 0 && "font-semibold text-danger",
                    )}
                  >
                    {r.mortalityCount}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right tabular-nums",
                      r.sickCount > 0 && "font-medium text-warning",
                    )}
                  >
                    {r.sickCount}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {primary && (
                        <PrimaryButton
                          record={r}
                          primary={primary}
                          disabled={busy}
                          {...props}
                        />
                      )}
                      <RowMenu
                        record={r}
                        primary={primary}
                        disabled={busy}
                        {...props}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="space-y-2.5 md:hidden">
        {records.map((r) => {
          const primary = primaryAction(r);
          const busy = props.busyId === r.id;
          return (
            <li
              key={r.id}
              className="rounded-xl border border-border bg-card p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => props.onView(r)}
                  className="min-w-0 text-left"
                >
                  <span className="block text-[13px] font-semibold text-foreground">
                    {dayLabel(r.recordDate, today)}
                  </span>
                  <span className="block text-[11px] text-foreground-subtle">
                    {formatDay(r.recordDate, "long")}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <RecordStatusBadge status={r.status} />
                  <RowMenu
                    record={r}
                    primary={primary}
                    disabled={busy}
                    {...props}
                  />
                </div>
              </div>

              <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] tabular-nums">
                {showEggs && r.eggCollection && (
                  <Metric
                    icon={<Egg className="h-3 w-3" />}
                    label="Eggs"
                    value={num(r.eggCollection.totalEggs)}
                  />
                )}
                {showWeight && r.growthRecord && (
                  <Metric
                    icon={<Scale className="h-3 w-3" />}
                    label="Avg"
                    value={`${r.growthRecord.averageWeightKg.toFixed(2)} kg`}
                  />
                )}
                <Metric label="Feed" value={`${num(r.feedConsumedKg, 1)} kg`} />
                <Metric
                  label="Deaths"
                  value={String(r.mortalityCount)}
                  tone={r.mortalityCount > 0 ? "danger" : undefined}
                />
                <Metric
                  label="Sick"
                  value={String(r.sickCount)}
                  tone={r.sickCount > 0 ? "warning" : undefined}
                />
              </dl>

              {r.status === "flagged" && r.reviewNote && (
                <p className="mt-2.5 flex gap-1.5 rounded-lg bg-danger-bg/40 px-2.5 py-2 text-[11.5px] text-danger">
                  <Flag className="mt-0.5 h-3 w-3 shrink-0" />
                  <span className="line-clamp-2">{r.reviewNote}</span>
                </p>
              )}

              {primary && (
                <div className="mt-3">
                  <PrimaryButton
                    record={r}
                    primary={primary}
                    disabled={busy}
                    fullWidth
                    {...props}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ── Parts ──────────────────────────────────────────────────────────── */

function Metric({
  icon,
  label,
  value,
  tone,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  tone?: "danger" | "warning";
}) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-wide text-foreground-subtle">
        {icon}
        {label}
      </dt>
      <dd
        className={cn(
          "font-medium text-foreground",
          tone === "danger" && "text-danger",
          tone === "warning" && "text-warning",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function PrimaryButton({
  record,
  primary,
  disabled,
  fullWidth,
  ...actions
}: RecordRowActions & {
  record: FlockDailyRecord;
  primary: { kind: PrimaryKind; label: string };
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  const run = () => {
    if (primary.kind === "submit") actions.onSubmit(record);
    else if (primary.kind === "review") actions.onReview(record);
    else actions.onEdit(record);
  };
  const Icon =
    primary.kind === "submit"
      ? Send
      : primary.kind === "review"
        ? ClipboardCheck
        : Pencil;

  return (
    <Button
      type="button"
      size="sm"
      variant={primary.kind === "review" ? "default" : "outline"}
      disabled={disabled}
      onClick={run}
      className={cn(
        "h-8 gap-1.5 text-[11.5px]",
        fullWidth && "h-10 w-full text-[12.5px]",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {primary.label}
    </Button>
  );
}

function RowMenu({
  record,
  primary,
  disabled,
  ...actions
}: RecordRowActions & {
  record: FlockDailyRecord;
  primary: { kind: PrimaryKind } | null;
  disabled?: boolean;
}) {
  const c = record.capabilities;
  // Don't repeat the row's main button inside the menu.
  const showEdit = c.canEdit && primary?.kind !== "edit";
  const showSubmit = c.canSubmit && primary?.kind !== "submit";
  const showReview = c.canReview && primary?.kind !== "review";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          disabled={disabled}
          aria-label="More actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onSelect={() => actions.onView(record)}>
          <Eye className="mr-2 h-3.5 w-3.5" /> View details
        </DropdownMenuItem>
        {showEdit && (
          <DropdownMenuItem onSelect={() => actions.onEdit(record)}>
            <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
          </DropdownMenuItem>
        )}
        {showSubmit && (
          <DropdownMenuItem onSelect={() => actions.onSubmit(record)}>
            <Send className="mr-2 h-3.5 w-3.5" /> Submit for review
          </DropdownMenuItem>
        )}
        {showReview && (
          <DropdownMenuItem onSelect={() => actions.onReview(record)}>
            <ClipboardCheck className="mr-2 h-3.5 w-3.5" /> Review
          </DropdownMenuItem>
        )}
        {c.canDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => actions.onDelete(record)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
