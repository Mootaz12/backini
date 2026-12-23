import { ApiProperty } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { PrepareBackupToolRequestSchema } from '@backup-manager/shared/api';

export class PrepareBackupToolDto extends createZodDto(
  PrepareBackupToolRequestSchema,
) {}

export class BackupToolDto {
  @ApiProperty({ example: 'pg_dump 18' })
  name: string;

  constructor(name: string) {
    this.name = name;
  }
}
