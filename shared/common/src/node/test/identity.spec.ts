import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type Server } from 'node:https';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TLSSocket } from 'node:tls';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  createIdentity,
  createJoinSecret,
  createPinnedFetch,
  fingerprintOf,
  formatJoinToken,
  type Identity,
  identityFingerprint,
  loadOrCreateIdentity,
  parseJoinToken,
} from '../index';

describe('loadOrCreateIdentity', () => {
  let folder: string;
  let path: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'identity-'));
    path = join(folder, 'identity.json');
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  it('makes one key, even when two start at once, and keeps it', async () => {
    const [one, two] = await Promise.all([
      loadOrCreateIdentity(path),
      loadOrCreateIdentity(path),
    ]);
    expect(two).toEqual(one);
    expect(await loadOrCreateIdentity(path)).toEqual(one);
    expect(statSync(path).mode & 0o777).toBe(0o600);
  });

  it('refuses a damaged file without replacing it', async () => {
    writeFileSync(path, '{');
    await expect(loadOrCreateIdentity(path)).rejects.toThrow(path);
    expect(readFileSync(path, 'utf8')).toBe('{');
  });
});

describe('join token', () => {
  it('gives back what it holds', () => {
    const parts = { fingerprint: 'ab'.repeat(32), secret: createJoinSecret() };
    const token = formatJoinToken(parts);
    expect(token).toMatch(/^[\w-]{64}$/);
    expect(parseJoinToken(` ${token}\n`)).toEqual(parts);
    expect(parseJoinToken(token.slice(1))).toBeUndefined();
  });
});

describe('createPinnedFetch', () => {
  let daemon: Identity;
  let server: Server;
  let url: string;
  const seen = jest.fn<(fingerprint?: string) => void>();

  beforeEach(async () => {
    seen.mockClear();
    daemon = await createIdentity();
    server = createServer(
      { ...daemon, requestCert: true, rejectUnauthorized: false },
      ({ socket }, response) => {
        const peer = (socket as TLSSocket).getPeerX509Certificate();
        seen(peer && fingerprintOf(peer));
        response.end('ok');
      },
    );
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    url = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterEach(() => {
    server.closeAllConnections();
    server.close();
  });

  it('shows the key of the client on each connection', async () => {
    const client = await createIdentity();
    const send = createPinnedFetch(client, identityFingerprint(daemon));
    await send(url);
    // More than one connection at once: a session could be resumed.
    await Promise.all([send(url), send(url), send(url)]);
    expect(seen.mock.calls).toEqual(
      Array(4).fill([identityFingerprint(client)]),
    );
  });

  it('sends nothing to another daemon', async () => {
    const other = identityFingerprint(await createIdentity());
    const send = createPinnedFetch(await createIdentity(), other);
    await expect(
      send(url, { method: 'POST', body: 'x' }),
    ).rejects.toMatchObject({
      cause: { message: expect.stringContaining('not the daemon') },
    });
    expect(seen).not.toHaveBeenCalled();
  });
});
