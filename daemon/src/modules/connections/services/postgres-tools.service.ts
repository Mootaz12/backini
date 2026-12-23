import { execFile } from 'node:child_process';
import { globSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import dayjs from 'dayjs';
import { ERRORS } from '@backup-manager/shared';
import { toolsConfig, type ToolsConfig } from '@daemon-config';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import { PG_DUMP } from '@connections/constants/postgres.constants';
import {
  LIBRARY_FILES,
  OLDEST_PG_DUMP,
  PG_DUMP_FILES,
  TOOL_MAX_AGE_DAYS,
  TOOLS_FOLDER,
} from '@connections/constants/postgres-tools.constants';
import { PostgresRepository } from '@connections/services/postgres-repository.service';
import type { PostgresTool } from '@connections/types/postgres-tool.types';

const execute = promisify(execFile);

/** Finds the pg_dump of each server version, or downloads it. */
@Injectable()
export class PostgresToolsService implements OnModuleDestroy {
  private readonly logger = new Logger(PostgresToolsService.name);

  private readonly folder: string;

  private readonly stopping = new AbortController();

  /** What the repository has instead of a version it lacks. */
  private readonly substitutes = new Map<number, number>();

  private readonly refreshes = new Map<number, dayjs.Dayjs>();

  /** They share a folder: one at a time. */
  private lastDownload: Promise<unknown> = Promise.resolve();

  constructor(
    @Inject(toolsConfig.KEY) { folder }: ToolsConfig,
    private readonly repository: PostgresRepository,
  ) {
    this.folder = join(folder, TOOLS_FOLDER);
  }

  onModuleDestroy(): void {
    this.stopping.abort();
  }

  /** Of the server's own version: a backup from a newer one restores badly. */
  async provide(
    serverMajor: number,
    signal?: AbortSignal,
  ): Promise<PostgresTool> {
    const major = Math.max(serverMajor, OLDEST_PG_DUMP);
    const installed = await this.find(major);
    if (installed) {
      if (this.isOutdated(installed)) this.refresh(major);
      return installed;
    }
    const download = this.queue(() => this.install(major));
    return signal ? this.untilAborted(download, signal) : download;
  }

  private async find(major: number): Promise<PostgresTool | undefined> {
    const installed = await this.findInstalled();
    return installed.get(this.substitutes.get(major) ?? major);
  }

  private isOutdated({ major, libraries }: PostgresTool): boolean {
    if (!libraries) return false;
    const { mtime } = statSync(join(this.folder, String(major)));
    return dayjs().diff(mtime, 'day') >= TOOL_MAX_AGE_DAYS;
  }

  /** Meanwhile, and if it fails, the one there is keeps working. */
  private refresh(major: number): void {
    const last = this.refreshes.get(major);
    if (last && dayjs().diff(last, 'day') < 1) return;
    this.refreshes.set(major, dayjs());
    void this.queue(() => this.download(major)).catch((error: Error) =>
      this.logger.warn(`${PG_DUMP} ${major} not updated: ${error.message}`),
    );
  }

  private queue<T>(work: () => Promise<T>): Promise<T> {
    const result = this.lastDownload.then(work);
    this.lastDownload = result.catch(() => undefined);
    return result;
  }

  private async download(major: number): Promise<void> {
    this.logger.log(`Downloading ${PG_DUMP} ${major}`);
    const { signal } = this.stopping;
    const found = await this.repository.download(major, this.folder, signal);
    this.substitutes.set(major, found);
  }

  private async install(major: number): Promise<PostgresTool> {
    // Another backup may have just downloaded it.
    const present = await this.find(major);
    if (present) return present;
    let reason = '';
    try {
      await this.download(major);
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`${PG_DUMP} ${major} not downloaded: ${reason}`);
    }
    const closest = [...(await this.findInstalled()).values()]
      .filter((tool) => tool.major >= major)
      .sort((a, b) => a.major - b.major)[0];
    if (closest) return closest;
    throw new BackupFailedException(
      ERRORS.Backup.TOOL_MISSING,
      `${PG_DUMP} ${major} (${reason})`,
    );
  }

  /** By version; the system's own are kept up to date, so they win. */
  private async findInstalled(): Promise<Map<number, PostgresTool>> {
    const tools = [
      ...(await this.findOnPath()),
      ...this.findDownloaded(),
      ...this.findIn('/', PG_DUMP_FILES),
    ];
    return new Map(tools.map((tool) => [tool.major, tool]));
  }

  private findIn(root: string, pattern: string): PostgresTool[] {
    return globSync(pattern, { cwd: root }).map((path) => ({
      major: Number(path.split('/').at(-3)),
      path: join(root, path),
    }));
  }

  /** With the libpq that came with each. */
  private findDownloaded(): PostgresTool[] {
    return this.findIn(this.folder, `*/${PG_DUMP_FILES}`).map((tool) => {
      const files = join(this.folder, String(tool.major));
      const [library] = globSync(LIBRARY_FILES, { cwd: files });
      return { ...tool, libraries: join(files, dirname(library)) };
    });
  }

  private async findOnPath(): Promise<PostgresTool[]> {
    try {
      const { stdout } = await execute(PG_DUMP, ['--version'], {
        env: process.env,
      });
      const [, major] = /(\d+)/.exec(stdout) ?? [];
      return major ? [{ major: Number(major), path: PG_DUMP }] : [];
    } catch {
      return [];
    }
  }

  private untilAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
    signal.throwIfAborted();
    const aborted = new Promise<never>((_resolve, reject) => {
      const stop = () => reject(signal.reason as Error);
      signal.addEventListener('abort', stop, { once: true });
    });
    return Promise.race([work, aborted]);
  }
}
