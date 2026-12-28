import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import {
  Controller,
  Get,
  type INestApplication,
  type MessageEvent,
  Sse,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { NEVER, type Observable, startWith } from 'rxjs';
import { DataSource } from 'typeorm';
import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import { HttpExceptionFilter, ZodValidationPipe } from '@backini/nest-shared';
import {
  clientOf,
  createIdentity,
  type Identity,
  identityFingerprint,
  joinDaemon,
  loadOrCreateIdentity,
  parseJoinToken,
} from '@backini/shared/node';
import { AppDataSource, secretsConfig } from '@daemon-config';
import { ClientName, ClientsModule, ClientsService } from '@clients';
import { Client } from '@clients/entities/client.entity';
import { ClientToken } from '@clients/entities/client-token.entity';

@Controller()
class ThingsController {
  @Get('tags')
  find(): string[] {
    return [];
  }

  @Get('health-checks')
  who(@ClientName() name?: string): string[] {
    return [name ?? ''];
  }

  @Sse('events')
  stream(): Observable<MessageEvent> {
    return NEVER.pipe(startWith({ data: 'tags' }));
  }
}

describe('Clients', () => {
  let folder: string;
  let app: INestApplication;
  let url: string;
  let service: ClientsService;

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), 'clients-'));
    const identityPath = join(folder, 'identity.json');
    const { key, cert } = await loadOrCreateIdentity(identityPath);
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [secretsConfig],
        }),
        TypeOrmModule.forRoot({
          type: 'better-sqlite3',
          database: join(folder, 'test.sqlite'),
          entities: [Client, ClientToken],
          migrations: AppDataSource.options.migrations,
          migrationsRun: true,
          namingStrategy: new SnakeNamingStrategy(),
        }),
        ClientsModule,
      ],
      controllers: [ThingsController],
    })
      .overrideProvider(secretsConfig.KEY)
      .useValue({ identityPath })
      .compile();
    app = module.createNestApplication({
      logger: false,
      forceCloseConnections: true,
      httpsOptions: { key, cert, requestCert: true, rejectUnauthorized: false },
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ZodValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.listen(0, '127.0.0.1');
    url = await app.getUrl();
    service = app.get(ClientsService);
  });

  afterEach(async () => {
    await app.close();
    rmSync(folder, { recursive: true });
  });

  /** As `daemon token` makes it. */
  const tokenFor = async (name: string, isAdmin = false) =>
    (await service.createToken({ name }, { isAdmin })).token;

  const joinAs = async (name: string, isAdmin = false, identity?: Identity) =>
    joinDaemon(
      url,
      await tokenFor(name, isAdmin),
      identity ?? (await createIdentity()),
    );

  it('knows a client by its key once it joined', async () => {
    const joined = await joinAs('App');
    await expect(clientOf(joined).listTags()).resolves.toEqual([]);
    const [client] = await service.findAll();
    expect(client).toMatchObject({
      name: 'App',
      isAdmin: true,
      fingerprint: identityFingerprint(joined.identity),
    });
  });

  it('refuses a key that did not join', async () => {
    const joined = await joinAs('App');
    const other = { ...joined, identity: await createIdentity() };
    await expect(clientOf(other).listTags()).rejects.toMatchObject({
      code: 'E0002',
    });
  });

  it('accepts a token once, even from two at once', async () => {
    const token = await tokenFor('App');
    const results = await Promise.allSettled(
      [1, 2].map(async () => joinDaemon(url, token, await createIdentity())),
    );
    expect(results.map(({ status }) => status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    await expect(
      joinDaemon(url, token, await createIdentity()),
    ).rejects.toMatchObject({ code: 'E0504' });
    await expect(service.findAll()).resolves.toHaveLength(1);
  });

  it('keeps no secret, and refuses an expired token', async () => {
    const token = await tokenFor('App');
    const tokens = app.get(DataSource).getRepository(ClientToken);
    const [saved] = await tokens.find();
    expect(JSON.stringify(saved)).not.toContain(parseJoinToken(token)!.secret);
    expect(dayjs(saved.expiresAt).diff(dayjs(), 'minute')).toBe(9);
    await tokens.update(saved.id, {
      expiresAt: dayjs().subtract(1, 'second').toDate(),
    });
    // Another one does not make it forgotten at once.
    await tokenFor('Other');
    await expect(
      joinDaemon(url, token, await createIdentity()),
    ).rejects.toMatchObject({ code: 'E0505' });
    await tokens.update(saved.id, {
      expiresAt: dayjs().subtract(2, 'day').toDate(),
    });
    await tokenFor('Other');
    await expect(tokens.count()).resolves.toBe(1);
  });

  it('replaces a client that joins again', async () => {
    const { identity } = await joinAs('App');
    await joinAs('New name', true, identity);
    const clients = await service.findAll();
    expect(clients).toHaveLength(1);
    expect(clients[0]).toMatchObject({ name: 'New name', isAdmin: true });
  });

  it('always has an admin, the first one that joins', async () => {
    const tokens = [await tokenFor('First'), await tokenFor('Second')];
    const { identity } = await joinDaemon(
      url,
      tokens[0],
      await createIdentity(),
    );
    await joinDaemon(url, tokens[1], await createIdentity());
    const roles = async () =>
      (await service.findAll()).map(({ name, isAdmin }) => [name, isAdmin]);
    await expect(roles()).resolves.toEqual([
      ['First', true],
      ['Second', false],
    ]);
    await joinAs('Again', false, identity);
    await expect(roles()).resolves.toEqual([
      ['Second', false],
      ['Again', true],
    ]);
  });

  it('lets only an admin manage the clients', async () => {
    const admin = clientOf(await joinAs('Admin'));
    const normal = clientOf(await joinAs('App'));
    const [{ id }] = await service.findAll();
    for (const call of [
      () => normal.listClients(),
      () => normal.createToken({ name: 'Other' }),
      () => normal.removeClient(id),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: 'E0003' });
    }
    await expect(admin.listClients()).resolves.toHaveLength(2);
    await expect(admin.createToken({ name: 'App' })).rejects.toMatchObject({
      code: 'E0502',
    });
  });

  it('says which client asks, and which one made another', async () => {
    const first = clientOf(await joinAs('First'));
    await expect(first.listLatestHealthChecks()).resolves.toEqual(['First']);
    const { token } = await first.createToken({ name: 'Second' });
    await joinDaemon(url, token, await createIdentity());
    const clients = await first.listClients();
    expect(clients.map(({ createdBy }) => createdBy)).toEqual([null, 'First']);
  });

  it('refuses the tokens that a removed client made', async () => {
    const admin = clientOf(await joinAs('Admin', true));
    const other = clientOf(await joinAs('Other', true));
    const { token } = await other.createToken({ name: 'Back' });
    const clients = await admin.listClients();
    const { id } = clients.find(({ name }) => name === 'Other')!;
    await admin.removeClient(id);
    await expect(
      joinDaemon(url, token, await createIdentity()),
    ).rejects.toThrow();
  });

  it('refuses a token for an admin, or in the name of the daemon', async () => {
    const admin = clientOf(await joinAs('Admin', true));
    for (const body of [
      { name: 'App', isAdmin: true as unknown as false },
      { name: 'daemon' },
    ]) {
      await expect(admin.createToken(body)).rejects.toThrow();
    }
  });

  it('disconnects a removed client at once, not the others', async () => {
    const admin = await joinAs('Admin', true);
    const joined = await joinAs('App');
    const app1 = clientOf(joined);
    const open = async (client: typeof app1) => {
      const { fetch, url: base } = client['connection']();
      const { body } = await fetch!(`${base}/events`);
      const reader = body!.getReader();
      await reader.read();
      return reader;
    };
    const removed = await open(app1);
    // The same key, as another client.
    await joinAs('App again', false, joined.identity);
    const kept = await open(clientOf(admin));
    const [own, other] = await clientOf(admin).listClients();
    await clientOf(admin).removeClient(other.id);
    await expect(removed.read()).rejects.toThrow();
    await expect(app1.listTags()).rejects.toMatchObject({ code: 'E0002' });
    const state = await Promise.race([
      kept.read().then(
        () => 'closed',
        () => 'closed',
      ),
      new Promise((done) => setTimeout(done, 100, 'open')),
    ]);
    expect(state).toBe('open');
    await expect(clientOf(admin).removeClient(own.id)).rejects.toMatchObject({
      code: 'E0503',
    });
  });

  it('notes when a client was last used, not at each request', async () => {
    const client = clientOf(await joinAs('App'));
    const clients = app.get(DataSource).getRepository(Client);
    const lastUsedAt = dayjs().subtract(1, 'day').toDate();
    await clients.update({ name: 'App' }, { lastUsedAt });
    await client.listTags();
    const [{ lastUsedAt: noted }] = await clients.find();
    expect(dayjs().diff(noted, 'second')).toBeLessThan(5);
    await client.listTags();
    expect((await clients.find())[0].lastUsedAt).toEqual(noted);
  });
});
