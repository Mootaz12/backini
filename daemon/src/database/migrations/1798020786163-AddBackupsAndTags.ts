import { MigrationInterface, QueryRunner } from 'typeorm';

/** Given to the databases that exist already. */
const LOCAL_TAG_ID = '1f0c3b52-6a7e-4d19-8c25-90e4b7d3a601';

export class AddBackupsAndTags1798020786163 implements MigrationInterface {
  name = 'AddBackupsAndTags1798020786163';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "color" varchar NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_tags_name" ON "tags" ("name") `,
    );
    await queryRunner.query(
      `INSERT INTO "tags"("id", "created_at", "name", "color") VALUES ('${LOCAL_TAG_ID}', '2026-12-23 00:00:00.001', 'local', '#7a8896'), ('1f0c3b52-6a7e-4d19-8c25-90e4b7d3a602', '2026-12-23 00:00:00.002', 'dev', '#2b7bb9'), ('1f0c3b52-6a7e-4d19-8c25-90e4b7d3a603', '2026-12-23 00:00:00.003', 'prod', '#d0453c')`,
    );
    await queryRunner.query(`DROP INDEX "UQ_databases_name"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_databases" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "host" varchar NOT NULL, "port" integer NOT NULL, "database_name" varchar NOT NULL, "username" varchar NOT NULL, "ssl_mode" varchar NOT NULL, "engine" varchar NOT NULL DEFAULT ('postgres'), "password" varchar, "backup_format" varchar NOT NULL DEFAULT ('sql'), "tag_id" varchar NOT NULL, CONSTRAINT "FK_3cce119c826a194dce4cd0a3230" FOREIGN KEY ("tag_id") REFERENCES "tags" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_databases"("id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "ssl_mode", "engine", "password", "tag_id") SELECT "id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "ssl_mode", "engine", "password", '${LOCAL_TAG_ID}' FROM "databases"`,
    );
    await queryRunner.query(`DROP TABLE "databases"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_databases" RENAME TO "databases"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_databases_name" ON "databases" ("name") `,
    );
    await queryRunner.query(
      `CREATE TABLE "backups" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "database_id" varchar NOT NULL, "status" varchar NOT NULL DEFAULT ('running'), "location" varchar, "size_bytes" integer, "duration_ms" integer, "error" varchar, CONSTRAINT "FK_7f0096cb38535513890e3658b85" FOREIGN KEY ("database_id") REFERENCES "databases" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_backups_database" ON "backups" ("database_id", "created_at") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "backups"`);
    // Dropping the databases deletes their health checks.
    await queryRunner.query(
      `CREATE TEMPORARY TABLE "kept_health_checks" AS SELECT * FROM "health_checks"`,
    );
    await queryRunner.query(`DROP INDEX "UQ_databases_name"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_databases" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "host" varchar NOT NULL, "port" integer NOT NULL, "database_name" varchar NOT NULL, "username" varchar NOT NULL, "ssl_mode" varchar NOT NULL, "engine" varchar NOT NULL DEFAULT ('postgres'), "password" varchar)`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_databases"("id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "ssl_mode", "engine", "password") SELECT "id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "ssl_mode", "engine", "password" FROM "databases"`,
    );
    await queryRunner.query(`DROP TABLE "databases"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_databases" RENAME TO "databases"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_databases_name" ON "databases" ("name") `,
    );
    await queryRunner.query(`DELETE FROM "health_checks"`);
    await queryRunner.query(
      `INSERT INTO "health_checks" SELECT * FROM "kept_health_checks"`,
    );
    await queryRunner.query(`DROP TABLE "kept_health_checks"`);
    await queryRunner.query(`DROP TABLE "tags"`);
  }
}
