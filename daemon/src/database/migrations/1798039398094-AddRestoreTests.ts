import { MigrationInterface, QueryRunner } from 'typeorm';

/** By hand: the generated revert deleted every backup and check. */
export class AddRestoreTests1798039398094 implements MigrationInterface {
  name = 'AddRestoreTests1798039398094';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "databases" ADD COLUMN "test_restore" boolean NOT NULL DEFAULT (1)`,
    );
    await queryRunner.query(
      `ALTER TABLE "backups" ADD COLUMN "restore_test" varchar`,
    );
    await queryRunner.query(
      `ALTER TABLE "backups" ADD COLUMN "restore_test_note" varchar`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "backups" DROP COLUMN "restore_test_note"`,
    );
    await queryRunner.query(`ALTER TABLE "backups" DROP COLUMN "restore_test"`);
    await queryRunner.query(
      `ALTER TABLE "databases" DROP COLUMN "test_restore"`,
    );
  }
}
