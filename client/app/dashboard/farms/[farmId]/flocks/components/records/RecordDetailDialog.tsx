// app/dashboard/farms/[farmId]/flocks/components/records/RecordDetailDialog.tsx
//
// Read-only view of one record. Actions come from `record.capabilities`.
"use client";

import { ClipboardCheck, Flag, Pencil, Send, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatDay } from "@/lib/flock-records/dates";
import type { FlockDailyRecord } from "@/types/flock-records";
import { cn } from "@/lib/utils";

import { RecordStatusBadge } from "./RecordStatusBadge";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: FlockDailyRecord | null;
  onEdit: (record: FlockDailyRecord) => void;
  onSubmit: (record: FlockDailyRecord) => void;
  onReview: (record: FlockDailyRecord) => void;
  onDelete: (record: FlockDailyRecord) => void;
}

const n = (v: number | null | undefined, unit = "", digits = 1) =>
  v === null || v === undefined
    ? "—"
    : `${v.toLocaleString(undefined, { maximumFractionDigits: digits })}${unit ? ` ${unit}` : ""}`;

export function RecordDetailDialog({
  open,
  onOpenChange,
  record,
  onEdit,
  onSubmit,
  onReview,
  onDelete,
}: Props) {
  if (!record) return null;
  const c = record.capabilities;
  const eggs = record.eggCollection;
  const growth = record.growthRecord;
  const showReviewNote =
    record.reviewNote &&
    (record.status === "flagged" || record.status === "draft");

  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3 pr-6">
            <DialogTitle className="text-[15px]">
              {formatDay(record.recordDate, "long")}
            </DialogTitle>
            <RecordStatusBadge status={record.status} />
          </div>
          <DialogDescription className="sr-only">
            Daily record details
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {showReviewNote && (
            <div className="flex gap-2.5 rounded-xl border border-danger/25 bg-danger-bg/40 px-3.5 py-3 text-[12px]">
              <Flag className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <div className="min-w-0 text-foreground">
                <p className="font-semibold">
                  Flagged
                  {record.reviewedBy ? ` by ${record.reviewedBy.fullName}` : ""}
                  {record.reviewedAt
                    ? ` · ${formatDateTime(record.reviewedAt)}`
                    : ""}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{record.reviewNote}</p>
              </div>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <Stat
              label="Deaths"
              value={String(record.mortalityCount)}
              tone={record.mortalityCount > 0 ? "danger" : undefined}
            />
            <Stat
              label="Culled"
              value={String(record.cullingCount)}
              sub={
                record.cullingCount > 0
                  ? (record.cullingReason ?? undefined)
                  : undefined
              }
            />
            <Stat
              label="Sick"
              value={String(record.sickCount)}
              tone={record.sickCount > 0 ? "warning" : undefined}
            />
            <Stat
              label="Feed"
              value={n(record.feedConsumedKg, "kg")}
              sub={record.feedType ?? undefined}
            />
            <Stat label="Water" value={n(record.waterConsumedLitres, "L", 0)} />
            <Stat
              label="House temp"
              value={n(record.houseTemperatureCelsius, "°C")}
            />
          </dl>

          {eggs && (
            <Panel title="Eggs">
              <div className="grid grid-cols-3 gap-3 text-[12px] tabular-nums">
                <Stat
                  label="Morning"
                  value={eggs.morningEggs.toLocaleString()}
                />
                <Stat
                  label="Afternoon"
                  value={eggs.afternoonEggs.toLocaleString()}
                />
                <Stat
                  label="Evening"
                  value={eggs.eveningEggs.toLocaleString()}
                />
              </div>
              <p className="mt-3 border-t border-border pt-2.5 text-[12.5px] tabular-nums text-foreground">
                <span className="font-semibold">
                  {eggs.totalEggs.toLocaleString()} eggs
                </span>
                <span className="ml-2 text-foreground-subtle">
                  {eggs.trayBreakdown.display}
                </span>
              </p>
            </Panel>
          )}

          {record.consumptions?.length > 0 && (
            <Panel title="From stock">
              <ul className="space-y-1.5 text-[12px] tabular-nums">
                {record.consumptions.map((line) => (
                  <li
                    key={line.id}
                    className="flex items-baseline justify-between gap-3"
                  >
                    <span className="min-w-0 truncate text-foreground">
                      {line.itemName}
                      {line.notes && (
                        <span className="ml-1.5 text-foreground-subtle">
                          · {line.notes}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-medium text-foreground">
                      {line.quantity.toLocaleString(undefined, {
                        maximumFractionDigits: 3,
                      })}{" "}
                      {line.unit}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 border-t border-border pt-2 text-[11px] text-foreground-subtle">
                {record.status === "approved"
                  ? "Deducted from stock when this record was approved."
                  : "Deducted from stock when this record is approved."}
              </p>
            </Panel>
          )}

          {growth && (
            <Panel title="Weigh-in">
              <p className="text-[12.5px] tabular-nums text-foreground">
                <span className="font-semibold">
                  {growth.averageWeightKg.toFixed(2)} kg
                </span>{" "}
                average
                {growth.sampleSize
                  ? ` · ${growth.sampleSize} birds weighed`
                  : ""}
              </p>
              {growth.notes && (
                <p className="mt-1.5 whitespace-pre-wrap text-[12px] text-foreground-muted">
                  {growth.notes}
                </p>
              )}
            </Panel>
          )}

          {(record.healthNotes || record.notes) && (
            <Panel title="Notes">
              {record.healthNotes && (
                <p className="whitespace-pre-wrap text-[12px] text-foreground-muted">
                  <span className="font-medium text-foreground">Health: </span>
                  {record.healthNotes}
                </p>
              )}
              {record.notes && (
                <p
                  className={cn(
                    "whitespace-pre-wrap text-[12px] text-foreground-muted",
                    record.healthNotes && "mt-2",
                  )}
                >
                  {record.notes}
                </p>
              )}
            </Panel>
          )}

          <Panel title="History">
            <ul className="space-y-1.5 text-[11.5px] text-foreground-muted">
              <li>
                Created by{" "}
                <b className="font-medium text-foreground">
                  {record.createdBy?.fullName ?? "Unknown"}
                </b>{" "}
                · {formatDateTime(record.createdAt)}
              </li>
              {record.submittedAt && (
                <li>
                  Submitted by{" "}
                  <b className="font-medium text-foreground">
                    {record.submittedBy?.fullName ?? "Unknown"}
                  </b>{" "}
                  · {formatDateTime(record.submittedAt)}
                </li>
              )}
              {record.reviewedAt && (
                <li>
                  {record.status === "approved" ? "Approved" : "Reviewed"} by{" "}
                  <b className="font-medium text-foreground">
                    {record.reviewedBy?.fullName ?? "Unknown"}
                  </b>{" "}
                  · {formatDateTime(record.reviewedAt)}
                </li>
              )}
            </ul>
          </Panel>
        </div>

        {(c.canEdit || c.canSubmit || c.canReview || c.canDelete) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <div>
              {c.canDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-destructive hover:text-destructive"
                  onClick={() => {
                    close();
                    onDelete(record);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {c.canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    close();
                    onEdit(record);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {record.status === "flagged" ? "Fix & resubmit" : "Edit"}
                </Button>
              )}
              {c.canSubmit && (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    close();
                    onSubmit(record);
                  }}
                >
                  <Send className="h-3.5 w-3.5" /> Submit for review
                </Button>
              )}
              {c.canReview && (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    close();
                    onReview(record);
                  }}
                >
                  <ClipboardCheck className="h-3.5 w-3.5" /> Review
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
        {title}
      </p>
      {children}
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "danger" | "warning";
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 text-[13px] font-medium tabular-nums text-foreground",
          tone === "danger" && "font-semibold text-danger",
          tone === "warning" && "text-warning",
        )}
      >
        {value}
      </dd>
      {sub && (
        <dd className="truncate text-[11px] text-foreground-subtle" title={sub}>
          {sub}
        </dd>
      )}
    </div>
  );
}
