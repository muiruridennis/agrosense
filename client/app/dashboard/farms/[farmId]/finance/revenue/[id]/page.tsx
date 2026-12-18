"use client";

import { use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  ShieldCheck,
  StickyNote,
  MoreHorizontal,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useScope } from "@/lib/hooks/useScope";
import { useRevenue, useVoidRevenue } from "@/lib/hooks/useFinance";
import {
  useAcknowledgement,
  useManualAcknowledgement,
} from "@/lib/hooks/useAcknowledgement";
import { useReceiptDownload } from "@/lib/hooks/useReceiptDownload";
import { EntryDetail } from "../../components/entry-detail";
import { VoidDialog } from "@/app/dashboard/farms/[farmId]/inventory/components/void-dialog";
import { RecordPaymentDialog } from "../../components/record-payment-dialog";

interface Props {
  params: Promise<{ id: string }>;
}

export default function RevenueDetailPage({ params }: Props) {
  const { id } = use(params);
  const { farmId } = useScope();
  const q = useRevenue(farmId ?? "", id);
  const voidMutation = useVoidRevenue(farmId ?? "");
  const [voidOpen, setVoidOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const isRevenue = q.data?.entry && "category" in q.data.entry;
  const hasBuyer = isRevenue && !!(q.data?.entry as any)?.buyerId;

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky page header */}
      <div className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="dashboard-container py-3">
          <Link
            href={`/dashboard/farms/${farmId}/finance/revenue`}
            className="inline-flex items-center gap-1.5 text-sm text-foreground-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to revenue
          </Link>
        </div>
      </div>

      <div className="dashboard-container py-6">
        {q.isLoading && <PageSkeleton />}

        {!q.isLoading && q.isError && (
          <Card className="mx-auto flex max-w-lg flex-col items-center gap-3 p-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger">
              <AlertCircle className="size-6" />
            </div>
            <div>
              <p className="text-lg font-semibold">Revenue entry not found</p>
              <p className="mt-1 text-sm text-foreground-muted">
                It may have been voided or belongs to a different farm.
              </p>
            </div>
            <Link
              href={`/dashboard/farms/${farmId}/finance/revenue`}
              className="mt-2"
            >
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-1.5 size-4" />
                Return to revenue list
              </Button>
            </Link>
          </Card>
        )}

        {q.data && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            {/* ── Main column ─────────────────────────────── */}
            <div className="space-y-6">
              <EntryDetail
                kind="revenue"
                entry={q.data.entry}
                payments={q.data.payments}
                onVoid={() => setVoidOpen(true)}
                onRecordPayment={() => setPaymentOpen(true)}
              />
            </div>

            {/* ── Side column ─────────────────────────────── */}
            <aside className="space-y-4 lg:sticky lg:top-[69px] lg:self-start">
              {hasBuyer && !q.data.entry.voidedAt && (
                <AcknowledgementSection entryId={id} />
              )}
              {(q.data.entry.voidedAt || hasBuyer) && (
                <ReceiptDownloadCard
                  entryId={id}
                  voided={!!q.data.entry.voidedAt}
                />
              )}
            </aside>
          </div>
        )}
      </div>

      <VoidDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Void revenue entry"
        description="The entry will remain in the audit trail but its effect will be reversed. Payments must be voided first."
        isPending={voidMutation.isPending}
        onConfirm={(reason) => {
          voidMutation.mutate(
            { id, reason },
            { onSuccess: () => setVoidOpen(false) },
          );
        }}
      />

      {q.data && (
        <RecordPaymentDialog
          open={paymentOpen}
          onOpenChange={setPaymentOpen}
          farmId={farmId ?? ""}
          preselectedEntryId={id}
          preselectedDirection="revenue"
        />
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────
// Page skeleton
// ────────────────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────
// Acknowledgement section
// ────────────────────────────────────────────────────────────────────────

function AcknowledgementSection({ entryId }: { entryId: string }) {
  const ack = useAcknowledgement(entryId);
  const manual = useManualAcknowledgement(entryId);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");

  if (ack.isLoading) {
    return (
      <Card className="space-y-3 p-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-24 w-full" />
      </Card>
    );
  }

  if (ack.isError) {
    return (
      <Card className="flex items-start gap-3 p-5">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-danger" />
        <div>
          <p className="font-medium">Acknowledgement unavailable</p>
          <p className="mt-0.5 text-sm text-foreground-muted">
            Please retry later.
          </p>
        </div>
      </Card>
    );
  }

  const record = ack.data;
  const isAcknowledged = record?.state === "confirmed";
  const isExpired = record?.state === "expired";

  const safeNote =
    typeof record?.note === "string" && record.note !== "[object Object]"
      ? record.note
      : null;

  const statusLabel = isAcknowledged
    ? "Acknowledged"
    : isExpired
      ? "Expired"
      : record?.state === "pending"
        ? "Awaiting buyer"
        : "Not started";

  const statusClasses = isAcknowledged
    ? "border-success/30 bg-success-bg text-success"
    : "border-warning/30 bg-warning-bg text-warning";

  return (
    <Card className="overflow-hidden p-0">
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
            isAcknowledged
              ? "bg-success-bg text-success"
              : "bg-warning-bg text-warning"
          }`}
        >
          {isAcknowledged ? (
            <ShieldCheck className="size-5" />
          ) : (
            <Clock3 className="size-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Buyer acknowledgement</h3>
            <Badge variant="outline" className={statusClasses}>
              {statusLabel}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-foreground-muted">
            {isAcknowledged
              ? "The buyer has confirmed this entry. Recorded in the audit trail."
              : isExpired
                ? "The confirmation window expired. Record an alternative or request a new one."
                : "Waiting on the buyer. You can record a signed or verbal confirmation manually."}
          </p>
        </div>
      </div>

      {/* Body */}
      {isAcknowledged ? (
        <dl className="divide-y divide-border">
          <DetailRow
            icon={<Clock3 className="size-4" />}
            label="Confirmed at"
            value={
              record.confirmedAt
                ? new Date(record.confirmedAt).toLocaleString()
                : "—"
            }
          />
          <DetailRow
            icon={<ShieldCheck className="size-4" />}
            label="Method"
            value={
              record.method === "manual"
                ? "Manual farm attestation"
                : record.method === "sms_code"
                  ? "Buyer SMS confirmation"
                  : "Recorded confirmation"
            }
          />
          {safeNote && (
            <DetailRow
              icon={<StickyNote className="size-4" />}
              label="Audit note"
              value={safeNote}
              multiline
            />
          )}
        </dl>
      ) : (
        <div className="space-y-3 p-5">
          <p className="text-sm text-foreground-muted">
            Only record this if the buyer&apos;s confirmation is backed by a
            signed document or a direct conversation.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setNoteOpen(true)}
            disabled={manual.isPending}
          >
            <CheckCircle2 className="mr-1.5 size-4" />
            Record manually
          </Button>
        </div>
      )}

      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record acknowledgement</DialogTitle>
            <DialogDescription>
              Confirm the buyer has acknowledged this entry. Add an optional
              note for the audit trail.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="ack-note">Note (optional)</Label>
            <Textarea
              id="ack-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Confirmed via phone call on 12 May"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNoteOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                manual.mutate(
                  { note: note.trim() || undefined },
                  {
                    onSuccess: () => {
                      setNoteOpen(false);
                      setNote("");
                    },
                  },
                );
              }}
              disabled={manual.isPending}
            >
              {manual.isPending ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function DetailRow({
  icon,
  label,
  value,
  multiline,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 px-5 py-3">
      <span className="mt-0.5 text-foreground-subtle">{icon}</span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
          {label}
        </dt>
        <dd
          className={`mt-0.5 text-sm ${multiline ? "whitespace-pre-wrap" : ""}`}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────
// Receipt download card
// ────────────────────────────────────────────────────────────────────────

function ReceiptDownloadCard({
  entryId,
  voided,
}: {
  entryId: string;
  voided: boolean;
}) {
  const download = useReceiptDownload(entryId);

  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground-muted">
          <FileText className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">Receipt</h3>
          <p className="mt-0.5 text-sm text-foreground-muted">
            {voided
              ? "Download a copy of this voided entry for your records."
              : "Download a PDF receipt for this confirmed entry."}
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="mt-4 w-full"
        onClick={() => download.mutate()}
        disabled={download.isPending}
      >
        <Download className="mr-1.5 size-4" />
        {download.isPending ? "Preparing…" : "Download receipt"}
      </Button>
    </Card>
  );
}