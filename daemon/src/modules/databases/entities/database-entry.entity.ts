import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { UseDto } from '@backup-manager/nest-shared';
import {
  BackupFormat,
  DatabaseEngine,
  DEFAULT_DATABASE_ENGINE,
  SslMode,
} from '@backup-manager/shared';
import { BaseEntity, DATABASE_NAME_INDEX } from '@database';
import { DatabaseDto } from '@databases/dto/database.dto';
import { Tag } from '@databases/entities/tag.entity';

/** A database to back up, and how to connect to it. */
@Entity('databases')
@Index(DATABASE_NAME_INDEX, ['name'], { unique: true })
@UseDto(DatabaseDto)
export class DatabaseEntry extends BaseEntity<DatabaseDto> {
  @Column({ type: 'varchar' })
  name: string;

  @ManyToOne(() => Tag, { eager: true, nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn()
  tag: Tag;

  @Column({ type: 'varchar', default: DEFAULT_DATABASE_ENGINE })
  engine: DatabaseEngine;

  @Column({ type: 'varchar' })
  host: string;

  @Column({ type: 'integer' })
  port: number;

  @Column({ type: 'varchar' })
  databaseName: string;

  @Column({ type: 'varchar' })
  username: string;

  /** Encrypted by SecretsService; never returned by the API. */
  @Column({ type: 'varchar', nullable: true })
  password: string | null;

  @Column({ type: 'varchar' })
  sslMode: SslMode;

  @Column({ type: 'varchar', default: BackupFormat.Sql })
  backupFormat: BackupFormat;

  /** Whether each backup is restored to prove it can be. */
  @Column({ type: 'boolean', default: true })
  testRestore: boolean;

  /** Null for the daemon's own folder. */
  @Column({ type: 'varchar', nullable: true })
  backupFolder: string | null;
}
