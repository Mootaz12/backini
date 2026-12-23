import type {
  ConnectionTestResponse,
  CreateDatabaseInput,
  DatabaseResponse,
  HealthCheckResponse,
  HealthChecksPageResponse,
  HealthChecksQuery,
  TestConnectionInput,
  TestSavedConnectionRequest,
  UpdateDatabaseRequest,
} from '../api';
import { DEFAULT_DAEMON_URL } from '../daemon/daemon.constants';
import {
  DAEMON_READ_TIMEOUT_MS,
  DAEMON_WRITE_TIMEOUT_MS,
} from '../timing/timing.constants';
import { DaemonError } from './daemon.error';

interface ErrorBody {
  message?: string | string[];
  ErrorCode?: string;
}

const databasePath = (id: string): string =>
  `/databases/${encodeURIComponent(id)}`;

/** HTTP client of the daemon, used by the CLI and the desktop app. */
export class DaemonClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string = DEFAULT_DAEMON_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  /** Server-sent events: each message is a DaemonEvent. */
  get eventsUrl(): string {
    return `${this.baseUrl}/events`;
  }

  listDatabases(): Promise<DatabaseResponse[]> {
    return this.request('GET', '/databases');
  }

  getDatabase(id: string): Promise<DatabaseResponse> {
    return this.request('GET', databasePath(id));
  }

  createDatabase(body: CreateDatabaseInput): Promise<DatabaseResponse> {
    return this.request('POST', '/databases', body);
  }

  updateDatabase(
    id: string,
    body: UpdateDatabaseRequest,
  ): Promise<DatabaseResponse> {
    return this.request('PATCH', databasePath(id), body);
  }

  deleteDatabase(id: string): Promise<void> {
    return this.request('DELETE', databasePath(id));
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
    return this.request('POST', `${databasePath(id)}/test-connection`, changes);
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
      `${databasePath(databaseId)}/health-checks?${params}`,
    );
  }

  private async request<T>(
    method: string,
    path: string,
    body?: object,
  ): Promise<T> {
    const response = await this.send(method, path, body);
    if (!response.ok) throw await toDaemonError(response);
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
  ): Promise<Response> {
    try {
      return await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: body && { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
        // A frozen daemon counts as not reachable.
        signal: AbortSignal.timeout(
          method === 'GET' ? DAEMON_READ_TIMEOUT_MS : DAEMON_WRITE_TIMEOUT_MS,
        ),
      });
    } catch {
      throw new DaemonError(`The daemon is not reachable at ${this.baseUrl}`);
    }
  }
}

async function toDaemonError(response: Response): Promise<DaemonError> {
  const body = (await response.json().catch(() => null)) as ErrorBody | null;
  const message = [body?.message ?? `HTTP ${response.status}`]
    .flat()
    .join('\n');
  return new DaemonError(message, body?.ErrorCode);
}
