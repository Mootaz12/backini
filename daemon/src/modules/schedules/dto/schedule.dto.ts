import { ApiProperty } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { AbstractDto } from '@backup-manager/nest-shared';
import { nextRun } from '@backup-manager/shared';
import {
  PauseScheduleRequestSchema,
  SaveScheduleRequestSchema,
} from '@backup-manager/shared/api';
import type { Schedule } from '@schedules/entities/schedule.entity';

export class SaveScheduleDto extends createZodDto(SaveScheduleRequestSchema) {}

export class PauseScheduleDto extends createZodDto(
  PauseScheduleRequestSchema,
) {}

export class ScheduleDto extends AbstractDto {
  @ApiProperty({ format: 'uuid' })
  databaseId: string;

  @ApiProperty({ example: '0 3 * * 1-5' })
  cron: string;

  @ApiProperty()
  isPaused: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Null while paused.',
  })
  nextRunAt: Date | null;

  constructor(schedule: Schedule) {
    super(schedule);
    const { databaseId, cron, nextRunAt } = schedule;
    this.databaseId = databaseId;
    this.cron = cron;
    this.isPaused = !nextRunAt;
    // The saved one is past when a run was missed.
    this.nextRunAt = nextRunAt && nextRun(cron);
  }
}
