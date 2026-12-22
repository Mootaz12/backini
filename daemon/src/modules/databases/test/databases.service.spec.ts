import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { DatabaseEngine, SslMode } from '@backup-manager/shared';
import { AppDataSource } from '@daemon-config';
import {
  DatabaseNameTakenException,
  DatabaseNotFoundException,
} from '@daemon-exceptions/database.exception';
import { DatabaseDto } from '@databases/dto/database.dto';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { DatabasesService } from '@databases/services/databases.service';
import type { SecretsService } from '@secrets';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

const request = (name: string, password?: string) => ({
  name,
  password,
  engine: DatabaseEngine.Postgres,
  host: 'localhost',
  port: 5432,
  databaseName: 'shop',
  username: 'postgres',
  sslMode: SslMode.Prefer,
});

const secrets: Pick<SecretsService, 'encrypt'> = {
  encrypt: (plain) => `encrypted(${plain})`,
};

describe('DatabasesService', () => {
  let dataSource: DataSource;
  let service: DatabasesService;

  const passwordOf = async (id: string) =>
    (await dataSource.getRepository(DatabaseEntry).findOneByOrFail({ id }))
      .password;

  beforeEach(async () => {
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DatabaseEntry],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    service = new DatabasesService(
      dataSource.getRepository(DatabaseEntry),
      secrets as SecretsService,
    );
  });

  afterEach(() => dataSource.destroy());

  it('has a migration that matches the entity', async () => {
    const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
    expect(upQueries).toEqual([]);
  });

  it('stores the password encrypted', async () => {
    const { id } = await service.create(request('Shop', ' p@ss '));
    await expect(passwordOf(id)).resolves.toBe('encrypted( p@ss )');
  });

  it("uses the engine's port when none is given", async () => {
    const database = { ...request('Shop'), port: undefined };
    await expect(service.create(database)).resolves.toMatchObject({
      engine: DatabaseEngine.Postgres,
      port: 5432,
    });
  });

  it('stores an empty password as none', async () => {
    const { id } = await service.create(request('Shop', ''));
    await expect(passwordOf(id)).resolves.toBeNull();
  });

  it('lists the newest first', async () => {
    for (const name of ['first', 'second', 'third']) {
      await service.create(request(name));
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const names = (await service.findAll()).map(({ name }) => name);
    expect(names).toEqual(['third', 'second', 'first']);
  });

  it('refuses a name already taken, on create and update', async () => {
    await service.create(request('Shop'));
    const { id } = await service.create(request('Blog'));
    await expect(service.create(request('Shop'))).rejects.toThrow(
      DatabaseNameTakenException,
    );
    await expect(service.update(id, { name: 'Shop' })).rejects.toThrow(
      DatabaseNameTakenException,
    );
  });

  it('returns DTOs, never the password', async () => {
    const created = await service.create(request('Shop', 'secret'));
    const updated = await service.update(created.id, { port: 5433 });
    const found = await service.findById(created.id);
    const [listed] = await service.findAll();
    for (const database of [created, updated, found, listed]) {
      expect(database).toBeInstanceOf(DatabaseDto);
      expect(database).toMatchObject({ name: 'Shop', hasPassword: true });
      expect(database).not.toHaveProperty('password');
    }
  });

  it('changes only the fields sent', async () => {
    const { id } = await service.create(request('Shop', 'secret'));
    await service.update(id, { port: 5433 });
    await expect(service.findById(id)).resolves.toMatchObject({
      name: 'Shop',
      port: 5433,
    });
    await expect(passwordOf(id)).resolves.toBe('encrypted(secret)');
  });

  it('refreshes updatedAt on update', async () => {
    const { id } = await service.create(request('Shop'));
    const old = new Date('2020-01-01T00:00:00.000Z');
    await dataSource
      .getRepository(DatabaseEntry)
      .update({ id }, { updatedAt: old });
    const { updatedAt } = await service.update(id, { port: 5433 });
    expect(updatedAt.getTime()).toBeGreaterThan(old.getTime());
  });

  it.each([null, ''])('clears the password with %j', async (password) => {
    const { id } = await service.create(request('Shop', 'secret'));
    await service.update(id, { password });
    await expect(passwordOf(id)).resolves.toBeNull();
  });

  it('removes a database and frees its name', async () => {
    const { id } = await service.create(request('Shop'));
    await service.remove(id);
    await expect(service.findAll()).resolves.toEqual([]);
    await expect(service.create(request('Shop'))).resolves.toBeDefined();
  });

  it('throws on an unknown id', async () => {
    await expect(service.findById(UNKNOWN_ID)).rejects.toThrow(
      DatabaseNotFoundException,
    );
    await expect(service.update(UNKNOWN_ID, {})).rejects.toThrow(
      DatabaseNotFoundException,
    );
    await expect(service.remove(UNKNOWN_ID)).rejects.toThrow(
      DatabaseNotFoundException,
    );
  });
});
