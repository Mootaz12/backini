import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { UseDto } from '@backup-manager/nest-shared';
import {
  type BackupFileFormat,
  BackupFormat,
  BackupStatus,
  RestoreTestStatus,
} from '@backup-manager/shared';
import { BACKUP_DATABASE_INDEX, BaseEntity } from '@database';
import { DatabaseEntry } from '@databases';
import { BackupDto } from '@backups/dto/backup.dto';

/** A backup of a database, started at `createdAt`. */
@Entity('backups')
@Index(BACKUP_DATABASE_INDEX, ['databaseId', 'createdAt'])
@UseDto(BackupDto)
export class Backup extends BaseEntity<BackupDto> {
  @Column({ type: 'varchar' })
  databaseId: string;

  @ManyToOne(() => DatabaseEntry, { onDelete: 'CASCADE' })
  @JoinColumn()
  database?: DatabaseEntry;

  @Column({ type: 'varchar', default: BackupFormat.Sql })
  format: BackupFileFormat;

  @Column({ type: 'varchar', default: BackupStatus.Running })
  status: BackupStatus;

  /** Given by the storage, once done. */
  @Column({ type: 'varchar', nullable: true })
  location: string | null;

  @Column({ type: 'integer', nullable: true })
  sizeBytes: number | null;

  @Column({ type: 'integer', nullable: true })
  durationMs: number | null;

  /** Why it failed. */
  @Column({ type: 'varchar', nullable: true })
  error: string | null;

  /** Null when not asked for, or there is nothing to restore. */
  @Column({ type: 'varchar', nullable: true })
  restoreTest: RestoreTestStatus | null;

  /** The server it was restored in, or why it was not. */
  @Column({ type: 'varchar', nullable: true })
  restoreTestNote: string | null;

  /** Those tried, whatever the result; the last one gave it. */
  @Column({ type: 'simple-array', nullable: true })
  restoreTestImages: string[] | null;
}
