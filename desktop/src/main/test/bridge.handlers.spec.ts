import { describe, expect, it, jest } from '@jest/globals';
import { clipboard, dialog, ipcMain } from 'electron';
import { type DaemonClient, DaemonError } from '@backup-manager/shared/client';
import { BridgeChannel } from '../../bridge/bridge.constants';
import type { Connection } from '../connection';
import { registerBridgeHandlers } from '../bridge.handlers';

jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() },
  clipboard: { writeText: jest.fn() },
  dialog: { showOpenDialog: jest.fn() },
  BrowserWindow: { fromWebContents: () => null },
}));

describe('registerBridgeHandlers', () => {
  const daemon = {
    updateDatabase: jest.fn<DaemonClient['updateDatabase']>(),
    removeDatabase: jest.fn<DaemonClient['removeDatabase']>(),
    createToken: jest.fn<DaemonClient['createToken']>(),
  };
  const connection = { change: jest.fn<Connection['change']>() };
  registerBridgeHandlers(
    daemon as unknown as DaemonClient,
    connection as unknown as Connection,
  );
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

  it.each([
    [['/mnt/disk'], '/mnt/disk'],
    [[], null],
  ])('answers the chosen path %j with %j', async (filePaths, data) => {
    const canceled = !filePaths.length;
    jest
      .mocked(dialog.showOpenDialog)
      .mockResolvedValue({ canceled, filePaths });
    for (const channel of [
      BridgeChannel.ChooseFile,
      BridgeChannel.ChooseFolder,
    ]) {
      await expect(invoke(channel, '')).resolves.toEqual({ ok: true, data });
    }
  });

  it.each([[undefined], [{ address: 1 }], [{ address: 'a', token: 1 }]])(
    'refuses the connection %j',
    async (body) => {
      await expect(
        invoke(BridgeChannel.SaveConnection, body),
      ).resolves.toMatchObject({ ok: false });
      expect(connection.change).not.toHaveBeenCalled();
    },
  );

  it('refuses a client without a name', async () => {
    await expect(invoke(BridgeChannel.CreateToken, {})).resolves.toMatchObject({
      ok: false,
    });
    expect(daemon.createToken).not.toHaveBeenCalled();
  });

  it('copies a text', async () => {
    await invoke(BridgeChannel.CopyText, 'secret');
    expect(clipboard.writeText).toHaveBeenCalledWith('secret');
  });

  it('gives the code of the daemon', async () => {
    daemon.removeDatabase.mockRejectedValue(new DaemonError('No', 'E0002'));
    await expect(invoke(BridgeChannel.RemoveDatabase, '1')).resolves.toEqual({
      ok: false,
      message: 'No',
      code: 'E0002',
    });
  });

  it('turns a failure into its message', async () => {
    daemon.removeDatabase.mockRejectedValue(new Error('Not found'));
    await expect(invoke(BridgeChannel.RemoveDatabase, '1')).resolves.toEqual({
      ok: false,
      message: 'Not found',
    });
  });
});
