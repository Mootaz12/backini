import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBackupFormat1798032526834 implements MigrationInterface {
  name = 'AddBackupFormat1798032526834';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_backups_database"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_backups" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "status" varchar NOT NULL DEFAULT ('running'), "location" varchar, "size_bytes" integer, "duration_ms" integer, "error" varchar, "format" varchar NOT NULL DEFAULT ('sql'), CONSTRAINT "FK_7f0096cb38535513890e3658b85" FOREIGN KEY ("database_id") REFERENCES "databases" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_backups"("id", "created_at", "updated_at", "database_id", "status", "location", "size_bytes", "duration_ms", "error") SELECT "id", "created_at", "updated_at", "database_id", "status", "location", "size_bytes", "duration_ms", "error" FROM "backups"`,
    );
    await queryRunner.query(`DROP TABLE "backups"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_backups" RENAME TO "backups"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_backups_database" ON "backups" ("database_id", "created_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_backups_database"`);
    await queryRunner.query(
      `ALTER TABLE "backups" RENAME TO "temporary_backups"`,
    );
    await queryRunner.query(
      `CREATE TABLE "backups" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "status" varchar NOT NULL DEFAULT ('running'), "location" varchar, "size_bytes" integer, "duration_ms" integer, "error" varchar, CONSTRAINT "FK_7f0096cb38535513890e3658b85" FOREIGN KEY ("database_id") REFERENCES "databases" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "backups"("id", "created_at", "updated_at", "database_id", "status", "location", "size_bytes", "duration_ms", "error") SELECT "id", "created_at", "updated_at", "database_id", "status", "location", "size_bytes", "duration_ms", "error" FROM "temporary_backups"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_backups"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_backups_database" ON "backups" ("database_id", "created_at") `,
    );
  }
}
