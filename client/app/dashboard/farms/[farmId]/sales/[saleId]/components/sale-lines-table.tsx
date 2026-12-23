// …/sales/[saleId]/components/sale-lines-table.tsx
"use client";

import { MobileRow } from "@/app/dashboard/components/tab-toolbar";
import { Card } from "@/components/ui/card";
import { dispatchedByLine } from "@/lib/sales/insights";
import type { SaleView } from "@/types/sales";
import {
  formatMoney,
  formatQty,
  UNIT_LABEL,
} from "@/utils/sales.utils";

interface Props {
  sale: SaleView;
}

export function SaleLinesTable({ sale }: Props) {
  const dispatched = dispatchedByLine(sale);

  return (
    <div className="space-y-4">
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-table-header text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
              <tr>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit price</th>
                <th className="px-3 py-2.5 text-right">Line total</th>
                <th className="px-3 py-2.5 text-right">Dispatched</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sale.lines.map((l) => {
                const out = dispatched.get(l.id) ?? 0;
                const over = out > l.quantity + 0.0005;
                return (
                  <tr key={l.id} className="hover:bg-table-hover">
                    <td className="px-4 py-3">
                      <p className="font-medium">{l.description}</p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {formatQty(l.quantity, l.unit)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-foreground-muted">
                      {formatMoney(l.unitPrice)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums">
                      {formatMoney(l.lineTotal)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-3 py-3 text-right tabular-nums ${
                        over ? "text-danger font-medium" : out > 0 ? "text-success" : "text-foreground-subtle"
                      }`}
                    >
                      {out > 0 ? formatQty(out, l.unit) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="space-y-2.5 md:hidden">
        {sale.lines.map((l) => (
          <MobileRow key={l.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">{l.description}</p>
                <p className="mt-0.5 text-xs text-foreground-subtle">
                  {formatQty(l.quantity, l.unit)} × {formatMoney(l.unitPrice)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">
                {formatMoney(l.lineTotal)}
              </p>
            </div>
          </MobileRow>
        ))}
      </div>

      <div className="flex justify-end border-t border-border pt-3 text-sm">
        <span className="text-foreground-muted">Total:&nbsp;</span>
        <span className="font-semibold tabular-nums">
          {formatMoney(sale.totalAmount)}
        </span>
      </div>
    </div>
  );
}