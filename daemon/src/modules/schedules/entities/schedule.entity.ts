import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { UseDto } from '@backup-manager/nest-shared';
import { BaseEntity, SCHEDULE_DATABASE_INDEX } from '@database';
import { DatabaseEntry } from '@databases';
import { ScheduleDto } from '@schedules/dto/schedule.dto';

/** When a database is backed up; at most one per database. */
@Entity('schedules')
@Index(SCHEDULE_DATABASE_INDEX, ['databaseId'], { unique: true })
@UseDto(ScheduleDto)
export class Schedule extends BaseEntity<ScheduleDto> {
  @Column({ type: 'varchar' })
  databaseId: string;

  @ManyToOne(() => DatabaseEntry, { onDelete: 'CASCADE' })
  @JoinColumn()
  database?: DatabaseEntry;

  @Column({ type: 'varchar' })
  cron: string;

  /** Past when a run was missed; null while paused. */
  @Column({ type: 'datetime', nullable: true })
  nextRunAt: Date | null;
}
