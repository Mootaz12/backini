import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDatabaseEngine1797932865325 implements MigrationInterface {
  name = 'AddDatabaseEngine1797932865325';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_databases_name"`);
    await queryRunner.query(
      `CREATE TABLE "temporary_databases" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "host" varchar NOT NULL, "port" integer NOT NULL, "database_name" varchar NOT NULL, "username" varchar NOT NULL, "password" varchar, "ssl_mode" varchar NOT NULL, "engine" varchar NOT NULL DEFAULT ('postgres'))`,
    );
    await queryRunner.query(
      `INSERT INTO "temporary_databases"("id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "password", "ssl_mode") SELECT "id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "password", "ssl_mode" FROM "databases"`,
    );
    await queryRunner.query(`DROP TABLE "databases"`);
    await queryRunner.query(
      `ALTER TABLE "temporary_databases" RENAME TO "databases"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_databases_name" ON "databases" ("name") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_databases_name"`);
    await queryRunner.query(
      `ALTER TABLE "databases" RENAME TO "temporary_databases"`,
    );
    await queryRunner.query(
      `CREATE TABLE "databases" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "host" varchar NOT NULL, "port" integer NOT NULL, "database_name" varchar NOT NULL, "username" varchar NOT NULL, "password" varchar, "ssl_mode" varchar NOT NULL)`,
    );
    await queryRunner.query(
      `INSERT INTO "databases"("id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "password", "ssl_mode") SELECT "id", "created_at", "updated_at", "name", "host", "port", "database_name", "username", "password", "ssl_mode" FROM "temporary_databases"`,
    );
    await queryRunner.query(`DROP TABLE "temporary_databases"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_databases_name" ON "databases" ("name") `,
    );
  }
}
