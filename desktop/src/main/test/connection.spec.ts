import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { safeStorage } from 'electron';
import { DEFAULT_DAEMON_URL } from '@backup-manager/shared';
import { DaemonClient } from '@backup-manager/shared/client';
import {
  createIdentity,
  type Identity,
  identityFingerprint,
  joinDaemon,
  moveDaemon,
} from '@backup-manager/shared/node';
import { Connection } from '../connection';

// Never the real keyring.
jest.mock('electron', () => ({
  safeStorage: {
    isEncryptionAvailable: jest.fn(),
    encryptString: jest.fn(),
    decryptString: jest.fn(),
  },
}));
jest.mock('@backup-manager/shared/node', () => ({
  ...jest.requireActual<object>('@backup-manager/shared/node'),
  createIdentity: jest.fn(),
  joinDaemon: jest.fn(),
  moveDaemon: jest.fn(),
}));

const url = 'https://10.0.0.2:4310/api';
const address = '10.0.0.2:4310';
const fingerprint = 'ab'.repeat(32);
const flip = (bytes: Buffer) => Buffer.from(bytes.map((byte) => byte ^ 0xff));

describe('Connection', () => {
  const onChange = jest.fn();
  let identity: Identity;
  let folder: string;
  let file: string;

  const start = () => new Connection(file, onChange);
  const joinedInfo = () => ({
    url,
    isJoined: true,
    daemonFingerprint: fingerprint,
    clientFingerprint: identityFingerprint(identity),
  });

  beforeAll(async () => {
    identity = await jest
      .requireActual<{ createIdentity: typeof createIdentity }>(
        '@backup-manager/shared/node',
      )
      .createIdentity();
  });

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(true);
    jest
      .mocked(safeStorage.encryptString)
      .mockImplementation((text) => flip(Buffer.from(text)));
    jest
      .mocked(safeStorage.decryptString)
      .mockImplementation((bytes) => flip(bytes).toString());
    jest.mocked(createIdentity).mockResolvedValue(identity);
    jest.mocked(joinDaemon).mockResolvedValue({ url, fingerprint, identity });
    folder = mkdtempSync(join(tmpdir(), 'connection-'));
    file = join(folder, 'connection.json');
  });

  afterEach(() => rmSync(folder, { recursive: true }));

  it.each(['', '{}', '{"url":3}'])(
    'is not connected when the file has %j',
    (text) => {
      writeFileSync(file, text);
      expect(start().describe()).toEqual({
        url: DEFAULT_DAEMON_URL,
        isJoined: false,
      });
    },
  );

  it('sends nothing before a daemon is joined', async () => {
    const connection = start();
    const daemon = new DaemonClient(() => connection.get());
    await expect(daemon.listTags()).rejects.toThrow('not connected');
  });

  it('joins with a token, and is recognised from then on', async () => {
    writeFileSync(file, '{}', { mode: 0o644 });
    const connection = start();
    await expect(
      connection.change({ address, token: ' token ' }),
    ).resolves.toEqual(joinedInfo());
    expect(joinDaemon).toHaveBeenCalledWith(address, 'token', identity);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(connection.get().fetch).toBe(connection.get().fetch);
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(readFileSync(file, 'utf8')).not.toContain('PRIVATE KEY');
    expect(start().describe()).toEqual(joinedInfo());
  });

  it('works without a keyring', async () => {
    jest.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(false);
    await start().change({ address, token: 'token' });
    expect(safeStorage.encryptString).not.toHaveBeenCalled();
    expect(start().describe()).toEqual(joinedInfo());
  });

  it('keeps the file when its key can’t be read', async () => {
    await start().change({ address, token: 'token' });
    const saved = readFileSync(file, 'utf8');
    jest.mocked(safeStorage.decryptString).mockImplementation(() => {
      throw new Error('Another keyring');
    });
    expect(start().describe()).toEqual({
      url,
      isJoined: false,
      isKeyUnreadable: true,
    });
    expect(readFileSync(file, 'utf8')).toBe(saved);
  });

  it('keeps the former daemon when the new one refuses', async () => {
    const connection = start();
    await connection.change({ address, token: 'token' });
    onChange.mockReset();
    jest.mocked(joinDaemon).mockRejectedValue(new Error('expired'));
    await expect(
      connection.change({ address: 'other', token: 'token' }),
    ).rejects.toThrow('expired');
    expect(connection.describe()).toEqual(joinedInfo());
    expect(start().describe()).toEqual(joinedInfo());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('follows the same daemon to another address without a token', async () => {
    const connection = start();
    await expect(connection.change({ address, token: ' ' })).rejects.toThrow(
      'token',
    );
    await connection.change({ address, token: 'token' });
    jest.mocked(moveDaemon).mockResolvedValue({ url, fingerprint, identity });
    await connection.change({ address, token: '' });
    expect(onChange).toHaveBeenCalledTimes(1);
    const moved = 'https://10.0.0.3:4310/api';
    jest
      .mocked(moveDaemon)
      .mockResolvedValue({ url: moved, fingerprint, identity });
    await connection.change({ address: '10.0.0.3', token: '' });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(connection.get().url).toBe(moved);
    expect(createIdentity).toHaveBeenCalledTimes(1);
  });
});
