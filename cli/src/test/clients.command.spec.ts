import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { ClientResponse } from '@backup-manager/shared/api';
import { DaemonClient } from '@backup-manager/shared/client';
import { createJoinSecret, formatJoinToken } from '@backup-manager/shared/node';
import { clientsCommand } from '../commands/clients.command';
import { connectCommand } from '../commands/connect.command';
import {
  connectionPath,
  lazyConnection,
  readJoined,
} from '../helpers/connection.helper';
import { readKeyring, writeKeyring } from '../helpers/keyring.helper';
import { readPassword } from '../helpers/password.helper';

jest.mock('node:os', () => ({
  ...jest.requireActual<object>('node:os'),
  homedir: jest.fn(),
}));
jest.mock('../helpers/password.helper', () => ({ readPassword: jest.fn() }));
jest.mock('../helpers/keyring.helper', () => ({
  readKeyring: jest.fn(),
  writeKeyring: jest.fn(),
}));

const laptop: ClientResponse = {
  id: 'client-1',
  createdAt: '2026-12-24T08:00:00.000Z',
  updatedAt: '2026-12-24T08:00:00.000Z',
  lastUsedAt: '2026-12-24T08:00:00.000Z',
  name: 'Laptop',
  isAdmin: false,
  fingerprint: 'ab'.repeat(32),
};

describe('clients', () => {
  const daemon = {
    listClients: jest.fn<DaemonClient['listClients']>(),
    createToken: jest.fn<DaemonClient['createToken']>(),
    removeClient: jest.fn<DaemonClient['removeClient']>(),
  };
  const run = (...args: string[]) =>
    clientsCommand(daemon as unknown as DaemonClient).parseAsync(args, {
      from: 'user',
    });

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockReturnValue(undefined);
    daemon.listClients.mockResolvedValue([laptop]);
  });

  it('prints only the token on stdout', async () => {
    const log = jest.spyOn(console, 'log').mockReturnValue(undefined);
    daemon.createToken.mockResolvedValue({ token: 'abc', expiresAt: '' });
    await run('add', 'Laptop');
    await run('add', 'Phone', '--admin');
    expect(daemon.createToken.mock.calls).toEqual([
      [{ name: 'Laptop', isAdmin: false }],
      [{ name: 'Phone', isAdmin: true }],
    ]);
    expect(log.mock.calls).toEqual([['abc'], ['abc']]);
  });

  it('removes a client by its name', async () => {
    jest.spyOn(console, 'log').mockReturnValue(undefined);
    await run('remove', 'Laptop');
    expect(daemon.removeClient).toHaveBeenCalledWith('client-1');
    await expect(run('remove', 'Phone')).rejects.toThrow(
      'No client is named "Phone". Clients: Laptop',
    );
  });
});

describe('connect', () => {
  const fingerprint = 'cd'.repeat(32);
  let home: string;
  let joinMock: jest.SpiedFunction<DaemonClient['join']>;
  let listTags: jest.SpiedFunction<DaemonClient['listTags']>;
  const run = (...args: string[]) =>
    connectCommand().parseAsync(args, { from: 'user' });

  beforeEach(() => {
    jest.resetAllMocks();
    home = mkdtempSync(join(tmpdir(), 'cli-'));
    jest.mocked(homedir).mockReturnValue(home);
    jest.spyOn(console, 'log').mockReturnValue(undefined);
    joinMock = jest
      .spyOn(DaemonClient.prototype, 'join')
      .mockResolvedValue(laptop);
    listTags = jest
      .spyOn(DaemonClient.prototype, 'listTags')
      .mockResolvedValue([]);
    const secret = createJoinSecret();
    jest
      .mocked(readPassword)
      .mockResolvedValueOnce(formatJoinToken({ fingerprint, secret }))
      .mockResolvedValue('');
  });

  afterEach(() => {
    rmSync(home, { recursive: true });
    jest.restoreAllMocks();
  });

  it('joins once, then keeps its key and moves without a token', async () => {
    await run();
    const { identity, ...daemon } = readJoined()!;
    expect(daemon).toEqual({ url: 'https://127.0.0.1:4310/api', fingerprint });
    expect(statSync(connectionPath()).mode & 0o777).toBe(0o600);
    await run('10.0.0.2');
    expect(joinMock).toHaveBeenCalledTimes(1);
    expect(readJoined()).toEqual({
      url: 'https://10.0.0.2:4310/api',
      fingerprint,
      identity,
    });
  });

  it('keeps the key in the keyring when there is one', async () => {
    let kept: string | undefined;
    jest.mocked(writeKeyring).mockImplementation((secret) => {
      kept = secret;
      return true;
    });
    jest.mocked(readKeyring).mockImplementation(() => kept);
    await run();
    expect(readFileSync(connectionPath(), 'utf8')).not.toContain('PRIVATE');
    expect(readJoined()?.identity.key).toContain('PRIVATE');
    kept = undefined;
    expect(() => readJoined()).toThrow('keyring');
  });

  it('keeps the former daemon when the new address fails', async () => {
    await run();
    listTags.mockRejectedValue(new Error('refused'));
    await expect(run('10.0.0.3')).rejects.toThrow('refused');
    expect(readJoined()?.url).toBe('https://127.0.0.1:4310/api');
  });

  it('asks for a token the first time', async () => {
    jest.mocked(readPassword).mockReset().mockResolvedValue('');
    await expect(run()).rejects.toThrow('A token is needed');
    expect(() => lazyConnection()()).toThrow('backini connect');
  });
});
