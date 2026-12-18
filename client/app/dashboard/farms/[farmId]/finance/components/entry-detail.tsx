"use client";

import { Archive, CheckCircle2, Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CostEntry, FinancePayment, RevenueEntry } from "@/types/finance";
import {
  COST_CATEGORY_LABEL,
  formatDate,
  formatMoney,
  formatQty,
  PAYMENT_METHOD_LABEL,
  paymentStatusBadge,
  REVENUE_CATEGORY_LABEL,
} from "@/utils/finance.utils";

interface Props {
  kind: "cost" | "revenue";
  entry: CostEntry | RevenueEntry;
  payments: FinancePayment[];
  onVoid: () => void;
  onRecordPayment: () => void;
}

export function EntryDetail({
  kind,
  entry,
  payments,
  onVoid,
  onRecordPayment,
}: Props) {
  const isCost = kind === "cost";
  const category = isCost
    ? COST_CATEGORY_LABEL[(entry as CostEntry).category]
    : REVENUE_CATEGORY_LABEL[(entry as RevenueEntry).category];
  const ps = paymentStatusBadge(entry.paymentStatus);

  const canVoid =
    entry.sourceType === "manual" && !entry.voidedAt && entry.amountPaid === 0;

  const canPay =
    entry.sourceType === "manual" &&
    !entry.voidedAt &&
    entry.outstanding > 0 &&
    !(isCost && (entry as CostEntry).entryType === "stock_usage");

  const progressPct =
    entry.totalAmount > 0
      ? Math.min(100, (entry.amountPaid / entry.totalAmount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* ── Hero summary ─────────────────────────────────── */}
      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:justify-between">
          {/* Left: identity + amount */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={ps.className}>
                {ps.label}
              </Badge>
              <Badge
                variant="outline"
                className="rounded-full bg-muted text-foreground-muted"
              >
                {category}
              </Badge>
              {entry.voidedAt && (
                <Badge
                  variant="outline"
                  className="rounded-full bg-danger-bg text-danger"
                >
                  Voided
                </Badge>
              )}
            </div>

            <p className="mt-4 text-xs font-medium uppercase tracking-wide text-foreground-subtle">
              {isCost ? "Total cost" : "Total revenue"}
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
              {formatMoney(entry.totalAmount)}
            </p>

            <h1 className="mt-3 text-lg font-semibold text-foreground">
              {entry.description}
            </h1>
            <p className="mt-1 text-sm text-foreground-muted">
              {formatDate(entry.entryDate)}
              {entry.counterparty ? ` · ${entry.counterparty}` : ""}
            </p>
          </div>

          {/* Right: actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            {canPay && (
              <Button size="sm" onClick={onRecordPayment}>
                <Plus className="mr-1.5 size-4" />
                Record payment
              </Button>
            )}
            {canVoid && (
              <Button variant="outline" size="sm" onClick={onVoid}>
                <Archive className="mr-1.5 size-4" />
                Void entry
              </Button>
            )}
          </div>
        </div>

        {/* Payment progress */}
        {entry.totalAmount > 0 && (
          <div className="border-t border-border px-6 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-foreground-muted">
                <span className="font-medium text-foreground">
                  {formatMoney(entry.amountPaid)}
                </span>{" "}
                paid of {formatMoney(entry.totalAmount)}
              </span>
              <span className="tabular-nums text-foreground-muted">
                {Math.round(progressPct)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-success transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {entry.outstanding > 0 && (
              <p className="mt-2 text-sm text-danger">
                {formatMoney(entry.outstanding)} outstanding
                {entry.dueDate ? ` · due ${formatDate(entry.dueDate)}` : ""}
              </p>
            )}
          </div>
        )}
      </Card>

      {/* ── Details ──────────────────────────────────────── */}
      <Card className="p-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          Details
        </h2>
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {entry.quantity !== null && (
            <Row label="Quantity" value={formatQty(entry.quantity, entry.unit)} />
          )}
          {entry.unitPrice !== null && (
            <Row label="Unit price" value={formatMoney(entry.unitPrice)} />
          )}
          {entry.documentNumber && (
            <Row label="Document" value={entry.documentNumber} mono />
          )}
          <Row
            label="Source"
            value={entry.sourceType.replace(/_/g, " ")}
            capitalize
          />
          <Row
            label="Recorded by"
            value={entry.recordedByActor?.name ?? entry.recordedBy ?? "System"}
          />
          {entry.notes && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
                Notes
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                {entry.notes}
              </dd>
            </div>
          )}
        </dl>
      </Card>

      {/* ── Payments ─────────────────────────────────────── */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
            Payments
          </h2>
          <span className="text-sm text-foreground-muted">
            {payments.length} record{payments.length === 1 ? "" : "s"}
          </span>
        </div>

        {payments.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-lg border border-dashed border-border px-6 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground-subtle">
              <Receipt className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium">No payments yet</p>
            <p className="mt-0.5 text-sm text-foreground-muted">
              {canPay
                ? "Record the first payment to start tracking this entry."
                : "Payments will appear here once recorded."}
            </p>
            {canPay && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={onRecordPayment}
              >
                <Plus className="mr-1.5 size-4" />
                Record payment
              </Button>
            )}
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {payments.map((p) => (
              <li
                key={p.id}
                className={`flex items-center gap-4 py-3 ${
                  p.voidedAt ? "opacity-60" : ""
                }`}
              >
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                    p.voidedAt
                      ? "bg-muted text-foreground-subtle"
                      : "bg-success-bg text-success"
                  }`}
                >
                  <CheckCircle2 className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">
                      {PAYMENT_METHOD_LABEL[p.method]}
                    </p>
                    {p.voidedAt && (
                      <Badge
                        variant="outline"
                        className="rounded-full bg-muted text-[10px] text-foreground-muted"
                      >
                        Voided
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-foreground-subtle">
                    {formatDate(p.paidDate)}
                    {p.reference ? ` · ${p.reference}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-medium tabular-nums">
                  {formatMoney(p.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────

function Row({
  label,
  value,
  capitalize,
  mono,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-foreground-subtle">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm ${capitalize ? "capitalize" : ""} ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}