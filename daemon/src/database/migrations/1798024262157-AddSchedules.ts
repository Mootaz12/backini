import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSchedules1798024262157 implements MigrationInterface {
  name = 'AddSchedules1798024262157';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "schedules" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "cron" varchar NOT NULL, "next_run_at" datetime)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_schedules_database" ON "schedules" ("database_id") `,
    );
    await queryRunner.query(`DROP INDEX "UQ_schedules_database"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_schedules" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "cron" varchar NOT NULL, "next_run_at" datetime, CONSTRAINT "FK_96104e36afdb01c91864cc19fb8" FOREIGN KEY ("database_id") REFERENCES "databases" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_schedules"("id", "created_at", "updated_at", "database_id", "cron", "next_run_at") SELECT "id", "created_at", "updated_at", "database_id", "cron", "next_run_at" FROM "schedules"`,
    );
    await queryRunner.query(`DROP TABLE "schedules"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_schedules" RENAME TO "schedules"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_schedules_database" ON "schedules" ("database_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_schedules_database"`);
    await queryRunner.query(
      `ALTER TABLE "schedules" RENAME TO "temporary_schedules"`,
    );
    await queryRunner.query(
      `CREATE TABLE "schedules" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "cron" varchar NOT NULL, "next_run_at" datetime)`,
    );
    await queryRunner.query(
      `INSERT INTO "schedules"("id", "created_at", "updated_at", "database_id", "cron", "next_run_at") SELECT "id", "created_at", "updated_at", "database_id", "cron", "next_run_at" FROM "temporary_schedules"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_schedules"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_schedules_database" ON "schedules" ("database_id") `,
    );
    await queryRunner.query(`DROP INDEX "UQ_schedules_database"`);
    await queryRunner.query(`DROP TABLE "schedules"`);
  }
}
