import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import {
  And,
  In,
  LessThan,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import dayjs from 'dayjs';
import { SortOrder } from '@backup-manager/nest-shared';
import {
  DaemonEvent,
  HEALTH_CHECKS_KEPT_DAYS,
  HEALTH_CHECKS_PAGE_SIZE,
  HealthCheckStatus,
} from '@backup-manager/shared';
import {
  DatabaseConnectionException,
  DatabaseNotFoundException,
} from '@daemon-exceptions/database.exception';
import { isForeignKeyViolation } from '@database';
import { DatabasesService } from '@databases';
import { EventsService } from '@events';
import { HEALTH_CHECK_INTERVAL_MS } from '@health-checks/constants/health-checks.constants';
import type { HealthCheckDto } from '@health-checks/dto/health-check.dto';
import { HealthChecksPageDto } from '@health-checks/dto/health-checks-page.dto';
import type { HealthChecksQueryDto } from '@health-checks/dto/health-checks-query.dto';
import { HealthCheck } from '@health-checks/entities/health-check.entity';

const NEWEST_FIRST = { createdAt: SortOrder.Desc };

type HealthCheckResult = Pick<HealthCheck, 'isUp' | 'durationMs' | 'error'>;

/** Checks that the daemon can still log in to every database. */
@Injectable()
export class HealthChecksService implements OnApplicationBootstrap {
  private readonly logger = new Logger(HealthChecksService.name);
  private running = false;

  constructor(
    @InjectRepository(HealthCheck)
    private readonly repo: Repository<HealthCheck>,
    private readonly databases: DatabasesService,
    private readonly events: EventsService,
  ) {}

  onApplicationBootstrap(): void {
    void this.checkAll();
  }

  /** Never throws or overlaps another run. */
  @Interval(HEALTH_CHECK_INTERVAL_MS)
  async checkAll(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const databases = await this.databases.findAll();
      const checks = await Promise.allSettled(
        databases.map(({ id }) => this.check(id)),
      );
      for (const check of checks) {
        if (check.status === 'rejected') this.logFailure(check.reason);
      }
      await this.deleteOld(databases.map(({ id }) => id));
    } catch (error) {
      this.logFailure(error);
    } finally {
      this.running = false;
      this.events.emit(DaemonEvent.HealthChecks);
    }
  }

  /** The last check of each database; none before its first. */
  async findLatest(): Promise<HealthCheckDto[]> {
    const databases = await this.databases.findAll();
    const checks = await Promise.all(
      databases.map(({ id }) =>
        this.repo.findOne({ where: { databaseId: id }, order: NEWEST_FIRST }),
      ),
    );
    return checks.flatMap((check) => check?.toDto() ?? []);
  }

  /** Newest first; throws DatabaseNotFoundException on an unknown id. */
  async findPage(
    databaseId: string,
    { from, to, status, page }: HealthChecksQueryDto,
  ): Promise<HealthChecksPageDto> {
    await this.databases.findById(databaseId);
    const range = [
      ...(from ? [MoreThanOrEqual(dayjs(from).toDate())] : []),
      ...(to ? [LessThanOrEqual(dayjs(to).toDate())] : []),
    ];
    const [checks, total] = await this.repo.findAndCount({
      where: {
        databaseId,
        ...(range.length && { createdAt: And(...range) }),
        ...(status && { isUp: status === HealthCheckStatus.Up }),
      },
      order: NEWEST_FIRST,
      skip: (page - 1) * HEALTH_CHECKS_PAGE_SIZE,
      take: HEALTH_CHECKS_PAGE_SIZE,
    });
    return new HealthChecksPageDto(
      checks.map((check) => check.toDto()),
      total,
    );
  }

  /** By database, so that the index finds them. */
  private async deleteOld(databaseIds: string[]): Promise<void> {
    const oldest = dayjs().subtract(HEALTH_CHECKS_KEPT_DAYS, 'day').toDate();
    await this.repo.delete({
      databaseId: In(databaseIds),
      createdAt: LessThan(oldest),
    });
  }

  private async check(databaseId: string): Promise<void> {
    try {
      const { updatedAt } = await this.databases.findById(databaseId);
      const result = await this.connect(databaseId);
      const current = await this.databases.findById(databaseId);
      // Edited meanwhile: the result is about the old settings.
      if (!dayjs(current.updatedAt).isSame(updatedAt)) return;
      await this.repo.insert({ databaseId, ...result });
    } catch (error) {
      if (!isRemoved(error)) throw error;
    }
  }

  private async connect(databaseId: string): Promise<HealthCheckResult> {
    try {
      const { durationMs } = await this.databases.testSavedConnection(
        databaseId,
        {},
      );
      return { isUp: true, durationMs, error: null };
    } catch (error) {
      // Anything else is the daemon's own fault, not the database's.
      if (!(error instanceof DatabaseConnectionException)) throw error;
      return { isUp: false, durationMs: null, error: error.message };
    }
  }

  private logFailure(error: unknown): void {
    this.logger.error('Health check failed', error);
  }
}

/** The database was removed while it was being checked. */
const isRemoved = (error: unknown): boolean =>
  error instanceof DatabaseNotFoundException || isForeignKeyViolation(error);
