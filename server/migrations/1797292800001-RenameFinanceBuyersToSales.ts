import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameFinanceBuyersToSales1797292800001 implements MigrationInterface {
  name = 'RenameFinanceBuyersToSales1797292800001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const tables: { finance: boolean; sales: boolean }[] =
      await queryRunner.query(`
      SELECT
        to_regclass('public.finance_buyers') IS NOT NULL AS finance,
        to_regclass('public.sales_buyers') IS NOT NULL AS sales
    `);

    if (tables[0].finance && !tables[0].sales) {
      await queryRunner.query(
        'ALTER TABLE "finance_buyers" RENAME TO "sales_buyers"',
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tables: { finance: boolean; sales: boolean }[] =
      await queryRunner.query(`
      SELECT
        to_regclass('public.finance_buyers') IS NOT NULL AS finance,
        to_regclass('public.sales_buyers') IS NOT NULL AS sales
    `);

    if (tables[0].sales && !tables[0].finance) {
      await queryRunner.query(
        'ALTER TABLE "sales_buyers" RENAME TO "finance_buyers"',
      );
    }
  }
}
