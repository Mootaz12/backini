import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddClients1798130000000 implements MigrationInterface {
  name = 'AddClients1798130000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "clients" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "fingerprint" varchar NOT NULL, "is_admin" boolean NOT NULL, "last_used_at" datetime NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_clients_name" ON "clients" ("name")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_clients_fingerprint" ON "clients" ("fingerprint")`,
    );
    await queryRunner.query(
      `CREATE TABLE "client_tokens" ("id" varchar PRIMARY KEY NOT NULL, "created_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "updated_at" datetime NOT NULL DEFAULT (STRFTIME('%Y-%m-%d %H:%M:%f', 'now')), "name" varchar NOT NULL, "is_admin" boolean NOT NULL, "secret_hash" varchar NOT NULL, "expires_at" datetime NOT NULL)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_client_tokens_secret" ON "client_tokens" ("secret_hash")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "client_tokens"`);
    await queryRunner.query(`DROP TABLE "clients"`);
  }
}
