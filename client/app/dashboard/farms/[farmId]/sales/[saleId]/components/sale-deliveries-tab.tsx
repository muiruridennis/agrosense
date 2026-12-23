// …/sales/[saleId]/components/sale-deliveries-tab.tsx
"use client";

import Link from "next/link";
import { PackageCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { TabEmpty } from "@/app/dashboard/components/tab-toolbar";
import type { SaleView } from "@/types/sales";
import {
  FULFILMENT_LABEL,
  formatQty,
  fulfilmentTone,
} from "@/utils/sales.utils";

interface Props {
  sale: SaleView;
  farmId: string;
}

const TONE_BADGE: Record<string, string> = {
  neutral: "bg-muted text-foreground-muted border-transparent",
  success: "bg-success-bg text-success border-transparent",
  warning: "bg-warning-bg text-warning border-transparent",
  danger: "bg-danger-bg text-danger border-transparent",
  info: "bg-info-bg text-info border-transparent",
};

export function SaleDeliveriesTab({ sale, farmId }: Props) {
  const lines = sale.fulfilment?.lines ?? [];
  const status = sale.fulfilment?.status ?? "none";

  if (lines.length === 0) {
    return (
      <TabEmpty
        title="No deliveries yet"
        hint="Dispatches against this sale appear here. Goods leave the farm through Dispatch."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <PackageCheck className="size-4 text-foreground-subtle" />
        <p className="text-sm text-foreground-muted">
          Delivery progress:{" "}
          <Badge
            variant="outline"
            className={TONE_BADGE[fulfilmentTone(sale.fulfilment)]}
          >
            {FULFILMENT_LABEL[status]}
          </Badge>
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
              <tr>
                <th className="px-4 py-2.5">Line</th>
                <th className="px-3 py-2.5 text-right">Sold</th>
                <th className="px-3 py-2.5 text-right">Dispatched</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lines.map((fl) => {
                const line = sale.lines.find((l) => l.id === fl.lineId);
                const over = fl.dispatched > fl.sold + 0.0005;
                const done = fl.dispatched + 0.0005 >= fl.sold;
                return (
                  <tr key={fl.lineId} className="hover:bg-table-hover">
                    <td className="px-4 py-3 font-medium">
                      {line?.description ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {formatQty(fl.sold, line?.unit)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-3 text-right tabular-nums ${
                        over ? "text-danger font-medium" : done ? "text-success" : ""
                      }`}
                    >
                      {formatQty(fl.dispatched, line?.unit)}
                    </td>
                    <td className="px-3 py-3 text-xs text-foreground-muted">
                      {over ? "Over-delivered" : done ? "Complete" : fl.dispatched > 0 ? "Partly" : "Not started"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="text-xs text-foreground-subtle">
        Dispatches are created and released on the{" "}
        <Link
          href={`/dashboard/farms/${farmId}/dispatch`}
          className="text-primary-text underline-offset-2 hover:underline"
        >
          Dispatch page
        </Link>
        .
      </p>
    </div>
  );
}