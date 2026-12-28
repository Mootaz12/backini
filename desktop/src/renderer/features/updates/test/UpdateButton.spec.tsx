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
import type { BackupManagerBridge } from '../../../../bridge/bridge.types';
import { UpdateButton } from '../components';

describe('UpdateButton', () => {
  const bridge = {
    getConnection: jest.fn<BackupManagerBridge['getConnection']>(),
    findNewVersion: jest.fn<BackupManagerBridge['findNewVersion']>(),
    listAllBackups: jest.fn<BackupManagerBridge['listAllBackups']>(),
    updateApp: jest.fn<BackupManagerBridge['updateApp']>(),
  };
  const open = () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <UpdateButton />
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
    window.backupManager = bridge as unknown as BackupManagerBridge;
  });

  afterEach(cleanup);

  it('is not there without a newer version', async () => {
    bridge.findNewVersion.mockResolvedValue({ ok: true, data: null });
    open();
    await Promise.resolve();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('installs only once confirmed, and says why it failed', async () => {
    bridge.findNewVersion.mockResolvedValue({ ok: true, data: '0.4.0' });
    bridge.updateApp.mockResolvedValue({
      ok: false,
      message: 'A backup is running. Update once it is done.',
    });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Update to 0.4.0' }),
    );
    expect(bridge.updateApp).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Update' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'A backup is running',
    );
    expect(bridge.updateApp).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['https://127.0.0.1:4310/api', true, false],
    ['https://127.0.0.1:4310/api', false, true],
    ['https://10.0.0.2:4310/api', true, true],
  ])('with %s, known: %s, warns: %s', async (url, isKnown, isWarned) => {
    bridge.listAllBackups.mockResolvedValue(
      isKnown ? { ok: true, data: [] } : { ok: false, message: 'Unknown' },
    );
    bridge.findNewVersion.mockResolvedValue({ ok: true, data: '0.4.0' });
    bridge.getConnection.mockResolvedValue({
      ok: true,
      data: { url, isJoined: true },
    });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Update to 0.4.0' }),
    );
    await waitFor(() =>
      expect(Boolean(screen.queryByText(/would be interrupted/))).toBe(
        isWarned,
      ),
    );
  });
});
