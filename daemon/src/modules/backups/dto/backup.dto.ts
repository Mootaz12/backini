import { ApiProperty } from '@nestjs/swagger';
import { AbstractDto } from '@backup-manager/nest-shared';
import { BackupStatus } from '@backup-manager/shared';
import type { Backup } from '@backups/entities/backup.entity';

export class BackupDto extends AbstractDto {
  @ApiProperty({ format: 'uuid' })
  databaseId: string;

  @ApiProperty({ enum: BackupStatus })
  status: BackupStatus;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Where the file is, once done.',
  })
  location: string | null;

  @ApiProperty({ type: Number, nullable: true })
  sizeBytes: number | null;

  @ApiProperty({ type: Number, nullable: true })
  durationMs: number | null;

  @ApiProperty({ type: String, nullable: true, description: 'Why it failed.' })
  error: string | null;

  constructor(backup: Backup) {
    super(backup);
    this.databaseId = backup.databaseId;
    this.status = backup.status;
    this.location = backup.location;
    this.sizeBytes = backup.sizeBytes;
    this.durationMs = backup.durationMs;
    this.error = backup.error;
  }
}
