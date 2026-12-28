import type { DaemonEvent } from '@backup-manager/shared';
import type {
  BackupResponse,
  BackupToolResponse,
  ClientResponse,
  ConnectionTestResponse,
  CreateTokenRequest,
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
  TokenResponse,
  UpdateDatabaseRequest,
  UpdateTagRequest,
} from '@backup-manager/shared/api';

/** IPC drops custom errors, so results carry their failure. */
export type BridgeResult<T> =
  { ok: true; data: T } | { ok: false; message: string; code?: string };

/** The daemon in use, without the key of the app. */
export interface ConnectionInfo {
  url: string;
  /** Whether a daemon was joined: nothing works before. */
  isJoined: boolean;
  /** One was joined, but the keyring does not give the key. */
  isKeyUnreadable?: boolean;
  daemonFingerprint?: string;
  /** Of this app. */
  clientFingerprint?: string;
}

export interface ConnectionInput {
  /** Only its host is needed. */
  address: string;
  /** Empty stays with the daemon already joined. */
  token: string;
}

/** What the preload script exposes as `window.backupManager`. */
export interface BackupManagerBridge {
  /** Returns how to stop listening. */
  onDaemonEvent(listener: (event: DaemonEvent) => void): () => void;
  /** Another daemon is used now. Returns how to stop listening. */
  onConnectionChanged(listener: () => void): () => void;
  getConnection(): Promise<BridgeResult<ConnectionInfo>>;
  /** Tried first: the former one stays when it does not work. */
  saveConnection(body: ConnectionInput): Promise<BridgeResult<ConnectionInfo>>;
  listClients(): Promise<BridgeResult<ClientResponse[]>>;
  /** For one client, once. */
  createToken(body: CreateTokenRequest): Promise<BridgeResult<TokenResponse>>;
  removeClient(id: string): Promise<BridgeResult<void>>;
  copyText(text: string): Promise<BridgeResult<void>>;
  /** Null when this one is the last. */
  findNewVersion(): Promise<BridgeResult<string | null>>;
  /** The app restarts once it is installed. */
  updateApp(): Promise<BridgeResult<void>>;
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
