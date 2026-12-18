import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Step 5a of the Sales split: turns every existing manual sale (revenue entry)
 * into a Sale, IN PLACE.
 *
 *  - The Sale reuses the revenue entry's id, so old links, payments and the
 *    acknowledgement rows keep working, and nothing in Finance is duplicated.
 *  - The revenue entry is then marked as mirrored from that sale
 *    (sourceType = sales_module, sourceId = its own id, sourceRevision = 1).
 *    Payments, amounts and reports are untouched.
 *  - One line per sale. Sales with no quantity or price (lump sums) become one
 *    line of 1 x the total.
 *  - Old pending SMS codes are marked REPLACED (they were issued for the old
 *    one-item terms); confirmed acknowledgements keep their confirmed state.
 *  - The flock link is copied to the sale as well as staying on the ledger entry.
 *  - Receipt numbers: kept when unique; empty or duplicated ones get the next
 *    free number for the farm.
 *
 * Safe to run more than once (it skips entries that already have a sale), and
 * it checks its own work before finishing: if totals, counts or constraints do
 * not line up, it throws and the whole migration rolls back.
 *
 * Run backfill-report.sql first to see what it will do. Needs
 * AddSaleFlockLink and AddSalesModuleEntrySource to have been run first, each
 * in its own transaction (--transaction each).
 */
export class BackfillSales1797379200000 implements MigrationInterface {
  name = 'BackfillSales1797379200000';

  public async up(q: QueryRunner): Promise<void> {
    const enumOk: { n: number }[] = await q.query(`
      SELECT count(*)::int AS n FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      JOIN information_schema.columns c ON c.udt_name = t.typname
      WHERE c.table_name = 'revenue_entries' AND c.column_name = 'sourceType' AND e.enumlabel = 'sales_module'`);
    if (!enumOk[0]?.n) {
      throw new Error(
        "revenue_entries.sourceType has no 'sales_module' value. Run AddSalesModuleEntrySource first, in its own transaction (migration:run --transaction each).",
      );
    }

    const col: { n: number }[] = await q.query(
      `SELECT count(*)::int AS n FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'sales' AND column_name = 'relatedFlockId'`,
    );
    if (!col[0]?.n) {
      throw new Error('sales.relatedFlockId does not exist. Run AddSaleFlockLink first.');
    }

    const todo: { n: number }[] = await q.query(
      `SELECT count(*)::int AS n FROM revenue_entries e
       WHERE e."sourceType" = 'manual' AND NOT EXISTS (SELECT 1 FROM sales s WHERE s.id = e.id)`,
    );
    const total = todo[0].n;

    // 1. Sales. A receipt number is kept only for the first entry that uses it.
    await q.query(`
      INSERT INTO sales (
        "id", "createdAt", "updatedAt", "farmId", "buyerId", "receiptNumber", "saleDate", "relatedFlockId", "category",
        "terms", "dueDate", "status", "totalAmount", "revision", "financePostedRevision", "pendingPayment",
        "clientRequestId", "notes", "recordedBy", "updatedBy", "voidedAt", "voidedBy", "voidReason")
      SELECT
        e.id, e."createdAt", e."updatedAt", e."farmId", e."buyerId",
        CASE WHEN e.dn_rank = 1 THEN e.dn END,
        e."entryDate", e."relatedFlockId",
        e."category"::text::sale_category_enum,
        e.terms::sale_payment_terms_enum,
        CASE WHEN e.terms = 'credit'
             THEN GREATEST(COALESCE(e."dueDate", e."entryDate"), e."entryDate") END,
        CASE WHEN e."voidedAt" IS NOT NULL THEN 'voided' ELSE 'confirmed' END::sale_status_enum,
        e."totalAmount", 1, 1, NULL,
        e."clientRequestId", e.notes, e."recordedBy", e."updatedBy", e."voidedAt", e."voidedBy", e."voidReason"
      FROM (
        SELECT r.*,
          NULLIF(btrim(r."documentNumber"), '') AS dn,
          row_number() OVER (
            PARTITION BY r."farmId", NULLIF(btrim(r."documentNumber"), '')
            ORDER BY r."createdAt", r.id) AS dn_rank,
          -- No buyer means nobody to owe the money, so it can only be a cash sale.
          CASE WHEN r."buyerId" IS NULL OR r."amountPaid" >= r."totalAmount" THEN 'cash' ELSE 'credit' END AS terms
        FROM revenue_entries r
        WHERE r."sourceType" = 'manual' AND NOT EXISTS (SELECT 1 FROM sales s WHERE s.id = r.id)
      ) e
    `);

    // 2. One line each. Units Sales does not have (dose, day, month) become "unit".
    await q.query(`
      INSERT INTO sale_lines ("saleId", "position", "description", "quantity", "unit", "unitPrice", "lineTotal")
      SELECT e.id, 1, e.description,
        CASE WHEN e.priced THEN e.quantity ELSE 1 END,
        (CASE WHEN e.priced AND e.unit::text IN ('tray','egg','bird','kg','litre','bag','unit')
              THEN e.unit::text ELSE 'unit' END)::sale_line_unit_enum,
        CASE WHEN e.priced THEN e."unitPrice" ELSE e."totalAmount" END,
        e."totalAmount"
      FROM (
        SELECT r.*, (r.quantity > 0 AND r."unitPrice" IS NOT NULL) AS priced
        FROM revenue_entries r
        WHERE r."sourceType" = 'manual'
          AND EXISTS (SELECT 1 FROM sales s WHERE s.id = r.id)
          AND NOT EXISTS (SELECT 1 FROM sale_lines l WHERE l."saleId" = r.id)
      ) e
    `);

    // 3. Receipt numbers for sales that have none (empty or duplicated before).
    await this.numberTheRest(q);

    // 4. The ledger entries now mirror those sales.
    await q.query(`
      UPDATE revenue_entries e
         SET "sourceType" = 'sales_module', "sourceId" = e.id, "sourceRevision" = 1,
             "documentNumber" = s."receiptNumber"
        FROM sales s
       WHERE s.id = e.id AND e."sourceType" = 'manual'
    `);

    // 5. Acknowledgements: same ids, so the link is the entry id. Old pending
    //    codes were issued for the old terms, so they are retired.
    await q.query(`
      UPDATE sale_acknowledgements a SET "saleId" = a."revenueEntryId"
       WHERE a."saleId" IS NULL AND a."revenueEntryId" IS NOT NULL
         AND EXISTS (SELECT 1 FROM sales s WHERE s.id = a."revenueEntryId")
    `);
    await q.query(`
      UPDATE sale_acknowledgements SET status = 'replaced', "codeHash" = NULL
       WHERE status = 'pending' AND "saleId" = "revenueEntryId"
    `);

    // 6. Check the work. Any failure rolls everything back.
    await this.verify(q, total);
    console.log(`BackfillSales: ${total} sale(s) created from existing revenue entries`);
  }

  /** Per farm, in creation order, using the next free numbers (typed-in numbers are never reused). */
  private async numberTheRest(q: QueryRunner): Promise<void> {
    const farms: { farmId: string }[] = await q.query(
      `SELECT DISTINCT "farmId" FROM sales WHERE "receiptNumber" IS NULL`,
    );
    for (const { farmId } of farms) {
      const used = new Set<string>(
        (await q.query(`SELECT "receiptNumber" n FROM sales WHERE "farmId" = $1 AND "receiptNumber" IS NOT NULL`, [farmId]))
          .map((r: { n: string }) => r.n),
      );
      const cur: { s: number }[] = await q.query(`SELECT "receiptSequence" s FROM sales_settings WHERE "farmId" = $1`, [farmId]);
      let seq = cur[0]?.s ?? 0;
      const rows: { id: string }[] = await q.query(
        `SELECT id FROM sales WHERE "farmId" = $1 AND "receiptNumber" IS NULL ORDER BY "createdAt", id`,
        [farmId],
      );
      for (const { id } of rows) {
        let n: string;
        do {
          seq += 1;
          n = `R-${String(seq).padStart(5, '0')}`;
        } while (used.has(n));
        used.add(n);
        await q.query(`UPDATE sales SET "receiptNumber" = $1 WHERE id = $2`, [n, id]);
      }
      await q.query(
        `INSERT INTO sales_settings ("farmId", "receiptSequence") VALUES ($1, $2)
         ON CONFLICT ("farmId") DO UPDATE SET "receiptSequence" = GREATEST(sales_settings."receiptSequence", EXCLUDED."receiptSequence")`,
        [farmId, seq],
      );
    }
  }

  private async verify(q: QueryRunner, created: number): Promise<void> {
    const left: { n: number }[] = await q.query(
      `SELECT count(*)::int n FROM revenue_entries WHERE "sourceType" = 'manual'`,
    );
    if (left[0].n !== 0) throw new Error(`${left[0].n} manual revenue entries were left unconverted`);

    const mismatch: { n: number }[] = await q.query(`
      SELECT count(*)::int n FROM revenue_entries e JOIN sales s ON s.id = e.id
       WHERE e."sourceType" = 'sales_module' AND e."sourceRevision" = 1
         AND (s."totalAmount" <> e."totalAmount" OR s."farmId" <> e."farmId"
              OR s."receiptNumber" IS DISTINCT FROM e."documentNumber"
              OR s."relatedFlockId" IS DISTINCT FROM e."relatedFlockId"
              OR (s.status = 'voided') <> (e."voidedAt" IS NOT NULL)
              OR s."totalAmount" <> (SELECT COALESCE(sum(l."lineTotal"), 0) FROM sale_lines l WHERE l."saleId" = s.id))`);
    if (mismatch[0].n !== 0) throw new Error(`${mismatch[0].n} sale(s) disagree with their ledger entry`);

    const noLines: { n: number }[] = await q.query(
      `SELECT count(*)::int n FROM sales s WHERE NOT EXISTS (SELECT 1 FROM sale_lines l WHERE l."saleId" = s.id)`,
    );
    if (noLines[0].n !== 0) throw new Error(`${noLines[0].n} sale(s) have no lines`);

    const orphanAcks: { n: number }[] = await q.query(
      `SELECT count(*)::int n FROM sale_acknowledgements WHERE "saleId" IS NULL AND "revenueEntryId" IS NOT NULL`,
    );
    if (orphanAcks[0].n !== 0) throw new Error(`${orphanAcks[0].n} acknowledgement(s) were not linked to a sale`);

    const sums: { s: string; r: string }[] = await q.query(`
      SELECT (SELECT COALESCE(sum("totalAmount"),0) FROM sales WHERE "financePostedRevision" = 1 AND revision = 1)::text AS s,
             (SELECT COALESCE(sum("totalAmount"),0) FROM revenue_entries WHERE "sourceType" = 'sales_module' AND "sourceRevision" = 1)::text AS r`);
    if (sums[0].s !== sums[0].r) throw new Error(`Sales total ${sums[0].s} differs from ledger revenue ${sums[0].r}`);
    if (created < 0) throw new Error('unreachable');
  }

  /**
   * Undoes only what this backfill did: ledger entries go back to manual and
   * the sales it created (revision 1, never touched since) are removed. Sales
   * created or changed through the Sales module afterwards are left alone.
   */
  public async down(q: QueryRunner): Promise<void> {
    await q.query(`
      UPDATE revenue_entries e SET "sourceType" = 'manual', "sourceId" = NULL, "sourceRevision" = NULL
       WHERE e."sourceType" = 'sales_module' AND e."sourceId" = e.id AND e."sourceRevision" = 1`);
    await q.query(`UPDATE sale_acknowledgements SET "saleId" = NULL WHERE "saleId" = "revenueEntryId"`);
    await q.query(`
      DELETE FROM sale_lines WHERE "saleId" IN (
        SELECT s.id FROM sales s JOIN revenue_entries e ON e.id = s.id AND e."sourceType" = 'manual' WHERE s.revision = 1)`);
    await q.query(`
      DELETE FROM sales WHERE revision = 1 AND id IN (SELECT id FROM revenue_entries WHERE "sourceType" = 'manual')`);
  }
}
