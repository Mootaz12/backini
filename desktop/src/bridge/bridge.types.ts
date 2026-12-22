import type {
  ConnectionTestResponse,
  CreateDatabaseInput,
  DatabaseResponse,
  TestConnectionInput,
  TestSavedConnectionRequest,
  UpdateDatabaseRequest,
} from '@backup-manager/shared/api';

/** IPC drops custom errors, so results carry their failure. */
export type BridgeResult<T> =
  { ok: true; data: T } | { ok: false; message: string };

/** What the preload script exposes as `window.backupManager`. */
export interface BackupManagerBridge {
  listDatabases(): Promise<BridgeResult<DatabaseResponse[]>>;
  createDatabase(
    body: CreateDatabaseInput,
  ): Promise<BridgeResult<DatabaseResponse>>;
  updateDatabase(
    id: string,
    body: UpdateDatabaseRequest,
  ): Promise<BridgeResult<DatabaseResponse>>;
  deleteDatabase(id: string): Promise<BridgeResult<void>>;
  testConnection(
    body: TestConnectionInput,
  ): Promise<BridgeResult<ConnectionTestResponse>>;
  testSavedConnection(
    id: string,
    changes: TestSavedConnectionRequest,
  ): Promise<BridgeResult<ConnectionTestResponse>>;
}
