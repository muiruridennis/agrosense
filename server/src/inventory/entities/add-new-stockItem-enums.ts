import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNewStockItemEnums1797789275151 implements MigrationInterface {
    name = 'AddNewStockItemEnums1797789275151'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."stock_items_unit_enum" RENAME TO "stock_items_unit_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_unit_enum" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet', 'piece', 'box', 'roll', 'other')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "unit" TYPE "public"."stock_items_unit_enum" USING "unit"::"text"::"public"."stock_items_unit_enum"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_unit_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_purchaseunit_enum" RENAME TO "stock_items_purchaseunit_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_purchaseunit_enum" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet', 'piece', 'box', 'roll', 'other')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "purchaseUnit" TYPE "public"."stock_items_purchaseunit_enum" USING "purchaseUnit"::"text"::"public"."stock_items_purchaseunit_enum"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_purchaseunit_enum_old"`);
        await queryRunner.query(`DROP INDEX "public"."idx_dispatch_farm_status"`);
        await queryRunner.query(`ALTER TYPE "public"."dispatch_status_enum" RENAME TO "dispatch_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."dispatch_status_enum" AS ENUM('DRAFT', 'READY', 'AUTHORIZED', 'DISPATCHED', 'CANCELLED', 'VOIDED')`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" TYPE "public"."dispatch_status_enum" USING "status"::"text"::"public"."dispatch_status_enum"`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`);
        await queryRunner.query(`DROP TYPE "public"."dispatch_status_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_unit_enum" RENAME TO "stock_items_unit_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_unit_enum" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet', 'piece', 'box', 'roll', 'other')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "unit" TYPE "public"."stock_items_unit_enum" USING "unit"::"text"::"public"."stock_items_unit_enum"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_unit_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_purchaseunit_enum" RENAME TO "stock_items_purchaseunit_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_purchaseunit_enum" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet', 'piece', 'box', 'roll', 'other')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "purchaseUnit" TYPE "public"."stock_items_purchaseunit_enum" USING "purchaseUnit"::"text"::"public"."stock_items_purchaseunit_enum"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_purchaseunit_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."dispatch_status_enum" RENAME TO "dispatch_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."dispatch_status_enum" AS ENUM('DRAFT', 'READY', 'AUTHORIZED', 'DISPATCHED', 'CANCELLED', 'VOIDED')`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" TYPE "public"."dispatch_status_enum" USING "status"::"text"::"public"."dispatch_status_enum"`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`);
        await queryRunner.query(`DROP TYPE "public"."dispatch_status_enum_old"`);
        await queryRunner.query(`CREATE INDEX "idx_dispatch_farm_status" ON "dispatches" ("farmId", "status") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_dispatch_farm_status"`);
        await queryRunner.query(`CREATE TYPE "public"."dispatch_status_enum_old" AS ENUM('DRAFT', 'READY', 'DISPATCHED', 'CANCELLED', 'VOIDED')`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" TYPE "public"."dispatch_status_enum_old" USING "status"::"text"::"public"."dispatch_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`);
        await queryRunner.query(`DROP TYPE "public"."dispatch_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."dispatch_status_enum_old" RENAME TO "dispatch_status_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_purchaseunit_enum_old" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "purchaseUnit" TYPE "public"."stock_items_purchaseunit_enum_old" USING "purchaseUnit"::"text"::"public"."stock_items_purchaseunit_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_purchaseunit_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_purchaseunit_enum_old" RENAME TO "stock_items_purchaseunit_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_unit_enum_old" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "unit" TYPE "public"."stock_items_unit_enum_old" USING "unit"::"text"::"public"."stock_items_unit_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_unit_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_unit_enum_old" RENAME TO "stock_items_unit_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."dispatch_status_enum_old" AS ENUM('DRAFT', 'READY', 'DISPATCHED', 'CANCELLED', 'VOIDED')`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" TYPE "public"."dispatch_status_enum_old" USING "status"::"text"::"public"."dispatch_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "dispatches" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`);
        await queryRunner.query(`DROP TYPE "public"."dispatch_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."dispatch_status_enum_old" RENAME TO "dispatch_status_enum"`);
        await queryRunner.query(`CREATE INDEX "idx_dispatch_farm_status" ON "dispatches" ("farmId", "status") `);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_purchaseunit_enum_old" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "purchaseUnit" TYPE "public"."stock_items_purchaseunit_enum_old" USING "purchaseUnit"::"text"::"public"."stock_items_purchaseunit_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_purchaseunit_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_purchaseunit_enum_old" RENAME TO "stock_items_purchaseunit_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."stock_items_unit_enum_old" AS ENUM('kg', 'litre', 'unit', 'dose', 'bag', 'bottle', 'vial', 'packet')`);
        await queryRunner.query(`ALTER TABLE "stock_items" ALTER COLUMN "unit" TYPE "public"."stock_items_unit_enum_old" USING "unit"::"text"::"public"."stock_items_unit_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."stock_items_unit_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."stock_items_unit_enum_old" RENAME TO "stock_items_unit_enum"`);
    }

}
