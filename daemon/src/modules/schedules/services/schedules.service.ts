import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import dayjs from 'dayjs';
import { LessThanOrEqual, Repository } from 'typeorm';
import {
  DaemonEvent,
  nextRun,
  SCHEDULE_CHECK_INTERVAL_MS,
} from '@backup-manager/shared';
import { BackupRunningException } from '@daemon-exceptions/backup.exception';
import { DatabaseNotFoundException } from '@daemon-exceptions/database.exception';
import { ScheduleNotFoundException } from '@daemon-exceptions/schedule.exception';
import { BackupsService } from '@backups';
import { isForeignKeyViolation, isUniqueViolation } from '@database';
import { DatabasesService } from '@databases';
import { EventsService } from '@events';
import type {
  PauseScheduleDto,
  SaveScheduleDto,
  ScheduleDto,
} from '@schedules/dto/schedule.dto';
import { Schedule } from '@schedules/entities/schedule.entity';

@Injectable()
export class SchedulesService {
  private readonly logger = new Logger(SchedulesService.name);
  private isChecking = false;

  constructor(
    @InjectRepository(Schedule)
    private readonly repo: Repository<Schedule>,
    private readonly databases: DatabasesService,
    private readonly backups: BackupsService,
    private readonly events: EventsService,
  ) {}

  async findAll(): Promise<ScheduleDto[]> {
    return (await this.repo.find()).map((schedule) => schedule.toDto());
  }

  /** Throws DatabaseNotFoundException; a paused one stays paused. */
  async save(
    databaseId: string,
    { cron }: SaveScheduleDto,
  ): Promise<ScheduleDto> {
    await this.databases.findById(databaseId);
    const schedule =
      (await this.repo.findOneBy({ databaseId })) ??
      this.repo.create({ databaseId });
    const isPaused = schedule.nextRunAt === null;
    schedule.cron = cron;
    schedule.nextRunAt = isPaused ? null : nextRun(cron);
    return this.store(schedule);
  }

  /** What was due while paused is not caught up. */
  async pause(
    databaseId: string,
    { isPaused }: PauseScheduleDto,
  ): Promise<ScheduleDto> {
    const schedule = await this.repo.findOneBy({ databaseId });
    if (!schedule) throw new ScheduleNotFoundException(databaseId);
    if (isPaused === (schedule.nextRunAt === null)) return schedule.toDto();
    schedule.nextRunAt = isPaused ? null : nextRun(schedule.cron);
    return this.store(schedule);
  }

  async remove(databaseId: string): Promise<void> {
    const { affected } = await this.repo.delete({ databaseId });
    if (!affected) throw new ScheduleNotFoundException(databaseId);
    this.events.emit(DaemonEvent.Schedules);
  }

  /** Also what came due while the computer was off. Never throws. */
  @Interval(SCHEDULE_CHECK_INTERVAL_MS)
  async runDue(): Promise<void> {
    if (this.isChecking) return;
    this.isChecking = true;
    try {
      const due = await this.repo.findBy({
        nextRunAt: LessThanOrEqual(dayjs().toDate()),
      });
      for (const schedule of due) await this.run(schedule);
    } catch (error) {
      this.logger.error('Schedules not checked', error);
    } finally {
      this.isChecking = false;
    }
  }

  /** However many runs were missed, it makes one backup. */
  private async run({
    id,
    databaseId,
    cron,
    nextRunAt,
  }: Schedule): Promise<void> {
    try {
      await this.backups.start(databaseId);
    } catch (error) {
      // Still due when the daemon starts again.
      if (this.backups.isStopping) return;
      if (error instanceof BackupRunningException) {
        this.logger.warn(`Scheduled backup skipped: ${error.message}`);
      } else {
        this.logger.error('Scheduled backup not started', error);
      }
    }
    // Only if it was not edited or paused meanwhile.
    await this.repo.update(
      { id, cron, nextRunAt: nextRunAt! },
      { nextRunAt: nextRun(cron) },
    );
    this.events.emit(DaemonEvent.Schedules);
  }

  private async store(schedule: Schedule): Promise<ScheduleDto> {
    try {
      const saved = await this.repo.save(schedule);
      this.events.emit(DaemonEvent.Schedules);
      return saved.toDto();
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new DatabaseNotFoundException(schedule.databaseId);
      }
      // Another client has just added one.
      if (isUniqueViolation(error)) {
        return this.save(schedule.databaseId, { cron: schedule.cron });
      }
      throw error;
    }
  }
}
