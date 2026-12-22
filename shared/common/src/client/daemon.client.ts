import type {
  CreateDatabaseInput,
  DatabaseResponse,
  UpdateDatabaseRequest,
} from '../api';
import { DEFAULT_DAEMON_URL } from '../daemon/daemon.constants';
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

  private async request<T>(
    method: string,
    path: string,
    body?: object,
  ): Promise<T> {
    const response = await this.send(method, path, body);
    if (!response.ok) throw await toDaemonError(response);
    return (response.status === 204 ? undefined : await response.json()) as T;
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
      });
    } catch {
      throw new DaemonError(
        `Cannot reach the daemon at ${this.baseUrl}. Is it running?`,
      );
    }
  }
}

async function toDaemonError(response: Response): Promise<DaemonError> {
  const body = (await response.json().catch(() => ({}))) as ErrorBody;
  const message = [body.message ?? `HTTP ${response.status}`].flat().join('\n');
  return new DaemonError(message, body.ErrorCode);
}
