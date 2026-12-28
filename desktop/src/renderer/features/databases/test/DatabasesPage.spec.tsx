import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import {
  BackupFormat,
  BackupStatus,
  RestoreTestStatus,
  DaemonEvent,
  DatabaseEngine,
  DEFAULT_DAEMON_URL,
  SslMode,
} from '@backini/shared';
import type {
  BackupResponse,
  DatabaseResponse,
  HealthCheckResponse,
  TagResponse,
} from '@backini/shared/api';
import type { BackiniBridge } from '../../../../bridge/bridge.types';
import { App } from '../../../App';

const shop: DatabaseResponse = {
  id: 'id-1',
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
  name: 'Shop',
  engine: DatabaseEngine.Postgres,
  host: 'localhost',
  port: 5432,
  databaseName: 'shop',
  username: 'postgres',
  hasPassword: true,
  sslMode: SslMode.Prefer,
  tag: { id: 'tag-1', name: 'local', color: '#7a8896' },
  backupFormat: BackupFormat.Sql,
  testRestore: true,
  backupFolder: null,
};

const local: TagResponse = {
  id: 'tag-1',
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
  name: 'local',
  color: '#7a8896',
  createdBy: null,
};

const prod: TagResponse = { ...local, id: 'tag-2', name: 'prod' };

const check: HealthCheckResponse = {
  id: 'check-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: 'id-1',
  isUp: true,
  durationMs: 42,
  error: null,
};

const backup: BackupResponse = {
  id: 'backup-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: 'id-1',
  format: BackupFormat.Sql,
  status: BackupStatus.Done,
  location: '/backups/shop.sql',
  sizeBytes: 1536,
  durationMs: 4200,
  error: null,
  restoreTest: null,
  restoreTestNote: null,
};

describe('DatabasesPage', () => {
  const bridge = {
    onDaemonEvent: jest.fn<BackiniBridge['onDaemonEvent']>(),
    getConnection: jest.fn<BackiniBridge['getConnection']>(),
    listDatabases: jest.fn<BackiniBridge['listDatabases']>(),
    createDatabase: jest.fn<BackiniBridge['createDatabase']>(),
    updateDatabase: jest.fn<BackiniBridge['updateDatabase']>(),
    removeDatabase: jest.fn<BackiniBridge['removeDatabase']>(),
    chooseFile: jest.fn<BackiniBridge['chooseFile']>(),
    chooseFolder: jest.fn<BackiniBridge['chooseFolder']>(),
    listHealthChecks: jest.fn<BackiniBridge['listHealthChecks']>(),
    listLatestHealthChecks: jest.fn<BackiniBridge['listLatestHealthChecks']>(),
    listTags: jest.fn<BackiniBridge['listTags']>(),
    createTag: jest.fn<BackiniBridge['createTag']>(),
    updateTag: jest.fn<BackiniBridge['updateTag']>(),
    removeTag: jest.fn<BackiniBridge['removeTag']>(),
    prepareBackupTool: jest.fn<BackiniBridge['prepareBackupTool']>(),
    listSchedules: jest.fn<BackiniBridge['listSchedules']>(),
    saveSchedule: jest.fn<BackiniBridge['saveSchedule']>(),
    pauseSchedule: jest.fn<BackiniBridge['pauseSchedule']>(),
    removeSchedule: jest.fn<BackiniBridge['removeSchedule']>(),
    listBackups: jest.fn<BackiniBridge['listBackups']>(),
    startBackup: jest.fn<BackiniBridge['startBackup']>(),
    getDefaultFolder: jest.fn<BackiniBridge['getDefaultFolder']>(),
    listAllBackups: jest.fn<BackiniBridge['listAllBackups']>(),
    listTestImages: jest.fn<BackiniBridge['listTestImages']>(),
    testConnection: jest.fn<BackiniBridge['testConnection']>(),
    testSavedConnection: jest.fn<BackiniBridge['testSavedConnection']>(),
  };

  const send = (event: DaemonEvent) =>
    act(() => bridge.onDaemonEvent.mock.calls[0][0](event));

  const formToClose = () =>
    waitFor(() => expect(screen.queryByRole('form')).toBeNull());

  const never = () => new Promise<never>(() => undefined);

  const button = (name: string) =>
    screen.getByRole<HTMLButtonElement>('button', { name });

  const open = () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <App />
      </QueryClientProvider>,
    );
    return userEvent.setup();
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
    window.backini = bridge as unknown as BackiniBridge;
    bridge.getConnection.mockResolvedValue({
      ok: true,
      data: {
        url: DEFAULT_DAEMON_URL,
        isJoined: true,
      },
    });
    bridge.onDaemonEvent.mockReturnValue(() => undefined);
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [shop] });
    bridge.getDefaultFolder.mockResolvedValue({
      ok: true,
      data: { folder: '/data/backups' },
    });
    bridge.listLatestHealthChecks.mockResolvedValue({ ok: true, data: [] });
    bridge.createDatabase.mockResolvedValue({ ok: true, data: shop });
    bridge.updateDatabase.mockResolvedValue({ ok: true, data: shop });
    bridge.removeDatabase.mockResolvedValue({ ok: true, data: undefined });
    bridge.listTags.mockResolvedValue({ ok: true, data: [local, prod] });
    bridge.prepareBackupTool.mockResolvedValue({
      ok: true,
      data: { name: 'pg_dump 17' },
    });
    bridge.listSchedules.mockResolvedValue({ ok: true, data: [] });
    bridge.listBackups.mockResolvedValue({ ok: true, data: [] });
    bridge.startBackup.mockResolvedValue({ ok: true, data: [backup] });
    for (const call of [bridge.testConnection, bridge.testSavedConnection]) {
      call.mockResolvedValue({
        ok: true,
        data: {
          engine: DatabaseEngine.Postgres,
          serverVersion: 'PostgreSQL 17.12',
          serverMajor: 17,
          durationMs: 42,
        },
      });
    }
  });

  afterEach(cleanup);

  it('shows the next scheduled backup', async () => {
    bridge.listSchedules.mockResolvedValue({
      ok: true,
      data: [
        {
          id: 'schedule-1',
          createdAt: shop.createdAt,
          updatedAt: shop.updatedAt,
          databaseId: shop.id,
          cron: '0 3 * * *',
          isPaused: false,
          nextRunAt: new Date(2026, 11, 24, 3).toISOString(),
        },
      ],
    });
    open();
    await screen.findByText('Next backup: Thu 2026-12-24 03:00');
  });

  it('lists the databases', async () => {
    open();
    await screen.findByText('Shop');
    screen.getByText('postgres@localhost:5432/shop');
    screen.getByText('PostgreSQL · Password saved · SSL if available');
    screen.getByText('local', { ignore: 'option' });
    screen.getByText('Daemon connected');
  });

  it('finds databases by name and by tag', async () => {
    const blog = { ...shop, id: 'id-2', name: 'Blog', tag: prod };
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [shop, blog] });
    const user = open();
    await screen.findByText('Shop');
    const names = () =>
      screen
        .queryAllByRole('listitem')
        .map((row) => row.querySelector('h2')?.firstChild?.textContent);
    await user.type(screen.getByLabelText('Find by name'), 'BLO');
    expect(names()).toEqual(['Blog']);
    await user.selectOptions(screen.getByLabelText('Find by tag'), 'local');
    screen.getByText('No databases match.');
    await user.clear(screen.getByLabelText('Find by name'));
    expect(names()).toEqual(['Shop']);
    await user.click(button('Show all'));
    expect(names()).toEqual(['Shop', 'Blog']);
  });

  const many = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      ...shop,
      id: `many-${index + 1}`,
      name: `Many ${index + 1}`,
    }));

  it('keeps the removal open when its row goes to another page', async () => {
    const five = many(5);
    bridge.listDatabases.mockResolvedValue({ ok: true, data: five });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Remove Many 5' }),
    );
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [shop, ...five] });
    send(DaemonEvent.Databases);
    await screen.findByText('1–5 of 6');
    expect(screen.queryByRole('button', { name: 'Edit Many 5' })).toBeNull();
    screen.getByRole('heading', { name: 'Remove Many 5?' });
  });

  it('shows the database just added, whatever was filtered', async () => {
    bridge.listDatabases.mockResolvedValue({ ok: true, data: many(6) });
    const user = open();
    await user.type(await screen.findByLabelText('Find by name'), 'many 6');
    await user.click(button('Add a database'));
    await user.type(screen.getByLabelText('Name'), 'Shop');
    await user.type(screen.getByLabelText('Database'), 'shop');
    await user.type(screen.getByLabelText('User'), 'postgres');
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [...many(6), shop],
    });
    await user.click(button('Add database'));
    await formToClose();
    screen.getByRole('heading', { name: /^Shop/ });
    screen.getByText('6–7 of 7');
    await user.type(screen.getByLabelText('Find by name'), 'm');
    screen.getByText('1–5 of 6');
  });

  it('shows whether each database is up', async () => {
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [
        shop,
        { ...shop, id: 'id-2', name: 'Blog' },
        { ...shop, id: 'id-3', name: 'New' },
      ],
    });
    bridge.listLatestHealthChecks.mockResolvedValue({
      ok: true,
      data: [
        check,
        {
          ...check,
          databaseId: 'id-2',
          isUp: false,
          durationMs: null,
          error: 'Server unreachable',
        },
      ],
    });
    open();
    await screen.findByText(/^Up · 42 ms · Checked at /);
    screen.getByText(/^Down · Server unreachable · Checked at /);
    screen.getByText('Not checked yet');
  });

  it('opens the health checks of a database and comes back', async () => {
    bridge.listHealthChecks.mockResolvedValue({
      ok: true,
      data: { items: [check], total: 1 },
    });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Health checks of Shop' }),
    );
    screen.getByRole('heading', { name: 'Health checks of Shop' });
    expect(bridge.listHealthChecks).toHaveBeenCalledWith('id-1', { page: 1 });
    await user.click(screen.getByRole('button', { name: '← Databases' }));
    await screen.findByText('Shop');
  });

  it('reads again only what the daemon says has changed', async () => {
    open();
    await screen.findByText('Not checked yet');
    bridge.listLatestHealthChecks.mockResolvedValue({
      ok: true,
      data: [check],
    });
    send(DaemonEvent.HealthChecks);
    await screen.findByText(/^Up · 42 ms/);
    expect(bridge.listDatabases).toHaveBeenCalledTimes(1);

    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    send(DaemonEvent.Databases);
    await screen.findByText('No databases yet');
  });

  it('does not lose a change made during the first read', async () => {
    let answerLate: (value: { ok: true; data: DatabaseResponse[] }) => void;
    bridge.listDatabases.mockReturnValueOnce(
      new Promise((resolve) => {
        answerLate = resolve;
      }),
    );
    open();
    await waitFor(() => expect(bridge.onDaemonEvent).toHaveBeenCalled());
    send(DaemonEvent.Databases);
    await screen.findByText('Shop');
    act(() => answerLate({ ok: true, data: [] }));
    screen.getByText('Shop');
  });

  it('says when the health checks can’t be loaded', async () => {
    bridge.listLatestHealthChecks.mockResolvedValue({
      ok: false,
      message: 'Internal error',
    });
    open();
    expect((await screen.findByRole('alert')).textContent).toBe(
      'The health checks can’t be loaded: Internal error',
    );
    expect(screen.queryByText('Not checked yet')).toBeNull();
  });

  it('keeps an open form while showing health checks', async () => {
    bridge.listHealthChecks.mockResolvedValue({
      ok: true,
      data: { items: [], total: 0 },
    });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    await user.type(screen.getByLabelText('Name'), 'Blog');
    await user.click(
      screen.getByRole('button', { name: 'Health checks of Shop' }),
    );
    expect(screen.queryByRole('form')).toBeNull();
    await user.click(screen.getByRole('button', { name: '← Databases' }));
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Blog');
  });

  it('follows a rename and a removal while showing health checks', async () => {
    bridge.listHealthChecks.mockResolvedValue({
      ok: true,
      data: { items: [], total: 0 },
    });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Health checks of Shop' }),
    );
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [{ ...shop, name: 'Store' }],
    });
    send(DaemonEvent.Databases);
    await screen.findByRole('heading', { name: 'Health checks of Store' });
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    send(DaemonEvent.Databases);
    await screen.findByText('No databases yet');
  });

  it('says when there are none', async () => {
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    open();
    await screen.findByText('No databases yet');
  });

  it('shows why loading failed and retries', async () => {
    bridge.listDatabases.mockResolvedValueOnce({
      ok: false,
      message: 'The daemon is not reachable',
    });
    const user = open();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'The daemon is not reachable',
    );
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('Shop');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('adds a database and returns to the list', async () => {
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    await user.type(screen.getByLabelText('Name'), 'Blog');
    await user.type(screen.getByLabelText('Database'), 'blog');
    await user.type(screen.getByLabelText('User'), 'admin');
    await user.type(screen.getByLabelText('Password'), 'secret');
    await user.selectOptions(screen.getByLabelText('Tag'), 'prod');
    await user.selectOptions(
      screen.getByLabelText('SSL encryption'),
      'Required',
    );
    await user.selectOptions(
      screen.getByLabelText('Backup format'),
      'Compressed (.bak)',
    );
    await user.click(screen.getByRole('button', { name: 'Add database' }));
    await formToClose();
    expect(bridge.createDatabase).toHaveBeenCalledWith({
      name: 'Blog',
      tagId: 'tag-2',
      engine: DatabaseEngine.Postgres,
      host: 'localhost',
      port: 5432,
      databaseName: 'blog',
      username: 'admin',
      password: 'secret',
      sslMode: SslMode.Require,
      backupFormat: BackupFormat.Compressed,
      backupFolder: '',
      testRestore: true,
    });
  });

  it('adds a file with only its path', async () => {
    const user = open();
    await screen.findByText('Shop');
    await user.click(button('Add a database'));
    await user.type(screen.getByLabelText('Name'), 'Notes');
    await user.type(screen.getByLabelText('Database'), 'shop');
    await user.selectOptions(screen.getByLabelText('Engine'), 'SQLite');
    for (const label of ['Host', 'Port', 'User', 'Password', 'Database']) {
      expect(screen.queryByLabelText(label)).toBeNull();
    }
    expect(screen.queryByText('SSL encryption')).toBeNull();
    await user.selectOptions(
      screen.getByLabelText('Backup format'),
      'SQL (.sql)',
    );
    screen.getByText('Readable text. Restore it with sqlite3.');
    await user.selectOptions(screen.getByLabelText('Backup format'), 'Both');
    expect(button('Test connection').disabled).toBe(true);
    expect(button('Add database').disabled).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>('File').value).toBe('');
    bridge.chooseFile.mockResolvedValueOnce({
      ok: true,
      data: '/data/notes.db',
    });
    await user.click(button('Choose a file'));
    await screen.findByDisplayValue('/data/notes.db');
    bridge.chooseFile.mockResolvedValueOnce({ ok: true, data: null });
    await user.click(button('Choose a file'));
    expect(bridge.chooseFile).toHaveBeenLastCalledWith('/data/notes.db');
    expect(button('Test connection').disabled).toBe(false);
    await user.click(button('Add database'));
    await formToClose();
    expect(bridge.createDatabase).toHaveBeenCalledWith({
      name: 'Notes',
      tagId: 'tag-1',
      engine: DatabaseEngine.Sqlite,
      databaseName: '/data/notes.db',
      backupFormat: BackupFormat.Both,
      backupFolder: '',
      testRestore: true,
    });
  });

  it('changes a file to a server with the usual settings', async () => {
    const file = { host: '', port: 0, username: '', sslMode: SslMode.Disable };
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [{ ...shop, ...file, engine: DatabaseEngine.Sqlite }],
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.selectOptions(screen.getByLabelText('Engine'), 'PostgreSQL');
    await user.type(screen.getByLabelText('Database'), 'shop');
    await user.type(screen.getByLabelText('User'), 'admin');
    await user.click(button('Save changes'));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith(
      'id-1',
      expect.objectContaining({
        host: 'localhost',
        port: 5432,
        sslMode: SslMode.Prefer,
      }),
    );
  });

  it('gives the path back when the engine is changed back', async () => {
    const databaseName = '/data/notes.db';
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [{ ...shop, engine: DatabaseEngine.Sqlite, databaseName }],
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    const engine = screen.getByLabelText('Engine');
    await user.selectOptions(engine, 'PostgreSQL');
    expect(screen.getByLabelText<HTMLInputElement>('Database').value).toBe('');
    await user.selectOptions(engine, 'SQLite');
    expect(screen.getByLabelText<HTMLInputElement>('File').value).toBe(
      databaseName,
    );
    expect(screen.queryByText('Not saved yet')).toBeNull();
  });

  it('shows the path of a file, without password or SSL', async () => {
    const databaseName = '/data/notes.db';
    const engine = DatabaseEngine.Sqlite;
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [{ ...shop, engine, databaseName, host: '', port: 0 }],
    });
    open();
    await screen.findByText(databaseName);
    screen.getByText('SQLite');
  });

  it('saves the backup folder chosen, and keeps it on cancel', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await screen.findByText('Default: /data/backups');
    bridge.chooseFolder.mockResolvedValueOnce({ ok: true, data: '/mnt/disk' });
    expect(screen.queryByText('Not saved yet')).toBeNull();
    await user.click(button('Choose a folder'));
    await screen.findByDisplayValue('/mnt/disk');
    screen.getByText('Not saved yet');
    bridge.chooseFolder.mockResolvedValueOnce({ ok: true, data: null });
    await user.click(button('Choose a folder'));
    expect(bridge.chooseFolder).toHaveBeenLastCalledWith('/mnt/disk');
    await user.click(button('Save changes'));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith('id-1', {
      backupFolder: '/mnt/disk',
    });
  });

  it('can go back to the default backup folder', async () => {
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [{ ...shop, backupFolder: '/mnt/disk' }],
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(button('Use the default'));
    expect(document.activeElement).toBe(button('Choose a folder'));
    await screen.findByText('Default: /data/backups');
    await user.click(button('Save changes'));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith('id-1', {
      backupFolder: '',
    });
  });

  it('can turn the restore test off', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('checkbox', { name: /^Test each/ }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith(
      'id-1',
      expect.objectContaining({ testRestore: false }),
    );
  });

  it.each([DaemonEvent.Backups, DaemonEvent.Databases])(
    'reads the images again after a change of the %s',
    async (event) => {
      bridge.listTestImages.mockResolvedValue({ ok: true, data: [] });
      const user = open();
      await user.click(await screen.findByRole('button', { name: 'Images' }));
      await screen.findByText('No images yet.');
      send(event);
      await waitFor(() =>
        expect(bridge.listTestImages).toHaveBeenCalledTimes(2),
      );
    },
  );

  it('uses the first tag unless another is chosen', async () => {
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    await user.type(screen.getByLabelText('Name'), 'Blog');
    await user.type(screen.getByLabelText('Database'), 'blog');
    await user.type(screen.getByLabelText('User'), 'admin');
    await user.click(screen.getByRole('button', { name: 'Add database' }));
    await formToClose();
    expect(bridge.createDatabase).toHaveBeenCalledWith(
      expect.objectContaining({ tagId: 'tag-1' }),
    );
  });

  it('asks for a tag first when there are none', async () => {
    bridge.listTags.mockResolvedValue({ ok: true, data: [] });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    await screen.findByText('Add a tag first.');
    expect(button('Add database').disabled).toBe(true);
  });

  it('keeps the form open with the error when saving fails', async () => {
    bridge.updateDatabase.mockResolvedValue({
      ok: false,
      message: 'A database already has this name',
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'A database already has this name',
    );
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Shop');
  });

  it('sends nothing from an untouched form', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith('id-1', {});
  });

  it('clears the stored password when asked', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByLabelText('Remove the saved password'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(bridge.updateDatabase).toHaveBeenCalledWith(
        'id-1',
        expect.objectContaining({ password: null }),
      ),
    );
  });

  it('says when the backup tool can’t be downloaded, and tries again', async () => {
    bridge.prepareBackupTool.mockResolvedValueOnce({
      ok: false,
      message: 'No internet',
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('button', { name: 'Test connection' }));
    await screen.findByText('Connected (42 ms)');
    expect((await screen.findByRole('alert')).textContent).toBe('No internet');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('pg_dump 17');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(bridge.prepareBackupTool).toHaveBeenCalledWith({
      engine: DatabaseEngine.Postgres,
      serverMajor: 17,
      serverVersion: 'PostgreSQL 17.12',
    });
  });

  it('tests a new connection once it is filled in, without a name', async () => {
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Test connection',
    });
    await user.type(screen.getByLabelText('Database'), 'blog');
    expect(button.disabled).toBe(true);
    await user.type(screen.getByLabelText('User'), 'admin');
    await user.click(button);
    await screen.findByRole('dialog', { name: 'Connection test' });
    screen.getByText('Connected (42 ms)');
    screen.getByText('PostgreSQL 17.12');
    expect(bridge.testConnection).toHaveBeenCalledWith(
      expect.objectContaining({ databaseName: 'blog', username: 'admin' }),
    );
    await user.click(screen.getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    screen.getByRole('form');
    expect(bridge.createDatabase).not.toHaveBeenCalled();
  });

  it('shows why the test of a saved database failed', async () => {
    bridge.testSavedConnection.mockResolvedValue({
      ok: false,
      message: 'This database does not exist on the server: shop',
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('button', { name: 'Test connection' }));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'This database does not exist on the server: shop',
    );
    expect(bridge.testSavedConnection).toHaveBeenCalledWith(
      'id-1',
      expect.objectContaining({ port: 5432, password: undefined }),
    );
  });

  it('closes the form with Escape', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.keyboard('{Escape}');
    await formToClose();
    expect(bridge.updateDatabase).not.toHaveBeenCalled();
  });

  const askToRemove = async (user: ReturnType<typeof open>) => {
    await user.click(
      await screen.findByRole('button', { name: 'Remove Shop' }),
    );
    await screen.findByRole('dialog', { name: 'Remove Shop?' });
    await act(() => Promise.resolve());
  };

  it('removes a database only once confirmed', async () => {
    const user = open();
    await askToRemove(user);
    await user.click(button('Cancel'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bridge.removeDatabase).not.toHaveBeenCalled();
    await askToRemove(user);
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    await user.click(button('Remove'));
    await screen.findByText('No databases yet');
    expect(bridge.removeDatabase).toHaveBeenCalledWith('id-1', false);
  });

  it.each([
    ['Remove, keep backups', false],
    ['Remove with its backups', true],
  ])('asks what to do with the backups: %s', async (name, removeBackups) => {
    bridge.listBackups.mockResolvedValue({ ok: true, data: [backup] });
    const user = open();
    await askToRemove(user);
    await screen.findByText('1 backup in /backups');
    await user.click(button(name));
    await waitFor(() =>
      expect(bridge.removeDatabase).toHaveBeenCalledWith('id-1', removeBackups),
    );
  });

  it('says why a database can’t be removed', async () => {
    bridge.removeDatabase.mockResolvedValue({ ok: false, message: 'Running' });
    const user = open();
    await askToRemove(user);
    await user.click(button('Remove'));
    expect((await screen.findByRole('alert')).textContent).toBe('Running');
  });

  it('can’t be cancelled once the removal has started', async () => {
    bridge.removeDatabase.mockReturnValue(never());
    const user = open();
    await askToRemove(user);
    await user.click(button('Remove'));
    await user.click(button('Cancel'));
    expect(screen.getByRole('dialog').getAttribute('closedby')).toBe('none');
  });

  it('waits for a running backup to end before removing', async () => {
    const running = {
      ...backup,
      status: BackupStatus.Running,
      location: null,
    };
    bridge.listBackups.mockResolvedValue({ ok: true, data: [running] });
    const user = open();
    await askToRemove(user);
    await screen.findByText(/A backup is running/);
    await user.click(button('Remove'));
    expect(bridge.removeDatabase).not.toHaveBeenCalled();
    bridge.listBackups.mockResolvedValue({ ok: true, data: [backup] });
    send(DaemonEvent.Backups);
    await screen.findByText('1 backup in /backups');
    await user.click(button('Remove, keep backups'));
    expect(bridge.removeDatabase).toHaveBeenCalledWith('id-1', false);
  });

  it('removes nothing while the backups are unknown', async () => {
    bridge.listBackups.mockResolvedValue({ ok: false, message: 'Lost' });
    const user = open();
    await askToRemove(user);
    expect((await screen.findByRole('alert')).textContent).toBe('Lost');
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull();
    bridge.listBackups.mockResolvedValue({ ok: true, data: [backup] });
    await user.click(button('Retry'));
    await screen.findByRole('button', { name: 'Remove with its backups' });
  });

  it('sends the tag shown once the chosen one is removed', async () => {
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Add a database' }),
    );
    await user.type(screen.getByLabelText('Name'), 'Blog');
    await user.type(screen.getByLabelText('Database'), 'blog');
    await user.type(screen.getByLabelText('User'), 'admin');
    await user.selectOptions(screen.getByLabelText('Tag'), 'prod');
    await user.click(button('Manage tags'));
    screen.getByRole('heading', { name: 'Tags' });
    expect(document.activeElement).toBe(button('Tags'));
    bridge.listTags.mockResolvedValue({ ok: true, data: [local] });
    send(DaemonEvent.Tags);
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Edit prod' })).toBeNull(),
    );
    await user.click(button('Databases'));
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Blog');
    await user.click(button('Add database'));
    await formToClose();
    expect(bridge.createDatabase).toHaveBeenCalledWith(
      expect.objectContaining({ tagId: 'tag-1' }),
    );
  });

  it('opens the backups of a database and comes back', async () => {
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Backups of Shop' }),
    );
    screen.getByRole('heading', { name: 'Backups of Shop' });
    await user.click(button('← Databases'));
    expect(
      screen.queryByRole('heading', { name: 'Backups of Shop' }),
    ).toBeNull();
  });

  it('shows the test result over the health checks page', async () => {
    let answer: () => void;
    bridge.testSavedConnection.mockReturnValue(
      new Promise((resolve) => {
        answer = () =>
          resolve({
            ok: true,
            data: {
              engine: DatabaseEngine.Postgres,
              serverVersion: 'PostgreSQL 17.12',
              serverMajor: 17,
              durationMs: 42,
            },
          });
      }),
    );
    bridge.listHealthChecks.mockResolvedValue({
      ok: true,
      data: { items: [], total: 0 },
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(button('Test connection'));
    await user.click(button('Health checks of Shop'));
    act(() => answer());
    await screen.findByRole('dialog', { name: 'Connection test' });
  });

  it('ignores a double-click that lands on the confirming button', async () => {
    const user = open();
    await askToRemove(user);
    fireEvent.click(button('Remove'), { detail: 2 });
    await act(() => Promise.resolve());
    expect(bridge.removeDatabase).not.toHaveBeenCalled();
    fireEvent.click(button('Remove'), { detail: 1 });
    await waitFor(() =>
      expect(bridge.removeDatabase).toHaveBeenCalledWith('id-1', false),
    );
  });

  it('disables the fields while saving, not while testing', async () => {
    bridge.testSavedConnection.mockReturnValue(never());
    bridge.updateDatabase.mockReturnValue(never());
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    const isDisabled = () =>
      ['Name', 'Engine', 'Password', 'SSL encryption'].map((label) =>
        screen.getByLabelText(label).matches(':disabled'),
      );
    await user.click(button('Test connection'));
    expect(isDisabled()).toEqual([false, false, false, false]);
    await user.type(screen.getByLabelText('Name'), '2');
    await user.click(button('Save changes'));
    await waitFor(() => expect(isDisabled()).toEqual([true, true, true, true]));
  });

  it('can’t close or replace the form while saving', async () => {
    let answer: () => void;
    bridge.updateDatabase.mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve({ ok: false, message: 'Internal error' });
      }),
    );
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(button('Save changes'));
    await waitFor(() => expect(button('Edit Shop').disabled).toBe(true));
    expect(button('Add a database').disabled).toBe(true);
    expect(button('Health checks of Shop').disabled).toBe(false);
    expect(button('Cancel').getAttribute('aria-disabled')).toBe('true');
    await user.click(button('Cancel'));
    await user.keyboard('{Escape}');
    screen.getByRole('form');
    act(() => answer());
    await screen.findByText('Internal error');
    await waitFor(() => expect(button('Edit Shop').disabled).toBe(false));
  });

  it('keeps the focus in the form during a connection test', async () => {
    bridge.testSavedConnection.mockReturnValue(never());
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(button('Test connection'));
    for (const name of ['Test connection', 'Save changes']) {
      expect(button(name).getAttribute('aria-disabled')).toBe('true');
      expect(button(name).disabled).toBe(false);
    }
    expect(document.activeElement).toBe(button('Test connection'));
    await user.type(screen.getByLabelText('Name'), '{Escape}');
    await formToClose();
  });

  it('closes with Escape after a click on an empty part', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('heading', { name: 'Edit Shop' }));
    expect(document.activeElement).toBe(screen.getByRole('form'));
    await user.keyboard('{Escape}');
    await formToClose();
  });

  it('moves the focus to the save button on Enter', async () => {
    bridge.updateDatabase.mockReturnValue(never());
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.type(screen.getByLabelText('Name'), '{Enter}');
    expect(document.activeElement).toBe(button('Save changes'));
  });

  it('closes the popup while it is still in the page', async () => {
    const closedInPage: boolean[] = [];
    HTMLDialogElement.prototype.close = function () {
      closedInPage.push(this.isConnected);
      this.open = false;
    };
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(button('Test connection'));
    await user.click(await screen.findByRole('button', { name: 'OK' }));
    expect(closedInPage).toEqual([true]);
  });

  it('closes the form once its database is removed elsewhere', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    bridge.listDatabases.mockResolvedValue({
      ok: false,
      message: 'The daemon is not reachable',
    });
    send(DaemonEvent.Databases);
    await screen.findByRole('alert');
    screen.getByRole('form', { name: 'Edit Shop' });
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    send(DaemonEvent.Databases);
    await formToClose();
  });

  it('does not undo a rename made elsewhere', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    bridge.listDatabases.mockResolvedValue({
      ok: true,
      data: [{ ...shop, name: 'Store' }],
    });
    send(DaemonEvent.Databases);
    await screen.findByRole('form', { name: 'Edit Store' });
    await user.type(screen.getByLabelText('Host'), '2');
    await user.click(button('Save changes'));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith('id-1', {
      host: 'localhost2',
    });
  });

  it('goes from page to page in the sidebar', async () => {
    bridge.listTestImages.mockResolvedValue({ ok: true, data: [] });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Images' }));
    await screen.findByText('No images yet.');
    expect(button('Images').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('heading', { name: 'Databases' })).toBeNull();
    await user.click(button('Databases'));
    screen.getByRole('heading', { name: 'Databases' });
    expect(screen.queryByText('No images yet.')).toBeNull();
  });

  it('shows the backups of all databases, by outcome', async () => {
    const backup = {
      databaseId: 'id-1',
      createdAt: shop.createdAt,
      format: BackupFormat.Sql,
      sizeBytes: null,
      durationMs: null,
      location: null,
      error: null,
      restoreTest: null,
      restoreTestNote: null,
    };
    const done = { ...backup, id: '1', status: BackupStatus.Done };
    const unusable = {
      ...done,
      id: '2',
      restoreTest: RestoreTestStatus.Failed,
      restoreTestNote: 'Broken',
    };
    bridge.listAllBackups.mockResolvedValue({
      ok: true,
      data: [done, unusable] as BackupResponse[],
    });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'All backups' }),
    );
    await screen.findByRole('option', { name: 'All (2)' });
    expect(screen.getAllByRole('row')).toHaveLength(3);
    await user.selectOptions(screen.getByLabelText('Status'), 'Failed (1)');
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(2);
    expect(rows[1].textContent).toMatch(/^Shop.*Restore failed.*Broken$/);
    await user.selectOptions(screen.getByLabelText('Status'), 'Running (0)');
    screen.getByText('No backups match.');
    await user.click(button('Show all'));
    expect(screen.getAllByRole('row')).toHaveLength(3);
    await user.type(
      screen.getByRole('textbox', { name: 'Find by name' }),
      'blog',
    );
    screen.getByText('No backups match.');
    screen.getByRole('option', { name: 'All (0)' });
    await user.click(button('Show all'));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Find by tag' }),
      'local',
    );
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });
});
