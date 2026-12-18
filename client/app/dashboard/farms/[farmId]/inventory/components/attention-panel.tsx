// …/inventory/components/attention-panel.tsx
//
// One prioritised list instead of three side panels (alerts / reorder /
// expiring). One row per item, with the reasons it's here and the action that
// fixes it. Alerts stay reachable inside the row so they can still be
// acknowledged or resolved.
"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, ChevronDown, CircleAlert, ShoppingCart, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAcknowledgeAlert } from "@/lib/hooks/useInventory";
import type { InventoryAccess } from "@/lib/inventory/access";
import {
  suggestReorder,
  type AttentionRow,
} from "@/lib/inventory/insights";
import { cn } from "@/lib/utils";
import { StockAlertStatus, type CurrentStock, type StockAlert } from "@/types/inventory";
import { ALERT_TYPE_LABEL, formatRelative, severityVisual } from "@/utils/inventory.utils";

import { ResolveAlertDialog } from "./resolve-alert-dialog";

interface Props {
  rows: AttentionRow[];
  itemsById: Map<string, CurrentStock>;
  farmId: string;
  access: InventoryAccess;
  onRecordPurchase: (itemId: string, suggestedQuantity?: number) => void;
  onWriteOff: (itemId: string) => void;
}

const DOT = {
  critical: "bg-danger",
  warning: "bg-warning",
  info: "bg-foreground-subtle",
} as const;

export function AttentionPanel({
  rows,
  itemsById,
  farmId,
  access,
  onRecordPurchase,
  onWriteOff,
}: Props) {
  const [resolveTarget, setResolveTarget] = useState<StockAlert | null>(null);
  const ack = useAcknowledgeAlert(farmId);

  return (
    <Card id="needs-attention" className="scroll-mt-20 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-warning" />
          <h2 className="font-semibold">Needs attention</h2>
        </div>
        {rows.length > 0 && (
          <Badge variant="outline" className="bg-muted">
            {rows.length}
          </Badge>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-2 py-8 text-center">
          <CheckCheck className="size-6 text-success" />
          <p className="text-sm text-foreground-muted">
            Stock levels, expiry dates and alerts are all in order.
          </p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {rows.map((row) => (
            <Row
              key={row.itemId}
              row={row}
              item={itemsById.get(row.itemId)}
              farmId={farmId}
              access={access}
              onRecordPurchase={onRecordPurchase}
              onWriteOff={onWriteOff}
              onAcknowledge={(id) => ack.mutate(id)}
              acknowledging={ack.isPending}
              onResolve={setResolveTarget}
            />
          ))}
        </ul>
      )}

      <ResolveAlertDialog
        alert={resolveTarget}
        onOpenChange={(open) => !open && setResolveTarget(null)}
        farmId={farmId}
      />
    </Card>
  );
}

function Row({
  row,
  item,
  farmId,
  access,
  onRecordPurchase,
  onWriteOff,
  onAcknowledge,
  acknowledging,
  onResolve,
}: {
  row: AttentionRow;
  item?: CurrentStock;
  farmId: string;
  access: InventoryAccess;
  onRecordPurchase: Props["onRecordPurchase"];
  onWriteOff: Props["onWriteOff"];
  onAcknowledge: (alertId: string) => void;
  acknowledging: boolean;
  onResolve: (alert: StockAlert) => void;
}) {
  const [open, setOpen] = useState(false);
  const suggestion = item && row.needsPurchase ? suggestReorder(item) : null;
  const activeAlerts = row.alerts.filter((a) => a.alertStatus === StockAlertStatus.ACTIVE);
  const unit = item?.purchaseUnit ?? item?.unit ?? row.unit;

  return (
    <li className="py-3.5">
      <div className="flex items-start gap-3">
        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[row.severity])} aria-hidden />
        <div className="min-w-0 flex-1">
          <Link
            href={`/dashboard/farms/${farmId}/inventory/${row.itemId}`}
            className="text-sm font-medium hover:underline"
          >
            {row.itemName}
          </Link>

          <ul className="mt-1 space-y-0.5">
            {row.reasons.map((r, i) => (
              <li
                key={`${r.kind}-${r.lotId ?? i}`}
                className={cn("text-xs", r.tone === "danger" ? "text-danger" : "text-warning")}
              >
                {r.text}
              </li>
            ))}
            {row.reasons.length === 0 &&
              row.alerts.map((a) => (
                <li key={a.id} className="text-xs text-foreground-muted">
                  {a.message}
                </li>
              ))}
          </ul>

          {suggestion && (
            <p className="mt-1.5 text-xs text-foreground-subtle">
              Suggested order:{" "}
              <span className="font-medium text-foreground">
                {suggestion.purchaseQuantity.toLocaleString(undefined, { maximumFractionDigits: 3 })} {unit}
                {suggestion.roundedToPurchaseUnits &&
                  ` (${suggestion.baseQuantity.toLocaleString(undefined, { maximumFractionDigits: 3 })} ${row.unit})`}
              </span>{" "}
              — about {Math.round(suggestion.daysCovered)} days of supply at recent use.
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {access.canManage && row.needsPurchase && (
              <Button
                size="sm"
                className="h-8"
                onClick={() => onRecordPurchase(row.itemId, suggestion?.purchaseQuantity)}
              >
                <ShoppingCart className="mr-1.5 size-3.5" />
                Record purchase
              </Button>
            )}
            {access.canManage && row.hasExpiredLot && (
              <Button
                size="sm"
                variant="outline"
                className="h-8"
                onClick={() => onWriteOff(row.itemId)}
              >
                <Trash2 className="mr-1.5 size-3.5" />
                Write off expired
              </Button>
            )}
            {row.alerts.length > 0 && (
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className="inline-flex items-center gap-1 text-xs text-foreground-muted hover:text-foreground"
              >
                {row.alerts.length} alert{row.alerts.length === 1 ? "" : "s"}
                <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
              </button>
            )}
          </div>

          {open && (
            <ul className="mt-2.5 space-y-2">
              {row.alerts.map((a) => {
                const sev = severityVisual(a.severity);
                const isActive = a.alertStatus === StockAlertStatus.ACTIVE;
                return (
                  <li key={a.id} className="rounded-md border border-border bg-background-subtle p-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className={sev.badgeClass}>
                        {sev.label}
                      </Badge>
                      <span className="text-[11px] text-foreground-subtle">
                        {ALERT_TYPE_LABEL[a.alertType]} · {formatRelative(a.createdAt)}
                        {!isActive && " · acknowledged"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-snug">{a.message}</p>
                    <div className="mt-2 flex gap-2">
                      {isActive && access.canRecordUsage && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          disabled={acknowledging}
                          onClick={() => onAcknowledge(a.id)}
                        >
                          <Check className="mr-1 size-3" />
                          Acknowledge
                        </Button>
                      )}
                      {access.canManage && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => onResolve(a)}
                        >
                          <CircleAlert className="mr-1 size-3" />
                          Resolve
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {activeAlerts.length === 0 && row.alerts.length > 0 && !open && (
            <span className="sr-only">Alerts acknowledged</span>
          )}
        </div>
      </div>
    </li>
  );
}