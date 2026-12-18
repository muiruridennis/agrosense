import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Step 5b: removes the transition leftovers. Run it only after the backfill
 * has been verified in production and the old Finance code (buyers,
 * acknowledgements, receipts, manual revenue) has been removed. It is the one
 * step that is not trivially reversible in practice, so keep it separate.
 *
 *  - sale_acknowledgements.saleId becomes required; revenueEntryId, its
 *    foreign key and its two unique indexes go.
 *  - finance_settings.receiptSequence goes (the counter lives in sales_settings).
 */
export class ContractSalesSchema1797465600000 implements MigrationInterface {
  name = 'ContractSalesSchema1797465600000';

  public async up(q: QueryRunner): Promise<void> {
    const orphan: { n: number }[] = await q.query(
      `SELECT count(*)::int n FROM sale_acknowledgements WHERE "saleId" IS NULL`,
    );
    if (orphan[0].n !== 0) {
      throw new Error(`${orphan[0].n} acknowledgement(s) still have no sale. Run the backfill first.`);
    }
    await q.query(`ALTER TABLE "sale_acknowledgements" ALTER COLUMN "saleId" SET NOT NULL`);

    await q.query(`DROP INDEX IF EXISTS "uq_ack_one_pending"`);
    await q.query(`DROP INDEX IF EXISTS "uq_ack_one_confirmed"`);
    await q.query(`DROP INDEX IF EXISTS "idx_ack_farm_entry"`);
    const fks: { conname: string }[] = await q.query(
      `SELECT conname FROM pg_constraint
        WHERE conrelid = 'sale_acknowledgements'::regclass AND contype = 'f'
          AND confrelid = 'revenue_entries'::regclass`,
    );
    for (const { conname } of fks) {
      await q.query(`ALTER TABLE "sale_acknowledgements" DROP CONSTRAINT "${conname}"`);
    }
    await q.query(`ALTER TABLE "sale_acknowledgements" DROP COLUMN "revenueEntryId"`);

    await q.query(`ALTER TABLE "finance_settings" DROP COLUMN "receiptSequence"`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "finance_settings" ADD COLUMN "receiptSequence" integer NOT NULL DEFAULT 0`);
    await q.query(`
      UPDATE finance_settings f SET "receiptSequence" = s."receiptSequence"
        FROM sales_settings s WHERE s."farmId" = f."farmId"`);

    await q.query(`ALTER TABLE "sale_acknowledgements" ADD COLUMN "revenueEntryId" uuid`);
    await q.query(`
      UPDATE sale_acknowledgements a SET "revenueEntryId" = e.id
        FROM revenue_entries e
       WHERE e."sourceType" = 'sales_module' AND e."sourceId" = a."saleId"`);
    await q.query(`
      ALTER TABLE "sale_acknowledgements"
        ADD CONSTRAINT "FK_ack_revenue_entry" FOREIGN KEY ("revenueEntryId")
        REFERENCES "revenue_entries"("id") ON DELETE RESTRICT`);
    await q.query(`CREATE INDEX "idx_ack_farm_entry" ON "sale_acknowledgements" ("farmId", "revenueEntryId")`);
    await q.query(`CREATE UNIQUE INDEX "uq_ack_one_confirmed" ON "sale_acknowledgements" ("revenueEntryId") WHERE "status" = 'confirmed'`);
    await q.query(`CREATE UNIQUE INDEX "uq_ack_one_pending" ON "sale_acknowledgements" ("revenueEntryId") WHERE "status" = 'pending'`);
    await q.query(`ALTER TABLE "sale_acknowledgements" ALTER COLUMN "saleId" DROP NOT NULL`);
  }
}
