import { MigrationInterface, QueryRunner } from "typeorm";

export class StockPurchaseAdjustment1797576163722 implements MigrationInterface {
    name = 'StockPurchaseAdjustment1797576163722'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "dueDate" date`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "paidAmount" numeric(14,2)`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "paidDate" date`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "paymentMethod" character varying(30)`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "paymentReference" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "financePostedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" ADD "financeReversedAt" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "financeReversedAt"`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "financePostedAt"`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "paymentReference"`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "paymentMethod"`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "paidDate"`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "paidAmount"`);
        await queryRunner.query(`ALTER TABLE "stock_purchases" DROP COLUMN "dueDate"`);
    }

}
