import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

/**
 * What has actually left, per sale line. Only DISPATCHED documents count: a
 * draft or ready dispatch is a plan, a voided one has been reversed.
 * Quantities are in the SALE line's unit (e.g. trays).
 */
@Injectable()
export class DispatchFulfilmentService {
  constructor(private readonly dataSource: DataSource) {}

  async dispatchedByLine(
    manager: EntityManager,
    farmId: string,
    saleId: string,
    excludeDispatchId?: string,
  ): Promise<Map<string, number>> {
    const rows: { lineId: string; qty: number }[] = await manager.query(
      `SELECT l."saleLineId" AS "lineId", COALESCE(SUM(l."saleQuantity"), 0)::float AS qty
         FROM dispatch_lines l
         JOIN dispatches d ON d.id = l."dispatchId"
        WHERE d."farmId" = $1 AND d."saleId" = $2 AND d.status = 'DISPATCHED'
          AND l."saleLineId" IS NOT NULL
          AND ($3::uuid IS NULL OR d.id <> $3::uuid)
        GROUP BY l."saleLineId"`,
      [farmId, saleId, excludeDispatchId ?? null],
    );
    return new Map(rows.map((r) => [r.lineId, Number(r.qty)]));
  }

  async dispatchedBySale(
    farmId: string,
    saleIds: string[],
  ): Promise<Map<string, Map<string, number>>> {
    const out = new Map<string, Map<string, number>>();
    if (saleIds.length === 0) return out;
    const rows: { saleId: string; lineId: string; qty: number }[] = await this.dataSource.query(
      `SELECT d."saleId" AS "saleId", l."saleLineId" AS "lineId", COALESCE(SUM(l."saleQuantity"), 0)::float AS qty
         FROM dispatch_lines l
         JOIN dispatches d ON d.id = l."dispatchId"
        WHERE d."farmId" = $1 AND d."saleId" = ANY($2::uuid[]) AND d.status = 'DISPATCHED'
          AND l."saleLineId" IS NOT NULL
        GROUP BY d."saleId", l."saleLineId"`,
      [farmId, saleIds],
    );
    for (const r of rows) {
      const m = out.get(r.saleId) ?? new Map<string, number>();
      m.set(r.lineId, Number(r.qty));
      out.set(r.saleId, m);
    }
    return out;
  }

  /** Dispatch documents that still point at the sale (not cancelled, not voided). */
  async activeDispatches(farmId: string, saleId: string): Promise<{ number: string; status: string }[]> {
    const rows: { number: string; status: string }[] = await this.dataSource.query(
      `SELECT "dispatchNumber" AS number, status FROM dispatches
        WHERE "farmId" = $1 AND "saleId" = $2 AND status IN ('DRAFT', 'READY', 'DISPATCHED')
        ORDER BY "createdAt"`,
      [farmId, saleId],
    );
    return rows;
  }
}
