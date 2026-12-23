import { MigrationInterface, QueryRunner } from 'typeorm';

export class DispatchGenerationTest1798008911763 implements MigrationInterface {
  name = 'DispatchGenerationTest1798008911763';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // This CHECK compares purpose to a SALE literal typed as the old enum.
    // Drop it while the column is moved to the replacement enum, then restore it.
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP CONSTRAINT IF EXISTS "chk_dispatch_sale_reference"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP CONSTRAINT IF EXISTS "chk_dispatch_status_fields"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP CONSTRAINT IF EXISTS "chk_dispatch_authorized_before_release"`,
    );
    await queryRunner.query(`ALTER TABLE "dispatches" DROP COLUMN "buyerId"`);
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP COLUMN "destinationFarmId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD "saleReceiptNumber" character varying(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD "authorizationRequired" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."dispatch_authorization_reason_enum" AS ENUM('NON_SALE_PURPOSE', 'OVER_DELIVERY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD "authorizationReason" "public"."dispatch_authorization_reason_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_stock_consumption_active_source"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."stock_consumptions_sourcetype_enum" RENAME TO "stock_consumptions_sourcetype_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."stock_consumptions_sourcetype_enum" AS ENUM('manual', 'flock_record', 'health_event', 'vaccination', 'dispatch')`,
    );
    await queryRunner.query(
      `ALTER TABLE "stock_consumptions" ALTER COLUMN "sourceType" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "stock_consumptions" ALTER COLUMN "sourceType" TYPE "public"."stock_consumptions_sourcetype_enum" USING "sourceType"::"text"::"public"."stock_consumptions_sourcetype_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stock_consumptions" ALTER COLUMN "sourceType" SET DEFAULT 'manual'`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."stock_consumptions_sourcetype_enum_old"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_dispatch_farm_status"`);
    await queryRunner.query(
      `ALTER TYPE "public"."dispatch_purpose_enum" RENAME TO "dispatch_purpose_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."dispatch_purpose_enum" AS ENUM('SALE', 'SAMPLE', 'INTERNAL_USE', 'DONATION', 'OTHER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "purpose" TYPE "public"."dispatch_purpose_enum" USING "purpose"::"text"::"public"."dispatch_purpose_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."dispatch_purpose_enum_old"`);
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD CONSTRAINT "chk_dispatch_sale_reference" CHECK (("purpose" = 'SALE') = ("saleId" IS NOT NULL))`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."dispatch_status_enum" RENAME TO "dispatch_status_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."dispatch_status_enum" AS ENUM('DRAFT', 'READY', 'DISPATCHED', 'CANCELLED', 'VOIDED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "status" TYPE "public"."dispatch_status_enum" USING "status"::"text"::"public"."dispatch_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`,
    );
    await queryRunner.query(`DROP TYPE "public"."dispatch_status_enum_old"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_stock_consumption_active_source" ON "stock_consumptions" ("itemId", "sourceType", "sourceId") WHERE "voidedAt" IS NULL AND "sourceId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_dispatch_farm_status" ON "dispatches" ("farmId", "status") `,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatch_lines" ADD CONSTRAINT "chk_dispatch_line_sale_fields" CHECK (("saleLineId" IS NULL) = ("saleQuantity" IS NULL) AND ("saleQuantity" IS NULL) = ("saleUnitSnapshot" IS NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD CONSTRAINT "chk_dispatch_status_fields" CHECK (("status" NOT IN ('DISPATCHED', 'VOIDED') OR "dispatchedAt" IS NOT NULL) AND ("status" <> 'CANCELLED' OR "cancelledAt" IS NOT NULL) AND ("status" <> 'VOIDED' OR "voidedAt" IS NOT NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD CONSTRAINT "chk_dispatch_authorized_before_release" CHECK ("status" NOT IN ('DISPATCHED', 'VOIDED') OR "authorizationRequired" = false OR "authorizedAt" IS NOT NULL)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP CONSTRAINT IF EXISTS "chk_dispatch_sale_reference"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP CONSTRAINT "chk_dispatch_authorized_before_release"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP CONSTRAINT "chk_dispatch_status_fields"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatch_lines" DROP CONSTRAINT "chk_dispatch_line_sale_fields"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_dispatch_farm_status"`);
    await queryRunner.query(
      `DROP INDEX "public"."uq_stock_consumption_active_source"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."dispatch_status_enum_old" AS ENUM('AUTHORIZED', 'CANCELLED', 'DISPATCHED', 'DRAFT', 'READY', 'VOIDED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "status" TYPE "public"."dispatch_status_enum_old" USING "status"::"text"::"public"."dispatch_status_enum_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`,
    );
    await queryRunner.query(`DROP TYPE "public"."dispatch_status_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."dispatch_status_enum_old" RENAME TO "dispatch_status_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."dispatch_purpose_enum_old" AS ENUM('DONATION', 'INTERNAL_USE', 'OTHER', 'SALE', 'SAMPLE', 'TRANSFER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ALTER COLUMN "purpose" TYPE "public"."dispatch_purpose_enum_old" USING "purpose"::"text"::"public"."dispatch_purpose_enum_old"`,
    );
    await queryRunner.query(`DROP TYPE "public"."dispatch_purpose_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."dispatch_purpose_enum_old" RENAME TO "dispatch_purpose_enum"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."stock_consumptions_sourcetype_enum_old" AS ENUM('flock_record', 'health_event', 'manual', 'vaccination')`,
    );
    await queryRunner.query(
      `ALTER TABLE "stock_consumptions" ALTER COLUMN "sourceType" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "stock_consumptions" ALTER COLUMN "sourceType" TYPE "public"."stock_consumptions_sourcetype_enum_old" USING "sourceType"::"text"::"public"."stock_consumptions_sourcetype_enum_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stock_consumptions" ALTER COLUMN "sourceType" SET DEFAULT 'manual'`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."stock_consumptions_sourcetype_enum"`,
    );
    await queryRunner.query(
      `ALTER TYPE "public"."stock_consumptions_sourcetype_enum_old" RENAME TO "stock_consumptions_sourcetype_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD CONSTRAINT "chk_dispatch_sale_reference" CHECK (("purpose" = 'SALE') = ("saleId" IS NOT NULL))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_dispatch_farm_status" ON "dispatches" ("farmId", "status") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_stock_consumption_active_source" ON "stock_consumptions" ("itemId", "sourceId", "sourceType") WHERE (("voidedAt" IS NULL) AND ("sourceId" IS NOT NULL))`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP COLUMN "authorizationReason"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."dispatch_authorization_reason_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP COLUMN "authorizationRequired"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" DROP COLUMN "saleReceiptNumber"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dispatches" ADD "destinationFarmId" uuid`,
    );
    await queryRunner.query(`ALTER TABLE "dispatches" ADD "buyerId" uuid`);
  }
}
