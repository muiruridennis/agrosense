import { QTY_TOLERANCE } from './sale-calc';

export type FulfilmentStatus = 'none' | 'partial' | 'complete' | 'over';

export interface SaleLineFulfilment {
  lineId: string;
  sold: number;
  dispatched: number;
}

export interface SaleFulfilment {
  status: FulfilmentStatus;
  lines: SaleLineFulfilment[];
}

/**
 * Delivery progress of a sale, in the sale's own units.
 *   none      nothing has left
 *   partial   some lines are short
 *   complete  every line has been delivered in full
 *   over      at least one line has had more dispatched than was sold
 */
export function computeFulfilment(
  lines: { id: string; quantity: number }[],
  dispatched: Map<string, number> | undefined,
): SaleFulfilment {
  const rows = lines.map((l) => ({
    lineId: l.id,
    sold: l.quantity,
    dispatched: dispatched?.get(l.id) ?? 0,
  }));
  const any = rows.some((r) => r.dispatched > QTY_TOLERANCE);
  const over = rows.some((r) => r.dispatched > r.sold + QTY_TOLERANCE);
  const complete = rows.every((r) => r.dispatched + QTY_TOLERANCE >= r.sold);
  const status: FulfilmentStatus = !any ? 'none' : over ? 'over' : complete ? 'complete' : 'partial';
  return { status, lines: rows };
}
