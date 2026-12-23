import { once } from 'node:events';
import { request, type IncomingMessage } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { Controller, Get, Post, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { localOnly } from '@daemon-config/local-only.middleware';

@Controller('things')
class ThingsController {
  @Get()
  find(): string[] {
    return [];
  }

  @Post()
  create(): void {}
}

describe('localOnly', () => {
  let app: INestApplication;
  let port: number;

  const send = async (headers: Record<string, string>, method = 'GET') => {
    const call = request({
      host: '127.0.0.1',
      port,
      path: '/things',
      method,
      headers,
    });
    call.end();
    const [response] = (await once(call, 'response')) as [IncomingMessage];
    let body = '';
    for await (const chunk of response) body += String(chunk);
    return { status: response.statusCode, body };
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ThingsController],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.use(localOnly);
    await app.listen(0, '127.0.0.1');
    port = Number(new URL(await app.getUrl()).port);
  });

  afterAll(() => app.close());

  it.each([
    ['no Origin', {}],
    ['localhost', { host: 'localhost:4310' }],
    ['the IPv6 loopback', { host: '[::1]:4310' }],
    ['no port', { host: 'localhost' }],
    [
      'its own origin',
      { host: 'localhost:4310', origin: 'http://localhost:4310' },
    ],
  ])('answers a request with %s', async (_case, headers) => {
    await expect(send(headers)).resolves.toMatchObject({ status: 200 });
    await expect(send(headers, 'POST')).resolves.toMatchObject({
      status: 201,
    });
  });

  it.each([
    ['a foreign Host', { host: 'evil.test:4310' }],
    ['a Host that only starts right', { host: 'localhost.evil.test' }],
    ['a foreign Origin', { origin: 'http://evil.test' }],
    ['a null Origin', { origin: 'null' }],
    [
      'another port as Origin',
      { host: 'localhost:4310', origin: 'http://localhost:3000' },
    ],
  ])('refuses %s', async (_case, headers) => {
    const { status, body } = await send(headers, 'POST');
    expect(status).toBe(403);
    expect(JSON.parse(body)).toMatchObject({
      statusCode: 403,
      ErrorCode: 'E0001',
      path: '/things',
    });
  });
});
