import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { DaemonClient } from '../client';
import { DatabaseEngine } from '../index';

const respond = (status: number, body?: unknown) =>
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
    }),
  );

describe('DaemonClient', () => {
  const daemon = new DaemonClient(() => ({ url: 'http://daemon/api/' }));

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends the body as JSON', async () => {
    const fetchMock = respond(200, { id: '1' });
    await expect(daemon.updateDatabase('1', { port: 5433 })).resolves.toEqual({
      id: '1',
    });
    expect(fetchMock).toHaveBeenCalledWith('http://daemon/api/databases/1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: '{"port":5433}',
      signal: expect.any(AbortSignal),
    });
  });

  it('escapes the id in the URL', async () => {
    const fetchMock = respond(200, {});
    await daemon.getDatabase('../x');
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'http://daemon/api/databases/..%2Fx',
    );
  });

  it('accepts an empty 204 answer', async () => {
    respond(204);
    await expect(daemon.removeDatabase('1')).resolves.toBeUndefined();
  });

  it('throws the daemon message and code', async () => {
    respond(409, { message: 'Name taken', ErrorCode: 'E0102' });
    await expect(daemon.listDatabases()).rejects.toMatchObject({
      message: 'Name taken',
      code: 'E0102',
    });
  });

  it('puts each validation message on its own line', async () => {
    respond(400, { message: ['name: too short', 'port: too big'] });
    await expect(daemon.listDatabases()).rejects.toThrow(
      'name: too short\nport: too big',
    );
  });

  it('falls back to the status when the error is not JSON', async () => {
    respond(502);
    await expect(daemon.listDatabases()).rejects.toThrow('HTTP 502');
  });

  it.each([
    ['HTML', '<html></html>'],
    ['an empty body', ''],
  ])('says when a 200 answer is %s', async (_, body) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body));
    await expect(daemon.listDatabases()).rejects.toMatchObject({
      name: 'DaemonError',
      message: 'Unexpected answer from http://daemon/api. Is it the daemon?',
    });
  });

  it('says when the answer is cut off', async () => {
    const body = new ReadableStream({
      start: (stream) => stream.error(new TypeError('terminated')),
    });
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body));
    await expect(daemon.listDatabases()).rejects.toMatchObject({
      name: 'DaemonError',
    });
  });

  it('falls back to the status when the error body is null', async () => {
    respond(500, null);
    await expect(daemon.listDatabases()).rejects.toThrow('HTTP 500');
  });

  it('says when the daemon cannot be reached', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('failed'));
    await expect(daemon.listDatabases()).rejects.toThrow(
      'The daemon is not reachable at http://daemon/api',
    );
  });

  it('gives up on a frozen daemon, later when it is saving', async () => {
    const timeout = jest
      .spyOn(AbortSignal, 'timeout')
      .mockImplementation(() => AbortSignal.abort());
    const unreachable = 'The daemon is not reachable';
    await expect(daemon.listDatabases()).rejects.toThrow(unreachable);
    await expect(daemon.updateDatabase('1', {})).rejects.toThrow(unreachable);
    expect(timeout.mock.calls).toEqual([[5000], [30_000]]);
  });

  it('does not call the daemon lost when a download is slow', async () => {
    jest
      .spyOn(AbortSignal, 'timeout')
      .mockImplementation(() =>
        AbortSignal.abort(new DOMException('Too long', 'TimeoutError')),
      );
    const body = { engine: DatabaseEngine.Postgres, serverMajor: 17 };
    await expect(daemon.prepareBackupTool(body)).rejects.toThrow(
      'It is taking too long',
    );
  });
});
