import { ipcMain } from 'electron';
import type {
  CreateDatabaseInput,
  HealthChecksQuery,
  TestConnectionInput,
  TestSavedConnectionRequest,
  UpdateDatabaseRequest,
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
  ipcMain.handle(BridgeChannel.DeleteDatabase, (_event, id: string) =>
    toResult(daemon.deleteDatabase(id)),
  );
  ipcMain.handle(
    BridgeChannel.ListHealthChecks,
    (_event, databaseId: string, query: HealthChecksQuery) =>
      toResult(daemon.listHealthChecks(databaseId, query)),
  );
  ipcMain.handle(BridgeChannel.ListLatestHealthChecks, () =>
    toResult(daemon.listLatestHealthChecks()),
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
