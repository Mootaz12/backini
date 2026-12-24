import { basename } from 'node:path';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Or, Raw, Repository } from 'typeorm';
import dayjs from 'dayjs';
import {
  BACKUP_EXTENSIONS,
  BACKUPS_KEPT,
  BackupStatus,
  DATABASE_ENGINES,
  DaemonEvent,
  FILE_FORMATS,
  RestoreTestStatus,
} from '@backup-manager/shared';
import { BackupRunningException } from '@daemon-exceptions/backup.exception';
import { DatabaseNotFoundException } from '@daemon-exceptions/database.exception';
import {
  FILE_HOST,
  MAX_FILE_LENGTH,
  INTERRUPTED,
  MAX_HOST_LENGTH,
  NAME_DATE_FORMAT,
  TEST_INTERRUPTED,
  UNSAFE_CHARACTERS,
} from '@backups/constants/backups.constants';
import type { BackupDto } from '@backups/dto/backup.dto';
import type { FailedBackupsQueryDto } from '@backups/dto/failed-backups-query.dto';
import { Backup } from '@backups/entities/backup.entity';
import type { BackupResult, DumpTargets } from '@backups/types/backup.types';
import { ConnectionsService, type ConnectionTarget } from '@connections';
import { isForeignKeyViolation, NEWEST_FIRST, OLDEST_FIRST } from '@database';
import { type DatabaseDto, DatabasesService } from '@databases';
import { EventsService } from '@events';
import { RestoreTestsService } from '@restore-tests';
import { BackupStorage } from '@storage';

@Injectable()
export class BackupsService implements OnModuleDestroy {
  private readonly logger = new Logger(BackupsService.name);

  /** Databases being backed up, or removed. */
  private readonly running = new Set<string>();

  private readonly runs = new Set<Promise<void>>();

  private readonly stopping = new AbortController();

  /** No backup starts before its end: it would take it for an old one. */
  private recovery: Promise<void> = Promise.resolve();

  constructor(
    @InjectRepository(Backup)
    private readonly repo: Repository<Backup>,
    private readonly databases: DatabasesService,
    private readonly connections: ConnectionsService,
    private readonly storage: BackupStorage,
    private readonly restoreTests: RestoreTestsService,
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
    this.recovery = this.closeInterrupted();
    await this.recovery;
    await this.removeOldServers();
  }

  private async closeInterrupted(): Promise<void> {
    await this.repo.update({ status: BackupStatus.Running }, INTERRUPTED);
    await this.repo.update(
      { restoreTest: RestoreTestStatus.Running },
      TEST_INTERRUPTED,
    );
    const databases = await this.databases.findAll();
    const chosen = databases.map(({ backupFolder }) => backupFolder);
    for (const folder of new Set([null, ...chosen])) {
      try {
        await this.storage.removeUnfinished(folder);
      } catch (error) {
        this.logger.error('Unfinished backups not removed', error);
      }
    }
  }

  /** Those that could not be removed when their test ended. */
  private async removeOldServers(): Promise<void> {
    const old = await this.repo.findBy({
      id: In(await this.restoreTests.findServers()),
      restoreTest: Not(RestoreTestStatus.Running),
    });
    for (const { id } of old) await this.restoreTests.removeServer(id);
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

  /** By database, the images its last test used. */
  async findTestImages(): Promise<Map<string, string[]>> {
    const backups = await this.repo.find({
      where: { restoreTestImages: Not(IsNull()) },
      order: OLDEST_FIRST,
    });
    return new Map(
      backups.map(({ databaseId, restoreTestImages }) => [
        databaseId,
        restoreTestImages ?? [],
      ]),
    );
  }

  /** Also those that do not restore; of all databases, newest first. */
  async findFailed({ since }: FailedBackupsQueryDto): Promise<BackupDto[]> {
    // It is updated for the last time when it fails, to the second.
    const recent = since && {
      updatedAt: Raw((column) => `${column} >= datetime(:since)`, { since }),
    };
    const backups = await this.repo.find({
      where: [
        { status: BackupStatus.Failed, ...recent },
        { restoreTest: RestoreTestStatus.Failed, ...recent },
      ],
      order: NEWEST_FIRST,
    });
    return backups.map((backup) => backup.toDto());
  }

  /** One per format; answers once started, ends are DaemonEvents. */
  async start(databaseId: string): Promise<BackupDto[]> {
    await this.recovery;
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
    removeBackups: boolean,
  ): Promise<void> {
    const { name } = await this.databases.findById(databaseId);
    if (this.running.has(databaseId)) throw new BackupRunningException(name);
    this.running.add(databaseId);
    try {
      if (removeBackups) {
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
    // All of them first, so that they hold about the same data.
    const targets: DumpTargets = new Map();
    for (const { id } of backups) {
      await this.record(id, (backup) => this.run(backup, targets));
    }
    for (const { id } of backups) {
      await this.record(id, (backup) =>
        this.testRestore(backup, targets.get(id)),
      );
      await this.record(id, (backup) => this.removeOld(backup));
    }
    this.running.delete(databaseId);
    this.events.emit(DaemonEvent.Backups);
  }

  /** Never throws. */
  private async record(
    id: string,
    work: (backup: Backup) => Promise<void>,
  ): Promise<void> {
    try {
      await work(await this.repo.findOneByOrFail({ id }));
    } catch (error) {
      this.logger.error('Backup not recorded', error);
    }
    this.events.emit(DaemonEvent.Backups);
  }

  private async run(backup: Backup, targets: DumpTargets): Promise<void> {
    const start = performance.now();
    const result = await this.dump(backup, targets);
    const durationMs = Math.round(performance.now() - start);
    await this.repo.update({ id: backup.id }, { ...result, durationMs });
  }

  private async testRestore(
    { id, databaseId, format, location, restoreTest }: Backup,
    target?: ConnectionTarget,
  ): Promise<void> {
    if (!location || !target) return;
    if (restoreTest !== RestoreTestStatus.Running) return;
    try {
      await this.removeOldServers();
      const last = await this.repo.findOne({
        where: { databaseId, restoreTest: RestoreTestStatus.Passed },
        order: NEWEST_FIRST,
      });
      const result = await this.restoreTests.run(
        {
          backupId: id,
          target,
          format,
          open: () => this.storage.open(location),
          lastImage: last?.restoreTestImages?.at(-1),
        },
        this.stopping.signal,
      );
      await this.repo.update({ id }, result);
    } catch (error) {
      // Or it would look like it is still running.
      const { Skipped: restoreTest } = RestoreTestStatus;
      const restoreTestNote = String(error);
      await this.repo.update({ id }, { restoreTest, restoreTestNote });
      throw error;
    }
  }

  private async dump(
    { id, databaseId, format, createdAt }: Backup,
    targets: DumpTargets,
  ): Promise<BackupResult> {
    try {
      this.stopping.signal.throwIfAborted();
      const database = await this.databases.findById(databaseId);
      const target = await this.databases.findTarget(databaseId);
      targets.set(id, target);
      const file = await this.storage.save(
        `${this.toName(database, createdAt)}.${BACKUP_EXTENSIONS[format]}`,
        this.connections.dump(target, format, this.stopping.signal),
        database.backupFolder,
      );
      const restoreTest = database.testRestore
        ? RestoreTestStatus.Running
        : null;
      return { status: BackupStatus.Done, ...file, restoreTest };
    } catch (error) {
      if (this.isStopping) return INTERRUPTED;
      const message = error instanceof Error ? error.message : String(error);
      return { status: BackupStatus.Failed, error: message };
    }
  }

  /** Apart, so that failures never push out a good backup. */
  private async removeOld({
    databaseId,
    format,
    status,
    restoreTest,
  }: Backup): Promise<void> {
    const { Failed } = RestoreTestStatus;
    const isBad = restoreTest === Failed;
    const old = await this.repo.find({
      where: {
        databaseId,
        format,
        status,
        restoreTest: isBad ? Failed : Or(IsNull(), Not(Failed)),
      },
      order: NEWEST_FIRST,
      skip: BACKUPS_KEPT,
    });
    for (const one of old) {
      try {
        await this.remove([one]);
      } catch (error) {
        this.logger.error('Old backup not removed', error);
      }
    }
  }

  private async remove(backups: Backup[]): Promise<void> {
    for (const { id, location } of backups) {
      if (location) await this.storage.remove(location);
      await this.repo.delete({ id });
    }
  }

  /** Without the extension. */
  private toName(
    { tag, engine, host, databaseName }: DatabaseDto,
    date: Date,
  ): string {
    const { isFile } = DATABASE_ENGINES[engine];
    const server = this.toSafe((host || FILE_HOST).slice(0, MAX_HOST_LENGTH));
    const database = isFile
      ? basename(databaseName).slice(0, MAX_FILE_LENGTH)
      : databaseName;
    const time = dayjs(date).format(NAME_DATE_FORMAT);
    return `backup_${tag.name}_${server}@${this.toSafe(database)}_${time}`;
  }

  private toSafe(text: string): string {
    return text.replace(UNSAFE_CHARACTERS, '_');
  }
}
