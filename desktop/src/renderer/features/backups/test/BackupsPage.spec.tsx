import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import {
  BackupFormat,
  BackupStatus,
  RestoreTestStatus,
} from '@backup-manager/shared';
import type {
  BackupResponse,
  DatabaseResponse,
} from '@backup-manager/shared/api';
import type { BackupManagerBridge } from '../../../../bridge/bridge.types';
import { BackupsPage } from '../components';

const running: BackupResponse = {
  id: 'backup-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: 'id-1',
  format: BackupFormat.Sql,
  status: BackupStatus.Running,
  location: null,
  sizeBytes: null,
  durationMs: null,
  error: null,
  restoreTest: null,
  restoreTestNote: null,
};
const done: BackupResponse = {
  ...running,
  id: 'backup-2',
  status: BackupStatus.Done,
  location: '/backups/shop.sql',
  sizeBytes: 1536,
  durationMs: 4200,
};
const failed: BackupResponse = {
  ...running,
  id: 'backup-3',
  status: BackupStatus.Failed,
  error: 'Disk full',
};

describe('BackupsPage', () => {
  const listBackups = jest.fn<BackupManagerBridge['listBackups']>();
  const startBackup = jest.fn<BackupManagerBridge['startBackup']>();

  const answer = (...data: BackupResponse[]) =>
    listBackups.mockResolvedValue({ ok: true, data });

  const open = () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <BackupsPage
          database={{ id: 'id-1', name: 'Shop' } as DatabaseResponse}
          onBack={() => undefined}
        />
      </QueryClientProvider>,
    );
    return userEvent.setup();
  };

  beforeEach(() => {
    jest.resetAllMocks();
    window.backupManager = {
      listBackups,
      startBackup,
      listSchedules: () => Promise.resolve({ ok: true, data: [] }),
    } as unknown as BackupManagerBridge;
    startBackup.mockResolvedValue({ ok: true, data: [running] });
  });

  afterEach(cleanup);

  it('lists the files and the failures', async () => {
    answer(failed, done);
    open();
    const rows = await screen.findAllByRole('row');
    expect(rows[1].textContent).toContain('FailedDisk full');
    expect(rows[2].textContent).toContain('Done1.5 KB4.2 s/backups/shop.sql');
  });

  it('lists each format on its own', async () => {
    answer({ ...failed, format: BackupFormat.Compressed }, done);
    open();
    const rows = await screen.findAllByRole('row');
    expect(rows[1].textContent).toContain('BAKFailedDisk full');
    expect(rows[2].textContent).toContain('SQLDone1.5 KB');
  });

  it('says if a backup restores, or why not', async () => {
    const test = (restoreTest: RestoreTestStatus, restoreTestNote: string) => ({
      ...done,
      id: restoreTest,
      restoreTest,
      restoreTestNote,
    });
    answer(
      test(RestoreTestStatus.Passed, 'postgres:17.12'),
      test(RestoreTestStatus.Failed, 'Broken'),
      test(RestoreTestStatus.Skipped, 'Docker is not installed'),
    );
    open();
    const rows = await screen.findAllByRole('row');
    expect(rows[1].textContent).toContain('DoneRestored1.5 KB');
    expect(rows[1].textContent).toContain('Restored in postgres:17.12');
    expect(rows[2].textContent).toContain('DoneRestore failed1.5 KB');
    expect(rows[3].textContent).toContain('DoneNot tested1.5 KB');
    screen.getByRole('button', { name: 'Back up now' });
  });

  it('is busy until the restore is tested', async () => {
    answer({ ...done, restoreTest: RestoreTestStatus.Running });
    open();
    await screen.findByRole('button', { name: 'Testing…' });
  });

  it('starts one at a time', async () => {
    answer();
    const user = open();
    await screen.findByText('No backups yet.');
    answer(running);
    await user.click(screen.getByRole('button', { name: 'Back up now' }));
    await user.click(
      await screen.findByRole('button', { name: 'Backing up…' }),
    );
    screen.getByText('Running…');
    expect(startBackup.mock.calls).toEqual([['id-1']]);
  });

  it('shows why it can’t start', async () => {
    answer();
    startBackup.mockResolvedValue({ ok: false, message: 'Not reachable' });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Back up now' }),
    );
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Not reachable',
    );
  });
});
