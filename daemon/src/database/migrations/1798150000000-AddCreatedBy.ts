import { MigrationInterface, QueryRunner } from 'typeorm';

/** By hand: the generated one rebuilds the tables. */
export class AddCreatedBy1798150000000 implements MigrationInterface {
  name = 'AddCreatedBy1798150000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['tags', 'clients', 'client_tokens']) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ADD COLUMN "created_by" varchar`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['client_tokens', 'clients', 'tags']) {
      await queryRunner.query(
        `ALTER TABLE "${table}" DROP COLUMN "created_by"`,
      );
    }
  }
}
