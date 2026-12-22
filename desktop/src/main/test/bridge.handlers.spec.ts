import { describe, expect, it, jest } from '@jest/globals';
import { ipcMain } from 'electron';
import type { DaemonClient } from '@backup-manager/shared/client';
import { BridgeChannel } from '../../bridge/bridge.constants';
import { registerBridgeHandlers } from '../bridge.handlers';

jest.mock('electron', () => ({ ipcMain: { handle: jest.fn() } }));

describe('registerBridgeHandlers', () => {
  const daemon = {
    updateDatabase: jest.fn<DaemonClient['updateDatabase']>(),
    deleteDatabase: jest.fn<DaemonClient['deleteDatabase']>(),
  };
  registerBridgeHandlers(daemon as unknown as DaemonClient);
  const handlers = new Map(jest.mocked(ipcMain.handle).mock.calls);
  const invoke = (channel: BridgeChannel, ...args: unknown[]): unknown =>
    handlers.get(channel)?.({} as never, ...args);

  it('handles every channel', () => {
    expect([...handlers.keys()].sort()).toEqual(
      Object.values(BridgeChannel).sort(),
    );
  });

  it('passes the arguments on and wraps the data', async () => {
    daemon.updateDatabase.mockResolvedValue({ id: '1' } as never);
    await expect(
      invoke(BridgeChannel.UpdateDatabase, '1', { port: 5433 }),
    ).resolves.toEqual({ ok: true, data: { id: '1' } });
    expect(daemon.updateDatabase).toHaveBeenCalledWith('1', { port: 5433 });
  });

  it('turns a failure into its message', async () => {
    daemon.deleteDatabase.mockRejectedValue(new Error('Not found'));
    await expect(invoke(BridgeChannel.DeleteDatabase, '1')).resolves.toEqual({
      ok: false,
      message: 'Not found',
    });
  });
});
