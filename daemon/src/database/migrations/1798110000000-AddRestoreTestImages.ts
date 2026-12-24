import { MigrationInterface, QueryRunner } from 'typeorm';

/** By hand: the generated revert deletes every backup. */
export class AddRestoreTestImages1798110000000 implements MigrationInterface {
  name = 'AddRestoreTestImages1798110000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "backups" ADD COLUMN "restore_test_images" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "backups" DROP COLUMN "restore_test_images"`,
    );
  }
}
