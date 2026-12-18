import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Lets a sale say which flock its eggs or birds came from (food-safety check
 * and per-flock revenue reports). Plain uuid, no foreign key, like the same
 * column on the ledger entries.
 *
 * Idempotent, and safe to run before OR after the backfill: it also copies the
 * flock from the ledger entry for any sale that has one there and none here.
 */
export class AddSaleFlockLink1797292800002 implements MigrationInterface {
  name = 'AddSaleFlockLink1797292800002';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "sales" ADD COLUMN IF NOT EXISTS "relatedFlockId" uuid`);
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_sale_farm_flock" ON "sales" ("farmId", "relatedFlockId")`,
    );
    await q.query(`
      UPDATE sales s SET "relatedFlockId" = e."relatedFlockId"
        FROM revenue_entries e
       WHERE e."sourceType" = 'sales_module' AND e."sourceId" = s.id
         AND s."relatedFlockId" IS NULL AND e."relatedFlockId" IS NOT NULL
    `);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX IF EXISTS "idx_sale_farm_flock"`);
    await q.query(`ALTER TABLE "sales" DROP COLUMN IF EXISTS "relatedFlockId"`);
  }
}
