import type {
  BackupResponse,
  BackupsQuery,
  DefaultFolderResponse,
  BackupToolResponse,
  ClientResponse,
  CreateTokenRequest,
  JoinRequest,
  TokenResponse,
  ConnectionTestResponse,
  PrepareBackupToolRequest,
  CreateDatabaseInput,
  CreateTagRequest,
  DatabaseResponse,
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
} from '../api';
import type { DaemonConnection } from '../daemon/daemon.types';
import {
  DAEMON_READ_TIMEOUT_MS,
  DAEMON_WRITE_TIMEOUT_MS,
  PODMAN_TIMEOUT_MS,
  TOOL_DOWNLOAD_TIMEOUT_MS,
} from '../timing/timing.constants';
import type { ErrorBody } from './client.types';
import { DaemonError } from './daemon.error';

/** HTTP client of the daemon, used by the CLI and the desktop app. */
export class DaemonClient {
  /** Asked at each request: the connection can change. */
  constructor(private readonly connection: () => DaemonConnection) {}

  /** Server-sent events: each message is a DaemonEvent. */
  get eventsUrl(): string {
    return `${this.baseUrl}/events`;
  }

  /** Oldest first. Only an admin manages the clients. */
  listClients(): Promise<ClientResponse[]> {
    return this.request('GET', '/clients');
  }

  /** For one client, once, for TOKEN_MINUTES. */
  createToken(body: CreateTokenRequest): Promise<TokenResponse> {
    return this.request('POST', '/clients/tokens', body);
  }

  /** The daemon then knows the key of this client. */
  join(body: JoinRequest): Promise<ClientResponse> {
    return this.request('POST', '/clients/join', body);
  }

  /** Disconnects it at once. */
  removeClient(id: string): Promise<void> {
    return this.request('DELETE', `/clients/${encodeURIComponent(id)}`);
  }

  listDatabases(): Promise<DatabaseResponse[]> {
    return this.request('GET', '/databases');
  }

  getDatabase(id: string): Promise<DatabaseResponse> {
    return this.request('GET', this.databasePath(id));
  }

  createDatabase(body: CreateDatabaseInput): Promise<DatabaseResponse> {
    return this.request('POST', '/databases', body);
  }

  updateDatabase(
    id: string,
    body: UpdateDatabaseRequest,
  ): Promise<DatabaseResponse> {
    return this.request('PATCH', this.databasePath(id), body);
  }

  /** Refused while a backup runs; its backup files are kept unless asked. */
  removeDatabase(id: string, removeBackups = false): Promise<void> {
    return this.request(
      'DELETE',
      `${this.databasePath(id)}?removeBackups=${removeBackups}`,
    );
  }

  /** Oldest first. */
  listTags(): Promise<TagResponse[]> {
    return this.request('GET', '/tags');
  }

  createTag(body: CreateTagRequest): Promise<TagResponse> {
    return this.request('POST', '/tags', body);
  }

  updateTag(id: string, body: UpdateTagRequest): Promise<TagResponse> {
    return this.request('PATCH', `/tags/${encodeURIComponent(id)}`, body);
  }

  /** Refused while a database uses it. */
  removeTag(id: string): Promise<void> {
    return this.request('DELETE', `/tags/${encodeURIComponent(id)}`);
  }

  /** Newest first. */
  listBackups(databaseId: string): Promise<BackupResponse[]> {
    return this.request('GET', `${this.databasePath(databaseId)}/backups`);
  }

  /** Of all databases, newest first. */
  listAllBackups({ since }: BackupsQuery = {}): Promise<BackupResponse[]> {
    const query = since ? `?${new URLSearchParams({ since })}` : '';
    return this.request('GET', `/backups${query}`);
  }

  /** Used by the databases without a chosen one. */
  getDefaultFolder(): Promise<DefaultFolderResponse> {
    return this.request('GET', '/backups/default-folder');
  }

  /** Resolves once started, not once done. */
  startBackup(databaseId: string): Promise<BackupResponse[]> {
    return this.request('POST', `${this.databasePath(databaseId)}/backups`);
  }

  /** The Podman images that backups and their tests can use. */
  listTestImages(): Promise<TestImageResponse[]> {
    return this.request(
      'GET',
      '/test-images',
      undefined,
      /** It asks Podman three things. */
      3 * PODMAN_TIMEOUT_MS + DAEMON_READ_TIMEOUT_MS,
    );
  }

  /** At most one per database. */
  listSchedules(): Promise<ScheduleResponse[]> {
    return this.request('GET', '/schedules');
  }

  /** Creates or changes it; a paused one stays paused. */
  saveSchedule(
    databaseId: string,
    body: SaveScheduleRequest,
  ): Promise<ScheduleResponse> {
    return this.request('PUT', this.schedulePath(databaseId), body);
  }

  pauseSchedule(
    databaseId: string,
    isPaused: boolean,
  ): Promise<ScheduleResponse> {
    return this.request('PATCH', this.schedulePath(databaseId), { isPaused });
  }

  removeSchedule(databaseId: string): Promise<void> {
    return this.request('DELETE', this.schedulePath(databaseId));
  }

  /** Resolves once the daemon could log in; throws why it could not. */
  testConnection(body: TestConnectionInput): Promise<ConnectionTestResponse> {
    return this.request('POST', '/databases/test-connection', body);
  }

  /** Same for a saved database, with `changes` that are not saved. */
  testSavedConnection(
    id: string,
    changes: TestSavedConnectionRequest = {},
  ): Promise<ConnectionTestResponse> {
    return this.request(
      'POST',
      `${this.databasePath(id)}/test-connection`,
      changes,
    );
  }

  /** Resolves once it is there, downloaded if needed. */
  prepareBackupTool(
    body: PrepareBackupToolRequest,
  ): Promise<BackupToolResponse> {
    return this.request(
      'POST',
      '/backup-tools',
      body,
      TOOL_DOWNLOAD_TIMEOUT_MS + DAEMON_WRITE_TIMEOUT_MS,
    );
  }

  /** The last health check of each database. */
  listLatestHealthChecks(): Promise<HealthCheckResponse[]> {
    return this.request('GET', '/health-checks');
  }

  /** A page of a database's health checks, newest first. */
  listHealthChecks(
    databaseId: string,
    query: HealthChecksQuery = {},
  ): Promise<HealthChecksPageResponse> {
    const params = new URLSearchParams(
      Object.entries(query).flatMap(([name, value]) =>
        value === undefined ? [] : [[name, String(value)]],
      ),
    );
    return this.request(
      'GET',
      `${this.databasePath(databaseId)}/health-checks?${params}`,
    );
  }

  get baseUrl(): string {
    return this.connection().url.replace(/\/+$/, '');
  }

  private async request<T>(
    method: string,
    path: string,
    body?: object,
    timeoutMs?: number,
  ): Promise<T> {
    const response = await this.send(method, path, body, timeoutMs);
    if (!response.ok) throw await this.toError(response);
    if (response.status === 204) return undefined as T;
    try {
      return (await response.json()) as T;
    } catch {
      throw new DaemonError(
        `Unexpected answer from ${this.baseUrl}. Is it the daemon?`,
      );
    }
  }

  private async send(
    method: string,
    path: string,
    body?: object,
    longTimeoutMs?: number,
  ): Promise<Response> {
    const timeoutMs =
      method === 'GET' ? DAEMON_READ_TIMEOUT_MS : DAEMON_WRITE_TIMEOUT_MS;
    try {
      const { fetch = globalThis.fetch } = this.connection();
      return await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: body && { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
        // A frozen daemon counts as not reachable.
        signal: AbortSignal.timeout(longTimeoutMs ?? timeoutMs),
      });
    } catch (error) {
      const { cause } = error as Error;
      if (cause instanceof DaemonError) throw cause;
      if (longTimeoutMs && (error as Error).name === 'TimeoutError') {
        throw new DaemonError('It is taking too long. Try again later.');
      }
      throw new DaemonError(`The daemon is not reachable at ${this.baseUrl}`);
    }
  }

  private async toError(response: Response): Promise<DaemonError> {
    const body = (await response.json().catch(() => null)) as ErrorBody | null;
    const message = [body?.message ?? `HTTP ${response.status}`]
      .flat()
      .join('\n');
    return new DaemonError(message, body?.ErrorCode);
  }

  private schedulePath(databaseId: string): string {
    return `${this.databasePath(databaseId)}/schedule`;
  }

  private databasePath(id: string): string {
    return `/databases/${encodeURIComponent(id)}`;
  }
}
