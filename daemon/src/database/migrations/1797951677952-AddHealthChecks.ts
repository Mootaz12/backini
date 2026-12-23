import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddHealthChecks1797951677952 implements MigrationInterface {
  name = 'AddHealthChecks1797951677952';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "health_checks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "is_up" boolean NOT NULL, "duration_ms" integer, "error" varchar)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_health_checks_database" ON "health_checks" ("database_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_health_checks_database"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_health_checks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "is_up" boolean NOT NULL, "duration_ms" integer, "error" varchar, CONSTRAINT "FK_e071bd95568b8b95be13d3ed4ca" FOREIGN KEY ("database_id") REFERENCES "databases" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_health_checks"("id", "created_at", "updated_at", "database_id", "is_up", "duration_ms", "error") SELECT "id", "created_at", "updated_at", "database_id", "is_up", "duration_ms", "error" FROM "health_checks"`,
    );
    await queryRunner.query(`DROP TABLE "health_checks"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_health_checks" RENAME TO "health_checks"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_health_checks_database" ON "health_checks" ("database_id", "created_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_health_checks_database"`);
    await queryRunner.query(
      `ALTER TABLE "health_checks" RENAME TO "temporary_health_checks"`,
    );
    await queryRunner.query(
      `CREATE TABLE "health_checks" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "is_up" boolean NOT NULL, "duration_ms" integer, "error" varchar)`,
    );
    await queryRunner.query(
      `INSERT INTO "health_checks"("id", "created_at", "updated_at", "database_id", "is_up", "duration_ms", "error") SELECT "id", "created_at", "updated_at", "database_id", "is_up", "duration_ms", "error" FROM "temporary_health_checks"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_health_checks"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_health_checks_database" ON "health_checks" ("database_id", "created_at") `,
    );
    await queryRunner.query(`DROP INDEX "IDX_health_checks_database"`);
    await queryRunner.query(`DROP TABLE "health_checks"`);
  }
}
