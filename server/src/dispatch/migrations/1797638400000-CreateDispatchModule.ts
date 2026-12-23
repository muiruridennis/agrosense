import { DefaultNamingStrategy, MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the Dispatch tables. ASSUMES THEY DO NOT EXIST YET (Dispatch was not
 * deployed). If a migration for the first draft of these entities already ran,
 * do not run this one: generate an alter migration from the entity differences
 * instead (removed: buyerId, destinationFarmId and the TRANSFER purpose; added:
 * saleReceiptNumber, authorizationRequired, authorizationReason).
 *
 * ASSUMPTIONS to check (same as the Sales migrations): BaseEntity gives id,
 * createdAt, updatedAt; the Farm table is "farms". The id default is copied
 * from farms.id, so it follows whichever uuid extension the project uses.
 * Foreign key names use TypeORM's own naming so `migration:generate` stays quiet.
 */
const FARMS_TABLE = 'farms';

const PURPOSES = ['SALE', 'SAMPLE', 'INTERNAL_USE', 'DONATION', 'OTHER'];
const STATUSES = ['DRAFT', 'READY', 'DISPATCHED', 'CANCELLED', 'VOIDED'];
const RECEIPT = ['PENDING', 'RECEIVED', 'DISPUTED'];
const AUTH_REASONS = ['NON_SALE_PURPOSE', 'OVER_DELIVERY'];
const AUDIT = ['CREATED', 'UPDATED', 'MARKED_READY', 'AUTHORIZED', 'DISPATCHED', 'CANCELLED', 'VOIDED', 'RECEIPT_CONFIRMED', 'RECEIPT_DISPUTED'];
const quote = (xs: string[]) => xs.map((x) => `'${x}'`).join(', ');

export class CreateDispatchModule1797638400000 implements MigrationInterface {
  name = 'CreateDispatchModule1797638400000';

  public async up(q: QueryRunner): Promise<void> {
    const rows: { column_default: string | null }[] = await q.query(
      `SELECT column_default FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = $1 AND column_name = 'id'`,
      [FARMS_TABLE],
    );
    const uuidDefault = rows[0]?.column_default || 'gen_random_uuid()';
    const BASE = `"id" uuid NOT NULL DEFAULT ${uuidDefault}, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`;
    const ns = new DefaultNamingStrategy();
    const fk = (table: string, column: string, ref: string, onDelete: string) =>
      `CONSTRAINT "${ns.foreignKeyName(table, [column])}" FOREIGN KEY ("${column}") REFERENCES "${ref}"("id") ON DELETE ${onDelete}`;

    await q.query(`CREATE TYPE "dispatch_purpose_enum" AS ENUM (${quote(PURPOSES)})`);
    await q.query(`CREATE TYPE "dispatch_status_enum" AS ENUM (${quote(STATUSES)})`);
    await q.query(`CREATE TYPE "dispatch_receipt_status_enum" AS ENUM (${quote(RECEIPT)})`);
    await q.query(`CREATE TYPE "dispatch_authorization_reason_enum" AS ENUM (${quote(AUTH_REASONS)})`);
    await q.query(`CREATE TYPE "dispatch_audit_action_enum" AS ENUM (${quote(AUDIT)})`);

    await q.query(`
      CREATE TABLE "dispatch_settings" (
        ${BASE},
        "farmId" uuid NOT NULL,
        "prefix" character varying(10) NOT NULL DEFAULT 'DN',
        "nextSequence" integer NOT NULL DEFAULT 1,
        "numberPadding" integer NOT NULL DEFAULT 5,
        CONSTRAINT "PK_dispatch_settings" PRIMARY KEY ("id"),
        ${fk('dispatch_settings', 'farmId', FARMS_TABLE, 'CASCADE')},
        CONSTRAINT "chk_dispatch_next_sequence" CHECK ("nextSequence" > 0),
        CONSTRAINT "chk_dispatch_number_padding" CHECK ("numberPadding" BETWEEN 1 AND 10)
      )`);
    await q.query(`CREATE UNIQUE INDEX "uq_dispatch_settings_farm" ON "dispatch_settings" ("farmId")`);

    await q.query(`
      CREATE TABLE "dispatches" (
        ${BASE},
        "farmId" uuid NOT NULL,
        "dispatchNumber" character varying(30) NOT NULL,
        "dispatchDate" date NOT NULL,
        "purpose" "dispatch_purpose_enum" NOT NULL,
        "status" "dispatch_status_enum" NOT NULL DEFAULT 'DRAFT',
        "receiptStatus" "dispatch_receipt_status_enum",
        "saleId" uuid,
        "saleReceiptNumber" character varying(100),
        "recipientName" character varying(150),
        "recipientPhone" character varying(30),
        "destinationLocation" character varying(255),
        "notes" text,
        "preparedBy" character varying(100),
        "authorizationRequired" boolean NOT NULL DEFAULT false,
        "authorizationReason" "dispatch_authorization_reason_enum",
        "authorizedBy" character varying(100),
        "authorizedAt" TIMESTAMP WITH TIME ZONE,
        "readyAt" TIMESTAMP WITH TIME ZONE,
        "dispatchedAt" TIMESTAMP WITH TIME ZONE,
        "dispatchedBy" character varying(100),
        "receivedAt" TIMESTAMP WITH TIME ZONE,
        "receivedByName" character varying(150),
        "receivedByPhone" character varying(30),
        "receiptNotes" text,
        "cancelledAt" TIMESTAMP WITH TIME ZONE,
        "cancelledBy" character varying(100),
        "cancellationReason" character varying(300),
        "voidedAt" TIMESTAMP WITH TIME ZONE,
        "voidedBy" character varying(100),
        "voidReason" character varying(300),
        "clientRequestId" uuid,
        CONSTRAINT "PK_dispatches" PRIMARY KEY ("id"),
        ${fk('dispatches', 'farmId', FARMS_TABLE, 'CASCADE')},
        CONSTRAINT "chk_dispatch_sale_reference" CHECK (("purpose" = 'SALE') = ("saleId" IS NOT NULL)),
        CONSTRAINT "chk_dispatch_authorized_before_release" CHECK ("status" NOT IN ('DISPATCHED', 'VOIDED') OR "authorizationRequired" = false OR "authorizedAt" IS NOT NULL),
        CONSTRAINT "chk_dispatch_status_fields" CHECK (("status" NOT IN ('DISPATCHED', 'VOIDED') OR "dispatchedAt" IS NOT NULL) AND ("status" <> 'CANCELLED' OR "cancelledAt" IS NOT NULL) AND ("status" <> 'VOIDED' OR "voidedAt" IS NOT NULL))
      )`);
    await q.query(`CREATE UNIQUE INDEX "uq_dispatch_farm_number" ON "dispatches" ("farmId", "dispatchNumber")`);
    await q.query(`CREATE UNIQUE INDEX "uq_dispatch_farm_request" ON "dispatches" ("farmId", "clientRequestId") WHERE "clientRequestId" IS NOT NULL`);
    await q.query(`CREATE INDEX "idx_dispatch_farm_date" ON "dispatches" ("farmId", "dispatchDate")`);
    await q.query(`CREATE INDEX "idx_dispatch_farm_status" ON "dispatches" ("farmId", "status")`);
    await q.query(`CREATE INDEX "idx_dispatch_farm_sale" ON "dispatches" ("farmId", "saleId")`);

    await q.query(`
      CREATE TABLE "dispatch_lines" (
        ${BASE},
        "dispatchId" uuid NOT NULL,
        "position" integer NOT NULL,
        "stockItemId" uuid NOT NULL,
        "saleLineId" uuid,
        "productNameSnapshot" character varying(150) NOT NULL,
        "unitSnapshot" character varying(30) NOT NULL,
        "quantity" numeric(14,3) NOT NULL,
        "saleQuantity" numeric(14,3),
        "saleUnitSnapshot" character varying(30),
        "notes" character varying(300),
        CONSTRAINT "PK_dispatch_lines" PRIMARY KEY ("id"),
        ${fk('dispatch_lines', 'dispatchId', 'dispatches', 'CASCADE')},
        CONSTRAINT "chk_dispatch_line_quantity" CHECK ("quantity" > 0),
        CONSTRAINT "chk_dispatch_line_sale_quantity" CHECK ("saleQuantity" IS NULL OR "saleQuantity" > 0),
        CONSTRAINT "chk_dispatch_line_sale_fields" CHECK (("saleLineId" IS NULL) = ("saleQuantity" IS NULL) AND ("saleQuantity" IS NULL) = ("saleUnitSnapshot" IS NULL))
      )`);
    await q.query(`CREATE UNIQUE INDEX "uq_dispatch_line_position" ON "dispatch_lines" ("dispatchId", "position")`);
    await q.query(`CREATE INDEX "idx_dispatch_line_stock_item" ON "dispatch_lines" ("stockItemId")`);
    await q.query(`CREATE INDEX "idx_dispatch_line_sale_line" ON "dispatch_lines" ("saleLineId")`);

    await q.query(`
      CREATE TABLE "dispatch_audit_logs" (
        ${BASE},
        "farmId" uuid NOT NULL,
        "dispatchId" uuid NOT NULL,
        "action" "dispatch_audit_action_enum" NOT NULL,
        "actorId" character varying(100) NOT NULL,
        "reason" character varying(300),
        "changes" jsonb,
        "metadata" jsonb,
        CONSTRAINT "PK_dispatch_audit_logs" PRIMARY KEY ("id"),
        ${fk('dispatch_audit_logs', 'farmId', FARMS_TABLE, 'CASCADE')},
        ${fk('dispatch_audit_logs', 'dispatchId', 'dispatches', 'CASCADE')}
      )`);
    await q.query(`CREATE INDEX "idx_dispatch_audit_history" ON "dispatch_audit_logs" ("dispatchId", "createdAt")`);
    await q.query(`CREATE INDEX "idx_dispatch_audit_farm_history" ON "dispatch_audit_logs" ("farmId", "createdAt")`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "dispatch_audit_logs"`);
    await q.query(`DROP TABLE "dispatch_lines"`);
    await q.query(`DROP TABLE "dispatches"`);
    await q.query(`DROP TABLE "dispatch_settings"`);
    await q.query(`DROP TYPE "dispatch_audit_action_enum"`);
    await q.query(`DROP TYPE "dispatch_authorization_reason_enum"`);
    await q.query(`DROP TYPE "dispatch_receipt_status_enum"`);
    await q.query(`DROP TYPE "dispatch_status_enum"`);
    await q.query(`DROP TYPE "dispatch_purpose_enum"`);
  }
}
