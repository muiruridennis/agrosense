import { MigrationInterface, QueryRunner } from 'typeorm';

/** Replace the unused grading reference with the Inventory item sold on each line. */
export class AlignSaleLinesWithInventory1797789300000 implements MigrationInterface {
  name = 'AlignSaleLinesWithInventory1797789300000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "sale_lines" ADD COLUMN IF NOT EXISTS "stockItemId" uuid`,
    );
    await q.query(
      `ALTER TABLE "sale_lines" DROP COLUMN IF EXISTS "eggGradeId"`,
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "sale_lines" ADD COLUMN IF NOT EXISTS "eggGradeId" uuid`,
    );
    await q.query(
      `ALTER TABLE "sale_lines" DROP COLUMN IF EXISTS "stockItemId"`,
    );
  }
}
