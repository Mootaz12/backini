import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797930453589 implements MigrationInterface {
  name = 'InitialSchema1797930453589';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "databases" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "host" varchar NOT NULL, "port" integer NOT NULL, "database_name" varchar NOT NULL, "username" varchar NOT NULL, "password" varchar, "ssl_mode" varchar NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_databases_name" ON "databases" ("name") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_databases_name"`);
    await queryRunner.query(`DROP TABLE "databases"`);
  }
}
