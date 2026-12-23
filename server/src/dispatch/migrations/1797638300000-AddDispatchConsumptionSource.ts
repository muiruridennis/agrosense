import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Lets Inventory record stock consumptions that belong to a dispatch: adds the
 * 'dispatch' value to the stock_consumptions.sourceType enum (the code side is
 * StockConsumptionSource.DISPATCH). Idempotent.
 *
 * Postgres will not let a new enum value be used in the transaction that added
 * it, so run migrations with `typeorm migration:run --transaction each`.
 * Must run before the Dispatch module releases anything (any time before
 * CreateDispatchModule is fine).
 */
export class AddDispatchConsumptionSource1797638300000 implements MigrationInterface {
  name = 'AddDispatchConsumptionSource1797638300000';

  public async up(q: QueryRunner): Promise<void> {
    const rows: { udt_name: string }[] = await q.query(
      `SELECT udt_name FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'stock_consumptions' AND column_name = 'sourceType'`,
    );
    if (rows.length === 0) throw new Error('stock_consumptions.sourceType not found');
    await q.query(`ALTER TYPE "${rows[0].udt_name}" ADD VALUE IF NOT EXISTS 'dispatch'`);
  }

  /** Postgres cannot remove an enum value; leaving it in place is harmless. */
  public async down(): Promise<void> {
    /* intentionally empty */
  }
}
