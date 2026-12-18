import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRecordWorkflow1790764481634 implements MigrationInterface {
  name = 'AddRecordWorkflow1790764481634';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_type
          WHERE typname = 'flock_records_status_enum'
            AND typnamespace = 'public'::regnamespace
        ) THEN
          CREATE TYPE "public"."flock_records_status_enum"
          AS ENUM('draft', 'submitted', 'approved', 'flagged');
        END IF;
      END $$
    `);

    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "status" "public"."flock_records_status_enum" NOT NULL DEFAULT 'draft'`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "createdById" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "submittedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "submittedById" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "reviewedById" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" ADD COLUMN IF NOT EXISTS "reviewNote" character varying(500)`,
    );

    await this.addForeignKeyIfMissing(
      queryRunner,
      'flock_records',
      'FK_0989aeb0d0b63952a1e73d45bd3',
      '"createdById"',
      'users',
      'id',
      'RESTRICT',
    );
    await this.addForeignKeyIfMissing(
      queryRunner,
      'flock_records',
      'FK_e545cae64aaa53371c8cbf216a3',
      '"submittedById"',
      'users',
      'id',
      'SET NULL',
    );
    await this.addForeignKeyIfMissing(
      queryRunner,
      'flock_records',
      'FK_7d1852d16b7df796321ac5fbcab',
      '"reviewedById"',
      'users',
      'id',
      'SET NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP CONSTRAINT IF EXISTS "FK_7d1852d16b7df796321ac5fbcab"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP CONSTRAINT IF EXISTS "FK_e545cae64aaa53371c8cbf216a3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP CONSTRAINT IF EXISTS "FK_0989aeb0d0b63952a1e73d45bd3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "reviewNote"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "reviewedAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "reviewedById"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "submittedById"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "submittedAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "createdById"`,
    );
    await queryRunner.query(
      `ALTER TABLE "flock_records" DROP COLUMN IF EXISTS "status"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."flock_records_status_enum"`,
    );
  }

  private async addForeignKeyIfMissing(
    queryRunner: QueryRunner,
    table: string,
    constraint: string,
    column: string,
    referencedTable: string,
    referencedColumn: string,
    onDelete: 'RESTRICT' | 'SET NULL',
  ): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = '${constraint}'
            AND conrelid = 'public.${table}'::regclass
        ) THEN
          ALTER TABLE "${table}"
          ADD CONSTRAINT "${constraint}"
          FOREIGN KEY (${column}) REFERENCES "${referencedTable}"("${referencedColumn}")
          ON DELETE ${onDelete} ON UPDATE NO ACTION;
        END IF;
      END $$
    `);
  }
}
