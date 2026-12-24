import { MigrationInterface, QueryRunner } from 'typeorm';

/** By hand: the generated one rebuilds the table, deleting every backup. */
export class AddBackupFolder1798120000000 implements MigrationInterface {
  name = 'AddBackupFolder1798120000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "databases" ADD COLUMN "backup_folder" varchar`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "databases" DROP COLUMN "backup_folder"`,
    );
  }
}
