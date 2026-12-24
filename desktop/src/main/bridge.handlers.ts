import {
  type BaseWindow,
  BrowserWindow,
  dialog,
  ipcMain,
  type OpenDialogOptions,
} from 'electron';
import type {
  CreateDatabaseInput,
  CreateTagRequest,
  HealthChecksQuery,
  PrepareBackupToolRequest,
  SaveScheduleRequest,
  TestConnectionInput,
  TestSavedConnectionRequest,
  UpdateDatabaseRequest,
  UpdateTagRequest,
} from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import { BridgeChannel } from '../bridge/bridge.constants';
import type { BridgeResult } from '../bridge/bridge.types';

async function toResult<T>(call: Promise<T>): Promise<BridgeResult<T>> {
  try {
    return { ok: true, data: await call };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, message };
  }
}

async function choosePath(
  window: BaseWindow | null,
  options: OpenDialogOptions,
): Promise<string | null> {
  const { filePaths } = await (window
    ? dialog.showOpenDialog(window, options)
    : dialog.showOpenDialog(options));
  return filePaths[0] ?? null;
}

export function registerBridgeHandlers(daemon: DaemonClient): void {
  ipcMain.handle(BridgeChannel.ListDatabases, () =>
    toResult(daemon.listDatabases()),
  );
  ipcMain.handle(
    BridgeChannel.CreateDatabase,
    (_event, body: CreateDatabaseInput) =>
      toResult(daemon.createDatabase(body)),
  );
  ipcMain.handle(
    BridgeChannel.UpdateDatabase,
    (_event, id: string, body: UpdateDatabaseRequest) =>
      toResult(daemon.updateDatabase(id, body)),
  );
  ipcMain.handle(
    BridgeChannel.RemoveDatabase,
    (_event, id: string, removeBackups: boolean) =>
      toResult(daemon.removeDatabase(id, removeBackups)),
  );
  ipcMain.handle(BridgeChannel.ChooseFile, ({ sender }, current: string) =>
    toResult(
      choosePath(BrowserWindow.fromWebContents(sender), {
        title: 'Database file',
        defaultPath: current || undefined,
        properties: ['openFile'],
      }),
    ),
  );
  ipcMain.handle(BridgeChannel.ChooseFolder, ({ sender }, current: string) =>
    toResult(
      choosePath(BrowserWindow.fromWebContents(sender), {
        title: 'Backup folder',
        defaultPath: current || undefined,
        properties: ['openDirectory', 'createDirectory'],
      }),
    ),
  );
  ipcMain.handle(
    BridgeChannel.ListHealthChecks,
    (_event, databaseId: string, query: HealthChecksQuery) =>
      toResult(daemon.listHealthChecks(databaseId, query)),
  );
  ipcMain.handle(BridgeChannel.ListLatestHealthChecks, () =>
    toResult(daemon.listLatestHealthChecks()),
  );
  ipcMain.handle(BridgeChannel.ListTags, () => toResult(daemon.listTags()));
  ipcMain.handle(BridgeChannel.CreateTag, (_event, body: CreateTagRequest) =>
    toResult(daemon.createTag(body)),
  );
  ipcMain.handle(
    BridgeChannel.UpdateTag,
    (_event, id: string, body: UpdateTagRequest) =>
      toResult(daemon.updateTag(id, body)),
  );
  ipcMain.handle(BridgeChannel.RemoveTag, (_event, id: string) =>
    toResult(daemon.removeTag(id)),
  );
  ipcMain.handle(
    BridgeChannel.PrepareBackupTool,
    (_event, body: PrepareBackupToolRequest) =>
      toResult(daemon.prepareBackupTool(body)),
  );
  ipcMain.handle(BridgeChannel.ListSchedules, () =>
    toResult(daemon.listSchedules()),
  );
  ipcMain.handle(
    BridgeChannel.SaveSchedule,
    (_event, databaseId: string, body: SaveScheduleRequest) =>
      toResult(daemon.saveSchedule(databaseId, body)),
  );
  ipcMain.handle(
    BridgeChannel.PauseSchedule,
    (_event, databaseId: string, isPaused: boolean) =>
      toResult(daemon.pauseSchedule(databaseId, isPaused)),
  );
  ipcMain.handle(BridgeChannel.RemoveSchedule, (_event, databaseId: string) =>
    toResult(daemon.removeSchedule(databaseId)),
  );
  ipcMain.handle(BridgeChannel.ListBackups, (_event, databaseId: string) =>
    toResult(daemon.listBackups(databaseId)),
  );
  ipcMain.handle(BridgeChannel.StartBackup, (_event, databaseId: string) =>
    toResult(daemon.startBackup(databaseId)),
  );
  ipcMain.handle(BridgeChannel.GetDefaultFolder, () =>
    toResult(daemon.getDefaultFolder()),
  );
  ipcMain.handle(BridgeChannel.ListAllBackups, () =>
    toResult(daemon.listAllBackups()),
  );
  ipcMain.handle(BridgeChannel.ListTestImages, () =>
    toResult(daemon.listTestImages()),
  );
  ipcMain.handle(
    BridgeChannel.TestConnection,
    (_event, body: TestConnectionInput) =>
      toResult(daemon.testConnection(body)),
  );
  ipcMain.handle(
    BridgeChannel.TestSavedConnection,
    (_event, id: string, changes: TestSavedConnectionRequest) =>
      toResult(daemon.testSavedConnection(id, changes)),
  );
}
