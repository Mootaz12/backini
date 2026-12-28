import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import {
  DatabaseEngine,
  DEFAULT_DAEMON_URL,
  ERRORS,
} from '@backup-manager/shared';
import type { ClientResponse } from '@backup-manager/shared/api';
import type {
  BackupManagerBridge,
  ConnectionInfo,
} from '../../../../bridge/bridge.types';
import { Root } from '../../../Root';

const own = 'ab'.repeat(32);
const joined: ConnectionInfo = {
  url: DEFAULT_DAEMON_URL,
  isJoined: true,
  daemonFingerprint: 'cd'.repeat(32),
  clientFingerprint: own,
};
const fresh: ConnectionInfo = { url: DEFAULT_DAEMON_URL, isJoined: false };
const thisApp: ClientResponse = {
  id: 'client-1',
  name: 'My laptop',
  isAdmin: true,
  fingerprint: own,
  lastUsedAt: '2026-12-25T08:00:00.000Z',
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
};
const script: ClientResponse = {
  ...thisApp,
  id: 'client-2',
  name: 'Script',
  isAdmin: false,
  fingerprint: 'ef'.repeat(32),
};

describe('SettingsPage', () => {
  const bridge = {
    onDaemonEvent: jest.fn<BackupManagerBridge['onDaemonEvent']>(),
    onConnectionChanged: jest.fn<BackupManagerBridge['onConnectionChanged']>(),
    getConnection: jest.fn<BackupManagerBridge['getConnection']>(),
    saveConnection: jest.fn<BackupManagerBridge['saveConnection']>(),
    listClients: jest.fn<BackupManagerBridge['listClients']>(),
    createToken: jest.fn<BackupManagerBridge['createToken']>(),
    removeClient: jest.fn<BackupManagerBridge['removeClient']>(),
    copyText: jest.fn<BackupManagerBridge['copyText']>(),
    listDatabases: jest.fn<BackupManagerBridge['listDatabases']>(),
    listTags: jest.fn<BackupManagerBridge['listTags']>(),
    getDefaultFolder: jest.fn<BackupManagerBridge['getDefaultFolder']>(),
    createDatabase: jest.fn<BackupManagerBridge['createDatabase']>(),
    listLatestHealthChecks:
      jest.fn<BackupManagerBridge['listLatestHealthChecks']>(),
    listSchedules: jest.fn<BackupManagerBridge['listSchedules']>(),
  };

  const button = (name: string) =>
    screen.getByRole<HTMLButtonElement>('button', { name });

  const openSettings = async (connection: ConnectionInfo = joined) => {
    bridge.getConnection.mockResolvedValue({ ok: true, data: connection });
    const user = userEvent.setup();
    render(<Root />);
    await user.click(await screen.findByRole('button', { name: 'Settings' }));
    await screen.findByRole('heading', { name: 'Clients' });
    return user;
  };

  beforeEach(() => {
    jest.resetAllMocks();
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    window.backupManager = bridge as unknown as BackupManagerBridge;
    bridge.onDaemonEvent.mockReturnValue(() => undefined);
    bridge.onConnectionChanged.mockReturnValue(() => undefined);
    for (const list of [
      bridge.listClients,
      bridge.listDatabases,
      bridge.listTags,
      bridge.listLatestHealthChecks,
      bridge.listSchedules,
    ]) {
      list.mockResolvedValue({ ok: true, data: [] });
    }
    bridge.getDefaultFolder.mockResolvedValue({
      ok: true,
      data: { folder: '/data/backups' },
    });
  });

  afterEach(cleanup);

  it('opens on the connection until a daemon is joined', async () => {
    bridge.getConnection.mockResolvedValue({ ok: true, data: fresh });
    const user = userEvent.setup();
    render(<Root />);
    await screen.findByRole('heading', { name: 'Connect to a daemon' });
    expect(bridge.listDatabases).not.toHaveBeenCalled();
    expect(screen.getByLabelText<HTMLInputElement>('Address').value).toBe(
      '127.0.0.1:4310',
    );
    await user.type(screen.getByLabelText('Token'), 'token');
    bridge.saveConnection.mockResolvedValueOnce({
      ok: false,
      message: 'This token has expired',
    });
    await user.click(button('Connect'));
    await screen.findByText('This token has expired');
    bridge.saveConnection.mockResolvedValue({ ok: true, data: joined });
    bridge.getConnection.mockResolvedValue({ ok: true, data: joined });
    await user.click(button('Connect'));
    expect(bridge.saveConnection).toHaveBeenLastCalledWith({
      address: '127.0.0.1:4310',
      token: 'token',
    });
    act(bridge.onConnectionChanged.mock.calls[0][0]);
    await screen.findByText('No databases yet');
  });

  it('changes the address without a token, and shows both sides', async () => {
    const user = await openSettings();
    expect(screen.getByLabelText<HTMLInputElement>('Token').required).toBe(
      false,
    );
    const address = screen.getByLabelText('Address');
    await user.clear(address);
    await user.type(address, '10.0.0.3');
    bridge.saveConnection.mockResolvedValue({ ok: true, data: joined });
    await user.click(button('Save'));
    await screen.findByText('Connected.');
    expect(bridge.saveConnection).toHaveBeenCalledWith({
      address: '10.0.0.3',
      token: '',
    });
    expect(screen.getByText('Details').closest('details')?.open).toBe(false);
    screen.getByText(Array(16).fill('ABAB').join(' '));
    screen.getByText(Array(16).fill('CDCD').join(' '));
  });

  it('leaves the clients to the admins', async () => {
    const { code, langs } = ERRORS.General.ADMIN_ONLY;
    bridge.listClients.mockResolvedValue({
      ok: false,
      message: langs.en,
      code,
    });
    await openSettings();
    await screen.findByText('Only an admin client can manage the clients.');
    expect(screen.queryByRole('button', { name: 'Add client' })).toBeNull();
  });

  it('shows the token of a new client once', async () => {
    const user = await openSettings();
    bridge.createToken.mockResolvedValue({
      ok: true,
      data: { token: 'secret', expiresAt: '2026-12-25T08:10:00.000Z' },
    });
    bridge.copyText.mockResolvedValue({ ok: true, data: undefined });
    await user.type(await screen.findByLabelText('Name'), ' Phone ');
    await user.click(screen.getByLabelText('Can manage clients'));
    await user.click(button('Add client'));
    await screen.findByText('secret');
    screen.getByText(/It works once, for 10 minutes\.$/, {
      selector: 'dialog p',
    });
    expect(bridge.createToken).toHaveBeenCalledWith({
      name: 'Phone',
      isAdmin: true,
    });
    await user.click(button('Copy'));
    await screen.findByText('Copied.');
    expect(bridge.copyText).toHaveBeenCalledWith('secret');
    await user.click(button('Close'));
    expect(screen.queryByText('secret')).toBeNull();
  });

  it('removes another client once confirmed, never this app', async () => {
    bridge.listClients.mockResolvedValue({
      ok: true,
      data: [thisApp, script],
    });
    bridge.removeClient.mockResolvedValue({ ok: true, data: undefined });
    const user = await openSettings();
    const remove = await screen.findByRole('button', { name: 'Remove Script' });
    screen.getByRole('cell', { name: 'This app' });
    expect(
      screen.queryByRole('button', { name: 'Remove My laptop' }),
    ).toBeNull();
    await user.click(remove);
    expect(bridge.removeClient).not.toHaveBeenCalled();
    await user.click(button('Remove client'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(bridge.removeClient).toHaveBeenCalledWith('client-2');
  });

  it('leads to the settings when the app is not recognised', async () => {
    const { code, langs } = ERRORS.General.CLIENT_UNKNOWN;
    bridge.getConnection.mockResolvedValue({ ok: true, data: joined });
    bridge.listDatabases.mockResolvedValue({
      ok: false,
      message: langs.en,
      code,
    });
    render(<Root />);
    await screen.findByText(langs.en);
    screen.getByText('App not recognised');
    await userEvent.click(button('Open settings'));
    await screen.findByRole('heading', { name: 'Settings' });
  });

  it('forgets the former daemon, and its late answers', async () => {
    const user = await openSettings();
    let answerLate: (
      result: Awaited<ReturnType<BackupManagerBridge['listDatabases']>>,
    ) => void = () => undefined;
    bridge.listDatabases.mockReturnValueOnce(
      new Promise((resolve) => (answerLate = resolve)),
    );
    const change = bridge.onConnectionChanged.mock.calls[0][0];
    await act(async () => {
      change();
      await Promise.resolve();
    });
    await screen.findByText('Connecting…');
    expect(screen.queryByRole('heading', { name: 'Settings' })).toBeNull();
    act(change);
    await screen.findByText('No databases yet');
    await act(async () => {
      answerLate({ ok: false, message: 'Former daemon' });
      await Promise.resolve();
    });
    expect(screen.queryByText('Former daemon')).toBeNull();
    await user.click(button('Add a database'));
    screen.getByRole('form', { name: 'Add a database' });
    act(change);
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('accepts typed paths', async () => {
    bridge.getConnection.mockResolvedValue({ ok: true, data: joined });
    bridge.createDatabase.mockResolvedValue({ ok: false, message: 'Stop' });
    bridge.listTags.mockResolvedValue({
      ok: true,
      data: [{ ...thisApp, id: 'tag-1', name: 'local', color: '#7a8896' }],
    });
    const user = userEvent.setup();
    render(<Root />);
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    await user.type(screen.getByLabelText('Name'), 'Notes');
    await user.selectOptions(screen.getByLabelText('Engine'), 'SQLite');
    await user.type(await screen.findByLabelText('File'), '/srv/notes.db');
    await user.type(screen.getByLabelText('Backup folder'), '/mnt/disk');
    await user.click(button('Add database'));
    await screen.findByText('Stop');
    expect(bridge.createDatabase).toHaveBeenCalledWith(
      expect.objectContaining({
        engine: DatabaseEngine.Sqlite,
        databaseName: '/srv/notes.db',
        backupFolder: '/mnt/disk',
      }),
    );
  });
});
