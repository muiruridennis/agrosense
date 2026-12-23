// …/sales/[saleId]/components/sale-header.tsx
"use client";

import {
  Banknote,
  Download,
  MoreHorizontal,
  Pencil,
  Receipt,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SalesAccess } from "@/lib/sales/access";
import { canEditSale, canVoidSale, settlementStatusOf } from "@/lib/sales/insights";
import { cn } from "@/lib/utils";
import { SaleStatus, type SaleView } from "@/types/sales";
import {
  CATEGORY_LABEL,
  FULFILMENT_LABEL,
  SETTLEMENT_LABEL,
  TERMS_LABEL,
  formatDate,
  formatMoney,
  formatMoneyShort,
  fulfilmentOf,
  outstandingOf,
  settlementTone,
} from "@/utils/sales.utils";

interface Props {
  sale: SaleView;
  access: SalesAccess;
  onEdit: () => void;
  onRecordPayment: () => void;
  onVoid: () => void;
  onDownload: () => void;
}

const TONE_BADGE: Record<string, string> = {
  neutral: "bg-muted text-foreground-muted border-transparent",
  success: "bg-success-bg text-success border-transparent",
  warning: "bg-warning-bg text-warning border-transparent",
  danger: "bg-danger-bg text-danger border-transparent",
  info: "bg-info-bg text-info border-transparent",
};

export function SaleHeader({
  sale,
  access,
  onEdit,
  onRecordPayment,
  onVoid,
  onDownload,
}: Props) {
  const voided = sale.status === SaleStatus.VOIDED;
  const settlement = settlementStatusOf(sale);
  const owed = outstandingOf(sale);
  const editState = canEditSale(sale);
  const canVoid = canVoidSale(sale);

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-xs sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-border bg-background-subtle text-foreground-muted sm:size-16">
          <Receipt className="size-6 sm:size-7" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                  {sale.receiptNumber ?? "Sale"}
                </h1>
                <Badge
                  variant="outline"
                  className={TONE_BADGE[settlementTone(settlement)]}
                >
                  {SETTLEMENT_LABEL[settlement]}
                </Badge>
                {voided && (
                  <Badge variant="outline" className="text-danger">
                    Voided
                  </Badge>
                )}
                {sale.termsLocked && (
                  <Badge variant="outline" className="text-[10px]">
                    Terms locked
                  </Badge>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-foreground-subtle">
                <span>{sale.buyerName ?? "Walk-in customer"}</span>
                <span aria-hidden>·</span>
                <span>{CATEGORY_LABEL[sale.category]}</span>
                <span aria-hidden>·</span>
                <span>{TERMS_LABEL[sale.terms]}</span>
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {access.canManage && !voided && owed > 0.001 && (
                <Button size="sm" className="h-9" onClick={onRecordPayment}>
                  <Banknote className="mr-1.5 size-3.5" />
                  Record payment
                </Button>
              )}
              <Button variant="outline" size="sm" className="h-9" onClick={onDownload}>
                <Download className="mr-1.5 size-3.5" />
                Receipt PDF
              </Button>
              {access.canManage && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-9"
                      aria-label="More actions"
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem
                      onSelect={onEdit}
                      disabled={!editState.canEdit && !editState.canEditNotes}
                    >
                      <Pencil className="mr-2 size-4" />
                      {editState.canEdit ? "Edit sale" : "Edit notes only"}
                    </DropdownMenuItem>
                    {!voided && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={onVoid}
                          className="text-danger focus:text-danger"
                          disabled={!canVoid.allowed}
                        >
                          <XCircle className="mr-2 size-4" />
                          Void sale
                        </DropdownMenuItem>
                        {!canVoid.allowed && canVoid.reason && (
                          <p className="px-2 pb-1.5 text-[11px] leading-snug text-foreground-subtle">
                            {canVoid.reason}
                          </p>
                        )}
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="my-5 h-px bg-border" />

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
        <Fact label="Sale date" value={formatDate(sale.saleDate)} />
        <Fact
          label="Total"
          value={formatMoney(sale.totalAmount)}
        />
        <Fact
          label="Outstanding"
          value={owed > 0.001 ? formatMoney(owed) : "—"}
          valueClass={owed > 0.001 ? "text-warning" : undefined}
        />
        <Fact
          label="Due date"
          value={sale.dueDate ? formatDate(sale.dueDate) : "—"}
        />
        <Fact
          label="Delivery"
          value={FULFILMENT_LABEL[fulfilmentOf(sale)]}
        />
        <Fact
          label="Lines"
          value={`${sale.lines.length} line${sale.lines.length === 1 ? "" : "s"}`}
          sub={formatMoneyShort(sale.totalAmount)}
        />
      </dl>
    </div>
  );
}

function Fact({
  label,
  value,
  sub,
  valueClass,
}: {
  label: string;
  value: string;
  sub?: string;
  valueClass?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-foreground-subtle">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-1 truncate text-base font-semibold tabular-nums sm:text-lg",
          valueClass,
        )}
      >
        {value}
      </dd>
      {sub && (
        <p className="mt-0.5 truncate text-[11px] text-foreground-subtle">
          {sub}
        </p>
      )}
    </div>
  );
}