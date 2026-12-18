// app/dashboard/farms/[farmId]/flocks/components/records/ReviewPanel.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Flag } from "lucide-react";
import { cn } from "@/lib/utils";

import { RecordStatusBadge } from "./RecordStatusBadge";
import type { FlockDailyRecord } from "@/types/flock-records";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: FlockDailyRecord | null;
  onReview: (status: "approved" | "flagged", note?: string) => void;
  isPending?: boolean;
  /** Why the last attempt was refused (e.g. a stock shortage). */
  error?: string | null;
}

export function ReviewPanel({
  open,
  onOpenChange,
  record,
  onReview,
  isPending,
  error,
}: Props) {
  const [reviewNote, setReviewNote] = useState("");
  const [selectedAction, setSelectedAction] = useState<
    "approved" | "flagged" | null
  >(null);

  // Reset when the panel opens with a new record.
  useEffect(() => {
    if (open) {
      setReviewNote("");
      setSelectedAction(null);
    }
  }, [open, record?.id]);

  if (!record) return null;

  const handleReview = () => {
    if (selectedAction) {
      onReview(
        selectedAction,
        selectedAction === "flagged" ? reviewNote.trim() : undefined,
      );
    }
  };

  const isFlaggedAction = selectedAction === "flagged";
  const canConfirm =
    selectedAction !== null &&
    (!isFlaggedAction || reviewNote.trim().length > 0);

  const eggs = record.eggCollection?.totalEggs;
  const weight = record.growthRecord?.averageWeightKg;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Review record</DialogTitle>
          <DialogDescription>
            Approve the record as-is, or flag it for revision. Flagged records
            are returned to the submitter to correct and resubmit.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Record summary */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold tabular-nums text-foreground">
                {new Date(record.recordDate).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <RecordStatusBadge status={record.status} />
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
              <Field
                label="Mortality"
                value={
                  record.mortalityCount > 0
                    ? `${record.mortalityCount} ${
                        record.mortalityCount === 1 ? "bird" : "birds"
                      }`
                    : "None"
                }
                tone={record.mortalityCount > 0 ? "danger" : undefined}
              />
              <Field label="Feed" value={fmtKg(record.feedConsumedKg)} />
              <Field label="Water" value={fmtL(record.waterConsumedLitres)} />
              <Field
                label="Sick"
                value={
                  record.sickCount > 0 ? `${record.sickCount} birds` : "None"
                }
                tone={record.sickCount > 0 ? "warning" : undefined}
              />
              {eggs != null && (
                <Field label="Eggs collected" value={eggs.toLocaleString()} />
              )}
              {weight != null && (
                <Field label="Avg weight" value={`${weight} kg`} />
              )}
            </dl>

            {record.notes && (
              <div className="border-t border-border pt-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
                  Notes
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[12px] text-foreground-muted">
                  {record.notes}
                </p>
              </div>
            )}

            {record.consumptions?.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
                  Stock used
                </p>
                <ul className="mt-1.5 space-y-1 text-[12px] tabular-nums">
                  {record.consumptions.map((line) => (
                    <li key={line.id} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate text-foreground">
                        {line.itemName}
                      </span>
                      <span className="shrink-0 text-foreground-muted">
                        {line.quantity.toLocaleString(undefined, {
                          maximumFractionDigits: 3,
                        })}{" "}
                        {line.unit}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] text-foreground-subtle">
                  Approving deducts this from stock and books the cost to this
                  flock.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border pt-3 text-[11px]">
              <span className="text-foreground-subtle">Submitted by</span>
              <span className="font-medium text-foreground">
                {record.submittedBy?.fullName ?? "Unknown"}
              </span>
            </div>
          </div>

          {/* Decision */}
          <div className="space-y-3">
            <Label className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground">
              Decision
            </Label>
            <div className="flex gap-2">
              <Button
                variant={selectedAction === "approved" ? "default" : "outline"}
                className="flex-1 gap-2"
                onClick={() => setSelectedAction("approved")}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve
              </Button>
              <Button
                variant={
                  selectedAction === "flagged" ? "destructive" : "outline"
                }
                className="flex-1 gap-2"
                onClick={() => setSelectedAction("flagged")}
              >
                <Flag className="h-3.5 w-3.5" />
                Flag for revision
              </Button>
            </div>

            {isFlaggedAction && (
              <div className="space-y-2">
                <Label
                  htmlFor="reviewNote"
                  className="text-[11.5px] font-medium text-foreground"
                >
                  What needs to be corrected?
                </Label>
                <Textarea
                  id="reviewNote"
                  placeholder="e.g. Feed value looks off — double check the scale."
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  rows={3}
                  className={cn(
                    "resize-none",
                    reviewNote.trim().length === 0 && "border-destructive/40",
                  )}
                />
                {reviewNote.trim().length === 0 && (
                  <p className="text-[11px] text-destructive">
                    A note is required so the submitter knows what to fix.
                  </p>
                )}
              </div>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
            >
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="flex gap-2 border-t border-border pt-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleReview}
              disabled={!canConfirm || isPending}
              variant={isFlaggedAction ? "destructive" : "default"}
              className="flex-1"
            >
              {isPending
                ? "Processing…"
                : selectedAction === "flagged"
                  ? "Flag record"
                  : selectedAction === "approved"
                    ? "Approve record"
                    : "Confirm"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Sub-parts ────────────────────────────────────────────── */

function Field({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "danger" | "warning";
}) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 text-[12px] tabular-nums",
          tone === "danger" && "font-semibold text-danger",
          tone === "warning" && "font-medium text-warning",
          !tone && "text-foreground",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function fmtKg(v: string | number | null | undefined): string {
  if (v == null) return "—";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (Number.isNaN(n)) return "—";
  return `${n.toFixed(1)} kg`;
}

function fmtL(v: string | number | null | undefined): string {
  if (v == null) return "—";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (Number.isNaN(n)) return "—";
  return `${n.toFixed(0)} L`;
}