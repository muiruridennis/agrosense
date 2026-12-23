import {
  DefaultNamingStrategy,
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

/**
 * Step 1 of the Sales split: adds the Sales tables WITHOUT changing how
 * Finance works today. Nothing is copied or deleted, so it is safe to run
 * before any service code moves.
 *
 * ASSUMPTIONS TO CHECK against your code before running:
 *  - BaseEntity gives: id uuid PK, createdAt, updatedAt (timestamptz).
 *    If it has more columns (e.g. deletedAt), add them to BASE inside up().
 *  - The Farm table is "farms".
 *  (The id default is copied from your existing buyers table, so it follows
 *  whichever uuid extension your project already uses.)
 * Tip: run `typeorm migration:generate` afterwards. If it proposes anything
 * for the sales tables, this file and the entities disagree.
 *
 * Expand/contract: sale_acknowledgements keeps its revenueEntryId column
 * (made nullable) and its old unique indexes. The backfill step points every
 * existing row at a sale, then drops them.
 *
 * Transition edit needed in Finance until the code moves: change
 * finance/entities/buyer.entity.ts to @Entity('sales_buyers'). Nothing else.
 */
const FARMS_TABLE = 'farms';

const CATEGORIES = [
  'eggs',
  'broilers',
  'breeding_stock',
  'live_birds',
  'milk',
  'calves',
  'culled_animals',
  'meat',
  'breeding_animals',
  'wool',
  'crop',
  'maize',
  'beans',
  'vegetables',
  'byproducts',
  'misc',
];
const quote = (xs: string[]) => xs.map((x) => `'${x}'`).join(', ');

/**
 * The default expression your existing tables use for uuid ids (TypeORM's
 * uuid_generate_v4() or pgcrypto's gen_random_uuid(), depending on setup).
 */
async function detectUuidDefault(q: QueryRunner): Promise<string> {
  const rows: { column_default: string | null }[] = await q.query(
    `SELECT column_default FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name IN ('finance_buyers', 'sales_buyers')
       AND column_name = 'id'
     ORDER BY CASE table_name WHEN 'sales_buyers' THEN 0 ELSE 1 END
     LIMIT 1`,
  );
  return rows[0]?.column_default || 'gen_random_uuid()';
}

/**
 * Renames the foreign key on <table>.farmId to the name TypeORM's default
 * naming strategy would give it for <nameFor> (defaults to the same table).
 */
async function renameBuyerFarmFk(
  q: QueryRunner,
  table: string,
  nameFor: string = table,
): Promise<void> {
  const rows: { conname: string }[] = await q.query(
    `SELECT conname FROM pg_constraint WHERE conrelid = '"${table}"'::regclass AND contype = 'f'`,
  );
  const wanted = new DefaultNamingStrategy().foreignKeyName(nameFor, [
    'farmId',
  ]);
  for (const { conname } of rows) {
    if (conname !== wanted) {
      await q.query(
        `ALTER TABLE "${table}" RENAME CONSTRAINT "${conname}" TO "${wanted}"`,
      );
    }
  }
}

export class CreateSalesModule1797292800000 implements MigrationInterface {
  name = 'CreateSalesModule1797292800000';

  public async up(q: QueryRunner): Promise<void> {
    const BASE = `"id" uuid NOT NULL DEFAULT ${await detectUuidDefault(q)}, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`;

    // 1. Buyers move to Sales: rename only if synchronize or a previous run
    // has not already moved the legacy table. Existing buyer ids and rows stay intact.
    await q.query(`
      DO $$
      BEGIN
        IF to_regclass('public.finance_buyers') IS NOT NULL
           AND to_regclass('public.sales_buyers') IS NULL THEN
          ALTER TABLE "finance_buyers" RENAME TO "sales_buyers";
        END IF;
      END $$
    `);
    // TypeORM derives constraint names from the table name, so a renamed table
    // keeps a name the entity no longer expects (and migration:generate would
    // propose dropping and re-adding it). Rename the farm FK to match.
    await renameBuyerFarmFk(q, 'sales_buyers');

    // 2. Finance no longer enforces a foreign key into Sales' buyers table.
    //    (The FK name is generated, so look it up.)
    await q.query(`
      DO $$
      DECLARE r record;
      BEGIN
        FOR r IN
          SELECT conname FROM pg_constraint
          WHERE conrelid = 'revenue_entries'::regclass
            AND contype = 'f'
            AND confrelid = 'sales_buyers'::regclass
        LOOP
          EXECUTE format('ALTER TABLE revenue_entries DROP CONSTRAINT %I', r.conname);
        END LOOP;
      END $$;
    `);

    // 3. Finance remembers which sale revision it last applied.
    await q.query(
      `ALTER TABLE "revenue_entries" ADD COLUMN IF NOT EXISTS "sourceRevision" integer`,
    );

    // 4. Enum types (named explicitly in the entities).
    await q.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sale_category_enum' AND typnamespace = 'public'::regnamespace) THEN
          CREATE TYPE "sale_category_enum" AS ENUM (${quote(CATEGORIES)});
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sale_payment_terms_enum' AND typnamespace = 'public'::regnamespace) THEN
          CREATE TYPE "sale_payment_terms_enum" AS ENUM ('cash', 'credit');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sale_status_enum' AND typnamespace = 'public'::regnamespace) THEN
          CREATE TYPE "sale_status_enum" AS ENUM ('confirmed', 'voided');
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sale_line_unit_enum' AND typnamespace = 'public'::regnamespace) THEN
          CREATE TYPE "sale_line_unit_enum" AS ENUM ('tray', 'egg', 'bird', 'kg', 'litre', 'bag', 'unit');
        END IF;
      END $$
    `);

    // 5. Sales settings (receipt counter), seeded so numbering continues.
    await q.query(`
      CREATE TABLE IF NOT EXISTS "sales_settings" (
        ${BASE},
        "farmId" uuid NOT NULL,
        "receiptSequence" integer NOT NULL DEFAULT 0,
        CONSTRAINT "PK_sales_settings" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sales_settings_farm" FOREIGN KEY ("farmId")
          REFERENCES "${FARMS_TABLE}"("id") ON DELETE CASCADE
      )
    `);
    await q.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_sales_settings_farm" ON "sales_settings" ("farmId")`,
    );
    await q.query(`
      INSERT INTO "sales_settings" ("farmId", "receiptSequence")
      SELECT "farmId", "receiptSequence" FROM "finance_settings"
      WHERE "receiptSequence" > 0
    `);

    // 6. Sales.
    await q.query(`
      CREATE TABLE IF NOT EXISTS "sales" (
        ${BASE},
        "farmId" uuid NOT NULL,
        "buyerId" uuid,
        "receiptNumber" character varying(100),
        "saleDate" date NOT NULL,
        "category" "sale_category_enum" NOT NULL,
        "terms" "sale_payment_terms_enum" NOT NULL,
        "dueDate" date,
        "status" "sale_status_enum" NOT NULL DEFAULT 'confirmed',
        "totalAmount" numeric(14,2) NOT NULL,
        "revision" integer NOT NULL DEFAULT 1,
        "financePostedRevision" integer NOT NULL DEFAULT 0,
        "pendingPayment" jsonb,
        "clientRequestId" uuid,
        "notes" text,
        "recordedBy" character varying,
        "updatedBy" character varying,
        "voidedAt" TIMESTAMP WITH TIME ZONE,
        "voidedBy" character varying,
        "voidReason" character varying(300),
        CONSTRAINT "PK_sales" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sales_farm" FOREIGN KEY ("farmId")
          REFERENCES "${FARMS_TABLE}"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_sales_buyer" FOREIGN KEY ("buyerId")
          REFERENCES "sales_buyers"("id") ON DELETE RESTRICT,
        CONSTRAINT "chk_sale_total" CHECK ("totalAmount" > 0),
        CONSTRAINT "chk_sale_due_date" CHECK ("dueDate" IS NULL OR "dueDate" >= "saleDate"),
        CONSTRAINT "chk_sale_credit_terms" CHECK ("terms" = 'cash' OR ("buyerId" IS NOT NULL AND "dueDate" IS NOT NULL))
      )
    `);
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_sale_farm_date" ON "sales" ("farmId", "saleDate")`,
    );
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_sale_farm_buyer" ON "sales" ("farmId", "buyerId")`,
    );
    await q.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_sale_farm_receipt" ON "sales" ("farmId", "receiptNumber") WHERE "receiptNumber" IS NOT NULL`,
    );
    await q.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_sale_client_request" ON "sales" ("farmId", "clientRequestId") WHERE "clientRequestId" IS NOT NULL`,
    );
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_sale_unposted" ON "sales" ("farmId") WHERE "financePostedRevision" < "revision"`,
    );

    // 7. Sale lines.
    await q.query(`
      CREATE TABLE IF NOT EXISTS "sale_lines" (
        ${BASE},
        "saleId" uuid NOT NULL,
        "position" integer NOT NULL,
        "description" character varying(150) NOT NULL,
        "stockItemId" uuid,
        "quantity" numeric(14,3) NOT NULL,
        "unit" "sale_line_unit_enum" NOT NULL,
        "unitPrice" numeric(14,4) NOT NULL,
        "lineTotal" numeric(14,2) NOT NULL,
        CONSTRAINT "PK_sale_lines" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sale_lines_sale" FOREIGN KEY ("saleId")
          REFERENCES "sales"("id") ON DELETE CASCADE,
        CONSTRAINT "chk_sale_line_amounts" CHECK ("quantity" > 0 AND "unitPrice" >= 0 AND "lineTotal" >= 0)
      )
    `);
    await q.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_sale_line_position" ON "sale_lines" ("saleId", "position")`,
    );

    // 8. Sales audit log.
    await q.query(`
      CREATE TABLE IF NOT EXISTS "sales_audit_logs" (
        ${BASE},
        "farmId" uuid NOT NULL,
        "actorId" character varying,
        "action" character varying(40) NOT NULL,
        "entityType" character varying(40) NOT NULL,
        "entityId" uuid,
        "before" jsonb,
        "after" jsonb,
        "reason" character varying(300),
        CONSTRAINT "PK_sales_audit_logs" PRIMARY KEY ("id")
      )
    `);
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_sales_audit_farm_created" ON "sales_audit_logs" ("farmId", "createdAt")`,
    );
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_sales_audit_entity" ON "sales_audit_logs" ("entityType", "entityId")`,
    );

    // 9. Acknowledgements gain a sale pointer (expand step; see header).
    await q.query(
      `ALTER TABLE "sale_acknowledgements" ALTER COLUMN "revenueEntryId" DROP NOT NULL`,
    );
    await q.query(
      `ALTER TABLE "sale_acknowledgements" ADD COLUMN IF NOT EXISTS "saleId" uuid`,
    );
    await q.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'FK_ack_sale'
            AND conrelid = 'public.sale_acknowledgements'::regclass
        ) THEN
          ALTER TABLE "sale_acknowledgements"
            ADD CONSTRAINT "FK_ack_sale" FOREIGN KEY ("saleId")
            REFERENCES "sales"("id") ON DELETE RESTRICT;
        END IF;
      END $$
    `);
    await q.query(
      `CREATE INDEX IF NOT EXISTS "idx_ack_farm_sale" ON "sale_acknowledgements" ("farmId", "saleId")`,
    );
    await q.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_ack_sale_one_confirmed" ON "sale_acknowledgements" ("saleId") WHERE "status" = 'confirmed'`,
    );
    await q.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_ack_sale_one_pending" ON "sale_acknowledgements" ("saleId") WHERE "status" = 'pending'`,
    );
  }

  /**
   * Reverses step 1. Drops the Sales tables and everything in them, so only
   * run it before real sales exist. SET NOT NULL fails if any acknowledgement
   * was created through Sales (null revenueEntryId); delete those first.
   */
  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX "uq_ack_sale_one_pending"`);
    await q.query(`DROP INDEX "uq_ack_sale_one_confirmed"`);
    await q.query(`DROP INDEX "idx_ack_farm_sale"`);
    await q.query(
      `ALTER TABLE "sale_acknowledgements" DROP CONSTRAINT "FK_ack_sale"`,
    );
    await q.query(`ALTER TABLE "sale_acknowledgements" DROP COLUMN "saleId"`);
    await q.query(
      `ALTER TABLE "sale_acknowledgements" ALTER COLUMN "revenueEntryId" SET NOT NULL`,
    );

    await q.query(`DROP TABLE "sales_audit_logs"`);
    await q.query(`DROP TABLE "sale_lines"`);
    await q.query(`DROP TABLE "sales"`);
    await q.query(`DROP TABLE "sales_settings"`);

    await q.query(`DROP TYPE "sale_line_unit_enum"`);
    await q.query(`DROP TYPE "sale_status_enum"`);
    await q.query(`DROP TYPE "sale_payment_terms_enum"`);
    await q.query(`DROP TYPE "sale_category_enum"`);

    await q.query(`ALTER TABLE "revenue_entries" DROP COLUMN "sourceRevision"`);

    await renameBuyerFarmFk(q, 'sales_buyers', 'finance_buyers');
    await q.query(`ALTER TABLE "sales_buyers" RENAME TO "finance_buyers"`);
    // The revenue_entries -> buyers foreign key dropped in up() is not restored.
  }
}
