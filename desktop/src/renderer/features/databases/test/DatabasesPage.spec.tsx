import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { DatabaseEngine, SslMode } from '@backup-manager/shared';
import type { DatabaseResponse } from '@backup-manager/shared/api';
import type { BackupManagerBridge } from '../../../../bridge/bridge.types';
import { DatabasesPage } from '../components';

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
};

describe('DatabasesPage', () => {
  const bridge = {
    listDatabases: jest.fn<BackupManagerBridge['listDatabases']>(),
    createDatabase: jest.fn<BackupManagerBridge['createDatabase']>(),
    updateDatabase: jest.fn<BackupManagerBridge['updateDatabase']>(),
    deleteDatabase: jest.fn<BackupManagerBridge['deleteDatabase']>(),
    testConnection: jest.fn<BackupManagerBridge['testConnection']>(),
    testSavedConnection: jest.fn<BackupManagerBridge['testSavedConnection']>(),
  };

  const formToClose = () =>
    waitFor(() => expect(screen.queryByRole('form')).toBeNull());

  const open = () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <DatabasesPage />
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
    window.backupManager = bridge;
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [shop] });
    bridge.createDatabase.mockResolvedValue({ ok: true, data: shop });
    bridge.updateDatabase.mockResolvedValue({ ok: true, data: shop });
    bridge.deleteDatabase.mockResolvedValue({ ok: true, data: undefined });
    for (const call of [bridge.testConnection, bridge.testSavedConnection]) {
      call.mockResolvedValue({
        ok: true,
        data: { serverVersion: 'PostgreSQL 17.12', durationMs: 42 },
      });
    }
  });

  afterEach(cleanup);

  it('lists the databases', async () => {
    open();
    await screen.findByText('Shop');
    screen.getByText('postgres@localhost:5432/shop');
    screen.getByText('PostgreSQL · Password saved · SSL if available');
    screen.getByText('Daemon connected');
  });

  it('says when there are none', async () => {
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    open();
    await screen.findByText('No databases yet');
  });

  it('shows why loading failed and retries', async () => {
    bridge.listDatabases.mockResolvedValueOnce({
      ok: false,
      message: 'Cannot reach the daemon',
    });
    const user = open();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Cannot reach the daemon',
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
    await user.click(screen.getByRole('radio', { name: 'Required' }));
    await user.click(screen.getByRole('button', { name: 'Add database' }));
    await formToClose();
    expect(bridge.createDatabase).toHaveBeenCalledWith({
      name: 'Blog',
      engine: DatabaseEngine.Postgres,
      host: 'localhost',
      port: 5432,
      databaseName: 'blog',
      username: 'admin',
      password: 'secret',
      sslMode: SslMode.Require,
    });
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

  it('keeps the stored password when the field is left empty', async () => {
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit Shop' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await formToClose();
    expect(bridge.updateDatabase).toHaveBeenCalledWith(
      'id-1',
      expect.objectContaining({ name: 'Shop', password: undefined }),
    );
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

  it('removes a database only once confirmed', async () => {
    const user = open();
    const askToRemove = async () =>
      user.click(await screen.findByRole('button', { name: 'Remove Shop' }));
    await askToRemove();
    await user.click(screen.getByRole('button', { name: 'Keep' }));
    expect(bridge.deleteDatabase).not.toHaveBeenCalled();
    await askToRemove();
    bridge.listDatabases.mockResolvedValue({ ok: true, data: [] });
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await screen.findByText('No databases yet');
    expect(bridge.deleteDatabase).toHaveBeenCalledWith('id-1');
  });
});
