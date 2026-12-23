import { ApiProperty } from '@nestjs/swagger';
import { DatabaseEngine } from '@backup-manager/shared';
import type { ServerVersion } from '@connections/types/connection.types';

/** What a successful connection test found. */
export class ConnectionTestDto {
  @ApiProperty({ enum: DatabaseEngine })
  engine: DatabaseEngine;

  @ApiProperty({ example: 'PostgreSQL 17.12 (Debian 17.12-1.pgdg13+1)' })
  serverVersion: string;

  @ApiProperty({ example: 17 })
  serverMajor: number;

  @ApiProperty({ example: 42 })
  durationMs: number;

  constructor(
    engine: DatabaseEngine,
    { name, major }: ServerVersion,
    durationMs: number,
  ) {
    this.engine = engine;
    this.serverVersion = name;
    this.serverMajor = major;
    this.durationMs = durationMs;
  }
}
