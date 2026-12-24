import type { DaemonEvent } from '@backup-manager/shared';
import type {
  BackupResponse,
  BackupToolResponse,
  ConnectionTestResponse,
  PrepareBackupToolRequest,
  CreateDatabaseInput,
  CreateTagRequest,
  DatabaseResponse,
  DefaultFolderResponse,
  HealthCheckResponse,
  HealthChecksPageResponse,
  HealthChecksQuery,
  SaveScheduleRequest,
  ScheduleResponse,
  TagResponse,
  TestConnectionInput,
  TestImageResponse,
  TestSavedConnectionRequest,
  UpdateDatabaseRequest,
  UpdateTagRequest,
} from '@backup-manager/shared/api';

/** IPC drops custom errors, so results carry their failure. */
export type BridgeResult<T> =
  { ok: true; data: T } | { ok: false; message: string };

/** What the preload script exposes as `window.backupManager`. */
export interface BackupManagerBridge {
  /** Returns how to stop listening. */
  onDaemonEvent(listener: (event: DaemonEvent) => void): () => void;
  listDatabases(): Promise<BridgeResult<DatabaseResponse[]>>;
  createDatabase(
    body: CreateDatabaseInput,
  ): Promise<BridgeResult<DatabaseResponse>>;
  updateDatabase(
    id: string,
    body: UpdateDatabaseRequest,
  ): Promise<BridgeResult<DatabaseResponse>>;
  removeDatabase(
    id: string,
    removeBackups: boolean,
  ): Promise<BridgeResult<void>>;
  /** Null when the user cancels. */
  chooseFile(current: string): Promise<BridgeResult<string | null>>;
  /** Null when the user cancels. */
  chooseFolder(current: string): Promise<BridgeResult<string | null>>;
  listHealthChecks(
    databaseId: string,
    query: HealthChecksQuery,
  ): Promise<BridgeResult<HealthChecksPageResponse>>;
  listLatestHealthChecks(): Promise<BridgeResult<HealthCheckResponse[]>>;
  listTags(): Promise<BridgeResult<TagResponse[]>>;
  createTag(body: CreateTagRequest): Promise<BridgeResult<TagResponse>>;
  updateTag(
    id: string,
    body: UpdateTagRequest,
  ): Promise<BridgeResult<TagResponse>>;
  removeTag(id: string): Promise<BridgeResult<void>>;
  prepareBackupTool(
    body: PrepareBackupToolRequest,
  ): Promise<BridgeResult<BackupToolResponse>>;
  listSchedules(): Promise<BridgeResult<ScheduleResponse[]>>;
  saveSchedule(
    databaseId: string,
    body: SaveScheduleRequest,
  ): Promise<BridgeResult<ScheduleResponse>>;
  pauseSchedule(
    databaseId: string,
    isPaused: boolean,
  ): Promise<BridgeResult<ScheduleResponse>>;
  removeSchedule(databaseId: string): Promise<BridgeResult<void>>;
  listBackups(databaseId: string): Promise<BridgeResult<BackupResponse[]>>;
  listAllBackups(): Promise<BridgeResult<BackupResponse[]>>;
  getDefaultFolder(): Promise<BridgeResult<DefaultFolderResponse>>;
  startBackup(databaseId: string): Promise<BridgeResult<BackupResponse[]>>;
  listTestImages(): Promise<BridgeResult<TestImageResponse[]>>;
  testConnection(
    body: TestConnectionInput,
  ): Promise<BridgeResult<ConnectionTestResponse>>;
  testSavedConnection(
    id: string,
    changes: TestSavedConnectionRequest,
  ): Promise<BridgeResult<ConnectionTestResponse>>;
}
