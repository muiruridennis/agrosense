import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Makes sure the sourceType enums of revenue_entries AND cost_entries have the
 * 'sales_module' value. EntrySource.SALES_MODULE was "reserved" in the code, but
 * a database created before it was added would not have it, and every sale
 * posted by Finance would fail with "invalid input value for enum". Cost
 * entries never use the value, but both tables share one enum in the entities
 * (LedgerEntryBase), so adding it to both keeps `migration:generate` quiet
 * instead of proposing to rebuild the cost table's enum and index.
 *
 * Idempotent: does nothing if the value is already there.
 *
 * IMPORTANT: Postgres does not let a new enum value be used in the same
 * transaction that added it. Run migrations with
 *     typeorm migration:run --transaction each
 * (TypeORM's default, "all", would run this and the backfill together).
 */
export class AddSalesModuleEntrySource1797292800001 implements MigrationInterface {
  name = 'AddSalesModuleEntrySource1797292800001';

  public async up(q: QueryRunner): Promise<void> {
    for (const table of ['revenue_entries', 'cost_entries']) {
      const rows: { udt_name: string }[] = await q.query(
        `SELECT udt_name FROM information_schema.columns
         WHERE table_schema = current_schema() AND table_name = $1 AND column_name = 'sourceType'`,
        [table],
      );
      if (rows.length === 0) throw new Error(`${table}.sourceType not found`);
      await q.query(`ALTER TYPE "${rows[0].udt_name}" ADD VALUE IF NOT EXISTS 'sales_module'`);
    }
  }

  /** Postgres cannot remove an enum value; leaving it in place is harmless. */
  public async down(): Promise<void> {
    /* intentionally empty */
  }
}
