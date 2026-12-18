// app/dashboard/farms/[farmId]/flocks/components/records/TodayRecordCard.tsx
//
// The one question the records tab must answer first: "is today done?"
"use client";

import Link from "next/link";
import { CheckCircle2, ClipboardPlus, Flag, Hourglass, PencilLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRecordOnDate } from "@/lib/hooks/useFlockDailyRecords";
import { cn } from "@/lib/utils";

interface Props {
  farmId: string;
  flockId: string;
  today: string;
  /** Only active flocks take records. */
  active: boolean;
  onOpenRecord: (id: string) => void;
}

export function TodayRecordCard({
  farmId,
  flockId,
  today,
  active,
  onOpenRecord,
}: Props) {
  const { data: record, isLoading } = useRecordOnDate(
    farmId,
    flockId,
    today,
    active,
  );

  if (!active) return null;

  if (isLoading) {
    return <div className="h-[68px] animate-pulse rounded-2xl bg-muted/60" />;
  }

  const base = `/dashboard/farms/${farmId}/flocks/${flockId}/records`;

  let tone = "border-border bg-card";
  let icon = <ClipboardPlus className="h-4 w-4" />;
  let title = "Today's record isn't logged yet";
  let body = "Takes about a minute — deaths, feed, eggs.";
  let action: React.ReactNode = (
    <Button asChild size="sm" className="h-9">
      <Link href={`${base}/new`}>Log today</Link>
    </Button>
  );

  if (record) {
    const canEdit = record.capabilities.canEdit;
    switch (record.status) {
      case "draft":
        tone = "border-warning/25 bg-warning-bg/30";
        icon = <PencilLine className="h-4 w-4 text-warning" />;
        title = "You have a draft for today";
        body = "It hasn't been sent for review yet.";
        action = canEdit ? (
          <Button asChild size="sm" className="h-9">
            <Link href={`${base}/${record.id}/edit`}>Continue</Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" className="h-9" onClick={() => onOpenRecord(record.id)}>
            View
          </Button>
        );
        break;
      case "flagged":
        tone = "border-danger/25 bg-danger-bg/30";
        icon = <Flag className="h-4 w-4 text-danger" />;
        title = "Today's record was flagged";
        body = record.reviewNote ?? "A reviewer asked for a correction.";
        action = canEdit ? (
          <Button asChild size="sm" className="h-9">
            <Link href={`${base}/${record.id}/edit`}>Fix & resubmit</Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" className="h-9" onClick={() => onOpenRecord(record.id)}>
            View
          </Button>
        );
        break;
      case "submitted":
        tone = "border-info/25 bg-info-bg/30";
        icon = <Hourglass className="h-4 w-4 text-info" />;
        title = "Today's record is waiting for review";
        body = "Nothing more to do unless it comes back flagged.";
        action = (
          <Button size="sm" variant="outline" className="h-9" onClick={() => onOpenRecord(record.id)}>
            View
          </Button>
        );
        break;
      case "approved":
        tone = "border-success/25 bg-success-bg/30";
        icon = <CheckCircle2 className="h-4 w-4 text-success" />;
        title = "Today is logged and approved";
        body = "";
        action = (
          <Button size="sm" variant="outline" className="h-9" onClick={() => onOpenRecord(record.id)}>
            View
          </Button>
        );
        break;
    }
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3",
        tone,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 shrink-0 text-foreground-muted">{icon}</span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-foreground">{title}</p>
          {body && (
            <p className="mt-0.5 line-clamp-2 text-[11.5px] text-foreground-subtle">
              {body}
            </p>
          )}
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}