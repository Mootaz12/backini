import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { HttpExceptionFilter, ZodValidationPipe } from '@backini/nest-shared';
import {
  BackupFormat,
  DaemonEvent,
  DatabaseEngine,
  SslMode,
} from '@backini/shared';
import { DaemonClient } from '@backini/shared/client';
import { AppDataSource } from '@daemon-config';
import { TagsController } from '@databases/controllers/tags.controller';
import { DatabaseEntry } from '@databases/entities/database-entry.entity';
import { Tag } from '@databases/entities/tag.entity';
import { TagsService } from '@databases/services/tags.service';
import { EventsService } from '@events';

const color = '#e0a030';

describe('Tags', () => {
  let dataSource: DataSource;
  let app: INestApplication;
  let daemon: DaemonClient;
  let emitted: DaemonEvent[];
  let service: TagsService;

  beforeEach(async () => {
    dataSource = await new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities: [DatabaseEntry, Tag],
      migrations: AppDataSource.options.migrations,
      migrationsRun: true,
      namingStrategy: new SnakeNamingStrategy(),
    }).initialize();
    const events = new EventsService();
    emitted = [];
    events.stream().subscribe((event) => emitted.push(event));
    service = new TagsService(
      dataSource.getRepository(Tag),
      dataSource.getRepository(DatabaseEntry),
      events,
    );
    const module = await Test.createTestingModule({
      controllers: [TagsController],
      providers: [{ provide: TagsService, useValue: service }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    daemon = new DaemonClient(() => ({ url }));
  });

  afterEach(async () => {
    await app.close();
    await dataSource.destroy();
  });

  const names = async () => (await daemon.listTags()).map(({ name }) => name);

  it('starts with local, dev and prod, and lists new ones last', async () => {
    await daemon.createTag({ name: 'staging', color: '#E0A030' });
    expect(await names()).toEqual(['local', 'dev', 'prod', 'staging']);
    expect((await daemon.listTags())[3].color).toBe(color);
  });

  it('keeps who made a tag, also once changed', async () => {
    const { id } = await service.create({ name: 'staging', color }, 'Laptop');
    await daemon.updateTag(id, { name: 'test' });
    const tags = await daemon.listTags();
    expect(tags[0].createdBy).toBeNull();
    expect(tags[3]).toMatchObject({ name: 'test', createdBy: 'Laptop' });
  });

  it('renames and recolors, and says the databases changed too', async () => {
    const [local] = await daemon.listTags();
    await daemon.updateTag(local.id, { name: 'laptop' });
    await daemon.updateTag(local.id, { color });
    expect((await daemon.listTags())[0]).toMatchObject({
      name: 'laptop',
      color,
    });
    expect(emitted).toEqual(
      expect.arrayContaining([DaemonEvent.Tags, DaemonEvent.Databases]),
    );
  });

  it('refuses a name already taken', async () => {
    const [local] = await daemon.listTags();
    const taken = { code: 'E0302' };
    await expect(
      daemon.createTag({ name: 'prod', color }),
    ).rejects.toMatchObject(taken);
    await expect(
      daemon.updateTag(local.id, { name: 'prod' }),
    ).rejects.toMatchObject(taken);
  });

  it.each(['', 'Prod', 'my tag', '../x', 'a_b', '-a', 'x'.repeat(21)])(
    'refuses the name %j',
    async (name) => {
      await expect(daemon.createTag({ name, color })).rejects.toThrow(
        /^name: /,
      );
    },
  );

  it.each(['red', '#fff', 'url(x)', '#12345g'])(
    'refuses the color %j',
    async (value) => {
      await expect(
        daemon.createTag({ name: 'staging', color: value }),
      ).rejects.toThrow(/^color: /);
    },
  );

  it('removes a tag only once no database uses it', async () => {
    const [local] = await daemon.listTags();
    const databases = dataSource.getRepository(DatabaseEntry);
    const entry = await databases.save(
      databases.create({
        name: 'Shop',
        tag: { id: local.id },
        engine: DatabaseEngine.Postgres,
        host: 'localhost',
        port: 5432,
        databaseName: 'shop',
        username: 'postgres',
        password: null,
        sslMode: SslMode.Prefer,
        backupFormat: BackupFormat.Sql,
      }),
    );
    await expect(daemon.removeTag(local.id)).rejects.toMatchObject({
      code: 'E0303',
      message: expect.stringContaining('Shop'),
    });
    await databases.remove(entry);
    await daemon.removeTag(local.id);
    expect(await names()).toEqual(['dev', 'prod']);
    await expect(daemon.removeTag(local.id)).rejects.toMatchObject({
      code: 'E0301',
    });
  });
});
