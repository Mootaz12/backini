import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Raw, Repository } from 'typeorm';
import dayjs from 'dayjs';
import {
  BACKUP_EXTENSIONS,
  BACKUPS_KEPT,
  BackupStatus,
  DaemonEvent,
  FILE_FORMATS,
} from '@backup-manager/shared';
import { BackupRunningException } from '@daemon-exceptions/backup.exception';
import { DatabaseNotFoundException } from '@daemon-exceptions/database.exception';
import {
  INTERRUPTED,
  MAX_HOST_LENGTH,
  NAME_DATE_FORMAT,
  UNSAFE_CHARACTERS,
} from '@backups/constants/backups.constants';
import type { BackupDto } from '@backups/dto/backup.dto';
import type { FailedBackupsQueryDto } from '@backups/dto/failed-backups-query.dto';
import { Backup } from '@backups/entities/backup.entity';
import type { BackupResult } from '@backups/types/backup.types';
import { ConnectionsService } from '@connections';
import { isForeignKeyViolation, NEWEST_FIRST } from '@database';
import { type DatabaseDto, DatabasesService } from '@databases';
import { EventsService } from '@events';
import { BackupStorage } from '@storage';

@Injectable()
export class BackupsService implements OnModuleDestroy {
  private readonly logger = new Logger(BackupsService.name);

  /** Databases being backed up, or removed. */
  private readonly running = new Set<string>();

  private readonly runs = new Set<Promise<void>>();

  private readonly stopping = new AbortController();

  constructor(
    @InjectRepository(Backup)
    private readonly repo: Repository<Backup>,
    private readonly databases: DatabasesService,
    private readonly connections: ConnectionsService,
    private readonly storage: BackupStorage,
    private readonly events: EventsService,
  ) {}

  get isStopping(): boolean {
    return this.stopping.signal.aborted;
  }

  /** Stops the backups while they can still be recorded as failed. */
  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await Promise.all(this.runs);
  }

  /** What was running when the daemon stopped never finished. */
  async recover(): Promise<void> {
    await this.repo.update({ status: BackupStatus.Running }, INTERRUPTED);
    try {
      await this.storage.deleteUnfinished();
    } catch (error) {
      this.logger.error('Unfinished backups not deleted', error);
    }
  }

  /** Newest first; throws DatabaseNotFoundException on an unknown id. */
  async findAll(databaseId: string): Promise<BackupDto[]> {
    await this.databases.findById(databaseId);
    const backups = await this.repo.find({
      where: { databaseId },
      order: NEWEST_FIRST,
    });
    return backups.map((backup) => backup.toDto());
  }

  /** Of all databases, newest first. */
  async findFailed({ since }: FailedBackupsQueryDto): Promise<BackupDto[]> {
    const backups = await this.repo.find({
      where: {
        status: BackupStatus.Failed,
        // It is updated for the last time when it fails, to the second.
        ...(since && {
          updatedAt: Raw((column) => `${column} >= datetime(:since)`, {
            since,
          }),
        }),
      },
      order: NEWEST_FIRST,
    });
    return backups.map((backup) => backup.toDto());
  }

  /** One per format; answers once started, ends are DaemonEvents. */
  async start(databaseId: string): Promise<BackupDto[]> {
    const { name, backupFormat } = await this.databases.findById(databaseId);
    this.stopping.signal.throwIfAborted();
    if (this.running.has(databaseId)) throw new BackupRunningException(name);
    this.running.add(databaseId);
    try {
      const createdAt = dayjs().toDate();
      const backups = await this.repo.save(
        FILE_FORMATS[backupFormat].map((format) =>
          this.repo.create({ databaseId, format, createdAt }),
        ),
      );
      const run = this.runAll(databaseId, backups);
      this.runs.add(run);
      void run.then(() => this.runs.delete(run));
      return backups.map((backup) => backup.toDto());
    } catch (error) {
      this.running.delete(databaseId);
      if (isForeignKeyViolation(error)) {
        throw new DatabaseNotFoundException(databaseId);
      }
      throw error;
    } finally {
      this.events.emit(DaemonEvent.Backups);
    }
  }

  /** Throws while a backup is being made; none can start meanwhile. */
  async removeDatabase(
    databaseId: string,
    deleteBackups: boolean,
  ): Promise<void> {
    const { name } = await this.databases.findById(databaseId);
    if (this.running.has(databaseId)) throw new BackupRunningException(name);
    this.running.add(databaseId);
    try {
      if (deleteBackups) {
        await this.remove(await this.repo.findBy({ databaseId }));
      }
      await this.databases.remove(databaseId);
    } finally {
      this.running.delete(databaseId);
      this.events.emit(DaemonEvent.Backups);
    }
  }

  /** One at a time; each ends well or badly on its own. */
  private async runAll(databaseId: string, backups: Backup[]): Promise<void> {
    for (const backup of backups) {
      await this.run(backup);
      if (backup === backups.at(-1)) this.running.delete(databaseId);
      this.events.emit(DaemonEvent.Backups);
    }
  }

  /** Never throws. */
  private async run(backup: Backup): Promise<void> {
    const start = performance.now();
    try {
      const result = await this.dump(backup);
      const durationMs = Math.round(performance.now() - start);
      await this.repo.update({ id: backup.id }, { ...result, durationMs });
      await this.removeOld(backup, result.status);
    } catch (error) {
      this.logger.error('Backup not recorded', error);
    }
  }

  private async dump({
    databaseId,
    format,
    createdAt,
  }: Backup): Promise<BackupResult> {
    try {
      this.stopping.signal.throwIfAborted();
      const database = await this.databases.findById(databaseId);
      const target = await this.databases.findTarget(databaseId);
      const file = await this.storage.save(
        `${this.toName(database, createdAt)}.${BACKUP_EXTENSIONS[format]}`,
        this.connections.dump(target, format, this.stopping.signal),
      );
      return { status: BackupStatus.Done, ...file };
    } catch (error) {
      if (this.isStopping) return INTERRUPTED;
      const message = error instanceof Error ? error.message : String(error);
      return { status: BackupStatus.Failed, error: message };
    }
  }

  /** By status, so that failures never push out a good backup. */
  private async removeOld(
    { databaseId, format }: Backup,
    status: BackupStatus,
  ): Promise<void> {
    const old = await this.repo.find({
      where: { databaseId, format, status },
      order: NEWEST_FIRST,
      skip: BACKUPS_KEPT,
    });
    await this.remove(old);
  }

  private async remove(backups: Backup[]): Promise<void> {
    for (const { id, location } of backups) {
      if (location) await this.storage.delete(location);
      await this.repo.delete({ id });
    }
  }

  /** Without the extension. */
  private toName({ tag, host, databaseName }: DatabaseDto, date: Date): string {
    const server = this.toSafe(host.slice(0, MAX_HOST_LENGTH));
    const time = dayjs(date).format(NAME_DATE_FORMAT);
    return `backup_${tag.name}_${server}@${this.toSafe(databaseName)}_${time}`;
  }

  private toSafe(text: string): string {
    return text.replace(UNSAFE_CHARACTERS, '_');
  }
}
