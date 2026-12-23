import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { UseDto } from '@backup-manager/nest-shared';
import { BaseEntity } from '@database';
import { DatabaseEntry } from '@databases';
import { HEALTH_CHECK_DATABASE_INDEX } from '@health-checks/constants/health-checks.constants';
import { HealthCheckDto } from '@health-checks/dto/health-check.dto';

/** Whether the daemon could log in to a database, at `createdAt`. */
@Entity('health_checks')
@Index(HEALTH_CHECK_DATABASE_INDEX, ['databaseId', 'createdAt'])
@UseDto(HealthCheckDto)
export class HealthCheck extends BaseEntity<HealthCheckDto> {
  @Column({ type: 'varchar' })
  databaseId: string;

  @ManyToOne(() => DatabaseEntry, { onDelete: 'CASCADE' })
  @JoinColumn()
  database?: DatabaseEntry;

  @Column({ type: 'boolean' })
  isUp: boolean;

  /** Null when it is down. */
  @Column({ type: 'integer', nullable: true })
  durationMs: number | null;

  /** Why it is down. */
  @Column({ type: 'varchar', nullable: true })
  error: string | null;
}
