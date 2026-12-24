import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDownloadedImages1798100054435 implements MigrationInterface {
  name = 'AddDownloadedImages1798100054435';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "downloaded_images" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "image_id" varchar NOT NULL)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "downloaded_images"`);
  }
}
